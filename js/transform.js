/* FORGE 300 — "My Transformation" section: Overview · Body · Photos · Strength · Reports · Achievements
   Display-only on top of existing records; the only new record kind is 'test1rm' (your tested maxes). */
'use strict';

(() => {
  const { esc, $ } = U;
  const T = A.tf = { tab: 'overview', ch: null, rng: '90', mode: 'daily', measK: 'waist', ex: null, grp: 'all', rType: 'week', rIdx: 0 };
  const RANGES = [['7', '7 d'], ['30', '30 d'], ['90', '90 d'], ['180', '180 d'], ['all', 'All']];
  const rangeFrom = () => { const s = C.S(); if (T.rng === 'all') { const w = C.weights()[0]; return w && w.date < s.start ? w.date : s.start; } return C.addDays(C.today(), -(+T.rng - 1)); };
  const seg = (act, list, cur) => '<div class="seg">' + list.map(x => `<button data-act="${act}" data-v="${x[0]}" class="${cur === x[0] ? 'on' : ''}">${x[1]}</button>`).join('') + '</div>';
  const pct = v => v == null ? '—' : Math.round(v * 100) + '%';

  A.views.transform = () => {
    const tabs = [['overview', 'Overview'], ['body', 'Body'], ['photos', 'Photos'], ['strength', 'Strength'], ['reports', 'Reports'], ['achievements', 'Achievements']];
    const t = A.tab.transform || 'overview';
    const body = t === 'body' ? bodyTab() : t === 'photos' ? photosTab() : t === 'strength' ? strengthTab() : t === 'reports' ? reportsTab() : t === 'achievements' ? achTab() : overviewTab();
    return '<div class="section" style="margin-top:0"><h2>My Transformation</h2><span class="small dim">300-day journey</span></div><div class="tabs">' + tabs.map(x => `<button data-act="tab" data-v="transform" data-t="${x[0]}" class="${t === x[0] ? 'on' : ''}">${x[1]}</button>`).join('') + '</div>' + body;
  };

  /* ================= OVERVIEW ================= */
  function overviewTab() {
    const s = C.S(), td = C.today(), day = C.dayNum(td, s), done = Math.max(0, Math.min(PROGRAM_DAYS, day)), ph = C.phaseFor(day, s), chs = AN.chapters();
    const ws = C.weightSummary(), cur = ws.r7, lost = cur != null && s.startWeight ? s.startWeight - cur : null;
    const tgtPct = s.targetWeight && lost != null ? lost / (s.startWeight - s.targetWeight) : null;
    const allC = AN.consistency(s.start, td);
    const sel = T.ch || (chs.find(c => c.status === 'current') || chs[0]).n;
    const ch = chs[sel - 1];
    const waist = C.latestMeasure('waist');
    const strength = topStrength();
    return `<div class="card hero"><div class="hero-row">${U.ring(done / PROGRAM_DAYS, 128, 11, 'var(--lime)', '<b class="num">' + Math.round(done / PROGRAM_DAYS * 100) + '%</b>', 'complete')}
      <div style="flex:1;min-width:0"><div class="chips" style="margin-bottom:8px"><span class="chip lime">Training phase: ${esc(ph.name)}</span><span class="chip">Chapter ${Math.min(10, Math.max(1, Math.ceil(Math.max(1, day) / 30)))} · ${esc((chs.find(c => c.status === 'current') || chs[0]).title)}</span></div>
      <div class="daybig num">Day ${Math.max(0, Math.min(day, 999))}<span> / 300</span></div>
      <div class="grid g4" style="gap:8px;margin-top:12px">${A.mini(td < s.start ? 'Starts' : 'Started', C.fmt(s.start, { day: 'numeric', month: 'short' }))}${A.mini('Completes', C.fmt(C.addDays(s.start, 299), { day: 'numeric', month: 'short', year: '2-digit' }))}${A.mini('Days done', done)}${A.mini('Days left', PROGRAM_DAYS - done)}</div></div></div></div>
    <div class="section"><h2>300-day timeline</h2><span class="small dim">10 chapters × 30 days · tap one</span></div>
    <div class="chapters">${chs.map(c => `<button class="chap ${c.status} ${c.n === sel ? 'sel' : ''}" data-act="tfCh" data-v="${c.n}"><i style="width:${Math.round(c.pct * 100)}%"></i><b>${c.n}</b><span>${esc(c.title)}</span></button>`).join('')}</div>
    ${chapterCard(ch)}
    <div class="section"><h2>Transformation overview</h2><span class="small dim">recorded data only</span></div>
    <div class="grid g4">
      ${A.kpi('Starting weight', U.n1(s.startWeight), 'kg', 'Day 1 · ' + C.fmt(s.start))}
      ${A.kpi('Current (7-day avg)', U.n1(cur), 'kg', ws.last ? 'Last weigh-in ' + C.fmt(ws.last.date) : 'No weigh-ins yet')}
      ${A.kpi('Total lost', lost != null ? U.n1(lost) : '—', 'kg', lost != null && s.startWeight ? (lost / s.startWeight * 100).toFixed(1) + '% of start' : '—', lost > 0 ? 'lime' : '')}
      ${A.kpi('Towards target', s.targetWeight ? pct(tgtPct) : '—', '', s.targetWeight ? 'Target ' + s.targetWeight + ' kg' : 'Set a target in Settings')}
      ${A.kpi('Workout consistency', pct(allC.parts.workouts.pct), '', allC.parts.workouts.of ? allC.parts.workouts.done + '/' + allC.parts.workouts.of + ' scheduled sessions' : 'No sessions scheduled yet')}
      ${A.kpi('Nutrition consistency', pct(allC.parts.nutrition.pct), '', allC.parts.nutrition.of ? 'Protein days ' + pct(allC.parts.protein.pct) : 'Starts on Day 1')}
      ${A.kpi('Strength', strength ? '+' + Math.round(strength.gain * 100) + '%' : '—', '', strength ? esc(strength.name) + ' (est. 1RM)' : 'Needs 2+ sessions of a lift')}
      ${A.kpi('Waist change', waist && s.startWaist ? U.sign(waist.v - s.startWaist) : '—', 'cm', waist ? 'Latest ' + waist.v + ' cm · ' + C.fmt(waist.date) : 'No measurements yet')}
    </div>
    <div class="card" style="margin-top:14px"><div class="card-h"><h3>Consistency score · whole journey</h3><span class="score-pill">${allC.score != null ? allC.score + ' / 100' : '—'}</span></div>${consParts(allC)}</div>`;
  }
  function topStrength() {
    const ids = new Set(); C.workouts().forEach(w => w.data.exercises.forEach(e => ids.add(e.ex)));
    let best = null; ids.forEach(id => { const h = C.exHistory(id); if (h.length < 2 || !h[0].best) return; const g = (Math.max(...h.map(x => x.best)) - h[0].best) / h[0].best; if (!best || g > best.gain) best = { id, name: (EX[id] || {}).name, gain: g }; });
    return best && best.gain > 0 ? best : null;
  }
  function chapterCard(c) {
    const ach = C.badges().filter(b => b.on && b.date >= c.from && b.date <= c.to);
    const ms = MILESTONE_DAYS.filter(d => d >= c.fromD && d <= c.toD).map(d => C.badges().find(b => b.id === 'day' + d)).filter(Boolean);
    const rep = c.status === 'upcoming' ? null : AN.period(c.from, c.to, 'Chapter ' + c.n);
    return `<div class="card" style="margin-top:12px"><div class="card-h"><h3>Chapter ${c.n} · ${esc(c.title)}</h3><span class="chip ${c.status === 'current' ? 'lime' : c.status === 'ended' ? '' : ''}">${c.status === 'current' ? 'In progress · day ' + c.daysIn + '/30' : c.status === 'ended' ? 'Ended' : 'Upcoming'}</span></div>
      <div class="small muted">Days ${c.fromD}–${c.toD} · ${C.fmtLong(c.from)} → ${C.fmtLong(c.to)}</div>
      <div class="grid g2 stack" style="margin-top:12px;gap:12px"><div><div class="tiny dim" style="font-weight:700;letter-spacing:.06em">OBJECTIVES</div><ul class="tight muted small">${c.obj.map(o => '<li>' + esc(o) + '</li>').join('')}</ul></div>
      <div><div class="tiny dim" style="font-weight:700;letter-spacing:.06em">MILESTONES & ACHIEVEMENTS</div><div class="chips" style="margin-top:6px">${ms.map(m => `<span class="chip ${m.on ? 'lime' : ''}" title="${esc(m.on ? 'Earned ' + C.fmt(m.date) : m.progress || '')}">${m.on ? '✓ ' : ''}${esc(m.name)}</span>`).join('') || '<span class="small dim">No day milestones in this chapter</span>'}</div>
      ${ach.length ? '<div class="small" style="margin-top:8px">' + ach.map(a => '🏅 ' + esc(a.name) + ' <span class="dim">' + C.fmt(a.date) + '</span>').join('<br>') + '</div>' : ''}</div></div>
      ${rep ? `<div class="divider"></div><div class="grid g4" style="gap:8px">${A.mini('Consistency', rep.cons.score != null ? rep.cons.score : '—')}${A.mini('Weight change', rep.change != null ? U.sign(rep.change) + ' kg' : '—')}${A.mini('Workouts', rep.rtDone + '/' + rep.rtSch)}${A.mini('Food logged', rep.foodDays + '/' + rep.days + ' d')}</div><button class="btn sm" style="margin-top:10px" data-act="tfOpenReport" data-type="chapter" data-n="${c.n}">Full chapter report ›</button>` : '<div class="small dim" style="margin-top:10px">This chapter has not started — nothing is marked complete in advance.</div>'}</div>`;
  }
  function consParts(c) {
    const lbl = { workouts: 'Workouts (scheduled)', nutrition: 'Nutrition logging & range', protein: 'Protein target', cardio: 'Cardio & swims (scheduled)', measure: 'Weekly measurements', review: 'Friday reviews' };
    return Object.entries(c.parts).map(([k, v]) => `<div class="barrow" style="grid-template-columns:170px 1fr 80px"><span class="lbl small">${lbl[k]} <span class="dim">· ${v.weight}%</span></span>${U.bar(v.pct || 0, k === 'protein' ? 'teal' : k === 'cardio' ? 'blue' : k === 'review' ? 'violet' : '')}<span class="small num">${v.of ? (k === 'nutrition' ? (Math.round(v.done * 10) / 10) : v.done) + '/' + v.of : 'n/a'}</span></div>`).join('') +
      `<details style="margin-top:8px"><summary class="small muted" style="cursor:pointer">How the score is calculated</summary><div class="small muted" style="margin-top:8px">${consMethod()}</div></details>`;
  }
  function consMethod() {
    const s = C.S(), floor = Math.round(s.kcal * s.calFloorPct / 100);
    return `Weighted average of the components above, counting only <b>completed days</b> (yesterday and earlier) from Day 1. <ul class="tight">
      <li><b>Workouts 30%</b> = scheduled resistance sessions done ÷ scheduled. Rest days (incl. Friday) are neutral; extra sessions are not counted, and each component is capped at 100%.</li>
      <li><b>Nutrition 20%</b>: a day scores 1 if food is logged and total calories are between your floor (<b>${s.calFloorPct}% of your ${s.kcal.toLocaleString()} target = ${floor.toLocaleString()} kcal</b>) and your range maximum (cheat-day budget on cheat days); 0.5 if logged but below the floor or above the maximum; <b>0 if not logged</b> or under 600 kcal (treated as incomplete — never as success). Eating less never raises the score.</li>
      <li><b>Protein 20%</b> = days with ≥90% of the protein target (unlogged days = 0).</li>
      <li><b>Cardio 15%</b> = scheduled treadmill + swim sessions done ÷ scheduled (optional Ramadan/baby-phase treadmill excluded).</li>
      <li><b>Measurements 5%</b> and <b>Friday review 10%</b> = complete Saturday–Friday weeks with at least one entry.</li></ul>
      Weight change is <b>not</b> part of the score. Components with nothing scheduled yet are left out and the weights re-balanced. The calorie-floor percentage is adjustable in Settings → Consistency score.`;
  }

  /* ================= BODY ================= */
  function bodyTab() {
    const s = C.S(), td = C.today(), from = rangeFrom(), arr = C.weights(), inR = arr.filter(w => w.date >= from);
    const ws = C.weightSummary(), cur = ws.r7, lost = cur != null && s.startWeight ? s.startWeight - cur : null;
    const avgWin = (a, b) => C.avgIn(a, b, arr);
    const wkChange = avgWin(C.addDays(td, -6), td) != null && avgWin(C.addDays(td, -13), C.addDays(td, -7)) != null ? avgWin(C.addDays(td, -6), td) - avgWin(C.addDays(td, -13), C.addDays(td, -7)) : null;
    const moChange = avgWin(C.addDays(td, -29), td) != null && avgWin(C.addDays(td, -59), C.addDays(td, -30)) != null ? avgWin(C.addDays(td, -29), td) - avgWin(C.addDays(td, -59), C.addDays(td, -30)) : null;
    let series = [];
    if (T.mode === 'weekly') { const pts = []; for (let w = C.weekStart(from); w <= td; w = C.addDays(w, 7)) { const v = avgWin(w, C.addDays(w, 6)); if (v != null) pts.push({ x: w, y: v }); } series.push({ name: 'Weekly avg (week of)', pts, color: 'var(--lime)', dots: true, width: 3 }); }
    else if (T.mode === 'monthly') { const pts = []; let m = from.slice(0, 7) + '-01'; while (m <= td) { const nm = C.iso(new Date(C.parse(m).getFullYear(), C.parse(m).getMonth() + 1, 1, 12)); const v = avgWin(m, C.addDays(nm, -1)); if (v != null) pts.push({ x: m, y: v }); m = nm; } series.push({ name: 'Monthly avg', pts, color: 'var(--lime)', dots: true, width: 3 }); }
    else { series.push({ name: 'Weigh-in', pts: inR.map(w => ({ x: w.date, y: w.kg })), color: 'var(--tx3)', dotsOnly: true, r: 3.2, op: .75 }); series.push({ name: '7-day avg', pts: inR.map(w => ({ x: w.date, y: C.roll7(w.date, arr) })), color: 'var(--lime)', width: 3, area: true }); }
    if (s.targetWeight && s.startWeight) { const at = d => { const k = Math.max(0, Math.min(299, C.diff(s.start, d))) / 299; return s.startWeight + (s.targetWeight - s.startWeight) * k; }; const a = from > s.start ? from : s.start, b = td; if (a <= b) series.push({ name: 'Plan trajectory', pts: [{ x: a, y: at(a) }, { x: b, y: at(b) }], color: 'var(--teal)', dash: '6 6', width: 2 }); }
    return `<div class="grid g4">${A.kpi('Starting', U.n1(s.startWeight), 'kg', C.fmt(s.start))}${A.kpi('Current (7-day avg)', U.n1(cur), 'kg', ws.last ? 'Last ' + ws.last.kg + ' kg' : '—')}${A.kpi('Target', s.targetWeight ? s.targetWeight : '—', s.targetWeight ? 'kg' : '', s.targetWeight && cur != null ? U.n1(cur - s.targetWeight) + ' kg to go' : 'Set in Settings')}${A.kpi('Total lost', lost != null ? U.n1(lost) : '—', 'kg', lost != null && s.startWeight ? (lost / s.startWeight * 100).toFixed(1) + '% of start weight' : '—', lost > 0 ? 'lime' : '')}${A.kpi('Weekly change', wkChange != null ? U.sign(wkChange) : '—', 'kg', 'Last 7 d vs previous 7 d avg')}${A.kpi('Monthly change', moChange != null ? U.sign(moChange) : '—', 'kg', 'Last 30 d vs previous 30 d avg')}${A.kpi('Weigh-ins in range', inR.length, '', 'Missing days are left as gaps')}${A.kpi('Remaining to target', s.targetWeight && cur != null ? U.n1(Math.max(0, cur - s.targetWeight)) : '—', s.targetWeight ? 'kg' : '', s.targetWeight ? (pct(lost / (s.startWeight - s.targetWeight)) + ' of the way') : '—')}</div>
    <div class="card" style="margin-top:14px"><div class="card-h" style="flex-wrap:wrap"><h3>Weight</h3><div class="btns">${seg('tfRng', RANGES, T.rng)}${seg('tfMode', [['daily', 'Daily'], ['weekly', 'Weekly'], ['monthly', 'Monthly']], T.mode)}</div></div>
      ${U.lineChart(series, { h: 240, unit: ' kg', empty: 'No weigh-ins in this range.' })}
      <div class="legend">${series.map(x => `<span><i style="background:${x.color}"></i>${esc(x.name)}</span>`).join('')}</div>
      <div class="tiny dim" style="margin-top:6px">Tap any point for its date and value. ${s.targetWeight ? 'The plan trajectory is a straight reference line from your start weight (Day 1) to your target (Day 300) — not recorded data.' : ''}</div></div>
    ${measureSection()}`;
  }
  function measureSection() {
    const s = C.S(), K = T.measK, ms = Store.list('measure', r => +r.data[K] > 0), start = { waist: s.startWaist, belly: s.startBelly, chest: s.startChest, arms: s.startArms }[K];
    const first = start || (ms[0] ? +ms[0].data[K] : null), last = ms.length ? +ms[ms.length - 1].data[K] : null;
    const from = rangeFrom();
    const pts = ms.filter(r => r.date >= from).map(r => ({ x: r.date, y: +r.data[K] }));
    const lbl = (A.MEAS.find(m => m[0] === K) || [K, K])[1];
    return `<div class="card" style="margin-top:14px"><div class="card-h"><h3>Body measurements</h3><button class="btn sm pri" data-act="tfAddMeas">+ Record measurements</button></div>
      <div class="chips" style="margin-bottom:12px">${A.MEAS.map(m => `<span class="chip sel ${K === m[0] ? 'on' : ''}" data-act="tfMeas" data-v="${m[0]}">${esc(m[1].split(' ')[0])}</span>`).join('')}</div>
      <div class="grid g3" style="gap:8px">${A.mini('Initial', first != null ? first + ' cm' : '—')}${A.mini('Latest', last != null ? last + ' cm' : '—')}${A.mini('Total change', first != null && last != null ? U.sign(last - first) + ' cm' : '—')}</div>
      <div style="margin-top:12px">${U.lineChart([{ name: lbl, pts, color: 'var(--teal)', dots: true, width: 2.5 }], { h: 170, unit: ' cm', minPad: 1, empty: 'No ' + esc(lbl.toLowerCase()) + ' entries in this range.' })}</div>
      <div class="tblwrap" style="margin-top:8px"><table class="tbl num"><tr><th>Date</th><th>${esc(lbl)}</th><th>vs previous</th><th>vs initial</th></tr>${ms.slice().reverse().map((r, i, a) => { const prev = a[i + 1]; const v = +r.data[K]; return `<tr><td>${C.fmt(r.date, { day: 'numeric', month: 'short', year: 'numeric' })}</td><td><b>${v}</b></td><td>${prev ? U.sign(v - +prev.data[K]) : '—'}</td><td>${first != null ? U.sign(v - first) : '—'}</td></tr>`; }).join('') || '<tr><td colspan="4" class="empty">No entries yet</td></tr>'}${start ? `<tr class="dim"><td>Start (profile)</td><td>${start}</td><td></td><td></td></tr>` : ''}</table></div></div>`;
  }

  /* ================= PHOTOS ================= */
  function photosTab() {
    const ph = Store.list('photo').slice().reverse(), cmp = A.photoCompare;
    const byMonth = {}; ph.forEach(p => { const k = p.date.slice(0, 7); (byMonth[k] = byMonth[k] || []).push(p); });
    A.after = loadAll;
    return `<div class="card"><div class="card-h"><h3>Progress photos</h3><button class="btn sm pri" data-act="tfAddPhoto">+ Add photo</button></div>
      <div class="small muted">Front, side and back. Stored privately on this device and — when signed in — in your private Supabase bucket (owner-only access, no public links). Photos are never edited or enhanced.</div>
      <div class="btns" style="margin-top:10px"><button class="btn sm ${A.cmpPicking ? 'pri' : ''}" data-act="tfCmpMode">${A.cmpPicking ? 'Selecting… (' + cmp.length + '/2)' : cmp.length === 2 ? 'Compare another pair' : 'Compare two photos'}</button>${A.cmpPicking || cmp.length ? '<button class="btn sm ghost" data-act="clearCmp">Clear</button>' : ''}</div></div>
    ${cmp.length === 2 ? `<div class="card" style="margin-top:14px"><div class="card-h"><h3>Before ⇄ after</h3><span class="small dim">drag the slider</span></div><div class="baslider" id="bas"><img id="bas-a" alt=""><div class="bas-top" id="bas-top"><img id="bas-b" alt=""></div><div class="bas-line" id="bas-line"></div></div><input type="range" min="0" max="100" value="50" class="basrange" id="basr" aria-label="Before/after slider"><div class="legend" id="baslbl"></div><div class="compare" id="cmpbox" style="margin-top:10px"></div></div>` : ''}
    ${Object.entries(byMonth).map(([m, list]) => `<div class="section"><h2 style="font-size:16px">${C.parse(m + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}</h2><span class="small dim">${list.length} photo${list.length > 1 ? 's' : ''}</span></div><div class="photos">${list.map(p => `<div class="photo" data-act="viewPhoto" data-id="${p.id}" style="${cmp.includes(p.id) ? 'outline:3px solid var(--lime)' : ''}"><img data-pid="${p.id}" alt=""><span>${C.fmt(p.date)} · ${esc(p.data.pose)}</span></div>`).join('')}</div>`).join('') || '<div class="card empty" style="margin-top:14px"><b>No photos yet</b>Add a front, side and back photo on Day 1, then every 2–4 weeks.</div>'}`;
  }
  async function loadAll() {
    const urls = {};
    for (const img of document.querySelectorAll('img[data-pid]')) { const rec = Store.get(img.dataset.pid); if (!rec) continue; try { const b = await Store.fetchPhoto(rec); if (b) img.src = urls[rec.id] = URL.createObjectURL(b); } catch (e) {} }
    if (A.photoCompare.length === 2) {
      const [x, y] = A.photoCompare.map(id => Store.get(id)).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));
      if (!x || !y) return;
      const get = async r => urls[r.id] || (await Store.fetchPhoto(r).then(b => b ? URL.createObjectURL(b) : ''));
      const ua = await get(x), ub = await get(y);
      const A1 = $('#bas-a'), B1 = $('#bas-b'); if (!A1) return; A1.src = ua; B1.src = ub;
      $('#baslbl').innerHTML = '<span>◀ Before: ' + C.fmt(x.date, { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + esc(x.data.pose) + '</span><span>After: ' + C.fmt(y.date, { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + esc(y.data.pose) + ' ▶</span>';
      const set = v => { $('#bas-top').style.clipPath = 'inset(0 0 0 ' + v + '%)'; $('#bas-line').style.left = v + '%'; };
      $('#basr').addEventListener('input', e => set(e.target.value)); set(50);
      $('#cmpbox').innerHTML = '<div><img src="' + ua + '"><div class="small dim" style="text-align:center">' + C.fmt(x.date) + '</div></div><div><img src="' + ub + '"><div class="small dim" style="text-align:center">' + C.fmt(y.date) + '</div></div>';
    }
  }

  /* ================= STRENGTH ================= */
  function strengthTab() {
    const withHist = new Set(); C.workouts().forEach(w => w.data.exercises.forEach(e => { if (e.sets.some(s => s.done)) withHist.add(e.ex); }));
    Store.list('test1rm').forEach(r => withHist.add(r.data.ex));
    const all = Object.values(EX).filter(x => !x.cats.includes('cardio') && (T.grp === 'all' || (EX_META[x.id] && EX_META[x.id][0].includes(T.grp))));
    const list = all.sort((a, b) => (withHist.has(b.id) - withHist.has(a.id)) || a.name.localeCompare(b.name));
    const exId = T.ex && EX[T.ex] ? T.ex : ([...withHist][0] || 'chest_press'); T.ex = exId;
    const from = rangeFrom(), h = C.exHistory(exId), hR = h.filter(x => x.date >= from), tests = Store.list('test1rm', r => r.data.ex === exId);
    const top = x => x.sets.reduce((m, s) => (+s.w > m.w || (+s.w === m.w && +s.r > m.r)) ? { w: +s.w, r: +s.r } : m, { w: 0, r: 0 });
    const bestW = h.reduce((m, x) => { const t = top(x); return t.w > m.w || (t.w === m.w && t.r > m.r) ? Object.assign(t, { date: x.date }) : m; }, { w: 0, r: 0, date: null });
    const bestE = h.reduce((m, x) => x.best > m.v ? { v: x.best, date: x.date } : m, { v: 0, date: null });
    const prs = []; C.workouts().filter(w => w.data.done).forEach(w => w.data.exercises.filter(e => e.ex === exId).forEach(e => e.sets.forEach(s => { if (s.pr) prs.push({ date: w.date, w: s.w, r: s.r }); })));
    const last28 = h.filter(x => x.date >= C.addDays(C.today(), -27)).length;
    const lastTest = tests[tests.length - 1];
    const cardio = cardioSection(from);
    return `<div class="card"><div class="field"><label>Exercise</label><select class="inp" data-chg="tfEx">${list.map(x => `<option value="${x.id}" ${x.id === exId ? 'selected' : ''}>${withHist.has(x.id) ? '● ' : ''}${esc(x.name)}</option>`).join('')}</select></div>
      <div class="chips" style="margin-top:10px">${[['all', 'All']].concat(MUSCLE_GROUPS.filter(g => g !== 'cardio').map(g => [g, g[0].toUpperCase() + g.slice(1)])).map(g => `<span class="chip sel ${T.grp === g[0] ? 'on' : ''}" data-act="tfGrp" data-v="${g[0]}">${g[1]}</span>`).join('')}</div>
      <div class="tiny dim" style="margin-top:6px">● = exercises with recorded sessions</div></div>
    <div class="grid g4" style="margin-top:14px">${A.kpi('Best working weight', bestW.w ? bestW.w : '—', bestW.w ? 'kg' : '', bestW.w ? '× ' + bestW.r + ' reps · ' + C.fmt(bestW.date) : 'No sets logged yet')}${A.kpi('Estimated 1RM', bestE.v ? Math.round(bestE.v) : '—', bestE.v ? 'kg' : '', bestE.v ? 'Epley estimate · ' + C.fmt(bestE.date) : '—')}${A.kpi('Tested 1RM', lastTest ? lastTest.data.kg : '—', lastTest ? 'kg' : '', lastTest ? 'Actual test · ' + C.fmt(lastTest.date) : 'None recorded')}${A.kpi('Personal records', prs.length, '', h.length + ' sessions · ' + (last28 / 4).toFixed(1) + '/week (last 4 wk)')}</div>
    <div class="card" style="margin-top:14px"><div class="card-h" style="flex-wrap:wrap"><h3>${esc(EX[exId].name)}</h3><div class="btns">${seg('tfRng', RANGES, T.rng)}<button class="btn sm" data-act="tfTest" data-ex="${exId}">+ Tested 1RM</button><button class="btn sm" data-act="exInfo" data-ex="${exId}">How to perform</button></div></div>
      ${U.lineChart([{ name: 'Top working weight', pts: hR.map(x => ({ x: x.date, y: top(x).w })), color: 'var(--lime)', dots: true, width: 2.5 }, { name: 'Estimated 1RM (Epley)', pts: hR.map(x => ({ x: x.date, y: x.best })), color: 'var(--teal)', dash: '5 5', width: 2 }, { name: 'Tested 1RM', pts: tests.filter(r => r.date >= from).map(r => ({ x: r.date, y: +r.data.kg })), color: 'var(--amber)', dotsOnly: true, r: 6 }], { h: 220, unit: ' kg', minPad: 2, empty: 'No sessions for this exercise in this range.' })}
      <div class="legend"><span><i style="background:var(--lime)"></i>Top working weight</span><span><i style="background:var(--teal)"></i>Estimated 1RM — Epley: weight × (1 + reps ÷ 30)</span><span><i style="background:var(--amber)"></i>Tested 1RM (actual)</span></div>
      <div class="tblwrap" style="margin-top:10px"><table class="tbl num"><tr><th>Date</th><th>Sets (kg × reps)</th><th>Volume</th><th>Est. 1RM</th></tr>${h.slice().reverse().slice(0, 30).map(x => `<tr><td>${C.fmt(x.date)}</td><td>${x.sets.map(s => s.w + '×' + s.r + (s.pr ? '★' : '')).join(', ')}</td><td>${U.n0(x.vol)}</td><td>${U.n0(x.best)}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">No sessions recorded</td></tr>'}</table></div>
      ${tests.length ? '<div class="small" style="margin-top:8px"><b>Tested maxes:</b> ' + tests.slice().reverse().map(r => r.data.kg + ' kg × ' + (r.data.reps || 1) + ' (' + C.fmt(r.date) + ')' + ' <a href="#" data-act="tfDelTest" data-id="' + r.id + '">delete</a>').join(' · ') + '</div>' : ''}</div>
    ${cardio}`;
  }
  function cardioSection(from) {
    const tm = Store.list('treadmill', r => r.date >= from), sw = Store.list('swim', r => r.date >= from);
    const pace = tm.filter(r => +r.data.dist > 0 && +r.data.min > 0).map(r => ({ x: r.date, y: +r.data.min / +r.data.dist }));
    return `<div class="section"><h2>Cardio progression</h2><span class="small dim">recorded sessions</span></div><div class="grid g2 stack">
      <div class="card"><div class="card-h"><h3>Treadmill</h3><span class="small dim">${tm.length} sessions</span></div>${U.lineChart([{ name: 'Minutes', pts: tm.map(r => ({ x: r.date, y: +r.data.min })), color: 'var(--teal)', dots: true }, { name: 'Distance ×10 (km)', pts: tm.filter(r => +r.data.dist > 0).map(r => ({ x: r.date, y: +r.data.dist * 10 })), color: 'var(--blue)', dots: true }], { h: 170, empty: 'No treadmill sessions in this range.' })}<div class="legend"><span><i style="background:var(--teal)"></i>Minutes</span><span><i style="background:var(--blue)"></i>Distance (km × 10)</span></div>${pace.length ? U.lineChart([{ name: 'Pace', pts: pace, color: 'var(--lime)', dots: true }], { h: 130, tipFmt: v => v.toFixed(1) + ' min/km' }) + '<div class="tiny dim">Pace (min per km) — lower is faster</div>' : ''}</div>
      <div class="card"><div class="card-h"><h3>Swimming</h3><span class="small dim">${sw.length} sessions</span></div>${U.lineChart([{ name: 'Distance', pts: sw.filter(r => +r.data.dist > 0).map(r => ({ x: r.date, y: +r.data.dist })), color: 'var(--teal)', dots: true }, { name: 'Minutes ×10', pts: sw.map(r => ({ x: r.date, y: +r.data.min * 10 })), color: 'var(--violet)', dots: true }], { h: 170, empty: 'No swims in this range.' })}<div class="legend"><span><i style="background:var(--teal)"></i>Distance (m)</span><span><i style="background:var(--violet)"></i>Minutes × 10</span></div></div></div>`;
  }

  /* ================= REPORTS ================= */
  function reportBounds() {
    const s = C.S(), td = C.today();
    if (T.rType === 'chapter') { const chs = AN.chapters(); const curIdx = (chs.find(c => c.status === 'current') || (td < s.start ? chs[0] : chs[9])).n - 1; const i = Math.max(0, Math.min(9, curIdx + T.rIdx)); const c = chs[i]; return { from: c.from, to: c.to, label: 'Chapter ' + c.n + ' · ' + c.title + ' (Days ' + c.fromD + '–' + c.toD + ')', canNext: i < curIdx, canPrev: i > 0 }; }
    if (T.rType === 'month') { const t = C.parse(td); const d = new Date(t.getFullYear(), t.getMonth() + T.rIdx, 1, 12); const from = C.iso(d), to = C.addDays(C.iso(new Date(d.getFullYear(), d.getMonth() + 1, 1, 12)), -1); return { from, to, label: d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), canNext: T.rIdx < 0, canPrev: true }; }
    const ws = C.addDays(C.weekStart(td), 7 * T.rIdx); return { from: ws, to: C.addDays(ws, 6), label: 'Week of ' + C.fmt(ws, { day: 'numeric', month: 'short', year: 'numeric' }) + ' (Sat–Fri)', canNext: T.rIdx < 0, canPrev: true };
  }
  function reportsTab() {
    const b = reportBounds(), r = AN.period(b.from, b.to, b.label);
    return `<div class="card"><div class="card-h" style="flex-wrap:wrap"><div class="btns">${seg('tfRType', [['week', 'Weekly'], ['chapter', '30-day chapter'], ['month', 'Calendar month']], T.rType)}</div>
      <div class="datenav"><button data-act="tfRPrev" ${b.canPrev ? '' : 'disabled style="opacity:.3"'}>‹</button><span class="dlabel" style="min-width:auto">${esc(b.label)}</span><button data-act="tfRNext" ${b.canNext ? '' : 'disabled style="opacity:.3"'}>›</button></div></div>
      <div class="btns"><button class="btn sm" data-act="tfCsv">Export CSV</button><button class="btn sm" data-act="tfPdf">Export PDF (print)</button></div></div>
    <div id="report">${reportHTML(r)}</div>`;
  }
  function reportHTML(r) {
    const n = (v, d) => v == null ? '<span class="dim">not logged</span>' : (d ? (+v).toFixed(d) : Math.round(v).toLocaleString());
    return `<div class="card" style="margin-top:14px"><div class="card-h"><h3>${esc(r.label)}</h3><span class="score-pill">Consistency ${r.cons.score != null ? r.cons.score : '—'}</span></div>
      <div class="small dim">${C.fmtLong(r.from)} → ${C.fmtLong(r.to)}${r.end < r.to ? ' · in progress (data to ' + C.fmt(r.end) + ')' : ''}</div>
      <div class="tblwrap" style="margin-top:10px"><table class="tbl"><tr><th>Measure</th><th>Value</th></tr>
        <tr><td>Starting weight (first 7-day avg)</td><td class="num">${r.startAvg != null ? n(r.startAvg, 1) + ' kg' : n(null)}</td></tr>
        <tr><td>Ending weight (last 7-day avg)</td><td class="num">${r.endAvg != null ? n(r.endAvg, 1) + ' kg' : n(null)}</td></tr>
        <tr><td>Weight change</td><td class="num">${r.change != null ? U.sign(r.change) + ' kg' : '<span class="dim">needs 2+ weigh-ins</span>'} <span class="dim">(${r.weighIns} weigh-ins)</span></td></tr>
        <tr><td>Average daily calories</td><td class="num">${r.avgK != null ? n(r.avgK) + ' kcal' : n(null)} <span class="dim">(${r.foodDays}/${r.days} days logged)</span></td></tr>
        <tr><td>Average protein</td><td class="num">${r.avgP != null ? n(r.avgP) + ' g' : n(null)}</td></tr>
        <tr><td>Resistance sessions</td><td class="num">${r.rtDone} of ${r.rtSch} scheduled</td></tr>
        <tr><td>Treadmill / cardio sessions</td><td class="num">${r.tmSessions} logged · ${r.tmDone}/${r.tmSch} scheduled</td></tr>
        <tr><td>Swimming sessions</td><td class="num">${r.swims} logged${r.swimM ? ' · ' + r.swimM.toLocaleString() + ' m' : ''} · ${r.swDone}/${r.swSch} scheduled</td></tr>
        <tr><td>Average daily steps</td><td class="num">${r.avgSteps != null ? n(r.avgSteps) : n(null)} <span class="dim">(${r.stepDays} days recorded)</span></td></tr>
        <tr><td>Personal records</td><td class="num">${r.prs}</td></tr>
        <tr><td>Strength improvements</td><td>${r.strength.filter(x => x.gain > 0).slice(0, 4).map(x => esc(x.name) + ' +' + Math.round(x.gain * 100) + '%').join('<br>') || '<span class="dim">none recorded</span>'}</td></tr>
        <tr><td>Measurement changes</td><td class="num">${r.meas.map(m => m.k + ' ' + U.sign(m.d) + ' cm').join('<br>') || '<span class="dim">none recorded</span>'}</td></tr>
      </table></div>
      <div class="grid g2 stack" style="margin-top:14px;gap:12px">
        ${block('What went well', r.summary.well, '')}${block('Where you improved', r.summary.better, 'info')}${block('Needs attention', r.summary.attention, 'warn')}${block('Recommended focus', r.summary.focus, '')}</div>
      <details style="margin-top:10px"><summary class="small muted" style="cursor:pointer">Consistency score breakdown</summary><div style="margin-top:8px">${consParts(r.cons)}</div></details></div>`;
  }
  const block = (t, items, cls) => `<div class="note ${cls}"><b>${t}</b><ul class="tight">${items.map(i => '<li>' + esc(i) + '</li>').join('') || '<li class="dim">Nothing to report from the recorded data.</li>'}</ul></div>`;

  /* ================= ACHIEVEMENTS ================= */
  function achTab() {
    const all = C.badges(), on = all.filter(b => b.on), ms = all.filter(b => b.cat === 'Milestones'), td = C.today(), s = C.S();
    const cats = [...new Set(all.filter(b => b.cat !== 'Milestones').map(b => b.cat))];
    const st = C.stats();
    return `<div class="card hero"><div class="lvl"><div class="lv" style="width:64px;height:64px;font-size:26px">${st.level}</div><div style="flex:1"><div style="font-weight:800;font-size:20px">${esc(st.levelName)}</div><div class="small dim num">${U.n0(st.xp)} XP · ${on.length}/${all.length} achievements</div></div></div>
      <div class="small muted" style="margin-top:10px">Every achievement is checked against your recorded activity — none unlock just because a date has passed. Dates come from your records; if the records cannot show when it happened, it is not marked as earned.</div></div>
    <div class="section"><h2>Day milestones</h2><span class="small dim">80% of days logged + 70% of scheduled workouts</span></div>
    <div class="mscards">${ms.map(m => { const dN = C.addDays(s.start, m.day - 1); const state = m.on ? 'on' : dN <= td ? 'missed' : 'up'; return `<div class="mscard ${state}"><div class="msd">D${m.day}</div><div style="min-width:0"><div class="ttl" style="font-weight:700">${esc(m.name)}</div><div class="small dim">${m.on ? '✓ Earned · ' + C.fmtLong(m.date) : state === 'missed' ? 'Day reached, not earned — ' + esc(m.progress || '') : 'Upcoming · ' + C.fmtLong(dN)}</div></div></div>`; }).join('')}</div>
    ${cats.map(c => `<div class="section"><h2>${esc(c)}</h2><span class="small dim">${all.filter(b => b.cat === c && b.on).length}/${all.filter(b => b.cat === c).length}</span></div><div class="badges">${all.filter(b => b.cat === c).map(b => `<div class="badge ${b.on ? 'on' : ''}"><div class="ic">${esc(b.icon)}</div><div class="bn">${esc(b.name)}</div><div class="bd">${esc(b.desc)}</div><div class="tiny ${b.on ? 'lime' : 'dim'}" style="margin-top:6px">${b.on ? '✓ ' + C.fmt(b.date, { day: 'numeric', month: 'short', year: 'numeric' }) : b.prev ? 'Unverified — was shown before, but current records don\u2019t confirm it' : 'Not yet earned'}</div></div>`).join('')}</div>`).join('')}`;
  }

  /* ================= actions ================= */
  Object.assign(A.acts, {
    tfCh: el => { T.ch = +el.dataset.v; A.render(); },
    tfRng: el => { T.rng = el.dataset.v; A.render(); },
    tfMode: el => { T.mode = el.dataset.v; A.render(); },
    tfMeas: el => { T.measK = el.dataset.v; A.render(); },
    tfAddMeas: () => { A.date = C.today(); A.go('body', 'measure'); },
    tfAddPhoto: () => { A.date = C.today(); A.go('body', 'photos'); },
    tfCmpMode: () => { A.photoCompare = []; A.cmpPicking = true; U.toast('Tap two photos to compare'); A.render(); },
    tfEx: el => { T.ex = el.value; A.render(); },
    tfGrp: el => { T.grp = el.dataset.v; T.ex = null; A.render(); },
    tfRType: el => { T.rType = el.dataset.v; T.rIdx = 0; A.render(); },
    tfRPrev: () => { T.rIdx--; A.render(); },
    tfRNext: () => { T.rIdx++; A.render(); },
    tfOpenReport: el => { T.rType = 'chapter'; const chs = AN.chapters(); const cur = (chs.find(c => c.status === 'current') || chs[0]).n; T.rIdx = +el.dataset.n - cur; A.go('transform', 'reports'); },
    tfTest: el => {
      const id = el.dataset.ex; const sh = U.modal('Tested 1RM · ' + EX[id].name, `<div class="small muted">Record an actual maximum you tested (with safety stops/spotter). Shown separately from estimated maxes.</div><div class="frow"><div class="field"><label>Weight (kg)</label><input class="inp num big" id="t1kg" inputmode="decimal" style="font-size:26px"></div><div class="field"><label>Reps</label><input class="inp num" id="t1r" inputmode="numeric" value="1"></div><div class="field"><label>Date</label><input class="inp" type="date" id="t1d" value="${C.today()}" max="${C.today()}"></div></div><div class="field"><label>Note</label><input class="inp" id="t1n"></div><div class="note warn">While your blood pressure is being assessed, avoid true max attempts — estimated 1RM is enough.</div><button class="btn pri block" id="t1s">Save tested 1RM</button>`);
      sh.querySelector('#t1s').onclick = async () => { try { const kg = U.num(sh.querySelector('#t1kg').value, 'Weight', 1, 600), reps = U.num(sh.querySelector('#t1r').value || 1, 'Reps', 1, 3); const d = sh.querySelector('#t1d').value; if (!d || d > C.today()) throw new Error('Choose a date up to today.'); await Store.put({ kind: 'test1rm', date: d, data: { ex: id, kg, reps, note: sh.querySelector('#t1n').value } }); U.close(); U.toast('Tested 1RM saved'); } catch (e) { U.toast(e.message, 'err'); } };
    },
    tfDelTest: async el => { if (await U.confirmBox('Delete tested 1RM', 'Remove this tested max?', 'Delete', true)) { await Store.remove(el.dataset.id); U.toast('Deleted'); } },
    tfCsv: () => {
      const b = reportBounds(), r = AN.period(b.from, b.to, b.label);
      const rows = [['Report', r.label], ['From', r.from], ['To', r.to], ['Data through', r.end], ['Start weight (7-day avg, kg)', r.startAvg != null ? r.startAvg.toFixed(1) : 'not logged'], ['End weight (7-day avg, kg)', r.endAvg != null ? r.endAvg.toFixed(1) : 'not logged'], ['Weight change (kg)', r.change != null ? r.change.toFixed(1) : 'n/a'], ['Weigh-ins', r.weighIns], ['Avg calories', r.avgK != null ? Math.round(r.avgK) : 'not logged'], ['Food-logged days', r.foodDays + '/' + r.days], ['Avg protein (g)', r.avgP != null ? Math.round(r.avgP) : 'not logged'], ['Resistance sessions', r.rtDone + '/' + r.rtSch], ['Treadmill sessions', r.tmSessions], ['Swims', r.swims], ['Avg steps', r.avgSteps != null ? Math.round(r.avgSteps) : 'not logged'], ['PRs', r.prs], ['Consistency score', r.cons.score != null ? r.cons.score : 'n/a']]
        .concat(Object.entries(r.cons.parts).map(([k, v]) => ['Consistency · ' + k, v.of ? Math.round(v.pct * 100) + '%' : 'n/a'])).concat(r.strength.map(x => ['Strength · ' + x.name + ' est. 1RM (kg)', Math.round(x.before) + ' → ' + Math.round(x.now)])).concat(r.meas.map(m => ['Measurement · ' + m.k + ' (cm)', m.from + ' → ' + m.to]))
        .concat(r.summary.well.map(t => ['Went well', t])).concat(r.summary.better.map(t => ['Improved', t])).concat(r.summary.attention.map(t => ['Needs attention', t])).concat(r.summary.focus.map(t => ['Focus', t]));
      U.download('FORGE300-report-' + r.from + '.csv', U.csv(rows.map(x => ({ item: x[0], value: x[1] }))), 'text/csv');
    },
    tfPdf: () => {
      const b = reportBounds(), r = AN.period(b.from, b.to, b.label);
      let pa = document.getElementById('print-area'); if (!pa) { pa = document.createElement('div'); pa.id = 'print-area'; document.body.appendChild(pa); }
      pa.innerHTML = '<h1>FORGE 300 — ' + esc(r.label) + '</h1>' + reportHTML(r);
      pa.querySelectorAll('details').forEach(d => d.open = true);
      document.body.classList.add('printing'); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); }, 50);
    }
  });
  // compare-mode selection reuses existing photo handler; allow first pick from this tab
  const origView = A.acts.viewPhoto;
  A.acts.viewPhoto = el => { if (A.cmpPicking && A.photoCompare.length < 2) { if (!A.photoCompare.includes(el.dataset.id)) A.photoCompare.push(el.dataset.id); if (A.photoCompare.length === 2) A.cmpPicking = false; A.render(); return; } return origView(el); };
  const origClear = A.acts.clearCmp; A.acts.clearCmp = () => { A.cmpPicking = false; origClear(); };
})();
// the old Achievements page now shows the evidence-based achievements tab
A.views.awards = () => { A.tab.transform = 'achievements'; return A.views.transform(); };
