/* FORGE 300 — Train, Library, Cardio, Recovery, Supplements, Review, Achievements, Settings, More, timers, init */
'use strict';

/* ================= TRAIN ================= */
function currentWorkout() {
  if (A.workoutId) { const w = Store.get(A.workoutId); if (w) return w; A.workoutId = null; }
  const ws = C.workoutOn(A.date); return ws.length ? ws[ws.length - 1] : null;
}
A.views.train = () => {
  const t = tabOf('train', 'today');
  return '<div class="section" style="margin-top:0"><h2>Training</h2><button class="btn sm ghost" data-act="go" data-v="library">Exercise library ›</button></div>' + tabs('train', [['today', 'Workout'], ['history', 'History'], ['progress', 'Strength progress'], ['plan', 'Programme']], 'today') +
    (t === 'history' ? trainHistory() : t === 'progress' ? trainProgress() : t === 'plan' ? trainPlan() : trainToday());
};
function watchStrengthBlock(date, hasLog) {
  if (typeof HK === 'undefined') return '';
  const ws = HK.workoutsOn(date, 'strength'); if (!ws.length) return '';
  return ws.map(w => '<div class="card" style="margin-bottom:12px;border-color:rgba(62,230,193,.35)"><div class="card-h"><h3>Apple Watch session</h3>' + A.hkSrc(w.edited ? 'edited' : 'watch') + '</div>' + A.hkWorkoutCard(w, true) +
    (hasLog ? '' : '<div class="note info" style="margin-top:10px">This counts as today\u2019s workout. The Watch records time, calories and heart rate — not sets, reps or weights. Add them below if you want strength progression tracked.</div><button class="btn pri" style="margin-top:10px" data-act="wkFromWatch" data-id="' + esc(w.id) + '">Add sets for this session</button>') + '</div>').join('');
}
function trainToday() {
  const w = currentWorkout(); const p = C.planFor(A.date);
  if (!w && typeof HK !== 'undefined' && HK.strengthOn(A.date)) return watchStrengthBlock(A.date, false) + '<div class="small dim" style="margin:4px 2px 12px">Did a different session? <button class="btn sm ghost" data-act="showStart">Show programme options</button></div>' + (A.showStart ? trainStart(p) : '');
  if (!w) return trainStart(p);
  return watchStrengthBlock(w.date, true) + trainLog(w);
}
function trainStart(p) {
  {
    const type = p.rt;
    return `<div class="card hero"><div class="chips" style="margin-bottom:8px"><span class="chip lime">${esc(p.phase.name)}</span>${p.deload ? '<span class="chip amber">Deload week — ~40% fewer sets, 3 RIR</span>' : ''}${p.light ? '<span class="chip amber">Light week</span>' : ''}</div>
      <h2 style="font-size:28px">${type ? esc(SESSION_NAMES[type]) + ' day' : p.rest ? 'Mandatory rest day' : 'Resistance rest day'}</h2>
      <div class="muted" style="margin-top:6px">${esc(p.label)} · ${esc(C.fmtLong(A.date))}</div>
      ${recoveryHint()}
      ${type ? `<div class="list" style="margin-top:14px">${C.templateFor(type, A.date).map(t => `<div class="row"><div class="grow"><div class="ttl">${esc(EX[t.ex].name)}</div><div class="small dim">${esc(EX[t.ex].muscle)}</div></div><span class="chip num">${t.sets} × ${t.reps} @ ${t.rir} RIR</span></div>`).join('')}</div>
        <button class="btn pri block" style="margin-top:14px;padding:14px" data-act="startwk" data-type="${type}">▶ Start ${esc(SESSION_NAMES[type])} workout</button>` : `<div class="note" style="margin-top:14px">${p.rest ? 'Friday is your full rest day — no gym. Use 10 minutes for the weekly review.' : 'No lifting today. Treadmill + swim + recovery facilities.'}</div>`}
      <div class="divider"></div><div class="small dim" style="margin-bottom:8px">Train something else instead:</div>
      <div class="btns">${Object.keys(TEMPLATES).filter(k => k !== type).map(k => `<button class="btn sm" data-act="startwk" data-type="${k}">${esc(SESSION_NAMES[k])}</button>`).join('')}<button class="btn sm" data-act="startwk" data-type="custom">Empty / custom</button></div></div>`;
  }
}
function trainLog(w) {
  const d = w.data, done = d.done, vol = C.volume(w);
  const sets = d.exercises.reduce((a, e) => a + e.sets.length, 0), setsDone = d.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
  const exDone = d.exercises.filter(e => e.sets.length && e.sets.every(s => s.done)).length;
  return `<div class="card" style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
      <div><div class="chips" style="margin-bottom:6px">${done ? '<span class="chip green">Completed</span>' : '<span class="chip lime">In progress</span>'}<span class="chip">${esc(C.fmt(w.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</span></div><h2>${esc(d.name)}</h2></div>
      <div class="btns">${A.workoutId ? '<button class="btn sm" data-act="wkback">Back to today</button>' : ''}${done ? '<button class="btn sm" data-act="wkreopen">Edit</button>' : '<button class="btn pri" data-act="wkfinish">Finish workout</button>'}</div></div>
    <div class="grid g4" style="margin-top:12px;gap:8px">${A.mini('Duration', done ? (d.duration || 0) + ' min' : '<span id="wkel">' + fmtDur(Date.now() - d.start) + '</span>')}${A.mini('Volume', U.n0(vol) + ' kg')}${A.mini('Sets', setsDone + '/' + sets)}${A.mini('Exercises', exDone + '/' + d.exercises.length)}</div></div>
    ${recoveryHint()}
    ${d.exercises.map((e, ei) => exCard(w, e, ei)).join('')}
    <div class="btns" style="margin-bottom:12px"><button class="btn" data-act="addEx">+ Add exercise</button></div>
    <div class="card"><div class="frow">
      <div class="field"><label>Shoulder comfort (1 = pain, 5 = perfect)</label><div class="scale" data-scale="shoulder">${[1, 2, 3, 4, 5].map(n => `<button data-act="wkscale" data-k="shoulder" data-n="${n}" class="${+d.shoulder === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="field"><label>Session RPE (1–10)</label><input class="inp num" data-inp="wkfield" data-k="rpe" inputmode="numeric" value="${d.rpe || ''}"></div>
      ${done ? `<div class="field"><label>Duration (min)</label><input class="inp num" data-inp="wkfield" data-k="duration" inputmode="numeric" value="${d.duration || ''}"></div>` : ''}
    </div><div class="field" style="margin-top:10px"><label>Notes</label><textarea class="inp" data-inp="wkfield" data-k="notes" placeholder="Energy, joints, what to change next time">${esc(d.notes || '')}</textarea></div>
    <div class="btns" style="margin-top:12px"><button class="btn danger sm" data-act="wkdelete">Delete workout</button></div></div>`;
}
function recoveryHint() {
  const r = C.recovery(A.date); if (r.status === 'none' || r.status === 'green') return '';
  return '<div class="note ' + (r.status === 'red' ? 'bad' : 'warn') + '" style="margin:12px 0"><b>Recovery ' + r.status.toUpperCase() + ':</b> ' + esc(r.advice) + '</div>';
}
function fmtDur(ms) { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0'); }
function exCard(w, e, ei) {
  const x = EX[e.ex] || { name: e.ex, muscle: '' };
  const lp = C.lastPerf(e.ex, w.date, w.id); const hint = C.progressHint(e.ex, e.target, w.date, w.id);
  const best = C.bestBefore(e.ex, w.date, w.id);
  const allDone = e.sets.length && e.sets.every(s => s.done);
  return `<div class="exc ${allDone ? 'donecard' : ''}" data-ei="${ei}">
    <div class="exc-h"><div style="min-width:0"><div class="n">${esc(x.name)}</div><div class="tg">${esc(x.muscle)} · target ${e.target.sets} × ${esc(e.target.reps)} @ ${esc(e.target.rir)} RIR · rest ${Math.round(e.target.rest / 60 * 10) / 10} min${e.target.note ? ' · ' + esc(e.target.note) : ''}</div><button class="btn sm howto" data-act="exInfo" data-ex="${e.ex}">${typeof EX_IMG !== 'undefined' && EX_IMG[e.ex] ? '🖼 View demonstration / How to perform' : '📖 How to perform'}</button></div>
      <div class="btns" style="flex-wrap:nowrap"><button class="btn sm ghost" data-act="swapEx" data-ei="${ei}" title="Swap">⇄</button><button class="btn sm ghost" data-act="rmEx" data-ei="${ei}" title="Remove">✕</button></div></div>
    <div class="prev">${lp ? 'Last (' + C.fmt(lp.date) + '): ' + lp.sets.map(s => s.w + '×' + s.r).join(', ') + ' · best e1RM ' + U.n0(best) + ' kg' : 'First time logging this exercise — start conservatively (~3 RIR).'}${hint ? '<div class="' + (hint.kind === 'up' ? 'lime' : 'dim') + '" style="margin-top:3px">' + esc(hint.text) + '</div>' : ''}</div>
    <div class="setgrid"><div class="hd">Set</div><div class="hd">kg</div><div class="hd">Reps</div><div class="hd">RIR</div><div class="hd">✓</div>
    ${e.sets.map((s, si) => `<div class="sn">${si + 1}${s.pr ? '<div class="pr" style="margin:2px 0 0">PR</div>' : ''}</div>
      <input class="inp num" inputmode="decimal" data-inp="setval" data-ei="${ei}" data-si="${si}" data-f="w" value="${s.w !== '' && s.w != null ? s.w : ''}" placeholder="kg">
      <input class="inp num" inputmode="numeric" data-inp="setval" data-ei="${ei}" data-si="${si}" data-f="r" value="${s.r !== '' && s.r != null ? s.r : ''}" placeholder="${esc(String(e.target.reps).split('-')[0])}">
      <select class="inp" data-chg="setsel" data-ei="${ei}" data-si="${si}"><option value="">–</option>${['0', '1', '2', '3', '4', '5+'].map(v => '<option ' + (String(s.rir) === v ? 'selected' : '') + '>' + v + '</option>').join('')}</select>
      <button class="setok ${s.done ? 'on' : ''}" data-act="setok" data-ei="${ei}" data-si="${si}" aria-label="Complete set">${s.done ? '✓' : ''}</button>`).join('')}</div>
    <div class="btns" style="margin-top:10px"><button class="btn sm" data-act="addSet" data-ei="${ei}">+ Set</button>${e.sets.length > 1 ? '<button class="btn sm ghost" data-act="rmSet" data-ei="' + ei + '">− Set</button>' : ''}<button class="btn sm ghost" data-act="restGo" data-sec="${e.target.rest}">Rest ${Math.round(e.target.rest / 60 * 10) / 10}m</button></div>
  </div>`;
}
function newSetsFor(exId, n, date) {
  const lp = C.lastPerf(exId, date);
  return Array.from({ length: n }, (_, i) => ({ w: lp ? (lp.sets[Math.min(i, lp.sets.length - 1)].w) : '', r: '', rir: '', done: false }));
}
async function saveW(w, silent) { await Store.put(w, { silent: !!silent }); }
function wk() { return currentWorkout(); }
Object.assign(A.acts, {
  startwk: async el => {
    const type = el.dataset.type || C.planFor(A.date).rt || 'custom';
    const existing = C.workoutOn(A.date).find(x => !x.data.done);
    if (existing && !(await U.confirmBox('Workout in progress', 'You already have an unfinished workout on this date. Start another anyway?', 'Start new'))) return;
    const tpl = type === 'custom' ? [] : C.templateFor(type, A.date);
    const rec = await Store.put({ kind: 'workout', date: A.date, data: { type, name: SESSION_NAMES[type] + (C.planFor(A.date).deload ? ' (deload)' : ''), start: Date.now(), done: false, exercises: tpl.map(t => ({ ex: t.ex, target: { sets: t.sets, reps: t.reps, rir: t.rir, rest: t.rest, note: t.note }, sets: newSetsFor(t.ex, t.sets, A.date) })) } }, { silent: true });
    A.workoutId = null; A.view = 'train'; A.tab.train = 'today'; render(); U.toast(SESSION_NAMES[type] + ' started — timer running');
    if (type === 'custom') A.acts.addEx();
  },
  setval: el => {
    const w = wk(); if (!w) return; const s = w.data.exercises[+el.dataset.ei].sets[+el.dataset.si];
    s[el.dataset.f] = el.value.trim();
    clearTimeout(A._wt); A._wt = setTimeout(() => saveW(w, true), 400);
  },
  setsel: el => { const w = wk(); w.data.exercises[+el.dataset.ei].sets[+el.dataset.si].rir = el.value; saveW(w, true); },
  setok: async el => {
    const w = wk(); const e = w.data.exercises[+el.dataset.ei]; const s = e.sets[+el.dataset.si];
    if (!s.done) {
      try { U.num(s.w, 'Weight', -200, 1000); U.num(s.r, 'Reps', 1, 100); } catch (err) { U.toast('Enter weight and reps first', 'err'); return; }
      s.done = true; s.w = +s.w; s.r = +s.r;
      startRest(e.target.rest || 90, (EX[e.ex] || {}).name);
      // carry weight to next set if empty
      const nx = e.sets[+el.dataset.si + 1]; if (nx && (nx.w === '' || nx.w == null)) nx.w = s.w;
    } else s.done = false;
    await saveW(w, true); render();
  },
  addSet: async el => { const w = wk(); const e = w.data.exercises[+el.dataset.ei]; const l = e.sets[e.sets.length - 1]; e.sets.push({ w: l ? l.w : '', r: '', rir: '', done: false }); await saveW(w, true); render(); },
  rmSet: async el => { const w = wk(); const e = w.data.exercises[+el.dataset.ei]; e.sets.pop(); await saveW(w, true); render(); },
  rmEx: async el => { const w = wk(); if (!(await U.confirmBox('Remove exercise', 'Remove ' + EX[w.data.exercises[+el.dataset.ei].ex].name + ' from this workout?', 'Remove', true))) return; w.data.exercises.splice(+el.dataset.ei, 1); await saveW(w, true); render(); },
  swapEx: el => {
    const w = wk(), ei = +el.dataset.ei, cur = EX[w.data.exercises[ei].ex];
    const alts = cur.alts.map(id => EX[id]).filter(Boolean);
    const same = Object.values(EX).filter(x => x.id !== cur.id && !cur.alts.includes(x.id) && x.cats.some(c => cur.cats.includes(c)) && !x.cats.includes('cardio'));
    const sh = U.modal('Swap ' + cur.name, '<div class="small dim">Approved alternatives first — same pattern, joint-friendly.</div><div class="list">' + alts.map(x => row(x, true)).join('') + '</div><details><summary class="small muted" style="cursor:pointer">Other ' + esc(cur.cats[0]) + ' exercises</summary><div class="list">' + same.map(x => row(x)).join('') + '</div></details>');
    function row(x, rec) { return '<div class="row tap" data-id="' + x.id + '"><div class="grow"><div class="ttl">' + esc(x.name) + (rec ? ' <span class="chip lime">Approved swap</span>' : '') + '</div><div class="small dim">' + esc(x.muscle) + ' · ' + esc(x.equip) + '</div></div><span class="lime">⇄</span></div>'; }
    sh.querySelectorAll('[data-id]').forEach(r => r.onclick = async () => { const e = w.data.exercises[ei]; e.ex = r.dataset.id; e.sets = newSetsFor(r.dataset.id, e.sets.length, w.date); e.swappedFrom = cur.id; await saveW(w, true); U.close(); render(); U.toast('Swapped to ' + EX[r.dataset.id].name); });
  },
  addEx: () => {
    const w = wk(); if (!w) return;
    const sh = U.modal('Add exercise', '<div class="searchbox">' + U.I.search + '<input class="inp" id="axs" placeholder="Search exercises" autofocus></div><div class="list" id="axl" style="max-height:55vh;overflow:auto"></div>');
    const show = q => { q = (q || '').toLowerCase(); sh.querySelector('#axl').innerHTML = Object.values(EX).filter(x => !x.cats.includes('cardio') && (x.name.toLowerCase().includes(q) || x.muscle.toLowerCase().includes(q))).map(x => '<div class="row tap" data-id="' + x.id + '"><div class="grow"><div class="ttl">' + esc(x.name) + '</div><div class="small dim">' + esc(x.cats.join(' · ')) + ' · ' + esc(x.muscle) + '</div></div><span class="lime">＋</span></div>').join('');
      sh.querySelectorAll('#axl [data-id]').forEach(r => r.onclick = async () => { const id = r.dataset.id, comp = EX[id].compound; w.data.exercises.push({ ex: id, target: { sets: 3, reps: comp ? '8-12' : '10-15', rir: C.planFor(w.date).phase.rir, rest: comp ? 120 : 75 }, sets: newSetsFor(id, 3, w.date) }); await saveW(w, true); U.close(); render(); }); };
    sh.querySelector('#axs').addEventListener('input', e => show(e.target.value)); show('');
  },
  wkscale: async el => { const w = wk(); w.data[el.dataset.k] = +el.dataset.n; await saveW(w, true); render(); },
  wkfield: el => { const w = wk(); w.data[el.dataset.k] = el.value; clearTimeout(A._wt); A._wt = setTimeout(() => saveW(w, true), 400); },
  wkfinish: async () => {
    const w = wk(); const d = w.data;
    const doneSets = d.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
    if (!doneSets) { U.toast('Complete at least one set before finishing', 'err'); return; }
    const open = d.exercises.reduce((a, e) => a + e.sets.filter(s => !s.done).length, 0);
    if (open && !(await U.confirmBox('Finish workout', open + ' set(s) not ticked. They will be saved as not completed. Finish anyway?', 'Finish'))) return;
    let prs = [];
    for (const e of d.exercises) {
      e.sets.forEach(s => delete s.pr);
      const prev = C.bestBefore(e.ex, w.date, w.id); const best = C.sessionBest(e);
      if (prev > 0 && best > prev + 0.01) { const top = e.sets.filter(s => s.done).reduce((m, s) => C.e1rm(+s.w, +s.r) > C.e1rm(+m.w, +m.r) ? s : m); top.pr = true; prs.push(EX[e.ex].name); }
    }
    d.done = true; d.end = Date.now(); d.duration = Math.max(1, Math.round((d.end - d.start) / 60000));
    if (d.duration > 240) d.duration = 90;
    await saveW(w); A.rest = { end: 0, total: 0 };
    if (typeof Motion !== 'undefined') Motion.workoutDone({ name: d.name, prs: prs.length, detail: d.duration + ' min · ' + U.n0(C.volume(w)) + ' kg volume · ' + doneSets + ' sets' + (prs.length ? ' · 🏆 PR: ' + prs.join(', ') : '') });
  },
  wkreopen: async () => { const w = wk(); w.data.done = false; await saveW(w); },
  wkdelete: async () => { const w = wk(); if (await U.confirmBox('Delete workout', 'Delete this entire workout log? This cannot be undone.', 'Delete', true)) { await Store.remove(w.id); A.workoutId = null; U.toast('Workout deleted'); } },
  wkFromWatch: async el => {
    const hw = HK.norm(Store.get(el.dataset.id)); const type = C.planFor(A.date).rt || 'custom';
    const tpl = type === 'custom' ? [] : C.templateFor(type, A.date);
    await Store.put({ kind: 'workout', date: A.date, data: { type, name: SESSION_NAMES[type], start: hw.start && hw.start.ms ? hw.start.ms : Date.now(), done: false, watchId: hw.id, exercises: tpl.map(t => ({ ex: t.ex, target: { sets: t.sets, reps: t.reps, rir: t.rir, rest: t.rest, note: t.note }, sets: newSetsFor(t.ex, t.sets, A.date) })) } }, { silent: true });
    render(); U.toast('Log created — tick the sets you did, then Finish');
  },
  showStart: () => { A.showStart = true; render(); },
  wkback: () => { A.workoutId = null; A.date = C.today(); render(); },
  openwk: el => { A.workoutId = el.dataset.id; A.tab.train = 'today'; render(); window.scrollTo(0, 0); },
  restGo: el => startRest(+el.dataset.sec, 'Rest'),
  restAdj: el => { A.rest.end += +el.dataset.s * 1000; A.rest.total += +el.dataset.s * 1000; renderTimer(); },
  restStop: () => { A.rest = { end: 0, total: 0 }; renderTimer(); },
  progEx: el => { A.progEx = el.value; render(); }
});
function trainHistory() {
  const ws = C.workouts().slice().reverse();
  return '<div class="card"><div class="list">' + (ws.map(w => `<div class="row tap" data-act="openwk" data-id="${w.id}"><div class="grow"><div class="ttl">${esc(w.data.name)} ${w.data.done ? '' : '<span class="chip amber">unfinished</span>'}</div><div class="small dim num">${C.fmt(w.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${w.data.duration || '–'} min · ${U.n0(C.volume(w))} kg · ${w.data.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0)} sets${w.data.exercises.some(e => e.sets.some(s => s.pr)) ? ' · <span class="amber">PR</span>' : ''}</div></div><span class="dim">›</span></div>`).join('') || '<div class="empty"><b>No workouts yet</b>Your first session will appear here.</div>') + '</div></div>';
}
function trainProgress() {
  const ids = [...new Set(C.workouts().flatMap(w => w.data.exercises.filter(e => e.sets.some(s => s.done)).map(e => e.ex)))];
  if (!ids.length) return '<div class="card empty"><b>No strength data yet</b>Complete a workout to see estimated 1RM trends and PRs.</div>';
  const sel = ids.includes(A.progEx) ? A.progEx : ids[0];
  const h = C.exHistory(sel);
  const best = h.reduce((m, x) => Math.max(m, x.best), 0), first = h[0] ? h[0].best : 0;
  const bests = ids.map(id => { const hh = C.exHistory(id); return { id, best: Math.max(...hh.map(x => x.best)), first: hh[0].best, n: hh.length }; }).sort((a, b) => b.best - a.best);
  return `<div class="card"><div class="field"><label>Exercise</label><select class="inp" data-chg="progEx">${ids.map(id => '<option value="' + id + '" ' + (id === sel ? 'selected' : '') + '>' + esc(EX[id].name) + '</option>').join('')}</select></div>
    <div class="grid g3" style="margin-top:12px;gap:8px">${A.mini('Best e1RM', U.n0(best) + ' kg')}${A.mini('Change', first ? '+' + Math.round((best - first) / first * 100) + '%' : '—')}${A.mini('Sessions', h.length)}</div>
    <div style="margin-top:12px">${U.lineChart([{ pts: h.map(x => ({ x: x.date, y: x.best })), color: 'var(--lime)', dots: true, area: true }], { minPad: 2 })}</div>
    <div class="small dim">Estimated 1RM (Epley: weight × (1 + reps/30)) normalises different rep ranges into one strength trend. Flat or rising in a deficit = muscle kept.</div></div>
    <div class="card" style="margin-top:14px"><div class="card-h"><h3>Session history</h3></div><div class="tblwrap"><table class="tbl num"><tr><th>Date</th><th>Sets</th><th>Volume</th><th>e1RM</th></tr>${h.slice().reverse().map(x => `<tr><td>${C.fmt(x.date)}</td><td>${x.sets.map(s => s.w + '×' + s.r + (s.pr ? '★' : '')).join(', ')}</td><td>${U.n0(x.vol)}</td><td>${U.n0(x.best)}</td></tr>`).join('')}</table></div></div>
    <div class="card" style="margin-top:14px"><div class="card-h"><h3>Personal bests</h3></div><div class="tblwrap"><table class="tbl num"><tr><th>Exercise</th><th>Best e1RM</th><th>Since first</th><th>Sessions</th></tr>${bests.map(b => `<tr><td>${esc(EX[b.id].name)}</td><td><b>${U.n0(b.best)}</b></td><td class="${b.best > b.first ? 'lime' : ''}">${b.first ? '+' + Math.round((b.best - b.first) / b.first * 100) + '%' : '—'}</td><td>${b.n}</td></tr>`).join('')}</table></div></div>`;
}
function trainPlan() {
  const s = C.S(), day = C.dayNum(A.date, s);
  return `<div class="card"><div class="card-h"><h3>300-day roadmap</h3></div><div class="list">${C.phases(s).map(p => `<div class="row"><div class="grow"><div class="ttl">${esc(p.name)} ${day >= p.from && day <= p.to ? '<span class="chip lime">Current</span>' : ''}</div><div class="small dim">Days ${p.from}–${p.to} · ${C.fmt(C.addDays(s.start, p.from - 1))} → ${C.fmt(C.addDays(s.start, p.to - 1))} · ${esc(p.rir)} RIR</div><div class="small muted" style="margin-top:3px">${esc(p.focus)}</div></div></div>`).join('')}</div>
    <div class="small dim" style="margin-top:8px">Planned deloads: weeks ${DELOAD_WEEKS.join(' & ')} (plus week 30 light). A deload is also triggered early by 7+ red recovery days or a >10% strength drop.</div></div>
    <div class="card" style="margin-top:14px"><div class="card-h"><h3>Weekly schedule</h3></div><div class="list">${[6, 0, 1, 2, 3, 4, 5].map(d => `<div class="row"><div style="width:92px;font-weight:700">${DAY_NAMES[d]}</div><div class="grow small muted">${esc(SCHEDULE[d].label)}</div></div>`).join('')}</div></div>
    <div class="card" style="margin-top:14px"><div class="card-h"><h3>Progression rules</h3></div><ul class="tight muted">
      <li><b>Double progression:</b> keep the load until every set hits the top of the rep range at target RIR, then add the smallest increment (upper ~1–2.5 kg, lower ~5–10 kg).</li>
      <li>Miss the bottom of the range two sessions running → reduce load 5–10%.</li>
      <li>RIR = reps in reserve. 3 RIR = you could do 3 more. True failure only on stable machine/isolation final sets, never on compounds.</li>
      <li>Keep breathing through reps — avoid long breath-holds while your blood pressure is being assessed.</li>
      <li>Sharp, catching or worsening joint pain → stop that movement and use a swap. Burning muscle effort is fine.</li>
      <li>Treadmill after lifting. Warm-up: 5 min easy walk, then 2–3 ramp-up sets (~40% × 8, 60% × 5, 75% × 3) on the first compound.</li></ul></div>`;
}

/* ================= TIMERS ================= */
function startRest(sec, label) { A.rest = { end: Date.now() + sec * 1000, total: sec * 1000, label: label || 'Rest', beeped: false }; renderTimer(); }
let audioCtx = null;
function beep() { try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); const o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination); g.gain.setValueAtTime(0.25, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6); o.start(); o.stop(audioCtx.currentTime + 0.6); } catch (e) {} if (navigator.vibrate) navigator.vibrate([200, 100, 200]); }
function renderTimer() {
  const box = $('#timer'); const w = C.workoutOn(C.today()).find(x => !x.data.done);
  const restOn = A.rest.end > 0;
  if (!w && !restOn) { box.innerHTML = ''; return; }
  const left = A.rest.end - Date.now();
  const wasEmpty = !box.firstElementChild, wasRest = box.firstElementChild && !box.firstElementChild.classList.contains('nrest') && /rest|over/.test(box.firstElementChild.className);
  box.innerHTML = `<div class="timerbar ${restOn ? (left < 0 ? 'over' : 'rest') : 'nrest'} ${wasEmpty ? 'in' : ''} ${restOn && !wasRest ? 'swap' : ''}">
    <div><div class="tiny dim" style="font-weight:700;letter-spacing:.06em">${restOn ? (left < 0 ? 'REST OVER' : 'REST') : 'WORKOUT'}</div><div class="tt" id="tt">${restOn ? fmtDur(Math.abs(left)) : fmtDur(Date.now() - w.data.start)}</div></div>
    <div style="flex:1">${restOn ? U.bar(1 - Math.max(0, left) / A.rest.total) : '<div class="small muted">' + esc(w.data.name) + ' · tap ✓ after each set to start rest</div>'}</div>
    ${restOn ? '<button class="btn sm" data-act="restAdj" data-s="-15">−15</button><button class="btn sm" data-act="restAdj" data-s="30">+30</button><button class="btn sm pri" data-act="restStop">Skip</button>' : (A.view !== 'train' ? '<button class="btn sm pri" data-act="go" data-v="train">Open</button>' : '')}</div>`;
}
setInterval(() => {
  const tt = $('#tt'); const el = $('#wkel');
  const w = C.workoutOn(C.today()).find(x => !x.data.done);
  if (el) { const cw = currentWorkout(); if (cw && !cw.data.done) el.textContent = fmtDur(Date.now() - cw.data.start); }
  if (!tt) { if (w || A.rest.end) renderTimer(); return; }
  if (A.rest.end) {
    const left = A.rest.end - Date.now();
    if (left <= 0 && !A.rest.beeped) { A.rest.beeped = true; beep(); renderTimer(); }
    if (left < -120000) { A.rest = { end: 0, total: 0 }; renderTimer(); return; }
    tt.textContent = fmtDur(Math.abs(left)); const b = $('.timerbar .bar i'); if (b) b.style.width = Math.min(100, (1 - Math.max(0, left) / A.rest.total) * 100) + '%';
  } else if (w) tt.textContent = fmtDur(Date.now() - w.data.start);
}, 1000);

/* ================= LIBRARY ================= */
A.views.library = () => {
  const cat = A.libCat || 'all', q = (A.libQ || '').toLowerCase(), fav = new Set(C.S().favorites || []);
  const cats = [['all', 'All'], ['fav', '★ Favourites'], ['push', 'Push'], ['pull', 'Pull'], ['legs', 'Legs'], ['upper', 'Upper'], ['lower', 'Lower'], ['core', 'Core'], ['cardio', 'Cardio']];
  const list = Object.values(EX).filter(x => (cat === 'all' || (cat === 'fav' ? fav.has(x.id) : x.cats.includes(cat))) && (!q || (x.name + ' ' + x.muscle + ' ' + x.equip).toLowerCase().includes(q)));
  return `<div class="section" style="margin-top:0"><h2>Exercise library</h2><span class="small dim">${Object.keys(EX).length} exercises</span></div>
    <div class="searchbox" style="margin-bottom:10px">${U.I.search}<input class="inp" data-inp="libq" placeholder="Search by name, muscle or equipment" value="${esc(A.libQ || '')}"></div>
    <div class="chips" style="margin-bottom:14px">${cats.map(c => `<span class="chip sel ${cat === c[0] ? 'on' : ''}" data-act="libcat" data-c="${c[0]}">${c[1]}</span>`).join('')}</div>
    <div class="grid g2 stack" id="libgrid">${list.map(x => `<div class="card" style="padding:14px"><div style="display:flex;justify-content:space-between;gap:8px"><div data-act="exInfo" data-ex="${x.id}" style="cursor:pointer;min-width:0;flex:1"><div style="font-weight:700">${esc(x.name)}</div><div class="small dim">${esc(x.muscle)}</div><div class="chips" style="margin-top:8px">${x.cats.map(c => '<span class="chip">' + c + '</span>').join('')}${x.compound ? '<span class="chip lime">compound</span>' : ''}</div></div><button class="star ${fav.has(x.id) ? 'on' : ''}" data-act="fav" data-ex="${x.id}" aria-label="Favourite">${fav.has(x.id) ? '★' : '☆'}</button></div></div>`).join('') || '<div class="empty"><b>No match</b></div>'}</div>`;
};
Object.assign(A.acts, {
  libq: el => { A.libQ = el.value; clearTimeout(A._lq); A._lq = setTimeout(() => { const pos = el.selectionStart; render(); const i = $('[data-inp="libq"]'); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }, 250); },
  libcat: el => { A.libCat = el.dataset.c; render(); },
  fav: async el => { const s = C.S(); const f = new Set(s.favorites || []); f.has(el.dataset.ex) ? f.delete(el.dataset.ex) : f.add(el.dataset.ex); await C.saveS({ favorites: [...f] }); },
  exInfo: el => {
    const x = EX[el.dataset.ex]; if (!x) return;
    const inProg = Object.entries(TEMPLATES).flatMap(([k, ts]) => ts.filter(t => t.ex === x.id).map(t => SESSION_NAMES[k] + ': ' + t.sets + ' × ' + t.reps + ', rest ' + Math.round(t.rest / 60 * 10) / 10 + ' min'));
    const h = C.exHistory(x.id); const best = h.reduce((m, y) => Math.max(m, y.best), 0);
    const sh = U.modal(x.name, `<div class="chips">${x.cats.map(c => '<span class="chip">' + c + '</span>').join('')}</div>
      <dl class="kv"><dt>Target</dt><dd>${esc(x.muscle)}</dd><dt>Equipment</dt><dd>${esc(x.equip)}</dd><dt>Programme</dt><dd>${inProg.length ? inProg.map(esc).join('<br>') : 'Not in the base programme (swap/optional)'}</dd><dt>Progression</dt><dd>Double progression; +${x.inc} kg when all sets hit top of range</dd>${best ? '<dt>Your best</dt><dd>e1RM ' + U.n0(best) + ' kg (' + h.length + ' sessions)</dd>' : ''}</dl>
      <div><h3 style="margin-bottom:6px">Technique</h3><ol class="tight muted" style="padding-left:18px">${x.steps.map(s => '<li>' + esc(s) + '</li>').join('')}</ol></div>
      <div><h3 style="margin-bottom:6px">Common mistakes</h3><ul class="tight muted">${x.mistakes.map(s => '<li>' + esc(s) + '</li>').join('')}</ul></div>
      ${x.alts.length ? '<div><h3 style="margin-bottom:6px">Alternatives</h3><div class="chips">' + x.alts.filter(a => EX[a]).map(a => '<span class="chip sel" data-alt="' + a + '">' + esc(EX[a].name) + '</span>').join('') + '</div></div>' : ''}
      <a class="btn block" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.name + ' proper form technique')}">Find a demo video (YouTube search) ↗</a>
      <div class="tiny dim">Demo link opens a search, not a specific video — pick a reputable coach channel and match the steps above.</div>`);
    sh.querySelectorAll('[data-alt]').forEach(c => c.onclick = () => A.acts.exInfo({ dataset: { ex: c.dataset.alt } }));
  }
});

/* ================= CARDIO ================= */
const CARDIO_FIELDS = {
  treadmill: { title: 'Treadmill', fields: [['min', 'Duration (min)', 1, 300, true], ['speed', 'Speed (console level)', 0, 25], ['incline', 'Incline (%)', 0, 20], ['dist', 'Distance (km)', 0, 50], ['kcal', 'Calories (console estimate)', 0, 3000], ['hr', 'Avg heart rate (bpm)', 40, 220], ['rpe', 'Effort RPE (1–10)', 1, 10], ['joints', 'Joint comfort (1 pain – 5 great)', 1, 5]] },
  swim: { title: 'Swim', fields: [['min', 'Duration (min)', 1, 240, true], ['dist', 'Distance (m)', 0, 10000], ['rpe', 'Intensity RPE (1–10)', 1, 10]], extra: true },
  facility: { title: 'Recovery facilities', fields: [['hot', 'Hot jacuzzi (min)', 0, 60], ['cold', 'Cold jacuzzi (min)', 0, 30], ['steam', 'Steam room (min)', 0, 60], ['sauna', 'Sauna (min)', 0, 60]] }
};
A.views.cardio = () => {
  const t = tabOf('cardio', 'treadmill');
  return '<div class="section" style="margin-top:0"><h2>Cardio, swim & recovery</h2><span class="small dim">' + esc(C.fmtLong(A.date)) + '</span></div>' + tabs('cardio', [['treadmill', 'Treadmill'], ['swim', 'Swimming'], ['facility', 'Jacuzzi · steam · sauna'], ['steps', 'Steps']], 'treadmill') + (t === 'steps' ? stepsView() : cardioView(t));
};
function cardioWeek(k) {
  const s = C.S(), ws = C.weekStart(A.date); let plan = 0, done = 0;
  for (const d of C.range(ws, C.addDays(ws, 6))) { const p = C.planFor(d, s); const sched = k === 'treadmill' ? p.tm : p.swim; if (sched) { plan++; if (k === 'treadmill' ? C.tmAny(d) : C.swimAny(d)) done++; } }
  return { plan, done };
}
function cardioView(k) {
  const cf = CARDIO_FIELDS[k], today = k === 'facility' ? (Store.get('facility:' + A.date) ? [Store.get('facility:' + A.date)] : []) : Store.byDate(k, A.date);
  const all = Store.list(k).slice().reverse();
  const wkc = k !== 'facility' ? cardioWeek(k) : null;
  let extra = '';
  if (k === 'treadmill') {
    const recent = Store.list('treadmill', r => r.date >= C.addDays(C.today(), -13));
    const ok = recent.length >= 6 && recent.every(r => (+r.data.rpe || 5) <= 4 && (+r.data.joints || 5) >= 4);
    const maxInc = Math.max(0, ...recent.map(r => +r.data.incline || 0));
    extra = '<div class="note ' + (ok ? '' : 'info') + '" style="margin-top:12px">' + (ok ? 'Two easy weeks (RPE ≤ 4, joints happy). Next step: add +1% incline (to ' + Math.min(6, maxInc + 1) + '%) — keep speed and time the same. Incline before speed; cap 6%.' : 'Progression rule: only when 2 weeks of sessions feel easy (RPE ≤ 4) with joint comfort 4–5. Then +1% incline first, then 40 min, speed last. Never chase calories here.') + '</div>';
  }
  if (k === 'facility') extra = '<div class="note warn" style="margin-top:12px">Sauna and steam do <b>not</b> burn meaningful fat — weight lost there is water and returns when you drink. Limit 10–15 min per round, drink ~500 ml after. <b>Skip the cold jacuzzi until a doctor has assessed your blood pressure</b> (cold immersion spikes BP). Leave immediately if dizzy or light-headed.</div>';
  const chartPts = all.slice(0, 30).reverse();
  return `<div class="grid lg-2"><div class="card"><div class="card-h"><h3>${esc(cf.title)} · ${esc(dateLbl())}</h3><button class="btn sm pri" data-act="cardioForm" data-k="${k}">${k === 'facility' && today.length ? 'Edit' : '+ Log'}</button></div>
    ${k !== 'facility' && typeof HK !== 'undefined' ? HK.workoutsOn(A.date, k === 'swim' ? 'swim' : ['walk', 'run']).map(w => '<div class="note info" style="margin-bottom:8px">' + A.hkSrc('watch') + ' <b>' + esc(w.name) + '</b> ' + esc(w.start ? w.start.time : '') + ' · ' + U.n0(w.durMin) + ' min' + (w.kcal != null ? ' · ' + U.n0(w.kcal) + ' kcal' : '') + (w.avgHR ? ' · avg ' + U.n0(w.avgHR) + ' bpm' : '') + (w.distKm ? ' · ' + (k === 'swim' ? U.n0(w.distKm * 1000) + ' m' : w.distKm.toFixed(2) + ' km') : '') + '<div class="tiny dim">Counts as done. Add a manual entry only if you want speed/incline/notes too.</div></div>').join('') : ''}
    <div class="list">${today.map(r => cardioRow(k, r)).join('') || '<div class="empty"><b>Nothing logged ' + esc(dateLbl()) + '</b>' + (k === 'facility' ? 'Log minutes in each facility separately from swimming.' : 'Tap “+ Log”.') + '</div>'}</div>${extra}</div>
    <div class="grid" style="align-content:start">${wkc ? `<div class="card"><div class="card-h"><h3>This week</h3></div><div class="barrow"><span class="lbl">Sessions</span>${U.bar(wkc.plan ? wkc.done / wkc.plan : 0, 'teal')}<span class="small num">${wkc.done}/${wkc.plan}</span></div><div class="small dim">Scheduled ${k === 'swim' ? 'Sun · Tue · Thu' : 'every day except Friday'}.</div></div>` : ''}
    <div class="card"><div class="card-h"><h3>${k === 'facility' ? 'Minutes per visit' : k === 'swim' ? 'Swim distance (m)' : 'Treadmill minutes'}</h3></div>${k === 'facility' ? U.barChart(chartPts.map(r => ({ label: C.fmt(r.date, { day: 'numeric' }), v: (+r.data.hot || 0) + (+r.data.cold || 0) + (+r.data.steam || 0) + (+r.data.sauna || 0), color: 'var(--violet)' })), { h: 150 }) : U.barChart(chartPts.map(r => ({ label: C.fmt(r.date, { day: 'numeric' }), v: k === 'swim' ? +r.data.dist || 0 : +r.data.min || 0, color: 'var(--teal)' })), { h: 150, empty: 'History appears after a few sessions.' })}</div></div></div>
    <div class="card" style="margin-top:14px"><div class="card-h"><h3>History</h3></div><div class="list">${all.slice(0, 40).map(r => cardioRow(k, r, true)).join('') || '<div class="empty">No entries yet</div>'}</div></div>`;
}
function cardioRow(k, r, withDate) {
  const d = r.data; let main, sub;
  if (k === 'treadmill') { main = (d.min || 0) + ' min · speed ' + (d.speed || '–') + ' · incline ' + (d.incline || 0) + '%'; sub = [d.dist ? d.dist + ' km' : '', d.kcal ? d.kcal + ' kcal (console)' : '', d.hr ? d.hr + ' bpm' : '', d.rpe ? 'RPE ' + d.rpe : '', d.joints ? 'joints ' + d.joints + '/5' : ''].filter(Boolean).join(' · '); }
  else if (k === 'swim') { main = (d.min || 0) + ' min' + (d.dist ? ' · ' + d.dist + ' m' : '') + ' · ' + (d.style || 'Mixed'); sub = [d.intensity, d.rpe ? 'RPE ' + d.rpe : '', d.notes].filter(Boolean).join(' · '); }
  else { main = ['hot', 'cold', 'steam', 'sauna'].filter(x => +d[x]).map(x => ({ hot: 'Hot jacuzzi', cold: 'Cold jacuzzi', steam: 'Steam', sauna: 'Sauna' })[x] + ' ' + d[x] + 'm').join(' · ') || 'No minutes'; sub = d.notes || ''; }
  return `<div class="row tap" data-act="cardioForm" data-k="${k}" data-id="${r.id}"><div class="grow"><div class="ttl">${withDate ? '<span class="dim">' + C.fmt(r.date, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · </span>' : ''}${esc(main)}</div><div class="small dim">${esc(sub)}</div></div><span class="dim">›</span></div>`;
}
Object.assign(A.acts, {
  cardioForm: el => {
    const k = el.dataset.k, cf = CARDIO_FIELDS[k];
    const rec = el.dataset.id ? Store.get(el.dataset.id) : (k === 'facility' ? Store.get('facility:' + A.date) : null);
    const d = rec ? rec.data : (k === 'treadmill' ? lastTm() : {});
    const date = rec ? rec.date : A.date;
    const sh = U.modal(cf.title + ' · ' + (date === C.today() ? 'today' : C.fmt(date)), `<div class="frow">${cf.fields.map(f => `<div class="field"><label>${f[1]}</label><input class="inp num" name="${f[0]}" inputmode="decimal" value="${d[f[0]] != null ? d[f[0]] : ''}"></div>`).join('')}</div>
      ${k === 'swim' ? `<div class="frow"><div class="field"><label>Style</label><select class="inp" name="style">${['Freestyle', 'Breaststroke', 'Backstroke', 'Mixed', 'Drills / kickboard'].map(s => '<option ' + (d.style === s ? 'selected' : '') + '>' + s + '</option>').join('')}</select></div><div class="field"><label>Intensity</label><select class="inp" name="intensity">${['Easy', 'Moderate', 'Hard'].map(s => '<option ' + (d.intensity === s ? 'selected' : '') + '>' + s + '</option>').join('')}</select></div></div>` : ''}
      ${k !== 'treadmill' ? `<div class="field"><label>Notes</label><input class="inp" name="notes" value="${esc(d.notes || '')}"></div>` : ''}
      ${k === 'treadmill' && !rec ? '<div class="small dim">Pre-filled from your last session — adjust what changed.</div>' : ''}
      <div class="btns">${rec ? '<button class="btn danger" id="cdel">Delete</button>' : ''}<button class="btn pri" id="csave" style="flex:1">Save</button></div>`);
    sh.querySelector('#csave').onclick = async () => {
      try {
        const v = U.formVals(sh), data = {};
        for (const f of cf.fields) { const n = U.num(v[f[0]], f[1], f[2], f[3], { optional: !f[4] }); if (n != null) data[f[0]] = n; }
        ['style', 'intensity', 'notes'].forEach(x => { if (v[x] != null) data[x] = v[x]; });
        if (k === 'facility' && !['hot', 'cold', 'steam', 'sauna'].some(x => data[x] > 0)) throw new Error('Enter minutes for at least one facility.');
        await Store.put({ id: k === 'facility' ? 'facility:' + date : (rec ? rec.id : undefined), kind: k, date, data });
        U.close(); U.toast(cf.title + ' saved');
      } catch (e) { U.toast(e.message, 'err'); }
    };
    const del = sh.querySelector('#cdel'); if (del) del.onclick = async () => { if (await U.confirmBox('Delete entry', 'Delete this ' + cf.title.toLowerCase() + ' entry?', 'Delete', true)) { await Store.remove(rec.id); U.toast('Deleted'); } };
  }
});
function lastTm() { const l = Store.list('treadmill'); const x = l[l.length - 1]; return x ? { min: x.data.min, speed: x.data.speed, incline: x.data.incline } : { min: 30, speed: '', incline: '' }; }
function stepsView() {
  const s = C.S(), td = C.today(), days = C.range(C.addDays(td, -13), td);
  const st = C.stepsOn(A.date);
  return `<div class="grid g2 stack"><div class="card"><div class="card-h"><h3>Steps · ${esc(dateLbl())}</h3><button class="btn sm pri" data-act="stepsForm">${st ? 'Edit' : '+ Log'}</button></div>
    <div class="kpi"><div class="v num">${st ? st.toLocaleString() : '—'}<small>steps</small></div><div class="d dim">Current target ${s.steps.toLocaleString()} → building to ${s.stepsGoal.toLocaleString()}</div></div>${U.bar(st / s.steps)}</div>
    <div class="card"><div class="card-h"><h3>Last 14 days</h3></div>${U.barChart(days.map(d => ({ label: C.fmt(d, { day: 'numeric' }), v: C.stepsOn(d), color: C.stepsOn(d) >= s.steps ? 'var(--lime)' : 'var(--s3)' })), { target: s.steps, h: 160, fmt: v => Math.round(v / 1000) + 'k', empty: 'Log daily steps from your phone.' })}</div></div>
    <div class="note info" style="margin-top:14px">Raise the daily target by ~1,000 only after a full week at the current target (Settings → Targets). Judge the weekly average, not single days.</div>`;
}

/* ================= RECOVERY & BP ================= */
A.views.recovery = () => {
  const t = tabOf('recovery', 'today');
  return '<div class="section" style="margin-top:0"><h2>Recovery & wellness</h2><span class="small dim">' + esc(C.fmtLong(A.date)) + '</span></div>' + tabs('recovery', [['today', 'Check-in & status'], ['bp', 'Blood pressure'], ['signs', 'Warning signs']], 'today') + (t === 'bp' ? bpView() : t === 'signs' ? signsView() : recoveryView());
};
function recoveryView() {
  const r = C.recovery(A.date), c = C.checkin(A.date), td = C.today(), days = C.range(C.addDays(td, -13), td);
  const cks = days.map(d => ({ d, c: C.checkin(d) }));
  return `<div class="grid lg-2"><div class="card"><div class="card-h"><h3>Recovery status</h3><button class="btn sm pri" data-act="checkinForm">${c ? 'Edit check-in' : 'Daily check-in'}</button></div>
    <div class="status"><div class="light ${r.status}" style="width:72px;height:72px;font-size:14px">${r.status === 'none' ? '—' : r.status.toUpperCase()}</div><div><div style="font-weight:700;font-size:16px">${esc(r.advice)}</div></div></div>
    <div style="margin-top:12px"><div class="small dim" style="font-weight:650;text-transform:uppercase;letter-spacing:.06em">Why this status</div><ul class="tight muted">${r.reasons.map(x => '<li>' + esc(x) + '</li>').join('') || '<li>No flags.</li>'}</ul></div>
    <div class="tiny dim" style="margin-top:10px">Rules: any red flag → red; two yellow flags, sleep < 6 h or BP in stage-2 range → yellow. This is training guidance, not a diagnosis.</div></div>
    <div class="card"><div class="card-h"><h3>Today's check-in</h3></div>${c ? `<div class="pillstat"><span class="muted">Sleep</span><b class="num">${c.sleep || '—'} h · quality ${c.quality || '—'}/5</b></div><div class="pillstat"><span class="muted">Energy</span><b>${c.energy || '—'}/5</b></div><div class="pillstat"><span class="muted">Soreness</span><b>${c.soreness || '—'}/5</b></div><div class="pillstat"><span class="muted">Stress</span><b>${c.stress || '—'}/5</b></div><div class="pillstat"><span class="muted">Resting HR</span><b class="num">${c.rhr ? c.rhr + ' bpm' : '—'}</b></div>${c.notes ? '<div class="small muted" style="margin-top:8px">' + esc(c.notes) + '</div>' : ''}` : '<div class="empty"><b>No check-in yet</b>Takes 15 seconds each morning.</div>'}</div></div>
    <div class="card" style="margin-top:14px"><div class="card-h"><h3>Sleep · last 14 days</h3></div>${U.barChart(cks.map(x => ({ label: C.fmt(x.d, { day: 'numeric' }), v: x.c ? +x.c.sleep || 0 : 0, color: x.c && x.c.sleep >= 7 ? 'var(--violet)' : 'var(--amber)' })), { target: 7, h: 150, fmt: v => v.toFixed(0) + 'h', empty: 'Log check-ins to see sleep trends.' })}
    <div class="note warn" style="margin-top:12px">Loud snoring + morning tiredness at your body weight are reasons to ask your GP about sleep-apnoea screening. Treating it (if present) improves energy, BP and fat loss.</div></div>
    <div class="card" style="margin-top:14px"><div class="card-h"><h3>Status history</h3></div><div class="chips">${days.map(d => { const st = C.recovery(d).status; return '<span class="chip ' + (st === 'green' ? 'green' : st === 'yellow' ? 'amber' : st === 'red' ? 'red' : '') + '" title="' + d + '">' + C.fmt(d, { day: 'numeric', month: 'short' }) + '</span>'; }).join('')}</div></div>`;
}
function scaleField(name, label, val, lo, hi) { return `<div class="field"><label>${label}</label><div class="scale">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-sc="${name}" data-n="${n}" class="${+val === n ? 'on' : ''}">${n}</button>`).join('')}</div><input type="hidden" name="${name}" value="${val || ''}"><div class="tiny dim" style="display:flex;justify-content:space-between"><span>${lo}</span><span>${hi}</span></div></div>`; }
function bindScales(sh) { sh.querySelectorAll('[data-sc]').forEach(b => b.onclick = () => { sh.querySelectorAll('[data-sc="' + b.dataset.sc + '"]').forEach(x => x.classList.remove('on')); b.classList.add('on'); sh.querySelector('[name="' + b.dataset.sc + '"]').value = b.dataset.n; }); }
Object.assign(A.acts, {
  checkinForm: () => {
    const c = C.checkin(A.date) || Object.assign({}, A.prefillCheckin || {}); A.prefillCheckin = null;
    if (c.sleep) c.sleep = Math.round(c.sleep * 10) / 10; if (c.rhr) c.rhr = Math.round(c.rhr);
    const sh = U.modal('Check-in · ' + dateLbl(), `<div class="frow"><div class="field"><label>Sleep (hours)</label><input class="inp num" name="sleep" inputmode="decimal" value="${c.sleep || ''}" placeholder="e.g. 6.5"></div><div class="field"><label>Resting HR (optional)</label><input class="inp num" name="rhr" inputmode="numeric" value="${c.rhr || ''}" placeholder="bpm"></div></div>
      ${scaleField('quality', 'Sleep quality', c.quality, 'awful', 'great')}${scaleField('energy', 'Energy', c.energy, 'exhausted', 'excellent')}${scaleField('soreness', 'Muscle soreness', c.soreness, 'none', 'severe / pain')}${scaleField('stress', 'Stress', c.stress, 'calm', 'very high')}
      <div class="field"><label>Notes</label><input class="inp" name="notes" value="${esc(c.notes || '')}" placeholder="anything unusual"></div>
      <button class="btn pri block" id="cks">Save check-in</button>`);
    bindScales(sh);
    sh.querySelector('#cks').onclick = async () => {
      try {
        const v = U.formVals(sh);
        const data = { sleep: U.num(v.sleep, 'Sleep', 0, 16), rhr: U.num(v.rhr, 'Resting HR', 30, 140, { optional: true }), quality: +v.quality || null, energy: +v.energy || null, soreness: +v.soreness || null, stress: +v.stress || null, notes: v.notes };
        if (!data.energy) throw new Error('Tap an energy level (1–5).');
        await Store.put({ id: 'checkin:' + A.date, kind: 'checkin', date: A.date, data }); U.close();
        const r = C.recovery(A.date); U.toast('Check-in saved · status ' + r.status.toUpperCase());
      } catch (e) { U.toast(e.message, 'err'); }
    };
  },
  bpForm: el => {
    const rec = el && el.dataset && el.dataset.id ? Store.get(el.dataset.id) : null; const d = rec ? rec.data : {};
    const now = new Date(), tm = d.time || String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const sh = U.modal('Blood pressure reading', `<div class="frow"><div class="field"><label>Systolic (top)</label><input class="inp num big" style="font-size:26px" name="sys" inputmode="numeric" value="${d.sys || ''}" autofocus></div><div class="field"><label>Diastolic (bottom)</label><input class="inp num big" style="font-size:26px" name="dia" inputmode="numeric" value="${d.dia || ''}"></div></div>
      <div class="frow"><div class="field"><label>Pulse (optional)</label><input class="inp num" name="pulse" inputmode="numeric" value="${d.pulse || ''}"></div><div class="field"><label>Time</label><input class="inp" type="time" name="time" value="${tm}"></div><div class="field"><label>Cuff</label><select class="inp" name="cuff">${['Large/XL cuff', 'Standard cuff', 'Wrist'].map(x => '<option ' + (d.cuff === x ? 'selected' : '') + '>' + x + '</option>').join('')}</select></div></div>
      <div class="field"><label>Context</label><input class="inp" name="note" value="${esc(d.note || '')}" placeholder="morning, after 5 min seated…"></div>
      <div class="btns">${rec ? '<button class="btn danger" id="bdel">Delete</button>' : ''}<button class="btn pri" id="bsave" style="flex:1">Save reading</button></div>`);
    sh.querySelector('#bsave').onclick = async () => {
      try {
        const v = U.formVals(sh);
        const data = { sys: U.num(v.sys, 'Systolic', 70, 260), dia: U.num(v.dia, 'Diastolic', 40, 160), pulse: U.num(v.pulse, 'Pulse', 30, 200, { optional: true }), time: v.time, cuff: v.cuff, note: v.note };
        if (data.dia >= data.sys) throw new Error('Diastolic must be lower than systolic.');
        await Store.put({ id: rec ? rec.id : undefined, kind: 'bp', date: rec ? rec.date : A.date, data }); U.close();
        const cat = C.bpCategory(data.sys, data.dia);
        U.toast('Saved · ' + data.sys + '/' + data.dia + ' — ' + cat.label, cat.k === 'crisis' ? 'err' : 'ok');
      } catch (e) { U.toast(e.message, 'err'); }
    };
    const del = sh.querySelector('#bdel'); if (del) del.onclick = async () => { await Store.remove(rec.id); U.close(); U.toast('Deleted'); };
  },
  exportBp: () => { U.download('FORGE300-blood-pressure.csv', U.csv(C.bpList().map(r => ({ date: r.date, time: r.data.time, systolic: r.data.sys, diastolic: r.data.dia, pulse: r.data.pulse, cuff: r.data.cuff, note: r.data.note }))), 'text/csv'); }
});
function bpView() {
  const all = C.bpList(), td = C.today(), last7 = all.filter(r => r.date >= C.addDays(td, -6));
  const avg = last7.length ? { s: last7.reduce((a, r) => a + +r.data.sys, 0) / last7.length, d: last7.reduce((a, r) => a + +r.data.dia, 0) / last7.length } : null;
  const cat = avg ? C.bpCategory(avg.s, avg.d) : null;
  const am = last7.filter(r => (r.data.time || '12') < '12').length, pm = last7.length - am;
  return `<div class="grid lg-2"><div class="card"><div class="card-h"><h3>7-day home protocol</h3><button class="btn sm pri" data-act="bpForm">+ Reading</button></div>
    <div class="grid g3" style="gap:8px">${A.mini('Readings (7 d)', last7.length + '/14')}${A.mini('Morning', am)}${A.mini('Evening', pm)}</div>
    <div style="margin-top:12px">${U.bar(last7.length / 14, 'red')}</div>
    ${avg ? `<div class="kpi" style="margin-top:14px"><div class="l">7-day average</div><div class="v num">${Math.round(avg.s)}/${Math.round(avg.d)}<small>mmHg</small></div><div class="d"><span class="chip ${cat.cls}">${esc(cat.label)}</span></div></div>` : '<div class="empty"><b>No readings yet</b>Start the 7-day protocol: 2 readings each morning and evening.</div>'}
    <div class="btns" style="margin-top:12px"><button class="btn sm" data-act="exportBp">Export CSV for your doctor</button></div></div>
    <div class="card"><div class="card-h"><h3>How to measure</h3></div><ul class="tight muted small">
      <li><b>Use a large / XL adult cuff</b> — with 48 cm arms a standard cuff reads falsely high.</li>
      <li>No caffeine, exercise or smoking 30 min before. Empty bladder.</li><li>Sit 5 min, back supported, feet flat, arm at heart level, don't talk.</li>
      <li>Take 2 readings 1 min apart; log both. Morning (before food/caffeine) and evening, 7 days.</li>
      <li>Take the log to your GP — only a doctor can diagnose or treat blood pressure.</li></ul>
      <div class="note bad" style="margin-top:10px">≥180/120, or any reading with chest pain, severe headache, vision change, weakness or breathlessness → seek urgent medical care.</div></div></div>
    <div class="card" style="margin-top:14px"><div class="card-h"><h3>Trend</h3></div>${U.lineChart([{ pts: all.map(r => ({ x: r.date, y: +r.data.sys })), color: 'var(--red)', dots: true }, { pts: all.map(r => ({ x: r.date, y: +r.data.dia })), color: 'var(--blue)', dots: true }], { minPad: 5, empty: 'Readings will chart here.' })}<div class="legend"><span><i style="background:var(--red)"></i>Systolic</span><span><i style="background:var(--blue)"></i>Diastolic</span></div></div>
    <div class="card" style="margin-top:14px"><div class="card-h"><h3>All readings</h3></div><div class="list">${all.slice().reverse().map(r => { const c = C.bpCategory(+r.data.sys, +r.data.dia); return `<div class="row tap" data-act="bpForm" data-id="${r.id}"><div class="grow"><div class="ttl num">${r.data.sys}/${r.data.dia}${r.data.pulse ? ' · ' + r.data.pulse + ' bpm' : ''}</div><div class="small dim">${C.fmt(r.date, { weekday: 'short', day: 'numeric', month: 'short' })} ${esc(r.data.time || '')} · ${esc(r.data.cuff || '')} ${r.data.note ? '· ' + esc(r.data.note) : ''}</div></div><span class="chip ${c.cls}">${esc(c.k === 'ok' ? 'Normal' : c.k === 'el' ? 'Elevated' : c.k === 's1' ? 'Stage 1' : c.k === 's2' ? 'Stage 2' : 'Very high')}</span></div>`; }).join('') || '<div class="empty">No readings</div>'}</div></div>`;
}
function signsView() {
  return `<div class="grid g2 stack"><div class="card"><div class="card-h"><h3>Stop and seek medical help</h3></div><ul class="tight muted"><li>Chest pain, pressure or tightness</li><li>Fainting, near-fainting, severe dizziness</li><li>Unusual breathlessness out of proportion to effort</li><li>Palpitations / irregular heartbeat</li><li>Severe headache, vision change, confusion (especially with high BP)</li><li>Sudden joint swelling, instability or sharp pain</li></ul></div>
    <div class="card"><div class="card-h"><h3>Over-reaching — reduce volume</h3></div><ul class="tight muted"><li>Performance down across several lifts for 2–3 sessions</li><li>Resting HR 5–10+ bpm above your baseline for days</li><li>Soreness lasting > 72 h</li><li>Poor sleep, irritability, low motivation for a week</li><li>Frequent minor illnesses</li></ul></div>
    <div class="card"><div class="card-h"><h3>Dehydration (Jeddah + sauna + creatine)</h3></div><ul class="tight muted"><li>Dark urine, headache, cramps</li><li>Dizziness when standing</li><li>Scale drop > 1.5 kg after a sauna day = water, not fat</li><li>Fix: 500 ml after each sauna/steam round, hit 4–5 L on swim days</li></ul></div>
    <div class="card"><div class="card-h"><h3>Under-eating</h3></div><ul class="tight muted"><li>Losing > 1.5% bodyweight per week for 2+ weeks</li><li>Strength falling > 10%</li><li>Energy ≤ 2/5 for a week</li><li>Fix: add back 100–150 kcal/day (the weekly review will flag this)</li></ul></div></div>`;
}

/* ================= SUPPLEMENTS ================= */
A.views.supps = () => {
  const t = tabOf('supps', 'today');
  return '<div class="section" style="margin-top:0"><h2>Supplements</h2><span class="small dim">' + esc(C.fmtLong(A.date)) + '</span></div>' + tabs('supps', [['today', 'Today'], ['guide', 'Evidence guide'], ['setup', 'Set up']], 'today') + (t === 'guide' ? suppGuide() : t === 'setup' ? suppSetup() : suppToday());
};
function suppToday() {
  const s = C.S(), due = C.suppsDue(A.date), log = C.suppLog(A.date), td = C.today();
  const dueIds = new Set(due.map(x => x.id));
  const other = s.supps.filter(x => !dueIds.has(x.id));
  const days = C.range(C.addDays(td, -6), td);
  return `<div class="grid lg-2"><div class="card"><div class="card-h"><h3>Due ${esc(dateLbl())}</h3><span class="score-pill">${due.filter(x => log[x.id] === true).length}/${due.length}</span></div>
    ${due.map(x => suppRow(x, log[x.id])).join('') || '<div class="empty">Nothing scheduled</div>'}
    <div class="divider"></div><div class="small dim" style="margin-bottom:6px">As needed / on hold / not due today</div>${other.map(x => suppRow(x, log[x.id], true)).join('')}</div>
    <div class="card"><div class="card-h"><h3>Weekly adherence</h3></div>${s.supps.filter(x => x.schedule === 'daily' || x.schedule === 'alt').map(x => { const dd = days.filter(d => C.suppsDue(d).some(y => y.id === x.id)); const tk = dd.filter(d => C.suppLog(d)[x.id] === true).length; return '<div class="barrow" style="grid-template-columns:120px 1fr auto"><span class="lbl small">' + esc(x.name.split(' (')[0]) + '</span>' + U.bar(dd.length ? tk / dd.length : 0, 'teal') + '<span class="small num">' + tk + '/' + dd.length + '</span></div>'; }).join('')}
    <div class="note warn" style="margin-top:12px">Pre-workout is <b>on hold</b> until your blood pressure has been assessed. Caffeine from all sources today: <b>${C.caffeine(A.date)} mg</b> (cap ${s.caffeineCap}).</div></div></div>`;
}
function suppRow(x, st, optional) {
  const lbl = { daily: 'Daily', alt: 'Alternate days', asneeded: 'As needed', hold: 'On hold', training: 'Training days' }[x.schedule] || x.schedule;
  return `<div class="check ${st === true ? 'done' : ''}" style="cursor:default"><div class="box" data-act="suppTog" data-id="${x.id}" data-v="taken" style="cursor:pointer">${st === true ? U.I.check : ''}</div><div style="flex:1;min-width:0"><div class="t">${esc(x.name)} ${x.schedule === 'hold' ? '<span class="chip red">hold</span>' : ''}</div><div class="s">${esc(x.dose)} · ${esc(x.timing)} · ${lbl}</div></div>${!optional ? `<button class="btn sm ${st === 'missed' ? 'danger' : 'ghost'}" data-act="suppTog" data-id="${x.id}" data-v="missed">${st === 'missed' ? 'Missed' : 'Miss'}</button>` : ''}${x.id === 'whey' ? '<button class="btn sm" data-act="wheyLog">+ Food log</button>' : ''}</div>`;
}
function suppGuide() {
  return '<div class="note warn" style="margin-bottom:14px">General educational guidance, not medical advice. Supplements do not cause fat loss — the calorie deficit, training and sleep do. Check with your doctor or pharmacist, especially about vitamin D dosing and anything new.</div><div class="grid g2 stack">' + SUPP_GUIDE.map(g => `<div class="card"><h3 style="font-size:16px;margin-bottom:8px">${esc(g.title)}</h3><dl class="kv"><dt>Purpose</dt><dd>${esc(g.purpose)}</dd><dt>Useful?</dt><dd>${esc(g.useful)}</dd><dt>Timing</dt><dd>${esc(g.timing)}</dd><dt>Frequency</dt><dd>${esc(g.freq)}</dd><dt>Cautions</dt><dd class="muted">${esc(g.cautions)}</dd></dl></div>`).join('') + '</div>';
}
function suppSetup() {
  const s = C.S();
  return '<div class="card"><div class="list">' + s.supps.map((x, i) => `<div class="row tap" data-act="suppEdit" data-i="${i}"><div class="grow"><div class="ttl">${esc(x.name)}</div><div class="small dim">${esc(x.dose)} · ${esc(x.timing)} · ${esc(x.schedule)}${x.caffeine ? ' · ' + x.caffeine + ' mg caffeine' : ''}</div></div><span class="dim">›</span></div>`).join('') + '</div><button class="btn" style="margin-top:12px" data-act="suppEdit" data-i="-1">+ Add supplement</button></div>';
}
Object.assign(A.acts, {
  suppTog: async el => {
    const id = 'supplog:' + A.date, cur = Store.get(id), taken = Object.assign({}, cur ? cur.data.taken : {});
    const v = el.dataset.v; taken[el.dataset.id] = taken[el.dataset.id] === (v === 'taken' ? true : 'missed') ? null : (v === 'taken' ? true : 'missed');
    await Store.put({ id, kind: 'supplog', date: A.date, data: { taken } });
  },
  wheyLog: async () => {
    const f = FOOD_SEED.find(x => x[0].startsWith('Whey')); const g = 30, k = g / 100;
    await Store.put({ kind: 'food', date: A.date, data: { meal: guessMeal(), name: f[0], grams: g, per100: { kcal: f[1], p: f[2], c: f[3], f: f[4], fib: 0, caf: 0 }, servingG: 30, servingLabel: 'scoop', src: 'Label (ON Gold Standard)', est: false, kcal: Math.round(f[1] * k), p: f[2] * k, c: f[3] * k, f: f[4] * k, fib: 0, caf: 0 } });
    const cur = Store.get('supplog:' + A.date), taken = Object.assign({}, cur ? cur.data.taken : {}); taken.whey = true; await Store.put({ id: 'supplog:' + A.date, kind: 'supplog', date: A.date, data: { taken } });
    U.toast('1 scoop whey added · 24 g protein');
  },
  suppEdit: el => {
    const s = C.S(), i = +el.dataset.i, x = i >= 0 ? s.supps[i] : { id: 'sup' + Date.now(), name: '', dose: '', timing: '', schedule: 'daily', caffeine: 0 };
    const sh = U.modal(i >= 0 ? 'Edit supplement' : 'New supplement', `<div class="field"><label>Name</label><input class="inp" name="name" value="${esc(x.name)}"></div><div class="frow"><div class="field"><label>Serving / dose</label><input class="inp" name="dose" value="${esc(x.dose)}"></div><div class="field"><label>Caffeine (mg)</label><input class="inp num" name="caffeine" value="${x.caffeine || 0}"></div></div>
      <div class="field"><label>Timing</label><input class="inp" name="timing" value="${esc(x.timing)}"></div><div class="field"><label>Schedule</label><select class="inp" name="schedule">${[['daily', 'Daily'], ['alt', 'Alternate days'], ['training', 'Training days'], ['asneeded', 'As needed'], ['hold', 'On hold']].map(o => '<option value="' + o[0] + '" ' + (x.schedule === o[0] ? 'selected' : '') + '>' + o[1] + '</option>').join('')}</select></div>
      <div class="btns">${i >= 0 ? '<button class="btn danger" id="sdel">Remove</button>' : ''}<button class="btn pri" id="ssave" style="flex:1">Save</button></div>`);
    sh.querySelector('#ssave').onclick = async () => {
      try { const v = U.formVals(sh); if (!v.name) throw new Error('Name required.'); const nx = Object.assign({}, x, { name: v.name, dose: v.dose, timing: v.timing, schedule: v.schedule, caffeine: U.num(v.caffeine || 0, 'Caffeine', 0, 1000) }); const list = s.supps.slice(); if (i >= 0) list[i] = nx; else list.push(nx); await C.saveS({ supps: list }); U.close(); U.toast('Saved'); } catch (e) { U.toast(e.message, 'err'); }
    };
    const d = sh.querySelector('#sdel'); if (d) d.onclick = async () => { const list = s.supps.slice(); list.splice(i, 1); await C.saveS({ supps: list }); U.close(); U.toast('Removed (history kept)'); };
  }
});

/* ================= WEEKLY REVIEW ================= */
A.views.review = () => {
  const ws = A.reviewWs || C.weekStart(A.date), wd = C.weekData(ws), s = C.S(), notes = Store.get('review:' + ws), tdee = C.adaptiveTDEE();
  const wkNo = C.weekNum(C.dayNum(ws, s));
  const weeks = []; const first = C.weights()[0]; if (first) for (let w = C.weekStart(first.date); w <= C.weekStart(C.today()); w = C.addDays(w, 7)) weeks.push(w);
  const isFri = C.dow(C.today()) === 5;
  return `<div class="section" style="margin-top:0"><h2>Weekly review</h2><div class="datenav"><button data-act="rwprev">‹</button><span class="dlabel">${wkNo > 0 ? 'Week ' + wkNo : 'Pre-start'} · ${C.fmt(ws)}</span><button data-act="rwnext" ${ws >= C.weekStart(C.today()) ? 'disabled style="opacity:.3"' : ''}>›</button></div></div>
  ${isFri && ws === C.weekStart(C.today()) ? '<div class="note" style="margin-bottom:14px">It’s Friday — rest, reflect, plan. Complete the reflection below to close the week.</div>' : ''}
  <div class="grid g4">
    ${A.kpi('Average weight', U.n1(wd.avgW), 'kg', wd.dW != null ? U.sign(wd.dW) + ' kg (' + (wd.pctW >= 0 ? '−' : '+') + Math.abs(wd.pctW).toFixed(2) + '%)' : 'vs previous week —', wd.dW < 0 ? 'lime' : '')}
    ${A.kpi('Waist', wd.waist != null ? U.n1(wd.waist) : '—', 'cm', wd.dWaist != null ? U.sign(wd.dWaist) + ' cm vs last measure' : 'Measure this week')}
    ${A.kpi('Avg calories', U.n0(wd.avgK), 'kcal', wd.foodDays + ' days logged · target ' + s.kcal)}
    ${A.kpi('Avg protein', U.n0(wd.avgP), 'g', wd.proteinDays + '/7 days on target')}
    ${A.kpi('Workouts', wd.rtDone + '/' + wd.rtPlan, '', wd.prs ? wd.prs + ' PR' + (wd.prs > 1 ? 's' : '') : 'Strength holding')}
    ${A.kpi('Cardio', wd.cDone + '/' + wd.cPlan, '', wd.swims + ' swims')}
    ${A.kpi('Avg sleep', wd.avgSleep != null ? wd.avgSleep.toFixed(1) : '—', 'h', 'Recovery: ' + ['green', 'yellow', 'red'].map(k => wd.rec.filter(x => x === k).length + ' ' + k).join(' · '))}
    ${A.kpi('Consistency score', wd.score != null ? Math.round(wd.score * 100) : '—', '%', 'Nutrition adherence ' + (wd.adher != null ? Math.round(wd.adher * 100) + '%' : '—'), 'lime')}
  </div>
  <div class="grid lg-2" style="margin-top:14px"><div class="card"><div class="card-h"><h3>Assessment</h3></div>${C.assess(wd).map(a => '<div class="note ' + a.cls + '" style="margin-bottom:8px">' + esc(a.t) + '</div>').join('')}
    <div class="tiny dim">Rules: never change targets on one weigh-in. Flat 2 weeks with ≥80% adherence → one lever (−100–150 kcal OR +1–1.5k steps). >1.5%/wk for 2 weeks → +100–150 kcal.</div></div>
    <div class="card"><div class="card-h"><h3>Adaptive TDEE</h3></div>${tdee.ready ? `<div class="kpi"><div class="l">Estimated real TDEE (last 4 weeks)</div><div class="v num">${U.n0(tdee.tdee)}<small>kcal</small></div><div class="d dim">Avg intake ${U.n0(tdee.avgK)} kcal · trend ${tdee.ratePerWk >= 0 ? '−' : '+'}${Math.abs(tdee.ratePerWk).toFixed(2)} kg/wk</div></div><div class="small muted" style="margin-top:8px">At a ${s.deficit} kcal deficit this suggests ~<b>${U.n0(tdee.suggested)} kcal</b> on normal days (current ${s.kcal}). Only apply if the weekly assessment also calls for a change.</div><button class="btn sm" style="margin-top:10px" data-act="applyTdee" data-v="${tdee.suggested}">Apply ${U.n0(tdee.suggested)} kcal…</button>` : '<div class="small muted">' + esc(tdee.need) + '</div><div class="small dim" style="margin-top:8px">Once ready, the app back-calculates your true maintenance from logged intake vs. trend-weight change.</div>'}</div></div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Reflection ${notes ? '<span class="chip green">saved</span>' : ''}</h3></div>
    <div class="frow"><div class="field"><label>Wins this week</label><textarea class="inp" id="rv-wins">${esc(notes ? notes.data.wins : '')}</textarea></div><div class="field"><label>What got in the way</label><textarea class="inp" id="rv-obst">${esc(notes ? notes.data.obstacles : '')}</textarea></div><div class="field"><label>One focus for next week</label><textarea class="inp" id="rv-focus">${esc(notes ? notes.data.focus : '')}</textarea></div></div>
    <button class="btn pri" style="margin-top:12px" data-act="saveReview" data-ws="${ws}">Save review</button></div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Weekly average weight</h3></div>${U.lineChart([{ pts: weeks.map(w => ({ x: w, y: C.avgIn(w, C.addDays(w, 6)) })), color: 'var(--lime)', dots: true, area: true }], { h: 180, target: s.targetWeight || null, empty: 'Builds week by week.' })}</div>`;
};
Object.assign(A.acts, {
  rwprev: () => { A.reviewWs = C.addDays(A.reviewWs || C.weekStart(A.date), -7); render(); },
  rwnext: () => { const n = C.addDays(A.reviewWs || C.weekStart(A.date), 7); if (n <= C.weekStart(C.today())) { A.reviewWs = n; render(); } },
  saveReview: async el => { await Store.put({ id: 'review:' + el.dataset.ws, kind: 'review', date: el.dataset.ws, data: { wins: $('#rv-wins').value, obstacles: $('#rv-obst').value, focus: $('#rv-focus').value } }); U.toast('Weekly review saved'); },
  applyTdee: async el => { const v = +el.dataset.v, s = C.S(); if (await U.confirmBox('Update calorie target', 'Change daily target from ' + s.kcal + ' to ' + v + ' kcal (range ±100)? Carbs adjust; protein and fat stay.', 'Update')) { await C.saveS({ kcal: v, kcalMin: v - 100, kcalMax: v + 100, carbs: C.macroSplit(v, s.protein, s.fat) }); U.toast('Targets updated'); } }
});

/* ================= ACHIEVEMENTS ================= */
A.views.awards = () => {
  const st = C.stats(), bs = C.badges(), on = bs.filter(b => b.on).length, day = C.dayNum(C.today());
  const lvlPct = st.levelNext ? (st.xp - st.levelFloor) / (st.levelNext - st.levelFloor) : 1;
  return `<div class="section" style="margin-top:0"><h2>Achievements</h2><span class="small dim">${on}/${bs.length} badges</span></div>
  <div class="card hero"><div class="lvl"><div class="lv" style="width:64px;height:64px;font-size:26px">${st.level}</div><div style="flex:1"><div style="font-weight:800;font-size:20px">${esc(st.levelName)}</div><div class="small dim num">${U.n0(st.xp)} XP${st.levelNext ? ' · next level at ' + U.n0(st.levelNext) : ''}</div><div style="margin-top:8px">${U.bar(lvlPct)}</div></div></div>
    <div class="grid g4" style="margin-top:16px;gap:8px">${A.mini('Consistency streak', st.streak)}${A.mini('Best streak', st.bestStreak)}${A.mini('Workout streak', st.workoutStreak)}${A.mini('Nutrition streak', st.nutritionStreak)}${A.mini('Days logged', st.daysLogged)}${A.mini('Workouts', st.workouts)}${A.mini('Swims', st.swims)}${A.mini('PRs', st.prs)}</div></div>
  <div class="section"><h2>Milestones</h2></div>
  <div class="card"><div class="list">${MILESTONE_DAYS.map(m => `<div class="row"><div class="mstone ${day >= m ? 'on' : ''}" style="width:auto"><div class="dot">${day >= m ? '✓' : ''}</div></div><div class="grow"><div class="ttl">Day ${m}</div><div class="small dim">${C.fmtLong(C.addDays(C.S().start, m - 1))}${day < m ? ' · in ' + (m - day) + ' days' : ' · reached'}</div></div></div>`).join('')}</div></div>
  <div class="section"><h2>Badges</h2><span class="small dim">Rewarding consistency, not extremes</span></div>
  <div class="badges">${bs.map(b => `<div class="badge ${b.on ? 'on' : ''}"><div class="ic">${esc(b.icon)}</div><div class="bn">${esc(b.name)}</div><div class="bd">${esc(b.desc)}</div></div>`).join('')}</div>
  <div class="section"><h2>How XP works</h2></div>
  <div class="card small muted">Weight logged +${XP.weight} · check-in +${XP.checkin} · sleep ≥ target +${XP.sleep} · calories in range +${XP.calories} · protein +${XP.protein} · water +${XP.water} · steps +${XP.steps} · workout +${XP.workout} · treadmill +${XP.treadmill} · swim +${XP.swim} · all supplements +${XP.supps} · 90%+ checklist day +${XP.perfect}. No XP for extreme deficits or extra sessions — consistency is the only way up.</div>`;
};

/* ================= MORE ================= */
A.views.more = () => '<div class="section" style="margin-top:0"><h2>More</h2></div><div class="morelist">' + MORE.map(v => { const n = NAV.find(x => x[0] === v); return '<button data-act="go" data-v="' + v + '">' + U.I[n[2]] + '<div>' + n[1] + '<small>' + esc(MORE_SUB[v]) + '</small></div></button>'; }).join('') + '</div>';

/* ================= SETTINGS ================= */
const EXPORTS = {
  weight: () => C.weights().map(x => ({ date: x.date, weight_kg: x.kg, rolling7_kg: U.r1(C.roll7(x.date) || 0), note: (Store.get(x.id).data.note || '') })),
  measurements: () => C.measures().map(r => Object.assign({ date: r.date }, r.data, { _t: undefined })),
  food: () => Store.list('food').map(r => ({ date: r.date, meal: r.data.meal, food: r.data.name, grams: r.data.grams, kcal: r.data.kcal, protein_g: r.data.p, carbs_g: r.data.c, fat_g: r.data.f, fibre_g: r.data.fib, caffeine_mg: r.data.caf, source: r.data.src })),
  nutrition_daily: () => [...new Set(Store.list('food').map(r => r.date))].map(d => { const t = C.foodTotals(d); return { date: d, kcal: Math.round(t.kcal), protein_g: Math.round(t.p), carbs_g: Math.round(t.c), fat_g: Math.round(t.f), fibre_g: Math.round(t.fib), water_ml: C.waterMl(d) }; }),
  workouts_sets: () => C.workouts().flatMap(w => w.data.exercises.flatMap(e => e.sets.map((s, i) => ({ date: w.date, session: w.data.name, completed_session: w.data.done, exercise: (EX[e.ex] || {}).name || e.ex, set: i + 1, weight_kg: s.w, reps: s.r, rir: s.rir, set_done: s.done, pr: !!s.pr, e1rm: s.done ? U.r1(C.e1rm(+s.w, +s.r)) : '' })))),
  treadmill: () => Store.list('treadmill').map(r => Object.assign({ date: r.date }, r.data, { _t: undefined })),
  swim: () => Store.list('swim').map(r => Object.assign({ date: r.date }, r.data, { _t: undefined })),
  recovery_facilities: () => Store.list('facility').map(r => Object.assign({ date: r.date }, r.data, { _t: undefined })),
  checkins: () => Store.list('checkin').map(r => Object.assign({ date: r.date }, r.data, { _t: undefined })),
  blood_pressure: () => C.bpList().map(r => ({ date: r.date, time: r.data.time, systolic: r.data.sys, diastolic: r.data.dia, pulse: r.data.pulse, cuff: r.data.cuff, note: r.data.note })),
  supplements: () => Store.list('supplog').flatMap(r => Object.entries(r.data.taken || {}).filter(([, v]) => v != null).map(([k, v]) => ({ date: r.date, supplement: k, status: v === true ? 'taken' : 'missed' }))),
  steps: () => Store.list('steps').map(r => ({ date: r.date, steps: r.data.n })),
  daily_scores: () => { const st = C.stats(); return Object.entries(st.scores).map(([d, s]) => ({ date: d, done: s.done, total: s.total, score_pct: Math.round(s.pct * 100), xp: C.dayXP(d) })); }
};
A.views.settings = () => {
  const s = C.S(), ss = Store.syncState(), cfg = Store.cfg();
  const bmr = C.mifflin(C.weightSummary().r7 || s.startWeight, s);
  const unconf = (!s.profileConfirmed ? 'Profile not confirmed — fill in and save. ' : '') + (!s.targetsConfirmed ? 'Targets are placeholders — review and save.' : '');
  return `<div class="section" style="margin-top:0"><h2>Settings & data</h2></div>
  ${unconf ? '<div class="note warn" style="margin-bottom:14px">' + unconf + '</div>' : ''}<div class="grid lg-2">
  <div class="card"><div class="card-h"><h3>Profile & programme</h3></div>
    <div class="frow">${sf('name', 'Name', s.name, 'text')}${sf('start', 'Day 1 date', s.start, 'date')}${sf('startWeight', 'Start weight (kg)', s.startWeight)}${sf('targetWeight', 'Target weight (optional)', s.targetWeight || '')}${sf('height', 'Height (cm)', s.height)}${sf('age', 'Age', s.age)}${sf('startWaist', 'Start waist (cm)', s.startWaist)}${sf('startBelly', 'Start belly (cm)', s.startBelly)}</div>
    <div class="frow" style="margin-top:10px">${sf('ramadanStart', 'Ramadan start', s.ramadanStart, 'date')}${sf('ramadanEnd', 'Ramadan end', s.ramadanEnd, 'date')}</div>
    <div class="frow" style="margin-top:10px;align-items:end"><div class="field"><label>New Arrival phase (optional)</label><select class="inp" name="babyOn"><option value="0" ${s.babyOn ? '' : 'selected'}>Off: no New Arrival phase</option><option value="1" ${s.babyOn ? 'selected' : ''}>On: plan around a due date</option></select></div>${sf('babyDue', 'Due date (if on)', s.babyDue || '', 'date')}</div>
    <div class="tiny dim" style="margin-top:6px">When on, the plan adds a 5-week maintenance block with 3 short sessions from the due week, plus a lighter week 30. When off, the strength block runs to Day 245 and those weeks follow the normal schedule. Changing this asks for confirmation first.</div>
    <button class="btn pri" style="margin-top:12px" data-act="saveProfile">Save profile</button></div>
  <div class="card"><div class="card-h"><h3>Daily targets</h3></div>
    <div class="frow">${sf('kcal', 'Calories', s.kcal)}${sf('kcalMin', 'Range min', s.kcalMin)}${sf('kcalMax', 'Range max', s.kcalMax)}${sf('protein', 'Protein g', s.protein)}${sf('carbs', 'Carbs g', s.carbs)}${sf('fat', 'Fat g', s.fat)}${sf('fibre', 'Fibre g', s.fibre)}${sf('water', 'Water ml', s.water)}${sf('waterSwim', 'Water ml (swim days)', s.waterSwim)}${sf('steps', 'Steps target', s.steps)}${sf('sleep', 'Sleep target h', s.sleep)}${sf('caffeineCap', 'Caffeine cap mg', s.caffeineCap)}</div>
    <div class="btns" style="margin-top:12px"><button class="btn pri" data-act="saveTargets">Save targets</button><button class="btn" data-act="recalc">Recalculate from current weight…</button></div>
    <div class="small dim" style="margin-top:8px">${bmr == null ? 'Enter start weight, height and age in Profile to see BMR/TDEE.' : ''}</div><div class="small dim ${bmr == null ? 'hidden' : ''}" style="margin-top:8px">Now: BMR ≈ ${bmr} kcal (Mifflin-St Jeor) × activity ${s.activity} = TDEE ≈ ${Math.round(bmr * s.activity)} kcal; deficit ${s.deficit}. Recalculate every ~5 kg lost.</div></div>
  </div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Consistency score</h3></div>
    <div class="frow"><div class="field"><label>Calorie floor (% of normal-day target)</label><input class="inp num" name="calFloorPct" inputmode="numeric" value="${s.calFloorPct}"></div></div>
    <div class="small dim" style="margin-top:8px">A logged day counts fully for nutrition only if calories are at least ${s.calFloorPct}% of ${s.kcal.toLocaleString()} = <b>${Math.round(s.kcal * s.calFloorPct / 100).toLocaleString()} kcal</b> and within your range. Below the floor (or above the range) scores half, so eating very little can never raise your score. Unlogged days always score zero. Range 70–100%.</div>
    <button class="btn pri" style="margin-top:12px" data-act="saveFloor">Save</button> <button class="btn ghost" data-act="goTf" data-t="overview">See my score ›</button></div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Fortnightly cheat meal</h3><span class="chip ${s.cheatOn ? 'amber' : ''}">${s.cheatOn ? 'On' : 'Off'}</span></div>
    <div class="frow"><div class="field"><label>Cheat meal</label><select class="inp" name="cheatOn"><option value="1" ${s.cheatOn ? 'selected' : ''}>On — bank calories</option><option value="0" ${!s.cheatOn ? 'selected' : ''}>Off</option></select></div>${sf('cheatFirst', 'First cheat day', s.cheatFirst, 'date')}${sf('cheatEvery', 'Every (days)', s.cheatEvery)}${sf('cheatBank', 'Bank per normal day (kcal)', s.cheatBank)}${sf('cheatCap', 'Max bank (kcal)', s.cheatCap)}</div>
    <div class="small dim" style="margin-top:8px">Normal days run at ${s.kcal.toLocaleString()} kcal; base without banking = ${C.cheatBase(s).toLocaleString()}. Each logged day banks the difference (max ${2 * s.cheatBank}/day); cheat day budget = base + bank (max ${s.cheatCap.toLocaleString()}). Next: ${s.cheatOn ? C.fmtLong(C.nextCheat(C.today(), s)) : '—'}. Move the date if plans change — the bank follows.</div>
    <button class="btn pri" style="margin-top:12px" data-act="saveCheat">Save cheat meal settings</button></div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Cloud sync (phone ⇄ laptop)</h3><span class="chip ${ss.signedIn ? (ss.error ? 'red' : 'green') : ''}">${ss.signedIn ? (ss.error ? 'Error' : 'Signed in') : ss.configured ? 'Not signed in' : 'Local only'}</span></div>
    <div class="note info" style="margin-bottom:12px">Without sync, data lives only in this browser on this device (IndexedDB) — it survives closing the app, but your phone and laptop will not see each other’s entries. With Supabase, every entry is saved locally first (works offline) and synced to your private database when online.</div>
    ${!ss.configured ? `<div class="frow"><div class="field"><label>Supabase project URL</label><input class="inp" id="sb-url" placeholder="https://xxxx.supabase.co"></div><div class="field"><label>Anon / publishable key</label><input class="inp" id="sb-key" placeholder="eyJ… or sb_publishable_…"></div></div><button class="btn pri" style="margin-top:10px" data-act="sbCfg">Connect project</button><div class="small dim" style="margin-top:8px">Setup steps are in the guide (README). The anon key is safe in the app — Row Level Security restricts every row to your login.</div>` :
    !ss.signedIn ? `<div class="small muted" style="margin-bottom:8px">Project: ${esc(cfg.url)}</div><div class="frow"><div class="field"><label>Email</label><input class="inp" id="sb-email" type="email" autocomplete="username"></div><div class="field"><label>Password</label><input class="inp" id="sb-pass" type="password" autocomplete="current-password"></div></div><div class="btns" style="margin-top:10px"><button class="btn pri" data-act="sbIn">Sign in</button><button class="btn" data-act="sbUp">Create account</button><button class="btn ghost" data-act="sbReset">Change project</button></div>` :
    `<div class="pillstat"><span class="muted">Account</span><b>${esc(ss.email || '')}</b></div><div class="pillstat"><span class="muted">Last sync</span><b>${ss.lastSync ? new Date(ss.lastSync).toLocaleString() : 'never'}</b></div><div class="pillstat"><span class="muted">Pending changes</span><b>${ss.pending}</b></div>${ss.error ? '<div class="note bad" style="margin-top:8px">' + esc(ss.error) + '</div>' : ''}<div class="btns" style="margin-top:12px"><button class="btn pri" data-act="sbSync">Sync now</button><button class="btn" data-act="sbOut">Sign out</button></div>`}
  </div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Backup, restore & export</h3></div>
    <div class="btns"><button class="btn pri" data-act="backup">Download full backup (JSON)</button><button class="btn" data-act="backupPhotos">Backup incl. photos</button><label class="btn">Restore from backup…<input type="file" accept=".json,application/json" data-chg="restore" style="display:none"></label></div>
    <div class="divider"></div>
    <div class="frow"><div class="field"><label>Export to CSV (opens in Excel)</label><select class="inp" id="expsel">${Object.keys(EXPORTS).map(k => '<option value="' + k + '">' + k.replace(/_/g, ' ') + '</option>').join('')}</select></div></div>
    <div class="btns" style="margin-top:10px"><button class="btn" data-act="exportCsv">Export selected</button><button class="btn" data-act="exportAllCsv">Export all (one file each)</button></div>
    <div class="small dim" style="margin-top:8px">Backup weekly (Friday review is a good habit). Restore merges by default — newer edits win; nothing is lost.</div>
    <div class="divider"></div><button class="btn danger sm" data-act="wipe">Erase all data on this device…</button></div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Install on your phone</h3></div><ol class="tight muted small" style="padding-left:18px"><li>iPhone: open the app URL in <b>Safari</b> → Share → <b>Add to Home Screen</b>.</li><li>Android: Chrome menu → <b>Install app</b>.</li><li>Laptop: Chrome/Edge address bar → install icon, or just bookmark it.</li></ol>
    <div class="tiny dim" style="margin-top:10px">FORGE 300 provides general fitness and nutrition education, not medical advice or diagnosis. Values marked EST are estimates.</div></div>`;
};
function sf(name, label, val, type) { return '<div class="field"><label>' + esc(label) + '</label><input class="inp ' + (type ? '' : 'num') + '" name="' + name + '" type="' + (type || 'text') + '" ' + (type ? '' : 'inputmode="decimal"') + ' value="' + esc(val == null ? '' : val) + '"></div>'; }
Object.assign(A.acts, {
  saveProfile: async el => {
    try {
      const v = U.formVals(el.closest('.card'));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v.start)) throw new Error('Day 1 date is required.');
      const patch = { name: v.name, start: v.start, startWeight: U.num(v.startWeight, 'Start weight', 40, 350), targetWeight: U.num(v.targetWeight, 'Target weight', 40, 300, { optional: true }), height: U.num(v.height, 'Height', 120, 230), age: U.num(v.age, 'Age', 14, 99), startWaist: U.num(v.startWaist, 'Start waist', 40, 260), startBelly: U.num(v.startBelly, 'Start belly', 40, 260), ramadanStart: v.ramadanStart, ramadanEnd: v.ramadanEnd, babyOn: v.babyOn === '1', babyDue: v.babyDue || null, profileConfirmed: true };
      if (patch.ramadanEnd < patch.ramadanStart) throw new Error('Ramadan end must be after start.');
      if (patch.babyOn && !/^\d{4}-\d{2}-\d{2}$/.test(patch.babyDue || '')) throw new Error('Enter a due date, or switch the New Arrival phase off.');
      const cur = C.S();
      if (patch.babyOn !== !!cur.babyOn || (patch.babyOn && patch.babyDue !== cur.babyDue)) {
        if (!(await U.confirmBox('Change training schedule?', patch.babyOn ? 'This adds or moves the New Arrival phase (due ' + C.fmtLong(patch.babyDue) + '). The 5 weeks from the due week become 3 short full-body sessions at maintenance, and week 30 becomes lighter. Past workouts are not changed.' : 'This removes the New Arrival phase. The strength block runs to Day 245, week 30 is a normal week, and chapters 7–8 get neutral names. Past workouts are not changed.', 'Change schedule'))) return;
      }
      await C.saveS(patch); U.toast('Profile saved — phases recalculated');
    } catch (e) { U.toast(e.message, 'err'); }
  },
  saveTargets: async el => {
    try {
      const v = U.formVals(el.closest('.card'));
      const p = { kcal: U.num(v.kcal, 'Calories', 1200, 6000), kcalMin: U.num(v.kcalMin, 'Range min', 1000, 6000), kcalMax: U.num(v.kcalMax, 'Range max', 1200, 6500), protein: U.num(v.protein, 'Protein', 50, 400), carbs: U.num(v.carbs, 'Carbs', 0, 900), fat: U.num(v.fat, 'Fat', 30, 300), fibre: U.num(v.fibre, 'Fibre', 10, 100), water: U.num(v.water, 'Water', 1000, 8000), waterSwim: U.num(v.waterSwim, 'Water (swim days)', 1000, 9000), steps: U.num(v.steps, 'Steps', 1000, 40000), sleep: U.num(v.sleep, 'Sleep', 4, 12), caffeineCap: U.num(v.caffeineCap, 'Caffeine cap', 0, 600) };
      if (p.kcalMin > p.kcal || p.kcalMax < p.kcal) throw new Error('Calorie target must sit between min and max.');
      if (p.kcalMin < 1800 && !(await U.confirmBox('Low calorie floor', 'A minimum below 1,800 kcal is aggressive for your size and training load. Save anyway?', 'Save'))) return;
      p.targetsConfirmed = true;
      await C.saveS(p); U.toast('Targets saved');
    } catch (e) { U.toast(e.message, 'err'); }
  },
  saveFloor: async el => { try { const v = U.num(U.formVals(el.closest('.card')).calFloorPct, 'Calorie floor', 70, 100); await C.saveS({ calFloorPct: Math.round(v) }); U.toast('Calorie floor set to ' + Math.round(v) + '%'); } catch (e) { U.toast(e.message, 'err'); } },
  saveCheat: async el => {
    try {
      const v = U.formVals(el.closest('.card'));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v.cheatFirst)) throw new Error('First cheat day is required.');
      const on = v.cheatOn === '1', s = C.S(), bank = U.num(v.cheatBank, 'Bank per day', 0, 300);
      const patch = { cheatOn: on, cheatFirst: v.cheatFirst, cheatEvery: Math.round(U.num(v.cheatEvery, 'Every (days)', 7, 28)), cheatBank: bank, cheatCap: U.num(v.cheatCap, 'Max bank', 0, 3000) };
      // keep the same base: switching banking on/off or changing the bank moves the normal-day target, not the deficit
      const base = C.cheatBase(s), kcal = on ? base - bank : base;
      Object.assign(patch, { kcal, kcalMin: kcal - 100, kcalMax: kcal + 100, carbs: C.macroSplit(kcal, s.protein, s.fat) });
      await C.saveS(patch); U.toast('Cheat meal settings saved · normal days ' + kcal.toLocaleString() + ' kcal');
    } catch (e) { U.toast(e.message, 'err'); }
  },
  recalc: async () => {
    if (C.mifflin(C.weightSummary().r7 || C.S().startWeight, C.S()) == null) { U.toast('Enter start weight (or a weigh-in), height and age first.', 'err'); return; }
    const s = C.S(), kg = C.weightSummary().r7 || s.startWeight, bmr = C.mifflin(kg, s), tdee = Math.round(bmr * s.activity), base = Math.round((tdee - s.deficit) / 50) * 50, kcal = base - (s.cheatOn ? s.cheatBank : 0);
    const protein = s.protein, fat = Math.max(70, Math.round(kg * 0.5 / 5) * 5), carbs = C.macroSplit(kcal, protein, fat);
    if (await U.confirmBox('Recalculate targets', 'At ' + U.n1(kg) + ' kg: BMR ' + bmr + ' × ' + s.activity + ' = TDEE ' + tdee + '. Minus ' + s.deficit + ' = ' + base + (s.cheatOn ? ' − ' + s.cheatBank + ' cheat-meal bank' : '') + ' → <b>' + kcal + ' kcal</b> on normal days · P ' + protein + ' g · F ' + fat + ' g · C ' + carbs + ' g. Apply?', 'Apply')) { await C.saveS({ kcal, kcalMin: kcal - 100, kcalMax: kcal + 100, fat, carbs, targetsConfirmed: true }); U.toast('Targets recalculated'); }
  },
  sbCfg: async () => { try { await Store.setCfg($('#sb-url').value, $('#sb-key').value); render(); U.toast('Project connected — now create an account or sign in'); } catch (e) { U.toast(e.message, 'err'); } },
  sbReset: async () => { await Store.clearCfg(); render(); },
  sbUp: async () => { const e = $('#sb-email').value.trim(), p = $('#sb-pass').value; if (!e || p.length < 8) { U.toast('Email and a password of 8+ characters needed', 'err'); return; } const r = await Store.signUp(e, p); if (r === 'confirm-email') U.toast('Check your email to confirm, then sign in'); else { await Store.signIn(e, p); U.toast('Account created and signed in'); } render(); },
  sbIn: async () => { const e = $('#sb-email').value.trim(), p = $('#sb-pass').value; const r = await Store.signIn(e, p); render(); U.toast(r && r.error ? 'Signed in, but sync failed: ' + esc(r.error) : 'Signed in · synced', r && r.error ? 'err' : 'ok'); },
  sbOut: async () => { if (await U.confirmBox('Sign out', 'Your data stays on this device and in the cloud. Changes made while signed out sync when you sign in again.', 'Sign out')) { await Store.signOut(); render(); } },
  sbSync: async () => { const r = await Store.sync(); render(); U.toast(r.error ? 'Sync failed: ' + esc(r.error) : r.skipped ? 'Offline — will sync later' : 'Synced · ↑' + r.pushed + ' ↓' + r.pulled, r.error ? 'err' : 'ok'); },
  backup: () => U.download('FORGE300-backup-' + C.today() + '.json', JSON.stringify(Store.exportAll()), 'application/json'),
  backupPhotos: async () => U.download('FORGE300-backup-with-photos-' + C.today() + '.json', JSON.stringify(await Store.exportWithPhotos()), 'application/json'),
  restore: async el => {
    const f = el.files[0]; if (!f) return; let obj;
    try { obj = JSON.parse(await f.text()); } catch (e) { U.toast('That file is not valid JSON', 'err'); return; }
    const replace = await U.confirmBox('Restore backup', 'Backup from ' + esc((obj.exported_at || '').slice(0, 10)) + ' with ' + ((obj.records || []).length) + ' records. <b>Merge</b> keeps the newest version of each entry. Choose Cancel to abort.', 'Merge');
    if (!replace) { el.value = ''; return; }
    const n = await Store.importAll(obj, 'merge'); el.value = ''; U.toast('Restored ' + n + ' records');
  },
  exportCsv: () => { const k = $('#expsel').value; const rows = EXPORTS[k](); if (!rows.length) { U.toast('Nothing to export yet', 'err'); return; } U.download('FORGE300-' + k + '-' + C.today() + '.csv', U.csv(rows), 'text/csv'); },
  exportAllCsv: async () => { let n = 0; for (const k of Object.keys(EXPORTS)) { const rows = EXPORTS[k](); if (rows.length) { U.download('FORGE300-' + k + '-' + C.today() + '.csv', U.csv(rows), 'text/csv'); n++; await new Promise(r => setTimeout(r, 350)); } } U.toast(n ? 'Exported ' + n + ' files' : 'Nothing to export yet', n ? 'ok' : 'err'); },
  wipe: async () => { if (await U.confirmBox('Erase all local data', 'This deletes everything stored on this device. Cloud data (if signed in) is NOT deleted and will re-download on next sign-in. Download a backup first. Continue?', 'Erase', true)) { await Store.wipeLocal(); await ensureSettings(); render(); U.toast('Local data erased'); } }
});

/* ================= INIT ================= */
// v1.4.1: no settings record is created at start-up any more (defaults are resolved in C.S()); saving in Settings creates it.
async function ensureSettings() {}
document.addEventListener('DOMContentLoaded', async function init() {
  try {
    await Store.init();
    await ensureSettings();
  } catch (e) {
    $('#view').innerHTML = '<div class="card"><h3>Storage unavailable</h3><p class="muted">This browser blocked local storage (private browsing?). Open FORGE 300 in a normal Safari/Chrome window.</p></div>'; return;
  }
  const v = location.hash.slice(1); if (A.views[v]) A.view = v;
  // photos tab needs async image loading after render
  const origBody = A.views.body; A.views.body = () => { const h = origBody(); if (tabOf('body', 'weight') === 'photos') A.after = loadPhotos; return h; };
  let raf = null; Store.onChange(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = null; const ae = document.activeElement; const keep = ae && ae.matches && ae.matches('input[data-inp],textarea[data-inp]'); if (!keep) render(); }); });
  Store.onSync(() => shell());
  render();
  Store.sync();
  setInterval(() => Store.sync(), 5 * 60000);
  // roll over at midnight if the user was on "today"
  let lastToday = C.today(); setInterval(() => { const t = C.today(); if (t !== lastToday) { if (A.date === lastToday) A.date = t; lastToday = t; render(); } }, 60000);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
});
