/* FORGE 300 — app core, router, Home, Food, Body */
'use strict';

const A = {
  view: 'home', tab: {}, date: C.today(), workoutId: null, progEx: null, photoCompare: [],
  views: {}, acts: {},
  rest: { end: 0, total: 0, label: '' }
};
const { esc, $, $$ } = U;

/* ================= NAV / SHELL ================= */
const NAV = [
  ['home', 'Home', 'home'], ['transform', 'My Transformation', 'spark'], ['food', 'Food', 'food'], ['train', 'Train', 'train'], ['body', 'Body', 'body'],
  ['cardio', 'Cardio & Swim', 'cardio'], ['recovery', 'Recovery & BP', 'heart'], ['supps', 'Supplements', 'supps'],
  ['review', 'Weekly Review', 'chart'], ['library', 'Exercise Library', 'book'], ['settings', 'Settings & Data', 'cog']
];
const MORE = ['transform', 'library', 'cardio', 'recovery', 'supps', 'review', 'settings'];
const MORE_SUB = { transform: 'Journey timeline, body & strength analytics, photos, reports, achievements', cardio: 'Treadmill, swimming, sauna & steam, steps', recovery: 'Daily check-in, recovery status, blood pressure log', supps: 'Daily checklist, adherence, evidence guide', review: 'Friday review, trends, adaptive TDEE', awards: 'Levels, badges, streaks, milestones', library: 'Searchable exercises with technique & swaps', settings: 'Profile, targets, cloud sync, backup & export' };

function shell() {
  const v = A.view;
  $('#side').innerHTML = '<div class="brand"><div class="brand-mark">F3</div>FORGE 300</div>' + NAV.map(n => '<button data-act="go" data-v="' + n[0] + '" class="' + (v === n[0] ? 'on' : '') + '">' + U.I[n[2]] + n[1] + '</button>').join('') + '<div class="grow"></div>' + syncChip();
  const bn = [['home', 'Home', 'home'], ['food', 'Food', 'food'], ['fab'], ['train', 'Train', 'train'], ['more', 'More', 'more']];
  $('#bottomnav').innerHTML = bn.map(n => n[0] === 'fab' ? '<button class="fab" data-act="quickadd" aria-label="Quick add"><span>+</span></button>' :
    '<button data-act="go" data-v="' + n[0] + '" class="' + (v === n[0] || (n[0] === 'more' && MORE.includes(v)) ? 'on' + (A._navFresh ? ' just' : '') : '') + '">' + U.I[n[2]] + n[1] + '</button>').join('');
  const td = C.today(), isT = A.date === td;
  $('#datenav').innerHTML = '<span class="syncdot ' + syncCls() + '" title="' + esc(syncTitle()) + '" style="margin:0 6px"></span><button data-act="dprev" aria-label="Previous day">‹</button><span class="dlabel" data-act="dpick">' + (isT ? 'Today' : A.date === C.addDays(td, -1) ? 'Yesterday' : C.fmt(A.date, { weekday: 'short', day: 'numeric', month: 'short' })) + '</span><button data-act="dnext" aria-label="Next day" ' + (A.date >= td ? 'disabled style="opacity:.3"' : '') + '>›</button>';
}
function syncCls() { const s = Store.syncState(); if (!s.signedIn) return ''; if (s.syncing) return 'busy'; if (s.error) return 'err'; return 'ok'; }
function syncTitle() { const s = Store.syncState(); if (!s.configured) return 'Local only — cloud sync not set up'; if (!s.signedIn) return 'Cloud sync set up — not signed in'; if (s.error) return 'Sync error: ' + s.error; return 'Synced ' + (s.lastSync ? new Date(s.lastSync).toLocaleTimeString() : '') + (s.pending ? ' · ' + s.pending + ' pending' : ''); }
function syncChip() { const s = Store.syncState(); return '<div class="small dim" style="padding:8px 12px"><span class="syncdot ' + syncCls() + '"></span> ' + esc(syncTitle()) + '</div>'; }

function render() {
  const key = A.view + '|' + (A.tab[A.view] || '') + '|' + A.date + '|' + (A.workoutId || '');
  const fresh = key !== A._lastKey; A._navFresh = A.view !== A._lastView; A._lastKey = key; A._lastView = A.view;
  shell();
  const fn = A.views[A.view] || A.views.home;
  const el = $('#view');
  const M = typeof Motion !== 'undefined' ? Motion : null;
  const snap = fresh || !M ? {} : M.snapshot(el);
  el.innerHTML = '<div class="page">' + fn() + '</div>';
  if (M) M.apply(el, snap, fresh); else U.animateRings(el);
  if (A.after) { const f = A.after; A.after = null; f(); }
  renderTimer();
  checkBadges();
}
A.render = render;
function go(v, tab) { A.view = v; if (tab) A.tab[v] = tab; if (location.hash !== '#' + v) history.pushState(null, '', '#' + v); render(); window.scrollTo(0, 0); }
A.go = go;
const tabOf = (v, def) => A.tab[v] || def;
function tabs(v, list, def) { const cur = tabOf(v, def); return '<div class="tabs">' + list.map(t => '<button data-act="tab" data-v="' + v + '" data-t="' + t[0] + '" class="' + (cur === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div>'; }
const dateLbl = () => A.date === C.today() ? 'today' : C.fmt(A.date, { weekday: 'short', day: 'numeric', month: 'short' });

/* ================= EVENT DELEGATION ================= */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = A.acts[el.dataset.act]; if (!fn) return;
  e.preventDefault();
  Promise.resolve(fn(el, e)).catch(err => { console.error(err); U.toast(esc(err.message || String(err)), 'err'); });
});
document.addEventListener('change', e => {
  const el = e.target.closest('[data-chg]'); if (!el) return;
  const fn = A.acts[el.dataset.chg]; if (fn) Promise.resolve(fn(el, e)).catch(err => U.toast(esc(err.message), 'err'));
});
document.addEventListener('input', e => {
  const el = e.target.closest('[data-inp]'); if (!el) return;
  const fn = A.acts[el.dataset.inp]; if (fn) fn(el, e);
});
window.addEventListener('popstate', () => { const v = location.hash.slice(1); if (A.views[v]) { A.view = v; render(); } });

Object.assign(A.acts, {
  go: el => go(el.dataset.v),
  tab: el => { A.tab[el.dataset.v] = el.dataset.t; render(); },
  goTf: el => go('transform', el.dataset.t || 'overview'),
  dprev: () => { A.date = C.addDays(A.date, -1); render(); },
  dnext: () => { if (A.date < C.today()) { A.date = C.addDays(A.date, 1); render(); } },
  dpick: () => {
    const sh = U.modal('Choose date', '<div class="field"><label>Date</label><input class="inp" type="date" id="dpk" value="' + A.date + '" max="' + C.today() + '"></div><div class="btns"><button class="btn" id="dtoday">Today</button><button class="btn pri" id="dok">Go</button></div>');
    sh.querySelector('#dtoday').onclick = () => { A.date = C.today(); U.close(); render(); };
    sh.querySelector('#dok').onclick = () => { const v = sh.querySelector('#dpk').value; if (v && v <= C.today()) { A.date = v; U.close(); render(); } else U.toast('Pick a date up to today', 'err'); };
  },
  quickadd: () => {
    const items = [['weigh', '⚖', 'Weight'], ['water', '💧', '+250 ml water'], ['addfood', '🍽', 'Food'], ['startwk', '🏋', 'Workout'], ['treadmill', '🚶', 'Treadmill'], ['swim', '🏊', 'Swim'], ['checkin', '🌙', 'Check-in'], ['steps', '👣', 'Steps'], ['bp', '♥', 'Blood pressure']];
    const sh = U.modal('Quick add — ' + dateLbl(), '<div class="quick" style="grid-template-columns:repeat(3,1fr)">' + items.map(i => '<button data-qa="' + i[0] + '"><b>' + i[1] + '</b>' + i[2] + '</button>').join('') + '</div>');
    sh.querySelectorAll('[data-qa]').forEach(b => b.onclick = () => { U.close(); A.acts.ck({ dataset: { go: b.dataset.qa } }); });
  },
  // checklist navigation / quick actions
  ck: el => {
    const g = el.dataset.go;
    const map = { weigh: () => A.acts.weigh(), food: () => go('food', 'today'), addfood: () => A.acts.addfood({ dataset: { meal: guessMeal() } }), water: () => addWater(250), train: () => go('train', 'today'),
      startwk: () => go('train', 'today'), treadmill: () => A.acts.cardioForm({ dataset: { k: 'treadmill' } }), swim: () => A.acts.cardioForm({ dataset: { k: 'swim' } }),
      supps: () => go('supps', 'today'), checkin: () => A.acts.checkinForm(), steps: () => A.acts.stepsForm(), review: () => go('review'), bp: () => A.acts.bpForm() };
    (map[g] || (() => {}))();
  }
});
function guessMeal() { const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 19 ? 'Snacks' : 'Dinner'; }

/* ================= BADGE UNLOCK ================= */
let badgeInit = false;
function checkBadges() {
  try {
    const on = C.badges().filter(b => b.on).map(b => b.id);
    const rec = Store.get('badgestate');
    if (!rec) { Store.put({ id: 'badgestate', kind: 'meta', data: { ids: on } }, { silent: true }); badgeInit = true; return; }
    const known = new Set(rec.data.ids || []);
    const fresh = on.filter(id => !known.has(id));
    if (fresh.length) {
      if (badgeInit && typeof Motion !== 'undefined') Motion.badges(fresh.map(id => BADGES.find(x => x.id === id)));
      Store.put({ id: 'badgestate', kind: 'meta', data: { ids: [...known, ...fresh] } }, { silent: true });
    }
    badgeInit = true;
  } catch (e) { console.warn(e); }
}

/* ================= HOME ================= */
function maybeMilestone(day, d) {
  if (d !== C.today() || !MILESTONE_DAYS.includes(day)) return;
  const a = C.badges().find(b => b.id === 'day' + day); if (!a || !a.on) return; // only when earned through recorded activity
  try { const k = 'f3-ms-' + day; if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) { return; }
  if (typeof Motion !== 'undefined') setTimeout(() => Motion.milestone(day), 600);
}
A.views.home = () => {
  const s = C.S(), d = A.date, p = C.planFor(d, s), day = p.day;
  maybeMilestone(day, d);
  const st = C.stats(), sc = C.dayScore(d), ft = C.foodTotals(d), ws = C.weightSummary();
  const pct = Math.max(0, Math.min(1, day / PROGRAM_DAYS));
  const phs = C.phases(s);
  const pb = phs.map(ph => { const len = ph.to - ph.from + 1; const done = Math.max(0, Math.min(1, (day - ph.from + 1) / len)); return '<div style="flex:' + len + '" title="' + esc(ph.name) + '"><i style="transform:scaleX(' + done + ')"></i></div>'; }).join('');
  const wt = C.waterTarget(d, s), wm = C.waterMl(d), kt = C.kcalRange(d, s).target;
  const rec = C.recovery(d);
  const wk = C.weekData(C.weekStart(d));
  const waist = C.latestMeasure('waist'), belly = C.latestMeasure('belly');
  const ch = C.challenge(d);
  const caf = C.caffeine(d);
  const lvlPct = st.levelNext ? (st.xp - st.levelFloor) / (st.levelNext - st.levelFloor) : 1;
  const msDone = MILESTONE_DAYS.filter(m => day >= m);
  const sessName = p.rt ? SESSION_NAMES[p.rt] : (p.rest ? 'Full rest' : 'Resistance rest');
  const unconf = !s.profileConfirmed || !s.targetsConfirmed;

  return `${unconf ? '<div class="note warn" style="margin-bottom:14px"><b>Set up your profile and targets.</b> ' + (!s.profileConfirmed ? 'Your start date, start weight and body details are not set. ' : '') + (!s.targetsConfirmed ? 'The calorie and macro targets shown are placeholders only, not a plan for you. ' : '') + '<button class="btn sm" style="margin-top:8px" data-act="go" data-v="settings">Open Settings ›</button></div>' : ''}
  <div class="card hero">
    <div class="hero-row">
      ${U.ring(pct, 124, 11, 'var(--lime)', '<b class="num">' + Math.round(pct * 100) + '%</b>', 'complete')}
      <div style="flex:1;min-width:0">
        <div class="chips" style="margin-bottom:8px"><span class="chip lime">${esc(p.phase.name)}</span>${p.deload ? '<span class="chip amber">Deload week</span>' : ''}${p.light ? '<span class="chip amber">Light week</span>' : ''}<span class="chip">Week ${Math.max(0, p.week)}</span></div>
        <div class="daybig num">${day < 1 ? 'Day 0' : 'Day ' + Math.min(day, 999)}<span> / ${PROGRAM_DAYS}</span></div>
        <div class="msg">${esc(C.message(d))}</div>
      </div>
    </div>
    <div class="phasebar">${pb}</div>
    <div class="phase-legend"><span>Day 1 · ${C.fmt(s.start)}</span><span>Ramadan</span>${C.babyActive(s) ? '<span>Baby due · D' + C.dayNum(s.babyDue, s) + '</span>' : ''}<span>Day 300 · ${C.fmt(C.addDays(s.start, 299))}</span></div>
  </div>

  <div class="quick" style="margin-top:14px">
    <button data-act="weigh"><b>⚖</b>Weight</button>
    <button data-act="water250"><b>💧</b>+250 ml</button>
    <button data-act="addfood" data-meal="${guessMeal()}"><b>＋</b>Food</button>
    <button data-act="go" data-v="train"><b>▶</b>${p.rt ? 'Workout' : 'Train'}</button>
  </div>

  <div class="grid lg-2" style="margin-top:14px">
    <div class="card">
      <div class="card-h"><h3>Today's checklist · ${esc(C.fmt(d, { weekday: 'long' }))}</h3><span class="score-pill num">${sc.done}/${sc.total} · ${Math.round(sc.pct * 100)}%</span></div>
      <div class="small muted" style="margin:-4px 0 6px">${esc(p.label)}</div>
      ${sc.items.map(i => `<div class="check ${i.done ? 'done' : ''}" data-act="ck" data-go="${i.go}"><div class="box">${i.done ? U.I.check : ''}</div><div class="grow" style="flex:1"><div class="t">${esc(i.t)}</div><div class="s">${esc(i.s)}</div></div><span class="go">›</span></div>`).join('')}
    </div>
    <div class="grid" style="align-content:start">
      <div class="card">
        <div class="card-h"><h3>Daily targets</h3><button class="btn sm ghost" data-act="go" data-v="food">Food log ›</button></div>
        <div class="rings">
          <div>${U.ring(ft.kcal / kt, 96, 9, 'var(--lime)', '<b class="num">' + U.n0(Math.max(0, kt - ft.kcal)) + '</b>', 'kcal left')}<div class="ringlbl">${U.n0(ft.kcal)} / ${kt.toLocaleString()}</div></div>
          <div>${U.ring(ft.p / s.protein, 96, 9, 'var(--teal)', '<b class="num">' + U.n0(ft.p) + 'g</b>', 'protein')}<div class="ringlbl">target ${s.protein} g</div></div>
          <div>${U.ring(wm / wt, 96, 9, 'var(--blue)', '<b class="num">' + (wm / 1000).toFixed(1) + 'L</b>', 'water')}<div class="ringlbl">target ${(wt / 1000).toFixed(1)} L</div></div>
        </div>
        <div class="barrow" style="margin-top:12px"><span class="lbl">Caffeine</span>${U.bar(caf / s.caffeineCap, caf > s.caffeineCap ? 'red' : 'amber')}<span class="small num">${caf} / ${s.caffeineCap} mg</span></div>
      </div>
      <div class="card">
        <div class="card-h"><h3>Recovery status</h3><button class="btn sm ghost" data-act="go" data-v="recovery">Details ›</button></div>
        <div class="status"><div class="light ${rec.status}">${rec.status === 'none' ? '—' : rec.status.toUpperCase()}</div><div><div style="font-weight:650">${esc(rec.advice)}</div><div class="small dim" style="margin-top:3px">${esc(rec.reasons.slice(0, 3).join(' · '))}</div></div></div>
      </div>
    </div>
  </div>

  <div class="section"><h2>Body</h2><button class="btn sm ghost" data-act="go" data-v="body">Trends ›</button></div>
  <div class="grid g4">
    ${kpi('Current (7-day avg)', ws.r7 != null ? U.n1(ws.r7) : '—', 'kg', ws.last ? 'Last: ' + ws.last.kg + ' kg · ' + C.fmt(ws.last.date) : 'Log a weigh-in')}
    ${kpi('Starting weight', U.n1(ws.start), 'kg', 'Day 1 · ' + C.fmt(s.start))}
    ${kpi('Total lost', ws.lost != null ? U.n1(ws.lost) : '—', 'kg', ws.lost != null && ws.start ? (ws.lost / ws.start * 100).toFixed(1) + '% of start' : 'From 7-day average', ws.lost > 0 ? 'lime' : '')}
    ${kpi(s.targetWeight ? 'Remaining to target' : 'Weekly average', s.targetWeight ? (ws.r7 != null ? U.n1(ws.r7 - s.targetWeight) : '—') : U.n1(ws.thisWk), 'kg', s.targetWeight ? 'Target ' + s.targetWeight + ' kg' : (ws.wkDelta != null ? U.sign(ws.wkDelta) + ' kg vs last week' : 'This week so far'))}
    ${kpi('Waist', waist ? U.n1(waist.v) : '—', 'cm', waist ? (s.startWaist ? U.sign(waist.v - s.startWaist) + ' cm since start' : 'Set start waist in Settings') : 'Measure weekly')}
    ${kpi('Belly (navel)', belly ? U.n1(belly.v) : '—', 'cm', belly ? (s.startBelly ? U.sign(belly.v - s.startBelly) + ' cm since start' : 'Set start belly in Settings') : 'Measure weekly')}
    ${kpi('This week avg', U.n1(ws.thisWk), 'kg', ws.wkDelta != null ? U.sign(ws.wkDelta) + ' kg vs last week' : 'Needs 2 weeks of data')}
    ${kpi('Consistency streak', st.streak, 'days', 'Best ' + st.bestStreak + ' · ≥60% checklist', 'lime')}
  </div>

  ${homeCheat(d)}
  <div class="grid lg-2" style="margin-top:14px">
    <div class="card">
      <div class="card-h"><h3>This week · ${C.fmt(wk.ws)} – ${C.fmt(wk.we)}</h3></div>
      <div class="barrow"><span class="lbl">Workouts</span>${U.bar(wk.rtPlan ? wk.rtDone / wk.rtPlan : 0)}<span class="small num">${wk.rtDone}/${wk.rtPlan}</span></div>
      <div class="barrow"><span class="lbl">Cardio</span>${U.bar(wk.cPlan ? wk.cDone / wk.cPlan : 0, 'teal')}<span class="small num">${wk.cDone}/${wk.cPlan}</span></div>
      <div class="barrow"><span class="lbl">Protein</span>${U.bar(wk.proteinDays / 7, 'blue')}<span class="small num">${wk.proteinDays}/7 d</span></div>
      <div class="barrow"><span class="lbl">Score</span>${U.bar(wk.score || 0, 'violet')}<span class="small num">${wk.score != null ? Math.round(wk.score * 100) + '%' : '—'}</span></div>
      <div class="divider"></div>
      <div class="small" style="font-weight:650;margin-bottom:6px">Weekly challenge ${ch.done ? '<span class="chip lime">Complete</span>' : ''}</div>
      <div class="muted small" style="margin-bottom:6px">${esc(ch.text)}</div>
      ${U.bar(ch.pct, 'amber')}<div class="tiny dim num" style="margin-top:4px">${U.n0(ch.val)} / ${U.n0(ch.target)}</div>
    </div>
    <div class="card">
      <div class="card-h"><h3>Progress level</h3><button class="btn sm ghost" data-act="goTf" data-t="achievements">Achievements ›</button></div>
      <div class="lvl"><div class="lv">${st.level}</div><div style="flex:1"><div style="font-weight:750">${esc(st.levelName)}</div><div class="small dim num">${U.n0(st.xp)} XP${st.levelNext ? ' · ' + U.n0(st.levelNext - st.xp) + ' to next level' : ' · max level'}</div>${U.bar(lvlPct)}</div></div>
      <div class="grid g3" style="margin-top:14px;gap:8px">
        ${mini('Workout streak', st.workoutStreak)}${mini('Nutrition streak', st.nutritionStreak)}${mini('Badges', C.badges().filter(b => b.on).length + '/' + BADGES.length)}
      </div>
      <div class="mstones">${(() => { const last = MILESTONE_DAYS[MILESTONE_DAYS.length - 1]; return '<div class="fill" data-anim-width style="width:calc((100% - 24px) * ' + Math.max(0, Math.min(1, day / last)) + ')"></div>'; })()}
        ${(() => { const earned = new Set(C.badges().filter(b => b.on).map(b => b.id)); return [30, 60, 90, 180, 300].map(m => `<div class="mstone ${earned.has('day' + m) ? 'on' : ''}" title="${earned.has('day' + m) ? 'Earned' : day >= m ? 'Reached, not earned (needs 80% logged + 70% workouts)' : 'Upcoming'}" style="position:absolute;left:calc((100% - 26px) * ${m / 300})"><div class="dot">${earned.has('day' + m) ? '✓' : ''}</div><div class="ml">D${m}</div></div>`).join(''); })()}
        <div style="height:46px"></div>
      </div>
    </div>
  </div>

  <div class="card" style="margin-top:14px">
    <div class="card-h"><h3>Today's plan</h3><span class="chip">${esc(sessName)}</span></div>
    <div class="muted">${esc(p.phase.focus)}</div>
    ${p.rt ? '<div class="btns" style="margin-top:12px"><button class="btn pri" data-act="go" data-v="train">' + (C.rtDone(d) ? 'View ' : 'Start ') + esc(SESSION_NAMES[p.rt]) + ' session</button><button class="btn" data-act="cardioForm" data-k="treadmill">Log treadmill</button></div>' : '<div class="btns" style="margin-top:12px">' + (p.rest ? '<button class="btn pri" data-act="go" data-v="review">Open weekly review</button>' : '<button class="btn" data-act="cardioForm" data-k="treadmill">Log treadmill</button>') + (p.swim ? '<button class="btn" data-act="cardioForm" data-k="swim">Log swim</button>' : '') + '</div>'}
  </div>`;
};
function homeCheat(d) {
  const c = C.cheat(d); if (!c.on) return '';
  const s = C.S(), planned = Math.min(c.cap, c.cycleDays * s.cheatBank);
  if (c.today) return `<div class="card" style="margin-top:14px;border-color:rgba(255,181,71,.45);background:linear-gradient(135deg,rgba(255,181,71,.10),var(--s1) 60%)">
    <div class="card-h"><h3>🍽 Cheat meal day</h3><span class="chip amber">Budget ${c.dayTarget.toLocaleString()} kcal</span></div>
    <div class="grid g3" style="gap:8px">${mini('Day budget', c.dayTarget.toLocaleString())}${mini('Eaten so far', c.eaten.toLocaleString())}${mini(c.left >= 0 ? 'Left today' : 'Over budget', Math.abs(c.left).toLocaleString())}</div>
    <div class="barrow" style="margin-top:10px"><span class="lbl">Used</span>${U.bar(c.eaten / c.dayTarget, c.left < 0 ? 'red' : 'amber')}<span class="small num">${Math.round(c.eaten / c.dayTarget * 100)}%</span></div>
    <div class="small muted" style="margin-top:8px">Normal-day base ${c.base.toLocaleString()} + ${c.bank.toLocaleString()} kcal banked over the last ${c.cycleDays} days. Staying within this keeps your fortnightly deficit intact. Keep protein near ${s.protein} g; go easy on salt (BP, water weight).</div>
    <div class="btns" style="margin-top:10px"><button class="btn pri" data-act="addfood" data-meal="Cheat meal">+ Log cheat meal</button></div></div>`;
  const near = c.daysTo <= 3;
  return `<div class="card" style="margin-top:14px${near ? ';border-color:rgba(255,181,71,.45)' : ''}"><div class="card-h"><h3>Next cheat meal</h3><span class="chip ${near ? 'amber' : ''}">${esc(C.fmt(c.next, { weekday: 'short', day: 'numeric', month: 'short' }))} · in ${c.daysTo} day${c.daysTo === 1 ? '' : 's'}</span></div>
    <div class="barrow"><span class="lbl">Banked</span>${U.bar(c.bankSoFar / planned, 'amber')}<span class="small num">${c.bankSoFar.toLocaleString()} / ~${planned.toLocaleString()} kcal</span></div>
    <div class="kpi" style="margin-top:10px"><div class="l">${near ? 'Free calories for your cheat meal' : 'Projected cheat-meal allowance'}</div><div class="v num">≈ ${c.mealBudget.toLocaleString()}<small>kcal</small></div>
    <div class="d dim">Cheat-day total ${c.dayTarget.toLocaleString()} (base ${c.base.toLocaleString()} + ~${c.bank.toLocaleString()} banked) − your usual other meals ~${c.usualOther.toLocaleString()}. Assumes you stay on ${s.kcal.toLocaleString()} kcal until then.</div></div>
    ${c.logged < diffDone(c) ? '<div class="tiny dim" style="margin-top:6px">Only logged days bank calories — unlogged days count as zero.</div>' : ''}</div>`;
}
function diffDone(c) { return Math.max(0, c.cycleDays - c.daysTo); }
function homeWatch(d) {
  if (typeof HK === 'undefined') return '';
  const m = HK.dayAll(d), ws = HK.workouts(), last = ws.filter(w => w.date <= d).slice(-1)[0], s = C.S();
  if (!HK.lastReceived()) return '<div class="card" style="margin-top:14px"><div class="card-h"><h3>Apple Watch</h3><button class="btn sm" data-act="go" data-v="health">Connect ›</button></div><div class="small muted">Connect Apple Health to bring in steps, active calories, workouts, heart rate and sleep automatically.</div></div>';
  return `<div class="card" style="margin-top:14px"><div class="card-h"><h3>Apple Watch · ${esc(d === C.today() ? 'today' : C.fmt(d))}</h3><button class="btn sm ghost" data-act="go" data-v="health">Details ›</button></div>
    <div class="grid g4" style="gap:8px">${mini('Steps', m.steps ? U.n0(m.steps.v) : '—')}${mini('Active kcal', m.active ? U.n0(m.active.v) : '—')}${mini('Exercise min', m.exercise ? U.n0(m.exercise.v) : '—')}${mini('Resting HR', m.rhr ? U.n0(m.rhr.v) : '—')}</div>
    ${m.steps ? '<div class="barrow" style="margin-top:10px"><span class="lbl">Steps</span>' + U.bar(m.steps.v / s.steps, 'teal') + '<span class="small num">' + U.n0(m.steps.v) + ' / ' + s.steps.toLocaleString() + '</span></div>' : ''}
    ${last ? '<div class="small muted" style="margin-top:8px">Latest workout: <b>' + esc(last.name) + '</b> · ' + C.fmt(last.date) + ' ' + esc(last.start ? last.start.time : '') + ' · ' + U.n0(last.durMin) + ' min' + (last.kcal != null ? ' · ' + U.n0(last.kcal) + ' kcal' : '') + (last.avgHR ? ' · avg ' + U.n0(last.avgHR) + ' bpm' : '') + '</div>' : ''}</div>`;
}
function kpi(l, v, unit, d, cls) { return '<div class="card kpi"><div class="l">' + esc(l) + '</div><div class="v num ' + (cls || '') + '">' + v + '<small>' + esc(unit || '') + '</small></div><div class="d dim">' + esc(d || '') + '</div></div>'; }
function mini(l, v) { return '<div style="background:var(--bg2);border-radius:12px;padding:10px;text-align:center"><div style="font-size:20px;font-weight:800" class="num mv">' + v + '</div><div class="tiny dim" style="text-transform:uppercase;letter-spacing:.05em;font-weight:650">' + esc(l) + '</div></div>'; }
A.kpi = kpi; A.mini = mini;

/* ================= WEIGHT / WATER / STEPS quick forms ================= */
async function addWater(ml) {
  const id = 'water:' + A.date, cur = C.waterMl(A.date);
  const nv = Math.max(0, cur + ml);
  await Store.put({ id, kind: 'water', date: A.date, data: { ml: nv } });
  U.toast((ml > 0 ? '+' : '') + ml + ' ml · ' + (nv / 1000).toFixed(2) + ' L ' + dateLbl());
}
A.addWater = addWater;
Object.assign(A.acts, {
  water250: () => addWater(250),
  water: el => addWater(+el.dataset.ml),
  waterSet: () => {
    const sh = U.modal('Set water total', '<div class="field"><label>Total for ' + dateLbl() + ' (ml)</label><input class="inp big num" id="wv" inputmode="numeric" value="' + C.waterMl(A.date) + '"></div><button class="btn pri block" id="ws">Save</button>');
    sh.querySelector('#ws').onclick = async () => { try { const v = U.num(sh.querySelector('#wv').value, 'Water', 0, 12000); await Store.put({ id: 'water:' + A.date, kind: 'water', date: A.date, data: { ml: v } }); U.close(); U.toast('Water saved'); } catch (e) { U.toast(e.message, 'err'); } };
  },
  weigh: () => {
    const r = Store.get('weight:' + A.date), last = C.weights().slice(-1)[0];
    const sh = U.modal('Weigh-in · ' + dateLbl(), `<div class="field"><label>Body weight (kg)</label><input class="inp big num" id="wkg" inputmode="decimal" autofocus placeholder="${last ? last.kg : '160.0'}" value="${r ? r.data.kg : ''}"></div>
      <div class="small dim">Morning, after the toilet, before food or water. Single readings swing 1–3 kg — the 7-day average is what counts.</div>
      <div class="field"><label>Note (optional)</label><input class="inp" id="wnote" placeholder="e.g. salty dinner, poor sleep" value="${r ? esc(r.data.note || '') : ''}"></div>
      <div class="btns">${r ? '<button class="btn danger" id="wdel">Delete</button>' : ''}<button class="btn pri" id="wsave" style="flex:1">Save weight</button></div>`);
    const inp = sh.querySelector('#wkg');
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') sh.querySelector('#wsave').click(); });
    sh.querySelector('#wsave').onclick = async () => {
      try {
        const kg = U.num(inp.value, 'Weight', 40, 350);
        if (last && Math.abs(kg - last.kg) > 6 && !(await U.confirmBox('Check that number', kg + ' kg is ' + Math.abs(kg - last.kg).toFixed(1) + ' kg away from your last entry (' + last.kg + ' kg). Save anyway?', 'Save'))) return;
        await Store.put({ id: 'weight:' + A.date, kind: 'weight', date: A.date, data: { kg: Math.round(kg * 10) / 10, note: (sh.querySelector('#wnote') || {}).value || '' } });
        U.close(); U.toast('Weight saved · ' + kg + ' kg');
      } catch (e) { U.toast(e.message, 'err'); }
    };
    const del = sh.querySelector('#wdel'); if (del) del.onclick = async () => { await Store.remove('weight:' + A.date); U.close(); U.toast('Weight entry deleted'); };
  },
  stepsForm: () => {
    const cur = C.stepsOn(A.date);
    const sh = U.modal('Steps · ' + dateLbl(), '<div class="field"><label>Total steps (from your phone/watch)</label><input class="inp big num" id="stv" inputmode="numeric" autofocus value="' + (cur || '') + '"></div><button class="btn pri block" id="sts">Save</button>');
    sh.querySelector('#sts').onclick = async () => { try { const v = U.num(sh.querySelector('#stv').value, 'Steps', 0, 80000); await Store.put({ id: 'steps:' + A.date, kind: 'steps', date: A.date, data: { n: Math.round(v) } }); U.close(); U.toast('Steps saved'); } catch (e) { U.toast(e.message, 'err'); } };
  }
});

/* ================= FOOD ================= */
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Cheat meal'];
const mealsFor = date => C.isCheatDay(date) || C.foods(date).some(r => r.data.meal === 'Cheat meal') ? MEALS : MEALS.slice(0, 4);
function foodLib() {
  const seed = FOOD_SEED.map((f, i) => ({ id: 'seed:' + i, name: f[0], per100: { kcal: f[1], p: f[2], c: f[3], f: f[4], fib: f[5], caf: f[8] || 0 }, servingG: f[6], servingLabel: f[7], src: 'Estimate (USDA-based)', est: true }));
  const mine = Store.list('myfood').map(r => Object.assign({ id: r.id, mine: true }, r.data));
  return { seed, mine };
}
function recentFoods() {
  const seen = new Set(), out = [];
  const all = Store.list('food').slice().reverse();
  for (const r of all) { const k = r.data.name.toLowerCase(); if (seen.has(k) || !r.data.per100) continue; seen.add(k); out.push({ id: 'recent:' + r.id, name: r.data.name, per100: r.data.per100, servingG: r.data.servingG || 100, servingLabel: r.data.servingLabel || 'serving', src: r.data.src, est: r.data.est, lastG: r.data.grams }); if (out.length >= 25) break; }
  return out;
}
function macrosFor(per100, g) { const k = g / 100; return { kcal: per100.kcal * k, p: per100.p * k, c: per100.c * k, f: per100.f * k, fib: (per100.fib || 0) * k, caf: (per100.caf || 0) * k }; }

A.views.food = () => {
  const t = tabOf('food', 'today');
  return '<div class="section" style="margin-top:0"><h2>Nutrition</h2><span class="dim small">' + esc(C.fmtLong(A.date)) + '</span></div>' + tabs('food', [['today', 'Log'], ['history', 'History'], ['myfoods', 'My foods & meals']], 'today') + (t === 'history' ? foodHistory() : t === 'myfoods' ? myFoodsView() : foodToday());
};
function foodToday() {
  const s0 = C.S(), kr = C.kcalRange(A.date, s0), s = Object.assign({}, s0, { kcal: kr.target }), ft = C.foodTotals(A.date), items = C.foods(A.date), wt = C.waterTarget(A.date, s), wm = C.waterMl(A.date), caf = C.caffeine(A.date);
  const rem = (v, t) => Math.round(t - v);
  const ch = C.cheat(A.date);
  const cheatNote = !ch.on ? '' : ch.today ? `<div class="note warn" style="margin-bottom:14px">🍽 <b>Cheat meal day.</b> Today\u2019s budget is <b>${ch.dayTarget.toLocaleString()} kcal</b> (base ${ch.base.toLocaleString()} + ${ch.bank.toLocaleString()} banked). ${ch.left >= 0 ? ch.left.toLocaleString() + ' kcal left.' : Math.abs(ch.left).toLocaleString() + ' kcal over — that only trims this fortnight\u2019s deficit; tomorrow is a normal day.'} Log it under “Cheat meal”.</div>` : ch.daysTo <= 3 ? `<div class="note" style="margin-bottom:14px">Cheat meal ${ch.daysTo === 1 ? 'tomorrow' : 'in ' + ch.daysTo + ' days'} (${C.fmt(ch.next, { weekday: 'short', day: 'numeric', month: 'short' })}): about <b>${ch.mealBudget.toLocaleString()} kcal</b> free for it if you stay on target until then. Banked so far: ${ch.bankSoFar.toLocaleString()} kcal.</div>` : '';
  return cheatNote + `<div class="grid lg-2">
    <div class="card">
      <div class="rings">
        <div>${U.ring(ft.kcal / s.kcal, 108, 10, 'var(--lime)', '<b class="num">' + U.n0(ft.kcal) + '</b>', 'of ' + s.kcal)}<div class="ringlbl">${rem(ft.kcal, s.kcal) >= 0 ? U.n0(rem(ft.kcal, s.kcal)) + ' kcal left' : U.n0(-rem(ft.kcal, s.kcal)) + ' kcal over'}</div></div>
        <div>${U.ring(ft.p / s.protein, 84, 8, 'var(--teal)', '<b class="num">' + U.n0(ft.p) + '</b>', 'P / ' + s.protein)}<div class="ringlbl">${Math.max(0, rem(ft.p, s.protein))} g left</div></div>
        <div>${U.ring(ft.c / s.carbs, 84, 8, 'var(--blue)', '<b class="num">' + U.n0(ft.c) + '</b>', 'C / ' + s.carbs)}<div class="ringlbl">${rem(ft.c, s.carbs)} g left</div></div>
        <div>${U.ring(ft.f / s.fat, 84, 8, 'var(--amber)', '<b class="num">' + U.n0(ft.f) + '</b>', 'F / ' + s.fat)}<div class="ringlbl">${rem(ft.f, s.fat)} g left</div></div>
      </div>
      <div class="barrow" style="margin-top:14px"><span class="lbl">Fibre</span>${U.bar(ft.fib / s.fibre, 'violet')}<span class="small num">${U.n0(ft.fib)} / ${s.fibre} g</span></div>
      <div class="barrow"><span class="lbl">Caffeine</span>${U.bar(caf / s.caffeineCap, caf > s.caffeineCap ? 'red' : 'amber')}<span class="small num">${caf} / ${s.caffeineCap} mg</span></div>
    </div>
    <div class="card">
      <div class="card-h"><h3>Water</h3><button class="btn sm ghost" data-act="waterSet">Edit total</button></div>
      <div style="display:flex;align-items:center;gap:16px">${U.ring(wm / wt, 92, 9, 'var(--blue)', '<b class="num">' + (wm / 1000).toFixed(2) + '</b>', 'of ' + (wt / 1000).toFixed(1) + ' L')}
        <div class="btns" style="flex:1"><button class="btn" data-act="water" data-ml="250">+250</button><button class="btn" data-act="water" data-ml="500">+500</button><button class="btn" data-act="water" data-ml="1000">+1 L</button><button class="btn ghost" data-act="water" data-ml="-250">−250</button></div></div>
      <div class="small dim" style="margin-top:10px">${C.planFor(A.date, s).swim ? 'Swim/sauna day — target raised to ' + (wt / 1000).toFixed(2) + ' L.' : 'Jeddah heat + creatine: keep it steady through the day.'}</div>
    </div>
  </div>
  <div class="card" style="margin-top:14px">
    ${mealsFor(A.date).map(m => { const its = items.filter(i => i.data.meal === m); const k = its.reduce((a, i) => a + (+i.data.kcal || 0), 0), pr = its.reduce((a, i) => a + (+i.data.p || 0), 0);
      return `<div class="meal"><div class="meal-h"><div><b>${m}</b> <span class="small dim num">${its.length ? U.n0(k) + ' kcal · ' + U.n0(pr) + ' g P' : ''}</span></div><div class="btns">${its.length ? '<button class="btn sm ghost" data-act="saveTpl" data-meal="' + m + '">Save as meal</button>' : ''}<button class="btn sm" data-act="addfood" data-meal="${m}">+ Add</button></div></div>
      ${its.map(i => `<div class="fitem" data-act="editfood" data-id="${i.id}"><div class="grow"><div class="n">${esc(i.data.name)}${i.data.est ? '<span class="est">EST</span>' : ''}</div><div class="m num">${U.n0(i.data.grams)} g · P ${U.n1(i.data.p)} · C ${U.n1(i.data.c)} · F ${U.n1(i.data.f)}</div></div><div class="k num">${U.n0(i.data.kcal)}</div></div>`).join('') || '<div class="dim small" style="padding:4px 2px 8px">Nothing logged</div>'}</div>`; }).join('')}
    <div class="btns" style="margin-top:6px"><button class="btn sm" data-act="copyDay">Copy yesterday's food</button><button class="btn sm" data-act="useTpl">Add a saved meal</button></div>
  </div>
  <div class="small dim" style="margin-top:10px">Values marked <span class="est">EST</span> are labelled estimates (USDA-based or typical labels). Tap any item to correct it with your exact label values.</div>`;
}
function foodHistory() {
  const s = C.S(), td = C.today(), days = C.range(C.addDays(td, -13), td);
  const tot = days.map(d => ({ d, t: C.foodTotals(d) }));
  const weeks = []; for (let i = 0; i < 8; i++) { const ws = C.addDays(C.weekStart(td), -7 * (7 - i)); const wd = C.range(ws, C.addDays(ws, 6)).filter(d => d <= td && C.foods(d).length); if (!wd.length) { weeks.push({ ws, k: 0, p: 0, n: 0 }); continue; } weeks.push({ ws, k: wd.reduce((a, d) => a + C.foodTotals(d).kcal, 0) / wd.length, p: wd.reduce((a, d) => a + C.foodTotals(d).p, 0) / wd.length, n: wd.length }); }
  return `<div class="grid g2 stack">
    <div class="card"><div class="card-h"><h3>Calories · last 14 days</h3></div>${U.barChart(tot.map(x => ({ label: C.fmt(x.d, { day: 'numeric' }), v: x.t.kcal, color: C.isCheatDay(x.d) ? 'var(--violet)' : x.t.kcal > s.kcalMax ? 'var(--amber)' : 'var(--lime)' })), { target: s.kcal, empty: 'Log food to see history.' })}</div>
    <div class="card"><div class="card-h"><h3>Protein · last 14 days</h3></div>${U.barChart(tot.map(x => ({ label: C.fmt(x.d, { day: 'numeric' }), v: x.t.p, color: x.t.p >= s.protein * 0.9 ? 'var(--teal)' : 'var(--s3)' })), { target: s.protein })}</div>
  </div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Weekly averages (logged days)</h3></div>
    <div class="tblwrap"><table class="tbl num"><tr><th>Week of</th><th>Days</th><th>Avg kcal</th><th>Avg protein</th></tr>${weeks.slice().reverse().map(w => `<tr><td>${C.fmt(w.ws)}</td><td>${w.n}</td><td>${w.n ? U.n0(w.k) : '—'}</td><td>${w.n ? U.n0(w.p) + ' g' : '—'}</td></tr>`).join('')}</table></div></div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Daily detail</h3></div>
    <div class="tblwrap"><table class="tbl num"><tr><th>Date</th><th>kcal</th><th>P</th><th>C</th><th>F</th><th>Fibre</th><th>Water</th></tr>${tot.slice().reverse().map(x => `<tr data-act="gofoodday" data-d="${x.d}" style="cursor:pointer"><td>${C.fmt(x.d, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td>${x.t.n ? U.n0(x.t.kcal) : '—'}</td><td>${x.t.n ? U.n0(x.t.p) : '—'}</td><td>${x.t.n ? U.n0(x.t.c) : '—'}</td><td>${x.t.n ? U.n0(x.t.f) : '—'}</td><td>${x.t.n ? U.n0(x.t.fib) : '—'}</td><td>${(C.waterMl(x.d) / 1000).toFixed(1)} L</td></tr>`).join('')}</table></div></div>`;
}
function myFoodsView() {
  const { mine } = foodLib(); const tpls = Store.list('mealtpl');
  return `<div class="grid g2 stack"><div class="card"><div class="card-h"><h3>My foods (${mine.length})</h3><button class="btn sm" data-act="newMyFood">+ New food</button></div>
    <div class="list">${mine.map(f => `<div class="row tap" data-act="editMyFood" data-id="${f.id}"><div class="grow"><div class="ttl">${esc(f.name)}</div><div class="small dim num">per 100 g: ${U.n0(f.per100.kcal)} kcal · P ${U.n1(f.per100.p)} · C ${U.n1(f.per100.c)} · F ${U.n1(f.per100.f)}</div></div><span class="go dim">›</span></div>`).join('') || '<div class="empty"><b>No custom foods yet</b>Add your exact labels (protein milk, your whey, home dishes) for precise logging.</div>'}</div></div>
    <div class="card"><div class="card-h"><h3>Saved meals (${tpls.length})</h3></div>
    <div class="list">${tpls.map(t => `<div class="row"><div class="grow"><div class="ttl">${esc(t.data.name)}</div><div class="small dim num">${t.data.items.length} items · ${U.n0(t.data.items.reduce((a, i) => a + i.kcal, 0))} kcal · ${U.n0(t.data.items.reduce((a, i) => a + i.p, 0))} g P</div></div><button class="btn sm danger" data-act="delTpl" data-id="${t.id}">Delete</button></div>`).join('') || '<div class="empty"><b>No saved meals</b>Log a meal, then tap “Save as meal” to reuse it in one tap.</div>'}</div></div></div>`;
}

function foodForm(sh, food, existing) {
  // food: {name, per100, servingG, servingLabel, src, est}
  const g0 = existing ? existing.data.grams : (food.lastG || food.servingG || 100);
  const meal0 = existing ? existing.data.meal : (A.pendingMeal || guessMeal());
  const MEALS_HERE = mealsFor(existing ? existing.date : A.date).concat(meal0 === 'Cheat meal' && !mealsFor(A.date).includes('Cheat meal') ? ['Cheat meal'] : []);
  sh.querySelector('.stack').innerHTML = `
    <div><div style="font-weight:700;font-size:16px">${esc(food.name)} ${food.est ? '<span class="est">EST</span>' : ''}</div><div class="small dim">${esc(food.src || '')} · per 100 g: ${U.n0(food.per100.kcal)} kcal, P ${U.n1(food.per100.p)}, C ${U.n1(food.per100.c)}, F ${U.n1(food.per100.f)}</div></div>
    <div class="frow">
      <div class="field"><label>Amount</label><input class="inp num" id="fq" inputmode="decimal" value="${g0}"></div>
      <div class="field"><label>Unit</label><select class="inp" id="fu"><option value="g">grams</option><option value="s">${esc(food.servingLabel || 'serving')} (${food.servingG || 100} g)</option></select></div>
      <div class="field"><label>Meal</label><select class="inp" id="fm">${MEALS_HERE.map(m => '<option ' + (m === meal0 ? 'selected' : '') + '>' + m + '</option>').join('')}</select></div>
    </div>
    <div class="card flat num" id="fprev" style="padding:12px"></div>
    <details><summary class="small muted" style="cursor:pointer">Edit nutrition values (per 100 g)</summary>
      <div class="frow" style="margin-top:10px">${['kcal', 'p', 'c', 'f', 'fib', 'caf'].map(k => '<div class="field"><label>' + ({ kcal: 'kcal', p: 'Protein g', c: 'Carbs g', f: 'Fat g', fib: 'Fibre g', caf: 'Caffeine mg' })[k] + '</label><input class="inp num" data-p100="' + k + '" inputmode="decimal" value="' + (food.per100[k] || 0) + '"></div>').join('')}</div>
      <label class="small" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="fsave"> Save to My foods for next time</label>
    </details>
    <div class="btns">${existing ? '<button class="btn danger" id="fdel">Delete</button>' : ''}<button class="btn pri" id="fok" style="flex:1">${existing ? 'Update' : 'Add to log'}</button></div>`;
  const per = () => { const o = {}; sh.querySelectorAll('[data-p100]').forEach(i => o[i.dataset.p100] = Number(i.value) || 0); return o; };
  const grams = () => { const q = Number(sh.querySelector('#fq').value) || 0; return sh.querySelector('#fu').value === 's' ? q * (food.servingG || 100) : q; };
  const upd = () => { const m = macrosFor(per(), grams()); sh.querySelector('#fprev').innerHTML = '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><span><b style="font-size:20px">' + U.n0(m.kcal) + '</b> kcal</span><span>P <b>' + U.n1(m.p) + '</b></span><span>C <b>' + U.n1(m.c) + '</b></span><span>F <b>' + U.n1(m.f) + '</b></span><span class="dim">' + U.n0(grams()) + ' g</span></div>'; };
  sh.querySelectorAll('input,select').forEach(i => i.addEventListener('input', upd)); upd();
  sh.querySelector('#fok').onclick = async () => {
    try {
      const g = U.num(grams(), 'Amount', 0.1, 5000); const p100 = per();
      U.num(p100.kcal, 'kcal per 100 g', 0, 950); U.num(p100.p, 'Protein', 0, 100); U.num(p100.c, 'Carbs', 0, 100); U.num(p100.f, 'Fat', 0, 100);
      const m = macrosFor(p100, g);
      const edited = JSON.stringify(p100) !== JSON.stringify(Object.assign({ fib: 0, caf: 0 }, food.per100));
      const data = { meal: sh.querySelector('#fm').value, name: food.name, grams: Math.round(g * 10) / 10, per100: p100, servingG: food.servingG, servingLabel: food.servingLabel, src: edited ? 'Edited by you' : food.src, est: edited ? false : !!food.est,
        kcal: Math.round(m.kcal), p: Math.round(m.p * 10) / 10, c: Math.round(m.c * 10) / 10, f: Math.round(m.f * 10) / 10, fib: Math.round(m.fib * 10) / 10, caf: Math.round(m.caf) };
      await Store.put({ id: existing ? existing.id : undefined, kind: 'food', date: existing ? existing.date : A.date, data });
      if (sh.querySelector('#fsave').checked) await Store.put({ kind: 'myfood', date: null, data: { name: food.name, per100: p100, servingG: food.servingG || 100, servingLabel: food.servingLabel || 'serving', src: 'My food', est: false } });
      U.close(); U.toast(existing ? 'Updated' : 'Added · ' + U.n0(m.kcal) + ' kcal, ' + U.n1(m.p) + ' g protein');
    } catch (e) { U.toast(e.message, 'err'); }
  };
  const del = sh.querySelector('#fdel'); if (del) del.onclick = async () => { await Store.remove(existing.id); U.close(); U.toast('Food entry deleted'); };
}

Object.assign(A.acts, {
  gofoodday: el => { A.date = el.dataset.d; A.tab.food = 'today'; render(); },
  addfood: el => {
    A.pendingMeal = el.dataset.meal || guessMeal();
    const sh = U.modal('Add food · ' + A.pendingMeal, `<div class="searchbox">${U.I.search}<input class="inp" id="fs" placeholder="Search foods (chicken, rice, eggs…)" autocomplete="off" autofocus></div>
      <div class="btns"><button class="btn sm" id="fonline">Search online (Open Food Facts)</button><button class="btn sm" id="fmanual">Manual entry</button></div>
      <div class="list" id="fres" style="max-height:52vh;overflow-y:auto"></div>`);
    const lib = foodLib(), rec = recentFoods();
    const pool = [...rec, ...lib.mine, ...lib.seed];
    let results = [];
    const show = q => {
      q = (q || '').toLowerCase().trim();
      const seen = new Set();
      results = (q ? pool.filter(f => q.split(/\s+/).every(w => f.name.toLowerCase().includes(w))) : [...rec.slice(0, 10), ...lib.mine, ...lib.seed.slice(0, 25)]).filter(f => { const k = f.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 60);
      sh.querySelector('#fres').innerHTML = (q ? '' : '<div class="tiny dim" style="padding:6px 2px">RECENT · MY FOODS · COMMON</div>') + results.map((f, i) => `<div class="row tap" data-i="${i}"><div class="grow"><div class="ttl">${esc(f.name)}${f.est ? '<span class="est">EST</span>' : ''}</div><div class="small dim num">${f.id.startsWith('recent') ? 'Recent · ' : f.mine ? 'My food · ' : ''}${U.n0(f.per100.kcal)} kcal · P ${U.n1(f.per100.p)} per 100 g</div></div><span class="lime">＋</span></div>`).join('') + (!results.length ? '<div class="empty"><b>No match</b>Try “Search online” or “Manual entry”.</div>' : '');
      sh.querySelectorAll('#fres [data-i]').forEach(r => r.onclick = () => foodForm(sh, results[+r.dataset.i]));
    };
    sh.querySelector('#fs').addEventListener('input', e => show(e.target.value)); show('');
    sh.querySelector('#fmanual').onclick = () => manualFood(sh, sh.querySelector('#fs').value);
    sh.querySelector('#fonline').onclick = async () => {
      const q = sh.querySelector('#fs').value.trim(); if (q.length < 2) { U.toast('Type a food name first', 'err'); return; }
      if (!navigator.onLine) { U.toast('You are offline — use manual entry', 'err'); return; }
      sh.querySelector('#fres').innerHTML = '<div class="empty">Searching Open Food Facts…</div>';
      try {
        const res = await fetch('https://world.openfoodfacts.org/cgi/search.pl?search_terms=' + encodeURIComponent(q) + '&search_simple=1&action=process&json=1&page_size=25&fields=product_name,brands,nutriments,serving_quantity,serving_size');
        const j = await res.json();
        results = (j.products || []).filter(p => p.product_name && p.nutriments && p.nutriments['energy-kcal_100g'] != null).map(p => ({ id: 'off', name: p.product_name + (p.brands ? ' — ' + p.brands.split(',')[0] : ''), per100: { kcal: +p.nutriments['energy-kcal_100g'] || 0, p: +p.nutriments.proteins_100g || 0, c: +p.nutriments.carbohydrates_100g || 0, f: +p.nutriments.fat_100g || 0, fib: +p.nutriments.fiber_100g || 0, caf: 0 }, servingG: +p.serving_quantity || 100, servingLabel: p.serving_size || 'serving', src: 'Open Food Facts (community data — check label)', est: true }));
        sh.querySelector('#fres').innerHTML = results.map((f, i) => `<div class="row tap" data-i="${i}"><div class="grow"><div class="ttl">${esc(f.name)}</div><div class="small dim num">${U.n0(f.per100.kcal)} kcal · P ${U.n1(f.per100.p)} · C ${U.n1(f.per100.c)} · F ${U.n1(f.per100.f)} /100 g</div></div><span class="lime">＋</span></div>`).join('') || '<div class="empty"><b>No online results</b>Use manual entry with your label.</div>';
        sh.querySelectorAll('#fres [data-i]').forEach(r => r.onclick = () => foodForm(sh, results[+r.dataset.i]));
      } catch (e) { sh.querySelector('#fres').innerHTML = '<div class="empty"><b>Online search unavailable</b>Use manual entry.</div>'; }
    };
  },
  editfood: el => { const r = Store.get(el.dataset.id); if (!r) return; const sh = U.modal('Edit food', ''); foodForm(sh, { name: r.data.name, per100: r.data.per100 || { kcal: r.data.kcal / r.data.grams * 100, p: r.data.p / r.data.grams * 100, c: r.data.c / r.data.grams * 100, f: r.data.f / r.data.grams * 100 }, servingG: r.data.servingG, servingLabel: r.data.servingLabel, src: r.data.src, est: r.data.est }, r); },
  copyDay: async () => {
    const y = C.addDays(A.date, -1), its = C.foods(y);
    if (!its.length) { U.toast('Nothing logged on ' + C.fmt(y), 'err'); return; }
    if (!(await U.confirmBox('Copy food', 'Copy ' + its.length + ' items from ' + C.fmt(y) + ' to ' + dateLbl() + '?', 'Copy'))) return;
    for (const r of its) await Store.put({ kind: 'food', date: A.date, data: Object.assign({}, r.data, { _t: Date.now() + Math.random() }) }, { silent: true });
    render(); U.toast('Copied ' + its.length + ' items');
  },
  saveTpl: el => {
    const m = el.dataset.meal, its = C.foods(A.date).filter(i => i.data.meal === m);
    const sh = U.modal('Save ' + m + ' as reusable meal', '<div class="field"><label>Meal name</label><input class="inp" id="tn" value="My ' + m.toLowerCase() + '" autofocus></div><div class="small dim">' + its.length + ' items</div><button class="btn pri block" id="ts">Save meal</button>');
    sh.querySelector('#ts').onclick = async () => { const n = sh.querySelector('#tn').value.trim(); if (!n) return U.toast('Name required', 'err'); await Store.put({ kind: 'mealtpl', data: { name: n, items: its.map(i => { const d = Object.assign({}, i.data); delete d._t; return d; }) } }); U.close(); U.toast('Meal saved'); };
  },
  useTpl: () => {
    const tpls = Store.list('mealtpl');
    if (!tpls.length) { U.toast('No saved meals yet — log a meal and tap “Save as meal”', 'err'); return; }
    const sh = U.modal('Add a saved meal', '<div class="field"><label>Add to</label><select class="inp" id="tm">' + MEALS.map(m => '<option ' + (m === guessMeal() ? 'selected' : '') + '>' + m + '</option>').join('') + '</select></div><div class="list">' + tpls.map(t => `<div class="row tap" data-id="${t.id}"><div class="grow"><div class="ttl">${esc(t.data.name)}</div><div class="small dim">${U.n0(t.data.items.reduce((a, i) => a + i.kcal, 0))} kcal · ${U.n0(t.data.items.reduce((a, i) => a + i.p, 0))} g P</div></div><span class="lime">＋</span></div>`).join('') + '</div>');
    sh.querySelectorAll('[data-id]').forEach(r => r.onclick = async () => { const t = Store.get(r.dataset.id); const meal = sh.querySelector('#tm').value; for (const it of t.data.items) await Store.put({ kind: 'food', date: A.date, data: Object.assign({}, it, { meal, _t: Date.now() + Math.random() }) }, { silent: true }); U.close(); render(); U.toast('Added ' + t.data.name); });
  },
  delTpl: async el => { if (await U.confirmBox('Delete saved meal', 'This removes the template only — logged food stays.', 'Delete', true)) { await Store.remove(el.dataset.id); U.toast('Deleted'); } },
  newMyFood: () => { const sh = U.modal('New food', ''); manualFood(sh, '', true); },
  editMyFood: el => {
    const r = Store.get(el.dataset.id); const sh = U.modal('Edit my food', ''); manualFood(sh, r.data.name, true, r);
  }
});
function manualFood(sh, name, libOnly, existing) {
  const d = existing ? existing.data : { name, per100: {}, servingG: 100, servingLabel: 'serving' };
  sh.querySelector('.stack').innerHTML = `<div class="field"><label>Food name</label><input class="inp" id="mn" value="${esc(d.name || '')}" placeholder="e.g. Almarai protein milk 330 ml"></div>
    <div class="small dim">Enter values from the label <b>per 100 g/ml</b>. Tip: if the label shows per serving, divide by the serving grams and ×100.</div>
    <div class="frow">${[['kcal', 'kcal'], ['p', 'Protein g'], ['c', 'Carbs g'], ['f', 'Fat g'], ['fib', 'Fibre g'], ['caf', 'Caffeine mg']].map(k => '<div class="field"><label>' + k[1] + '</label><input class="inp num" data-k="' + k[0] + '" inputmode="decimal" value="' + (d.per100[k[0]] != null ? d.per100[k[0]] : '') + '"></div>').join('')}</div>
    <div class="frow"><div class="field"><label>Serving size (g)</label><input class="inp num" id="msg" inputmode="decimal" value="${d.servingG || 100}"></div><div class="field"><label>Serving name</label><input class="inp" id="msl" value="${esc(d.servingLabel || 'serving')}"></div></div>
    <div class="btns">${existing ? '<button class="btn danger" id="mdel">Delete</button>' : ''}<button class="btn pri" id="mok" style="flex:1">${libOnly ? 'Save food' : 'Continue'}</button></div>`;
  sh.querySelector('#mok').onclick = async () => {
    try {
      const n = sh.querySelector('#mn').value.trim(); if (!n) throw new Error('Food name is required.');
      const p = {}; sh.querySelectorAll('[data-k]').forEach(i => p[i.dataset.k] = i.value === '' ? 0 : U.num(i.value, i.previousElementSibling ? i.closest('.field').querySelector('label').textContent : i.dataset.k, 0, i.dataset.k === 'kcal' ? 950 : i.dataset.k === 'caf' ? 5000 : 100));
      const food = { name: n, per100: p, servingG: U.num(sh.querySelector('#msg').value || 100, 'Serving size', 1, 3000), servingLabel: sh.querySelector('#msl').value || 'serving', src: 'My food', est: false };
      if (libOnly) { await Store.put({ id: existing ? existing.id : undefined, kind: 'myfood', data: food }); U.close(); U.toast('Saved to My foods'); }
      else foodForm(sh, food);
    } catch (e) { U.toast(e.message, 'err'); }
  };
  const del = sh.querySelector('#mdel'); if (del) del.onclick = async () => { await Store.remove(existing.id); U.close(); U.toast('Deleted'); };
}

/* ================= BODY ================= */
const MEAS = [['waist', 'Waist'], ['belly', 'Belly (navel)'], ['chest', 'Chest'], ['shoulders', 'Shoulders'], ['arms', 'Arms'], ['forearms', 'Forearms'], ['thighs', 'Thighs'], ['calves', 'Calves'], ['hips', 'Hips'], ['neck', 'Neck']];
A.MEAS = MEAS;
A.views.body = () => {
  const t = tabOf('body', 'weight');
  return '<div class="section" style="margin-top:0"><h2>Body</h2></div>' + tabs('body', [['weight', 'Weight'], ['measure', 'Measurements'], ['photos', 'Progress photos']], 'weight') + (t === 'measure' ? measureView() : t === 'photos' ? photosView() : weightView());
};
function weightView() {
  const s = C.S(), ws = C.weightSummary(), arr = C.weights(), r = Store.get('weight:' + A.date);
  const from = arr.length ? arr[Math.max(0, arr.length - 90)].date : null;
  const shown = from ? arr.filter(x => x.date >= from) : [];
  const avg = shown.map(x => ({ x: x.date, y: C.roll7(x.date, arr) }));
  const rate = ws.wkDelta != null && ws.lastWk ? -ws.wkDelta / ws.lastWk * 100 : null;
  return `<div class="grid lg-2">
    <div class="card"><div class="card-h"><h3>Weigh-in · ${esc(dateLbl())}</h3></div>
      <div style="display:flex;gap:10px;align-items:stretch"><input class="inp big num" id="qkg" inputmode="decimal" placeholder="${arr.length ? arr[arr.length - 1].kg : '160.0'}" value="${r ? r.data.kg : ''}" style="flex:1"><button class="btn pri" data-act="qweigh" style="min-width:96px">${r ? 'Update' : 'Save'}</button></div>
      <div class="small dim" style="margin-top:8px">Same scale, morning, after the toilet, before food. Judge the 7-day average — not the day.</div></div>
    <div class="grid g2">${A.kpi('7-day average', U.n1(ws.r7), 'kg', ws.last ? 'Latest ' + ws.last.kg + ' kg' : '—')}${A.kpi('Total change', ws.lost != null ? U.sign(-ws.lost) : '—', 'kg', 'vs start ' + U.n1(ws.start) + ' kg', ws.lost > 0 ? 'lime' : '')}${A.kpi('Weekly average', U.n1(ws.thisWk), 'kg', ws.wkDelta != null ? U.sign(ws.wkDelta) + ' kg vs last week' : 'Needs last week')}${A.kpi('Weekly rate', rate != null ? rate.toFixed(2) : '—', '%/wk', 'Healthy: 0.5–1.0%/wk')}</div>
  </div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Weight trend</h3><span class="small dim">last ${shown.length} entries</span></div>
    ${U.lineChart([{ pts: shown.map(x => ({ x: x.date, y: x.kg })), color: 'var(--tx3)', dotsOnly: true, r: 3.2, op: .75 }, { pts: avg, color: 'var(--lime)', width: 3, area: true }], { target: s.targetWeight || null, targetLabel: 'target', empty: 'Log your first weigh-in to start the trend.' })}
    <div class="legend"><span><i style="background:var(--tx3)"></i>Daily scale reading (noise)</span><span><i style="background:var(--lime)"></i>7-day rolling average (signal)</span></div>
    <div class="note info" style="margin-top:12px">Daily readings move 1–3 kg with water, salt, carbs and soreness. Real fat loss shows as the lime line falling over 2–3 weeks, ideally with the waist falling too. Never change calories because of one weigh-in.</div>
  </div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Entries</h3></div><div class="tblwrap"><table class="tbl num"><tr><th>Date</th><th>Weight</th><th>7-day avg</th><th>Note</th><th></th></tr>
    ${arr.slice(-30).reverse().map(x => `<tr><td>${C.fmt(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td><b>${x.kg.toFixed(1)}</b></td><td>${U.n1(C.roll7(x.date, arr))}</td><td class="dim small">${esc((Store.get(x.id).data.note) || '')}</td><td><button class="btn sm ghost" data-act="delw" data-id="${x.id}">Delete</button></td></tr>`).join('') || '<tr><td colspan="5" class="empty">No weigh-ins yet</td></tr>'}</table></div></div>`;
}
function measureView() {
  const s = C.S(), r = Store.get('measure:' + A.date), ms = C.measures(), d = r ? r.data : {};
  const last = ms.length ? ms[ms.length - 1] : null;
  return `<div class="card"><div class="card-h"><h3>Measurements · ${esc(dateLbl())}</h3><span class="small dim">Weekly · same day · relaxed</span></div>
    <div class="frow">${MEAS.map(m => `<div class="field"><label>${m[1]} (cm)</label><input class="inp num" name="${m[0]}" inputmode="decimal" placeholder="${last && last.data[m[0]] ? last.data[m[0]] : ''}" value="${d[m[0]] || ''}"></div>`).join('')}</div>
    <div class="small dim" style="margin-top:8px">Waist: narrowest point / at the navel as you started (146 cm). Belly: around the navel (155 cm). Tape snug, not compressing, after a normal exhale.</div>
    <div class="btns" style="margin-top:12px">${r ? '<button class="btn danger" data-act="delm">Delete</button>' : ''}<button class="btn pri" data-act="savem" style="flex:1">Save measurements</button></div></div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Waist & belly trend</h3></div>
    ${U.lineChart([{ pts: ms.filter(m => m.data.waist).map(m => ({ x: m.date, y: +m.data.waist })), color: 'var(--lime)', dots: true }, { pts: ms.filter(m => m.data.belly).map(m => ({ x: m.date, y: +m.data.belly })), color: 'var(--teal)', dots: true }], { empty: 'Save your first measurements.' })}
    <div class="legend"><span><i style="background:var(--lime)"></i>Waist</span><span><i style="background:var(--teal)"></i>Belly</span></div></div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>History</h3></div><div class="tblwrap"><table class="tbl num"><tr><th>Date</th>${MEAS.map(m => '<th>' + m[1].split(' ')[0] + '</th>').join('')}</tr>
    <tr class="dim"><td>Start</td>${MEAS.map(m => '<td>' + ({ waist: s.startWaist, belly: s.startBelly, chest: s.startChest, arms: s.startArms })[m[0]] + '</td>').join('').replace(/undefined|null/g, '—')}</tr>
    ${ms.slice().reverse().map(m => '<tr data-act="gomday" data-d="' + m.date + '" style="cursor:pointer"><td>' + C.fmt(m.date) + '</td>' + MEAS.map(k => '<td>' + (m.data[k[0]] || '—') + '</td>').join('') + '</tr>').join('')}</table></div></div>`;
}
function photosView() {
  const ph = Store.list('photo').slice().reverse();
  const cmp = A.photoCompare;
  return `<div class="card"><div class="card-h"><h3>Add progress photo · ${esc(dateLbl())}</h3><span class="chip">Private</span></div>
    <div class="frow"><div class="field"><label>Pose</label><select class="inp" id="ppose"><option>Front</option><option>Side</option><option>Back</option></select></div>
    <div class="field"><label>Photo</label><input class="inp" type="file" id="pfile" accept="image/*"></div></div>
    <button class="btn pri block" style="margin-top:10px" data-act="savePhoto">Save photo</button>
    <div class="small dim" style="margin-top:8px">Photos stay on this device${Store.syncState().signedIn ? ' and in your private Supabase bucket (owner-only access)' : ''}. Same spot, light, time and clothing each week.</div></div>
  ${cmp.length === 2 ? '<div class="card" style="margin-top:14px"><div class="card-h"><h3>Compare</h3><button class="btn sm" data-act="clearCmp">Clear</button></div><div class="compare" id="cmpbox"></div></div>' : ''}
  <div class="section"><h2>Gallery</h2><span class="small dim">${cmp.length ? 'Select ' + (2 - cmp.length) + ' more to compare' : 'Tap to view · long list = consistency'}</span></div>
  <div class="photos" id="pgrid">${ph.map(p => `<div class="photo" data-act="viewPhoto" data-id="${p.id}" style="${cmp.includes(p.id) ? 'outline:3px solid var(--lime)' : ''}"><img data-pid="${p.id}" alt=""><span>${C.fmt(p.date)} · ${esc(p.data.pose)}</span></div>`).join('') || '<div class="empty" style="grid-column:1/-1"><b>No photos yet</b>Weekly photos catch changes the scale misses.</div>'}</div>`;
}
async function loadPhotos() {
  for (const img of $$('img[data-pid]')) {
    const rec = Store.get(img.dataset.pid); if (!rec) continue;
    try { const b = await Store.fetchPhoto(rec); if (b) img.src = URL.createObjectURL(b); } catch (e) {}
  }
  const box = $('#cmpbox');
  if (box) { box.innerHTML = ''; for (const id of A.photoCompare) { const rec = Store.get(id); if (!rec) continue; const b = await Store.fetchPhoto(rec); box.innerHTML += '<div><img src="' + (b ? URL.createObjectURL(b) : '') + '"><div class="small dim" style="text-align:center;margin-top:4px">' + C.fmt(rec.date) + ' · ' + esc(rec.data.pose) + '</div></div>'; } }
}
Object.assign(A.acts, {
  qweigh: async () => {
    try {
      const kg = U.num($('#qkg').value, 'Weight', 40, 350); const last = C.weights().filter(x => x.date !== A.date).slice(-1)[0];
      if (last && Math.abs(kg - last.kg) > 6 && !(await U.confirmBox('Check that number', kg + ' kg is ' + Math.abs(kg - last.kg).toFixed(1) + ' kg from your previous entry. Save anyway?', 'Save'))) return;
      const cur = Store.get('weight:' + A.date);
      await Store.put({ id: 'weight:' + A.date, kind: 'weight', date: A.date, data: { kg: Math.round(kg * 10) / 10, note: cur ? cur.data.note : '' } }); U.toast('Weight saved · ' + kg + ' kg');
    } catch (e) { U.toast(e.message, 'err'); }
  },
  delw: async el => { if (await U.confirmBox('Delete weigh-in', 'Remove this entry?', 'Delete', true)) { await Store.remove(el.dataset.id); U.toast('Deleted'); } },
  savem: async () => {
    try {
      const v = U.formVals($('#view')); const data = {}; let any = false;
      for (const m of MEAS) { const n = U.num(v[m[0]], m[1], 15, 260, { optional: true }); if (n != null) { data[m[0]] = n; any = true; } }
      if (!any) throw new Error('Enter at least one measurement.');
      await Store.put({ id: 'measure:' + A.date, kind: 'measure', date: A.date, data }); U.toast('Measurements saved');
    } catch (e) { U.toast(e.message, 'err'); }
  },
  delm: async () => { if (await U.confirmBox('Delete measurements', 'Remove measurements for ' + dateLbl() + '?', 'Delete', true)) { await Store.remove('measure:' + A.date); U.toast('Deleted'); } },
  gomday: el => { A.date = el.dataset.d; render(); },
  savePhoto: async () => {
    const f = $('#pfile').files[0]; if (!f) { U.toast('Choose a photo first', 'err'); return; }
    const blob = await U.compressImage(f, 1280, 0.82);
    const id = Store.uuid();
    await Store.putBlob(id, blob);
    await Store.put({ id, kind: 'photo', date: A.date, data: { pose: $('#ppose').value, uploaded: false } });
    U.toast('Photo saved privately');
  },
  viewPhoto: async el => {
    const id = el.dataset.id;
    if (A.photoCompare.length && A.photoCompare.length < 2 && !A.photoCompare.includes(id)) { A.photoCompare.push(id); render(); return; }
    const rec = Store.get(id); const b = await Store.fetchPhoto(rec);
    const sh = U.modal(C.fmtLong(rec.date) + ' · ' + rec.data.pose, '<img style="width:100%;border-radius:14px" src="' + (b ? URL.createObjectURL(b) : '') + '"><div class="btns"><button class="btn danger" id="pdel">Delete</button><button class="btn" id="pcmp" style="flex:1">Compare with another…</button></div>');
    sh.querySelector('#pdel').onclick = async () => { if (await U.confirmBox('Delete photo', 'Delete this photo permanently from this device' + (Store.syncState().signedIn ? ' (and its synced record)' : '') + '?', 'Delete', true)) { await Store.remove(id); A.photoCompare = A.photoCompare.filter(x => x !== id); U.toast('Photo deleted'); } };
    sh.querySelector('#pcmp').onclick = () => { A.photoCompare = [id]; U.close(); render(); U.toast('Now tap a second photo'); };
  },
  clearCmp: () => { A.photoCompare = []; render(); }
});
