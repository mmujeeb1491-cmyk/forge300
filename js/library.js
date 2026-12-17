/* FORGE 300 — Exercise Library v2: full How-to-Perform guides, verified illustrations, muscle/equipment filters.
   The detail sheet opens over an active workout without touching the workout, its sets or its timers. */
'use strict';

(() => {
  const { esc } = U;
  const L = A.lib = { q: '', grp: 'all', eq: 'all', demo: false, fav: false };
  const cap = s => s[0].toUpperCase() + s.slice(1);

  A.views.library = () => {
    const fav = new Set(C.S().favorites || []), q = L.q.toLowerCase();
    const list = Object.values(EX).filter(x => {
      const m = EX_META[x.id] || [[], ''];
      if (L.grp !== 'all' && !m[0].includes(L.grp)) return false;
      if (L.eq !== 'all' && m[1] !== L.eq) return false;
      if (L.demo && !EX_IMG[x.id]) return false;
      if (L.fav && !fav.has(x.id)) return false;
      if (q) { const g = G[x.id] || {}; const hay = (x.name + ' ' + x.muscle + ' ' + x.equip + ' ' + m[0].join(' ') + ' ' + ((g.m && g.m.p) || []).join(' ')).toLowerCase(); if (!q.split(/\s+/).every(w => hay.includes(w))) return false; }
      return true;
    }).sort((a, b) => a.name.localeCompare(b.name));
    const nDemo = Object.keys(EX).filter(id => EX_IMG[id]).length;
    return `<div class="section" style="margin-top:0"><h2>Exercise library</h2><span class="small dim">${Object.keys(EX).length} exercises · ${nDemo} illustrated</span></div>
      <div class="searchbox" style="margin-bottom:10px">${U.I.search}<input class="inp" data-inp="libq" placeholder="Search name, muscle or equipment" value="${esc(L.q)}"></div>
      <div class="chips" style="margin-bottom:8px">${[['all', 'All muscles']].concat(MUSCLE_GROUPS.map(g => [g, cap(g)])).map(g => `<span class="chip sel ${L.grp === g[0] ? 'on' : ''}" data-act="libGrp" data-v="${g[0]}">${g[1]}</span>`).join('')}</div>
      <div class="btns" style="margin-bottom:14px;align-items:center"><select class="inp" style="width:auto;padding:8px 10px;font-size:14px" data-chg="libEq"><option value="all">All equipment</option>${EQUIP_TYPES.map(e => `<option value="${e}" ${L.eq === e ? 'selected' : ''}>${cap(e)}</option>`).join('')}</select>
        <span class="chip sel ${L.demo ? 'on' : ''}" data-act="libDemo">🖼 With illustration</span><span class="chip sel ${L.fav ? 'on' : ''}" data-act="libFav">★ Favourites</span><button class="btn sm ghost" data-act="libOffline">Save illustrations offline</button></div>
      <div class="grid g2 stack">${list.map(x => card(x, fav)).join('') || '<div class="empty card"><b>No match</b>Try another muscle group or clear the search.</div>'}</div>
      <div class="tiny dim" style="margin-top:14px">${esc(EX_IMG_CREDIT)} — <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">licence</a>. Only drawings that match the exact exercise are shown; all other exercises have a complete written guide.</div>`;
  };
  function card(x, fav) {
    const m = EX_META[x.id] || [[], ''], img = exImg(x.id, 'end');
    return `<div class="card libcard" data-act="exInfo" data-ex="${x.id}"><div class="libthumb ${img ? '' : 'none'}">${img ? `<img loading="lazy" src="${img}" alt="${esc(x.name)} illustration" onerror="this.parentNode.classList.add('none');this.remove()">` : '<span>📖</span>'}</div>
      <div style="flex:1;min-width:0"><div style="font-weight:700">${esc(x.name)}</div><div class="small dim">${esc(x.muscle)}</div>
      <div class="chips" style="margin-top:6px">${m[0].slice(0, 3).map(g => '<span class="chip">' + g + '</span>').join('')}<span class="chip ${img ? 'teal' : ''}">${img ? '🖼 Illustrated' : 'Written guide'}</span></div></div>
      <button class="star ${fav.has(x.id) ? 'on' : ''}" data-act="fav" data-ex="${x.id}" aria-label="Favourite">${fav.has(x.id) ? '★' : '☆'}</button></div>`;
  }

  function guideHTML(id) {
    const x = EX[id], g = G[id] || {}, m = EX_META[id] || [[], ''], s1 = exImg(id, 'start'), s2 = exImg(id, 'end');
    const inProg = Object.entries(TEMPLATES).flatMap(([k, ts]) => ts.filter(t => t.ex === id).map(t => SESSION_NAMES[k] + ': ' + t.sets + ' × ' + t.reps + ', rest ' + Math.round(t.rest / 60 * 10) / 10 + ' min'));
    const h = C.exHistory(id), best = h.reduce((a, y) => Math.max(a, y.best), 0);
    const list = (arr, ol) => arr && arr.length ? `<${ol ? 'ol' : 'ul'} class="gl">${arr.map(t => '<li>' + esc(t) + '</li>').join('')}</${ol ? 'ol' : 'ul'}>` : '<div class="dim small">—</div>';
    const sec = (title, inner) => `<div class="gsec"><h4>${title}</h4>${inner}</div>`;
    const mus = (g.m ? [['Primary', g.m.p], ['Secondary', g.m.s], ['Supporting', g.m.st]] : []).filter(r => r[1] && r[1].length);
    return `<div class="chips">${m[0].map(c => '<span class="chip">' + c + '</span>').join('')}<span class="chip">${esc(m[1] || x.equip)}</span><span class="chip ${s1 ? 'teal' : 'amber'}">${s1 ? '🖼 Illustrated demonstration' : 'Written guide only — no verified illustration'}</span></div>
      ${s1 ? `<div class="demo" id="demo"><div class="demo-stage loop" id="dstage"><img class="d1" src="${s1}" alt="${esc(x.name)} — starting position"><img class="d2" src="${s2}" alt="${esc(x.name)} — finishing position"></div>
        <div class="demo-ctl"><div class="seg"><button data-dm="loop" class="on">▶ Loop</button><button data-dm="start">Start</button><button data-dm="end">Finish</button></div><span class="tiny dim" id="dlbl">Start ⇄ finish</span></div>
        <div class="tiny dim">${esc(EX_IMG_CREDIT)} · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">licence</a> · unmodified</div></div>
        <div class="note info hidden" id="demo-off">Illustration not available offline yet — the full written guide is below. (Library → "Save illustrations offline" stores them on this device.)</div>` : ''}
      <dl class="kv"><dt>Target</dt><dd>${esc(x.muscle)}</dd><dt>Equipment</dt><dd>${esc(x.equip)}</dd>${inProg.length ? '<dt>Programme</dt><dd>' + inProg.map(esc).join('<br>') + '</dd>' : ''}${best ? '<dt>Your best</dt><dd>Est. 1RM ' + U.n0(best) + ' kg (' + h.length + ' sessions)</dd>' : ''}</dl>
      ${mus.length ? sec('Muscles worked', '<div class="musc">' + mus.map(r => `<div><span class="tiny dim">${r[0]}</span><div>${r[1].map(esc).join(', ')}</div></div>`).join('') + '</div>') : ''}
      ${sec('1 · Starting position', list(g.start))}
      ${sec('2 · How to perform', list(g.steps, true))}
      ${sec('3 · Breathing', '<p>' + esc(g.breath || '—') + '</p>')}
      ${sec('4 · Form & technique', list(g.form) + (g.rom ? '<p class="small"><b>Range of motion:</b> ' + esc(g.rom) + '</p>' : ''))}
      ${sec('5 · Common mistakes', g.mistakes && g.mistakes.length ? '<div class="mist">' + g.mistakes.map(mm => `<div><span class="red">✕</span> ${esc(mm[0])}<br><span class="lime">✓</span> <span class="muted">${esc(mm[1])}</span></div>`).join('') + '</div>' : '—')}
      ${sec('Variations, setup & safety', `<dl class="kv">${g.vary ? '<dt>Grip / stance</dt><dd>' + esc(g.vary) + '</dd>' : ''}${g.adjust ? '<dt>Machine setup</dt><dd>' + esc(g.adjust) + '</dd>' : ''}${g.easier ? '<dt>Easier version</dt><dd>' + esc(g.easier) + '</dd>' : ''}${g.safety ? '<dt>Safety</dt><dd>' + esc(g.safety) + '</dd>' : ''}</dl>`)}
      ${x.alts.length ? sec('Alternatives', '<div class="chips">' + x.alts.filter(a => EX[a]).map(a => `<span class="chip sel" data-alt="${a}">${esc(EX[a].name)}${EX_IMG[a] ? ' 🖼' : ''}</span>`).join('') + '</div>') : ''}`;
  }
  function bindDemo(sh) {
    const st = sh.querySelector('#dstage'); if (!st) return;
    let failed = 0; st.querySelectorAll('img').forEach(im => im.addEventListener('error', () => { if (++failed) { const d = sh.querySelector('#demo'); if (d) d.remove(); const o = sh.querySelector('#demo-off'); if (o) o.classList.remove('hidden'); } }));
    sh.querySelectorAll('[data-dm]').forEach(b => b.onclick = () => { sh.querySelectorAll('[data-dm]').forEach(x => x.classList.toggle('on', x === b)); st.className = 'demo-stage ' + b.dataset.dm; sh.querySelector('#dlbl').textContent = b.dataset.dm === 'loop' ? 'Start ⇄ finish' : b.dataset.dm === 'start' ? 'Starting position' : 'Finishing position'; });
  }
  Object.assign(A.acts, {
    // opening a guide never re-renders the page: workout sets, inputs and timers are untouched
    exInfo: el => {
      const id = el.dataset.ex; if (!EX[id]) return;
      const sh = U.modal(EX[id].name, guideHTML(id));
      sh.classList.add('guide');
      bindDemo(sh);
      sh.querySelectorAll('[data-alt]').forEach(c => c.onclick = () => A.acts.exInfo({ dataset: { ex: c.dataset.alt } }));
    },
    libq: el => { L.q = el.value; clearTimeout(A._lq); A._lq = setTimeout(() => { const pos = el.selectionStart; A.render(); const i = document.querySelector('[data-inp="libq"]'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) {} } }, 250); },
    libGrp: el => { L.grp = el.dataset.v; A.render(); },
    libEq: el => { L.eq = el.value; A.render(); },
    libDemo: () => { L.demo = !L.demo; A.render(); },
    libFav: () => { L.fav = !L.fav; A.render(); },
    libcat: el => { L.grp = el.dataset.c === 'fav' ? 'all' : el.dataset.c; if (el.dataset.c === 'fav') L.fav = true; A.render(); },
    libOffline: async () => {
      const urls = Object.keys(EX_IMG).flatMap(id => [exImg(id, 'start'), exImg(id, 'end')]);
      let ok = 0; for (const u of urls) { try { const r = await fetch(u, { cache: 'reload' }); if (r.ok) { ok++; if ('caches' in window) { const c = await caches.open('forge300-img'); await c.put(u, r.clone()); } } } catch (e) {} }
      U.toast(ok === urls.length ? 'All ' + ok + ' illustrations saved for offline use' : ok + '/' + urls.length + ' saved — try again when online', ok === urls.length ? 'ok' : 'err');
    }
  });
})();
