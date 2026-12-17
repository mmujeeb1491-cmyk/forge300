/* FORGE 300 — local-first data store (IndexedDB) with optional Supabase cloud sync.
   Every record: { id, kind, date, data, updated_at, deleted }
   Local extras: dirty (needs push). Photos' image bytes live in the 'blobs' store. */
'use strict';

const Store = (() => {
  const DB_NAME = 'forge300';
  const DB_VER = 1;
  let db = null;
  const mem = new Map();          // id -> record (incl. deleted tombstones)
  const listeners = new Set();
  let syncTimer = null;
  let syncing = false;
  const meta = { cfg: null, session: null, lastPull: null, lastSync: null, syncError: null };

  /* ---------- IndexedDB ---------- */
  function openDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = () => {
        const d = req.result;
        if (!d.objectStoreNames.contains('records')) d.createObjectStore('records', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs');
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  function tx(store, mode, fn) {
    return new Promise((resolve, reject) => {
      const t = db.transaction(store, mode);
      const s = t.objectStore(store);
      let out;
      Promise.resolve(fn(s)).then(v => { out = v; });
      t.oncomplete = () => resolve(out);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  }
  const reqP = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  async function init() {
    db = await openDB();
    const all = await tx('records', 'readonly', s => reqP(s.getAll()));
    all.forEach(r => mem.set(r.id, r));
    try { if (!localStorage.getItem('f3-install')) localStorage.setItem('f3-install', all.length ? 'existing' : 'fresh'); } catch (e) {}
    for (const k of ['cfg', 'session', 'lastPull', 'lastSync']) {
      meta[k] = await tx('meta', 'readonly', s => reqP(s.get(k))) || null;
    }
    // persistent storage request (reduces chance Safari evicts data)
    if (navigator.storage && navigator.storage.persist) { try { await navigator.storage.persist(); } catch (e) {} }
    window.addEventListener('online', () => sync());
    document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
    return true;
  }
  async function setMeta(k, v) { meta[k] = v; await tx('meta', 'readwrite', s => s.put(v, k)); }

  /* ---------- CRUD ---------- */
  const nowISO = () => new Date().toISOString();
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));

  function get(id) { const r = mem.get(id); return r && !r.deleted ? r : null; }
  function raw(id) { return mem.get(id) || null; }
  let idx = null; // kind -> sorted array; kind|date -> array (rebuilt lazily after changes)
  function buildIdx() {
    idx = new Map();
    for (const r of mem.values()) {
      if (r.deleted) continue;
      if (!idx.has(r.kind)) idx.set(r.kind, []);
      idx.get(r.kind).push(r);
      const k = r.kind + '|' + r.date; if (!idx.has(k)) idx.set(k, []); idx.get(k).push(r);
    }
    const cmp = (a, b) => (a.date || '').localeCompare(b.date || '') || (a.data._t || 0) - (b.data._t || 0);
    for (const v of idx.values()) v.sort(cmp);
  }
  function list(kind, filterFn) {
    if (!idx) buildIdx();
    const arr = idx.get(kind) || [];
    return filterFn ? arr.filter(filterFn) : arr.slice();
  }
  function byDate(kind, date) { if (!idx) buildIdx(); return (idx.get(kind + '|' + date) || []).slice(); }

  async function put(rec, opts = {}) {
    const r = {
      id: rec.id || uuid(), kind: rec.kind, date: rec.date || null, data: rec.data || {},
      updated_at: opts.keepTime && rec.updated_at ? rec.updated_at : nowISO(), deleted: !!rec.deleted, dirty: opts.fromServer ? false : true
    };
    if (!r.data._t) r.data._t = Date.now();
    mem.set(r.id, r); idx = null;
    await tx('records', 'readwrite', s => s.put(r));
    if (!opts.silent) emit();
    if (!opts.fromServer) scheduleSync();
    return r;
  }
  async function putMany(recs) {
    const now = nowISO(); const out = [];
    for (const rec of recs) { const r = { id: rec.id || uuid(), kind: rec.kind, date: rec.date || null, data: rec.data || {}, updated_at: now, deleted: !!rec.deleted, dirty: true }; if (!r.data._t) r.data._t = Date.now(); mem.set(r.id, r); out.push(r); }
    idx = null;
    await tx('records', 'readwrite', s => { for (const r of out) s.put(r); });
    emit(); scheduleSync(); return out.length;
  }
  async function remove(id) {
    const r = mem.get(id); if (!r) return;
    await put(Object.assign({}, r, { deleted: true }));
    if (r.kind === 'photo') { try { await tx('blobs', 'readwrite', s => s.delete(id)); } catch (e) {} }
  }
  async function putBlob(id, blob) { await tx('blobs', 'readwrite', s => s.put(blob, id)); }
  async function getBlob(id) { return tx('blobs', 'readonly', s => reqP(s.get(id))); }

  function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  function emit() { listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); }

  /* ---------- Backup / restore ---------- */
  function exportAll() {
    const records = [...mem.values()].map(r => ({ id: r.id, kind: r.kind, date: r.date, data: r.data, updated_at: r.updated_at, deleted: r.deleted }));
    return { app: 'FORGE300', version: 1, exported_at: nowISO(), records };
  }
  async function exportWithPhotos() {
    const base = exportAll(); const photos = {};
    for (const r of list('photo')) {
      const b = await getBlob(r.id);
      if (b) photos[r.id] = await blobToDataURL(b);
    }
    base.photos = photos; return base;
  }
  async function importAll(obj, mode) {
    if (!obj || obj.app !== 'FORGE300' || !Array.isArray(obj.records)) throw new Error('This is not a FORGE 300 backup file.');
    if (mode === 'replace') {
      for (const r of [...mem.values()]) await put(Object.assign({}, r, { deleted: true }), { silent: true });
    }
    let n = 0;
    for (const r of obj.records) {
      const cur = mem.get(r.id);
      if (mode === 'replace' || !cur || (r.updated_at || '') > (cur.updated_at || '')) {
        await put({ id: r.id, kind: r.kind, date: r.date, data: r.data, deleted: r.deleted }, { silent: true });
        n++;
      }
    }
    if (obj.photos) for (const [id, url] of Object.entries(obj.photos)) { await putBlob(id, dataURLToBlob(url)); const rec = mem.get(id); if (rec) { rec.data.uploaded = false; await put(rec, { silent: true }); } }
    emit(); return n;
  }
  async function wipeLocal() {
    mem.clear(); idx = null;
    await tx('records', 'readwrite', s => s.clear());
    await tx('blobs', 'readwrite', s => s.clear());
    await setMeta('lastPull', null);
    emit();
  }

  function blobToDataURL(b) { return new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(b); }); }
  function dataURLToBlob(u) {
    const [h, d] = u.split(','); const mime = (h.match(/:(.*?);/) || [])[1] || 'image/jpeg';
    const bin = atob(d); const arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  /* ---------- Supabase (plain REST — no SDK, works offline-first) ---------- */
  function cfg() { return meta.cfg; }
  async function setCfg(url, key) {
    url = (url || '').trim().replace(/\/+$/, '');
    if (!/^(https:\/\/.+|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?)/.test(url)) throw new Error('Project URL must start with https://');
    if (!key || key.length < 20) throw new Error('Anon/publishable key looks wrong.');
    await setMeta('cfg', { url, key: key.trim() });
  }
  async function clearCfg() { await setMeta('cfg', null); await setMeta('session', null); await setMeta('lastPull', null); }
  const isConfigured = () => !!(meta.cfg && meta.cfg.url);
  const isSignedIn = () => !!(meta.session && meta.session.access_token);
  const userEmail = () => meta.session && meta.session.user && meta.session.user.email;
  const userId = () => meta.session && meta.session.user && meta.session.user.id;

  async function authCall(path, body) {
    const c = meta.cfg;
    const res = await fetch(c.url + '/auth/v1/' + path, { method: 'POST', headers: { apikey: c.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error_description || j.msg || j.message || ('Auth error ' + res.status));
    return j;
  }
  async function saveSession(j) {
    if (!j.access_token) return null;
    const s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, user: j.user };
    await setMeta('session', s); return s;
  }
  async function signUp(email, password) {
    const j = await authCall('signup', { email, password });
    if (j.access_token) { await saveSession(j); return 'signed-in'; }
    return 'confirm-email';
  }
  async function signIn(email, password) {
    const j = await authCall('token?grant_type=password', { email, password });
    await saveSession(j);
    await setMeta('lastPull', null); // full pull on new sign-in
    // mark all local records dirty so that data entered before sign-in is uploaded
    for (const r of mem.values()) { r.dirty = true; }
    await tx('records', 'readwrite', s => { for (const r of mem.values()) s.put(r); });
    return sync();
  }
  async function signOut() { await setMeta('session', null); emit(); }
  async function token() {
    let s = meta.session; if (!s) throw new Error('Not signed in');
    if (Date.now() > s.expires_at - 60000) {
      const j = await authCall('token?grant_type=refresh_token', { refresh_token: s.refresh_token });
      s = await saveSession(j);
    }
    return s.access_token;
  }
  async function rest(path, opts = {}) {
    const c = meta.cfg; const t = await token();
    const res = await fetch(c.url + '/rest/v1/' + path, Object.assign({}, opts, { headers: Object.assign({ apikey: c.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, opts.headers || {}) }));
    if (!res.ok) { const txt = await res.text(); throw new Error('Sync error ' + res.status + ': ' + txt.slice(0, 160)); }
    return res.status === 204 ? null : res.json().catch(() => null);
  }
  async function storage(method, path, body, type) {
    const c = meta.cfg; const t = await token();
    const res = await fetch(c.url + '/storage/v1/object/' + path, { method, headers: Object.assign({ apikey: c.key, Authorization: 'Bearer ' + t }, type ? { 'Content-Type': type, 'x-upsert': 'true' } : {}), body });
    if (!res.ok) throw new Error('Photo storage error ' + res.status);
    return res;
  }

  // A placeholder settings record auto-created by v1.0–v1.4 on first launch ({name} only). It must never overwrite real synced settings.
  const isStub = r => r && r.kind === 'settings' && r.data && Object.keys(r.data).every(k => k === 'name' || k === '_t');
  function scheduleSync() { if (!isSignedIn()) return; clearTimeout(syncTimer); syncTimer = setTimeout(() => sync(), 2500); }

  async function sync() {
    if (!isConfigured() || !isSignedIn() || syncing || !navigator.onLine) return { skipped: true };
    syncing = true; emitSync();
    try {
      const uid = userId();
      // 1) push dirty records in batches
      const dirty = [...mem.values()].filter(r => r.dirty && !isStub(r));
      for (let i = 0; i < dirty.length; i += 200) {
        const batch = dirty.slice(i, i + 200).map(r => ({ user_id: uid, id: r.id, kind: r.kind, date: r.date, data: r.data, updated_at: r.updated_at, deleted: r.deleted }));
        await rest('records?on_conflict=user_id,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(batch) });
      }
      // 2) upload photo blobs not yet uploaded
      for (const r of [...mem.values()].filter(r => r.kind === 'photo' && !r.deleted && !r.data.uploaded)) {
        const b = await getBlob(r.id); if (!b) continue;
        await storage('POST', 'photos/' + uid + '/' + r.id + '.jpg', b, 'image/jpeg');
        r.data.uploaded = true; r.updated_at = nowISO(); r.dirty = true;
        await tx('records', 'readwrite', s => s.put(r));
        await rest('records?on_conflict=user_id,id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ user_id: uid, id: r.id, kind: r.kind, date: r.date, data: r.data, updated_at: r.updated_at, deleted: false }]) });
      }
      for (const r of dirty) { const cur = mem.get(r.id); if (cur && cur.updated_at === r.updated_at) cur.dirty = false; }
      for (const r of [...mem.values()].filter(r => r.kind === 'photo' && r.data.uploaded)) r.dirty = false;
      await tx('records', 'readwrite', s => { for (const r of dirty) { const cur = mem.get(r.id); if (cur) s.put(cur); } });
      // 3) pull changes since last pull (server clock)
      let cursor = meta.lastPull || '1970-01-01T00:00:00Z';
      let changed = 0;
      for (;;) {
        const rows = await rest('records?select=id,kind,date,data,updated_at,deleted,server_updated_at&server_updated_at=gt.' + encodeURIComponent(cursor) + '&order=server_updated_at.asc&limit=1000');
        if (!rows || !rows.length) break;
        for (const row of rows) {
          const cur = mem.get(row.id);
          if (!cur || isStub(cur) || (!cur.dirty && row.updated_at !== cur.updated_at) || (row.updated_at > cur.updated_at)) {
            const r = { id: row.id, kind: row.kind, date: row.date, data: row.data || {}, updated_at: row.updated_at, deleted: row.deleted, dirty: false };
            mem.set(r.id, r); idx = null; changed++;
            await tx('records', 'readwrite', s => s.put(r));
          }
          cursor = row.server_updated_at;
        }
        if (rows.length < 1000) break;
      }
      await setMeta('lastPull', cursor);
      await setMeta('lastSync', nowISO());
      meta.syncError = null;
      if (changed) emit();
      return { ok: true, pushed: dirty.length, pulled: changed };
    } catch (e) {
      meta.syncError = e.message; console.warn(e); return { error: e.message };
    } finally { syncing = false; emitSync(); }
  }
  async function fetchPhoto(rec) {
    let b = await getBlob(rec.id);
    if (b) return b;
    if (!isSignedIn() || !rec.data.uploaded) return null;
    const res = await storage('GET', 'authenticated/photos/' + userId() + '/' + rec.id + '.jpg');
    b = await res.blob(); await putBlob(rec.id, b); return b;
  }
  const syncListeners = new Set();
  function onSync(fn) { syncListeners.add(fn); }
  function emitSync() { syncListeners.forEach(f => f()); }
  function syncState() {
    const pending = [...mem.values()].filter(r => r.dirty).length;
    return { configured: isConfigured(), signedIn: isSignedIn(), email: userEmail(), syncing, lastSync: meta.lastSync, error: meta.syncError, pending, online: navigator.onLine };
  }

  async function api(path, opts) { if (!isSignedIn()) throw new Error('Sign in to cloud sync first (Settings).'); return rest(path, opts || {}); }
  return { init, get, raw, putMany, api, userId, list, byDate, put, remove, putBlob, getBlob, fetchPhoto, onChange, exportAll, exportWithPhotos, importAll, wipeLocal,
    cfg, setCfg, clearCfg, signUp, signIn, signOut, sync, onSync, syncState, uuid };
})();
