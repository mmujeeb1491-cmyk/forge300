/* FORGE 300 — domain calculations (dates, phases, nutrition, weight trend, training, scoring, reviews) */
'use strict';

const C = (() => {
  /* ---------- dates ---------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => iso(new Date());
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
  const diff = (a, b) => Math.round((parse(b) - parse(a)) / 86400000); // b - a in days
  const dow = s => parse(s).getDay();
  const fmt = (s, o) => parse(s).toLocaleDateString('en-GB', o || { day: 'numeric', month: 'short' });
  const fmtLong = s => parse(s).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const weekStart = s => addDays(s, -((dow(s) + 1) % 7)); // most recent Saturday
  const range = (a, b) => { const out = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; };

  /* ---------- settings ---------- */
  /* Settings precedence (v1.4.1):
     1. values saved in the 'settings' record ALWAYS win (synced across devices);
     2. installs created before v1.4.1 keep the values they were already running on (LEGACY), so nothing changes for them;
     3. brand-new installs get NO personal assumptions: profile fields are empty, the New Arrival phase is off, and
        placeholder targets are flagged "not confirmed" until the user saves Profile and Targets. */
  const GENERIC = {
    targetWeight: null, sex: 'male', calFloorPct: 85, cheatOn: true, cheatEvery: 14, cheatBank: 100, cheatCap: 1500,
    fibre: 35, water: 4000, waterSwim: 4750, steps: 7000, stepsGoal: 10000, sleep: 7, caffeineCap: 400, activity: 1.45, deficit: 1000,
    ramadanStart: '2027-02-08', ramadanEnd: '2027-03-09', supps: SUPP_DEFAULTS, favorites: [], units: 'kg'
  };
  const LEGACY = { // exactly what v1.0–v1.4 used when a field had never been saved
    name: 'Moazzam', start: PROGRAM_START_DEFAULT, startWeight: 160, height: 183, age: 26,
    startWaist: 146, startBelly: 155, startChest: 130, startArms: 48,
    kcal: 2700, kcalMin: 2600, kcalMax: 2800, protein: 200, carbs: 295, fat: 80, cheatFirst: '2027-01-01',
    babyOn: true, babyDue: BABY_DUE, profileConfirmed: true, targetsConfirmed: true
  };
  const nextSat = () => { const t = today(); return addDays(t, (6 - dow(t) + 7) % 7); };
  const FRESH = () => ({ // placeholders only — shown as "not confirmed" until saved
    name: '', start: nextSat(), startWeight: null, height: null, age: null, startWaist: null, startBelly: null, startChest: null, startArms: null,
    kcal: 2500, kcalMin: 2400, kcalMax: 2600, protein: 160, carbs: 280, fat: 70, cheatFirst: addDays(nextSat(), 13),
    babyOn: false, babyDue: null, profileConfirmed: false, targetsConfirmed: false
  });
  function installMode(rec) {
    if (rec && rec.data && rec.data.profileVersion === 2) return 'v2';            // saved by a fresh v1.4.1+ install
    const stub = rec && rec.data && Object.keys(rec.data).every(k => k === 'name' || k === '_t');
    if (rec && !stub) return 'legacy';                                              // settings saved by an earlier version
    let f = null; try { f = localStorage.getItem('f3-install'); } catch (e) {}
    return f === 'fresh' ? 'v2' : 'legacy';                                         // never saved: decide by whether data pre-dated v1.4.1
  }
  const DEFAULTS = Object.assign({}, GENERIC, LEGACY); // kept for reference/back-compat
  function S() {
    const r = Store.get('settings');
    return Object.assign({}, GENERIC, installMode(r) === 'legacy' ? LEGACY : FRESH(), r ? r.data : {});
  }
  async function saveS(patch) {
    const cur = Store.get('settings'), mode = installMode(cur);
    // Legacy installs: freeze the values the app is already showing into the record, so they can never change silently later.
    const base = mode === 'legacy' ? Object.assign({}, LEGACY, cur ? cur.data : {}) : Object.assign({ profileVersion: 2 }, cur ? cur.data : {});
    const data = Object.assign(base, patch);
    return Store.put({ id: 'settings', kind: 'settings', date: null, data });
  }

  /* ---------- programme timeline ---------- */
  const dayNum = (date, s) => diff((s || S()).start, date) + 1;
  const weekNum = day => day >= 1 ? Math.floor((day - 1) / 7) + 1 : 0;
  function phases(s) {
    s = s || S();
    const rs = Math.max(23, dayNum(s.ramadanStart, s)), re = Math.max(rs, dayNum(s.ramadanEnd, s));
    const baby = babyActive(s);
    const bd = baby ? dayNum(s.babyDue, s) : 0; // baby phase starts the Saturday of due week (~day 211)
    const babyFrom = baby ? Math.max(re + 30, weekNum(bd) * 7 - 6) : 246, babyTo = baby ? babyFrom + 34 : 245;
    return PHASES.filter(p => baby || p.key !== 'baby').map(p => {
      const q = Object.assign({}, p);
      if (p.key === 'foundation') q.to = rs - 1;
      if (p.key === 'ramadan') { q.from = rs; q.to = re; }
      if (p.key === 'overload') q.from = re + 1;
      if (p.key === 'strength') q.to = babyFrom - 1;
      if (p.key === 'baby') { q.from = babyFrom; q.to = babyTo; }
      if (p.key === 'rebuild') q.from = babyTo + 1;
      if (!baby && p.key === 'strength') q.focus = 'Heavier compounds (5–8 reps), accessories stay in hypertrophy ranges. Deload in week 25.';
      if (!baby && p.key === 'rebuild') q.focus = 'Final fat-loss push, then Day-300 testing week (week 43).';
      return q;
    });
  }
  const babyActive = s => !!(s.babyOn && s.babyDue && /^\d{4}-\d{2}-\d{2}$/.test(s.babyDue));
  function phaseFor(day, s) {
    if (day < 1) return { key: 'pre', name: 'Pre-start', from: -999, to: 0, rir: '3', setDelta: -1, setMult: 1, focus: 'Warm-up days before Day 1. Log freely — practice the routine.' };
    if (day > PROGRAM_DAYS) return { key: 'post', name: 'Beyond 300', from: 301, to: 9999, rir: '1–2', setDelta: 0, setMult: 1, focus: 'Maintenance and new goals.' };
    return phases(s).find(p => day >= p.from && day <= p.to) || PHASES[PHASES.length - 1];
  }
  function planFor(date, s) {
    s = s || S();
    const day = dayNum(date, s), w = weekNum(day), ph = phaseFor(day, s), d = dow(date);
    const base = SCHEDULE[d];
    const p = { date, day, week: w, phase: ph, dow: d, rt: base.rt, tm: base.tm, swim: base.swim, rest: !!base.rest, label: base.label, deload: DELOAD_WEEKS.includes(w), light: babyActive(s) && LIGHT_WEEKS.includes(w), tmOptional: false };
    if (ph.key === 'baby') { p.rt = BABY_SCHEDULE[d] || null; p.swim = false; p.label = p.rt ? SESSION_NAMES[p.rt] + ' (45 min) + walk' : (p.rest ? base.label : 'Walk / recovery'); p.tmOptional = true; }
    if (ph.key === 'ramadan') p.tmOptional = true;
    return p;
  }
  function templateFor(type, date) {
    const pl = planFor(date); const ph = pl.phase;
    return (TEMPLATES[type] || []).map(t => {
      let sets = Math.max(1, Math.round(t.sets * (ph.setMult || 1)) + (ph.setDelta || 0));
      let rir = ph.rir, reps = t.reps;
      if (ph.repShift === 'heavy' && t.heavy) reps = t.heavy;
      if (pl.deload || pl.light) { sets = Math.max(1, Math.round(t.sets * 0.6)); rir = '3'; }
      return { ex: t.ex, sets, reps, rir, rest: t.rest, note: t.note || '' };
    });
  }

  /* ---------- nutrition ---------- */
  function foods(date) { return Store.byDate('food', date); }
  function foodTotals(date) {
    const t = { kcal: 0, p: 0, c: 0, f: 0, fib: 0, caf: 0, n: 0 };
    for (const r of foods(date)) { const x = r.data; t.kcal += +x.kcal || 0; t.p += +x.p || 0; t.c += +x.c || 0; t.f += +x.f || 0; t.fib += +x.fib || 0; t.caf += +x.caf || 0; t.n++; }
    return t;
  }
  const waterMl = date => { const r = Store.get('water:' + date); return r ? +r.data.ml || 0 : 0; };
  const waterTarget = (date, s) => { s = s || S(); const p = planFor(date, s); return p.swim ? s.waterSwim : s.water; };
  function caffeine(date) {
    let mg = foodTotals(date).caf;
    const sl = Store.get('supplog:' + date); const s = S();
    if (sl) for (const sp of s.supps) if (sl.data.taken && sl.data.taken[sp.id] === true) mg += +sp.caffeine || 0;
    return Math.round(mg);
  }
  function mifflin(kg, s) { s = s || S(); if (!(kg > 0) || !(s.height > 0) || !(s.age > 0)) return null; return Math.round(10 * kg + 6.25 * s.height - 5 * s.age + (s.sex === 'female' ? -161 : 5)); }
  function macroSplit(kcal, protein, fat) { return Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)); }

  /* ---------- fortnightly cheat meal (calorie bank) ----------
     Normal days run at s.kcal (= base − s.cheatBank). Each logged normal day banks (base − intake),
     max 2 × cheatBank per day; overeating withdraws. On cheat day the target is base + bank (bank capped at s.cheatCap).
     Over the 14 days the average intake equals the base, so the planned deficit is unchanged. */
  const cheatBase = s => (s || S()).kcal + ((s || S()).cheatOn ? (s || S()).cheatBank : 0);
  function isCheatDay(date, s) { s = s || S(); if (!s.cheatOn) return false; const d = diff(s.cheatFirst, date); return d >= 0 && d % s.cheatEvery === 0; }
  function prevCheat(date, s) { s = s || S(); const d = diff(s.cheatFirst, date); const k = Math.floor((d - 1) / s.cheatEvery); return addDays(s.cheatFirst, k * s.cheatEvery); } // last cheat strictly before date
  function nextCheat(date, s) { s = s || S(); const d = diff(s.cheatFirst, date); if (d <= 0) return s.cheatFirst; return addDays(s.cheatFirst, Math.ceil(d / s.cheatEvery) * s.cheatEvery); } // on/after date
  function cheatBankUntil(date, s) { // banked kcal from days after the previous cheat day up to (not incl.) date
    s = s || S(); const base = cheatBase(s); let bank = 0, logged = 0, days = 0;
    const from = addDays(prevCheat(date, s), 1);
    for (let d = from; d < date; d = addDays(d, 1)) {
      days++; const t = foodTotals(d); if (t.n && t.kcal > 800) { logged++; bank += Math.min(2 * s.cheatBank, base - t.kcal); }
    }
    return { bank: Math.max(0, Math.min(s.cheatCap, Math.round(bank))), raw: Math.round(bank), logged, days };
  }
  function usualOtherMeals(date) { // typical kcal eaten outside dinner (last 14 logged normal days)
    const v = range(addDays(date, -14), addDays(date, -1)).filter(d => foods(d).length && !isCheatDay(d)).map(d => foods(d).filter(r => r.data.meal !== 'Dinner' && r.data.meal !== 'Cheat meal').reduce((a, r) => a + (+r.data.kcal || 0), 0)).filter(x => x > 300);
    return v.length >= 3 ? Math.round(v.reduce((a, b) => a + b, 0) / v.length / 50) * 50 : 1500;
  }
  function cheat(date) {
    const s = S(); if (!s.cheatOn) return { on: false };
    const today = isCheatDay(date, s), next = today ? date : nextCheat(date, s), daysTo = diff(date, next);
    const bk = cheatBankUntil(today ? date : next, s);
    const cycleStart = addDays(prevCheat(next, s), 1);
    const futureDays = today ? 0 : range(date > cycleStart ? date : cycleStart, addDays(next, -1)).filter(d => !(foods(d).length && foodTotals(d).kcal > 800)).length; // days still to be eaten at target
    const projected = Math.max(0, Math.min(s.cheatCap, bk.raw + futureDays * s.cheatBank));
    const bank = today ? bk.bank : projected;
    const base = cheatBase(s), dayTarget = base + bank, other = usualOtherMeals(date);
    const ft = today ? foodTotals(date) : null;
    return { on: true, today, next, daysTo, bankSoFar: bk.bank, bankRaw: bk.raw, projected, bank, base, dayTarget, usualOther: other,
      mealBudget: Math.max(0, dayTarget - other), eaten: ft ? Math.round(ft.kcal) : 0, left: ft ? Math.round(dayTarget - ft.kcal) : null, logged: bk.logged, cycleDays: s.cheatEvery - 1, cap: s.cheatCap };
  }
  function kcalRange(date, s) { // the calorie window used by checklist, XP, streaks and weekly adherence
    s = s || S();
    if (isCheatDay(date, s)) { const c = cheat(date); return { target: c.dayTarget, min: s.kcalMin, max: c.dayTarget + 100, cheat: true }; }
    return { target: s.kcal, min: s.kcalMin, max: s.kcalMax, cheat: false };
  }

  /* ---------- weight ---------- */
  function weights() { return Store.list('weight').map(r => ({ date: r.date, kg: +r.data.kg, id: r.id })).filter(x => x.kg > 0); }
  function avgIn(a, b, arr) { const v = (arr || weights()).filter(x => x.date >= a && x.date <= b).map(x => x.kg); return v.length ? v.reduce((p, c) => p + c, 0) / v.length : null; }
  const roll7 = (date, arr) => avgIn(addDays(date, -6), date, arr);
  function trendSeries(arr) {
    arr = arr || weights(); if (!arr.length) return [];
    const map = new Map(arr.map(x => [x.date, x.kg]));
    const out = []; let ema = arr[0].kg; const a = 0.1;
    for (const d of range(arr[0].date, arr[arr.length - 1].date)) {
      if (map.has(d)) ema = ema + a * (map.get(d) - ema);
      out.push({ date: d, kg: ema, raw: map.get(d) });
    }
    return out;
  }
  function weightSummary() {
    const s = S(), arr = weights();
    const last = arr[arr.length - 1] || null;
    const tr = trendSeries(arr);
    const trend = tr.length ? tr[tr.length - 1].kg : null;
    const start = +s.startWeight || (arr[0] && arr[0].kg) || null;
    const td = today();
    const thisWk = avgIn(weekStart(td), addDays(weekStart(td), 6), arr);
    const lastWk = avgIn(addDays(weekStart(td), -7), addDays(weekStart(td), -1), arr);
    const r7 = last ? roll7(last.date, arr) : null;
    const lost = start != null && r7 != null ? start - r7 : null;
    return { last, trend, start, r7, thisWk, lastWk, lost, wkDelta: thisWk != null && lastWk != null ? thisWk - lastWk : null, target: s.targetWeight, count: arr.length };
  }

  /* ---------- measurements ---------- */
  function measures() { return Store.list('measure'); }
  function latestMeasure(field) { const m = measures().filter(r => r.data[field] > 0); return m.length ? { v: +m[m.length - 1].data[field], date: m[m.length - 1].date } : null; }

  /* ---------- training ---------- */
  const e1rm = (w, r) => (w > 0 && r > 0) ? w * (1 + Math.min(r, 15) / 30) : 0;
  function workouts() { return Store.list('workout'); }
  function workoutOn(date) { return workouts().filter(w => w.date === date); }
  const rtDone = date => workoutOn(date).some(w => w.data.done);
  function sessionBest(exEntry) { let b = 0; for (const st of exEntry.sets || []) if (st.done) b = Math.max(b, e1rm(+st.w, +st.r)); return b; }
  function exHistory(exId, beforeId) {
    const out = [];
    for (const w of workouts()) {
      if (w.id === beforeId) continue;
      for (const e of w.data.exercises || []) if (e.ex === exId && (e.sets || []).some(s => s.done)) out.push({ date: w.date, wid: w.id, sets: e.sets.filter(s => s.done), best: sessionBest(e), vol: e.sets.filter(s => s.done).reduce((a, s) => a + (+s.w || 0) * (+s.r || 0), 0) });
    }
    return out.sort((a, b) => a.date.localeCompare(b.date));
  }
  function lastPerf(exId, beforeDate, excludeId) { const h = exHistory(exId, excludeId).filter(x => x.date <= beforeDate); return h.length ? h[h.length - 1] : null; }
  function bestBefore(exId, beforeDate, excludeId) { return exHistory(exId, excludeId).filter(x => x.date <= beforeDate).reduce((m, x) => Math.max(m, x.best), 0); }
  function volume(w) { let v = 0; for (const e of w.data.exercises || []) for (const s of e.sets || []) if (s.done) v += (+s.w || 0) * (+s.r || 0); return Math.round(v); }
  function progressHint(exId, target, beforeDate, excludeId) {
    const lp = lastPerf(exId, beforeDate, excludeId); if (!lp) return null;
    const hi = +String(target.reps).split('-').pop(); const lo = +String(target.reps).split('-')[0];
    const allTop = lp.sets.length >= target.sets && lp.sets.every(s => +s.r >= hi);
    const missed = lp.sets.some(s => +s.r < lo);
    const inc = (EX[exId] || {}).inc || 2.5; const topW = Math.max(...lp.sets.map(s => +s.w || 0));
    if (allTop) return { kind: 'up', text: 'Top of range on all sets last time → try ' + fmtKg(topW + inc) + ' kg' };
    if (missed) return { kind: 'hold', text: 'Missed the bottom of the range last time → keep ' + fmtKg(topW) + ' kg' };
    return { kind: 'same', text: 'Stay at ' + fmtKg(topW) + ' kg and add reps' };
  }
  const fmtKg = v => (Math.round(v * 10) / 10).toString();

  /* ---------- cardio / recovery ---------- */
  const tmOn = date => Store.byDate('treadmill', date).length > 0;
  const swimOn = date => Store.byDate('swim', date).length > 0;
  const stepsOn = date => { const r = Store.get('steps:' + date); return r ? +r.data.n || 0 : 0; };
  const checkin = date => { const r = Store.get('checkin:' + date); return r ? r.data : null; };
  /* Apple Watch fallbacks: manual entries always win; Watch data fills gaps (never overwrites) */
  const hkOK = () => typeof HK !== 'undefined';
  function stepsEff(date) { const m = stepsOn(date); if (m > 0) return { v: m, src: 'manual' }; const w = hkOK() ? HK.metric('steps', date) : null; return w ? { v: Math.round(w.v), src: w.edited ? 'edited' : 'watch' } : { v: 0, src: null }; }
  const rtWatch = date => hkOK() && HK.strengthOn(date);
  const rtDoneAny = date => rtDone(date) || rtWatch(date);
  const tmAny = date => tmOn(date) || (hkOK() && HK.walkOn(date));
  const swimAny = date => swimOn(date) || (hkOK() && HK.swimOn(date));
  function bpList() { return Store.list('bp').sort((a, b) => (a.date + (a.data.time || '')).localeCompare(b.date + (b.data.time || ''))); }
  function bpCategory(sys, dia) {
    if (sys >= 180 || dia >= 120) return { k: 'crisis', label: 'Very high — seek urgent medical care if repeated or with symptoms', cls: 'red' };
    if (sys >= 140 || dia >= 90) return { k: 's2', label: 'Stage 2 range', cls: 'red' };
    if (sys >= 130 || dia >= 80) return { k: 's1', label: 'Stage 1 range', cls: 'amber' };
    if (sys >= 120) return { k: 'el', label: 'Elevated', cls: 'amber' };
    return { k: 'ok', label: 'Normal range', cls: 'green' };
  }
  function rhrBaseline(before) {
    let v = Store.list('checkin', r => r.date < before && r.data.rhr > 0).slice(-14).map(r => +r.data.rhr);
    if (v.length < 5 && typeof HK !== 'undefined') v = range(addDays(before, -14), addDays(before, -1)).map(d => HK.metric('rhr', d)).filter(Boolean).map(x => x.v);
    v.sort((a, b) => a - b);
    return v.length >= 5 ? v[Math.floor(v.length / 2)] : null;
  }
  function recovery(date) {
    const cm = checkin(date);
    const wSleep = hkOK() ? HK.metric('sleep', date) : null, wRhr = hkOK() ? HK.metric('rhr', date) : null, wHrv = hkOK() ? HK.metric('hrv', date) : null;
    const c = cm ? Object.assign({}, cm, { sleep: cm.sleep || (wSleep ? Math.round(wSleep.v * 10) / 10 : cm.sleep), rhr: cm.rhr || (wRhr ? Math.round(wRhr.v) : cm.rhr) }) : (wSleep || wRhr ? { sleep: wSleep ? Math.round(wSleep.v * 10) / 10 : 0, rhr: wRhr ? Math.round(wRhr.v) : null, watchOnly: true } : null);
    const bps = bpList().filter(r => r.date === date || r.date === addDays(date, -1));
    const lastBp = bps[bps.length - 1];
    if (!c && !lastBp) return { status: 'none', reasons: ['No check-in yet today.'], advice: 'Log sleep, energy and soreness to get today’s recovery status.' };
    const red = [], yel = [], good = [];
    if (c) {
      const sl = +c.sleep;
      if (sl > 0 && sl < 5) red.push('Sleep under 5 h (' + sl + ' h)'); else if (sl > 0 && sl < 6) yel.push('Short sleep (' + sl + ' h)'); else if (sl >= 7) good.push('Slept ' + sl + ' h');
      if (c.quality && c.quality <= 2) yel.push('Poor sleep quality');
      if (c.energy && c.energy <= 1) red.push('Energy very low'); else if (c.energy == 2) yel.push('Low energy'); else if (c.energy >= 4) good.push('Good energy');
      if (c.soreness >= 5) red.push('Severe soreness / pain'); else if (c.soreness == 4) yel.push('High soreness');
      if (c.stress >= 4) yel.push('High stress');
      if (wHrv && hkOK()) { const hv = range(addDays(date, -14), addDays(date, -1)).map(d => HK.metric('hrv', d)).filter(Boolean).map(x => x.v).sort((a, b) => a - b); if (hv.length >= 5) { const med = hv[Math.floor(hv.length / 2)]; if (wHrv.v < med * 0.8) yel.push('HRV ' + Math.round(wHrv.v) + ' ms, below your baseline (' + Math.round(med) + ') ⌚'); } }
      if (c.watchOnly) good.push('From Apple Watch (no manual check-in)');
      const base = rhrBaseline(date);
      if (c.rhr && base) { const dlt = c.rhr - base; if (dlt > 10) red.push('Resting HR +' + dlt + ' bpm vs baseline'); else if (dlt >= 5) yel.push('Resting HR +' + dlt + ' bpm vs baseline'); }
    }
    let bpFlag = null;
    if (lastBp) {
      const cat = bpCategory(+lastBp.data.sys, +lastBp.data.dia);
      if (cat.k === 'crisis') { red.push('BP ' + lastBp.data.sys + '/' + lastBp.data.dia + ' — very high'); bpFlag = 'crisis'; }
      else if (+lastBp.data.sys >= 160 || +lastBp.data.dia >= 100) { red.push('BP ' + lastBp.data.sys + '/' + lastBp.data.dia + ' — high'); bpFlag = 'high'; }
      else if (cat.k === 's2') { yel.push('BP ' + lastBp.data.sys + '/' + lastBp.data.dia + ' — stage 2 range'); bpFlag = 's2'; }
    }
    let status = red.length ? 'red' : (yel.length >= 2 || (c && +c.sleep > 0 && +c.sleep < 6) || bpFlag === 's2') ? 'yellow' : 'green';
    let advice;
    if (bpFlag === 'crisis') advice = 'Do not train. Re-measure after 5 minutes seated. If it stays this high, or you have chest pain, headache, vision changes or breathlessness, seek urgent medical care.';
    else if (status === 'red') advice = 'Prioritise recovery: skip heavy lifting today. An easy walk or gentle swim and mobility only. ' + (bpFlag ? 'Re-check BP calmly and share your log with your doctor.' : '');
    else if (status === 'yellow') advice = 'Train, but reduce volume by about one-third, keep 2–3 reps in reserve and skip PR attempts.';
    else advice = 'Follow the planned session.';
    return { status, reasons: red.concat(yel).concat(status === 'green' ? good : []), advice, red, yel };
  }

  /* ---------- supplements ---------- */
  function suppsDue(date) {
    const s = S(), p = planFor(date, s), day = dayNum(date, s);
    return s.supps.filter(x => x.schedule === 'daily' || (x.schedule === 'alt' && Math.abs(day) % 2 === 1) || (x.schedule === 'training' && !!p.rt));
  }
  function suppLog(date) { const r = Store.get('supplog:' + date); return (r && r.data.taken) || {}; }
  function suppsComplete(date) { const due = suppsDue(date); const t = suppLog(date); return due.length > 0 && due.every(x => t[x.id] === true); }

  /* ---------- daily checklist & score ---------- */
  function checklist(date) {
    const s = S(), p = planFor(date, s), ft = foodTotals(date), items = [];
    const w = Store.get('weight:' + date);
    items.push({ k: 'weight', t: 'Log morning weight', s: w ? w.data.kg + ' kg' : 'Before food, after toilet', done: !!w, go: 'weigh' });
    items.push({ k: 'protein', t: 'Hit protein target', s: Math.round(ft.p) + ' / ' + s.protein + ' g', done: ft.p >= s.protein * 0.9, go: 'food' });
    const kr = kcalRange(date, s);
    items.push({ k: 'calories', t: kr.cheat ? 'Cheat day — stay within budget' : 'Calories in range', s: Math.round(ft.kcal) + ' kcal (' + (kr.cheat ? 'up to ' + kr.target : s.kcalMin + '–' + s.kcalMax) + ')', done: ft.n > 0 && ft.kcal >= kr.min * 0.85 && ft.kcal <= kr.max, go: 'food' });
    const wt = waterTarget(date, s), wm = waterMl(date);
    items.push({ k: 'water', t: 'Water target', s: (wm / 1000).toFixed(2) + ' / ' + (wt / 1000).toFixed(2) + ' L', done: wm >= wt, go: 'water' });
    if (p.rt) items.push({ k: 'workout', t: SESSION_NAMES[p.rt] + ' session', s: (!rtDone(date) && rtWatch(date) ? '⌚ Apple Watch strength session · ' : '') + (p.deload ? 'Deload week' : p.phase.name), done: rtDoneAny(date), go: 'train' });
    if (p.tm && !p.tmOptional) items.push({ k: 'treadmill', t: 'Treadmill walk', s: !tmOn(date) && tmAny(date) ? '⌚ Watch walk recorded' : '30 min, conversational', done: tmAny(date), go: 'treadmill' });
    if (p.swim) items.push({ k: 'swim', t: 'Swim', s: !swimOn(date) && swimAny(date) ? '⌚ Watch swim recorded' : 'Easy, technique focus', done: swimAny(date), go: 'swim' });
    const due = suppsDue(date);
    if (due.length) items.push({ k: 'supps', t: 'Supplements', s: due.filter(x => suppLog(date)[x.id] === true).length + ' / ' + due.length + ' taken', done: suppsComplete(date), go: 'supps' });
    items.push({ k: 'checkin', t: 'Recovery check-in', s: 'Sleep · energy · soreness', done: !!checkin(date), go: 'checkin' });
    const se = stepsEff(date), st = se.v;
    items.push({ k: 'steps', t: 'Daily steps', s: (st ? st.toLocaleString() : '—') + ' / ' + s.steps.toLocaleString() + (se.src === 'watch' ? ' · ⌚ Watch' : se.src === 'manual' ? ' · manual' : ''), done: st >= s.steps, go: 'steps' });
    if (p.rest) items.push({ k: 'review', t: 'Friday weekly review', s: 'Reflect & plan next week', done: !!Store.get('review:' + weekStart(date)), go: 'review' });
    return items;
  }
  function dayScore(date) { const it = checklist(date); const d = it.filter(x => x.done).length; return { done: d, total: it.length, pct: it.length ? d / it.length : 0, items: it }; }
  function dayHasData(date) {
    return !!(Store.get('weight:' + date) || foods(date).length || Store.get('water:' + date) || workoutOn(date).length || Store.byDate('treadmill', date).length || Store.byDate('swim', date).length || Store.get('checkin:' + date) || Store.get('supplog:' + date) || Store.get('steps:' + date) || Store.byDate('hk_metric', date).length || Store.byDate('hk_workout', date).length);
  }
  function dayXP(date) {
    const s = S(), p = planFor(date, s), ft = foodTotals(date); let xp = 0;
    if (Store.get('weight:' + date)) xp += XP.weight;
    if (checkin(date)) { xp += XP.checkin; if (+checkin(date).sleep >= s.sleep) xp += XP.sleep; }
    const kr = kcalRange(date, s); if (ft.n && ft.kcal >= kr.min * 0.85 && ft.kcal <= kr.max) xp += XP.calories;
    if (ft.p >= s.protein * 0.9) xp += XP.protein;
    if (waterMl(date) >= waterTarget(date, s)) xp += XP.water;
    if (stepsEff(date).v >= s.steps) xp += XP.steps;
    if (rtDoneAny(date)) xp += XP.workout;
    if (tmAny(date)) xp += XP.treadmill;
    if (swimAny(date)) xp += XP.swim;
    if (suppsComplete(date)) xp += XP.supps;
    if (dayScore(date).pct >= 0.9) xp += XP.perfect;
    return xp;
  }

  /* ---------- aggregate stats (memoised per data version) ---------- */
  let memoKey = null, memoVal = null;
  function firstDate() { let m = null; for (const k of ['weight', 'food', 'workout', 'checkin', 'treadmill', 'swim', 'supplog', 'water', 'steps', 'measure']) { const l = Store.list(k); if (l.length && l[0].date && (!m || l[0].date < m)) m = l[0].date; } return m; }
  function stats() {
    const key = Store.list('weight').length + '|' + Store.list('food').length + '|' + Store.list('workout').map(w => w.updated_at).join() + '|' + [...['checkin','treadmill','swim','supplog','water','steps','measure','bp','photo','review','hk_metric','hk_override']].map(k => Store.list(k).length).join() + '|' + Store.list('hk_workout').map(w => w.updated_at).join() + '|' + today() + '|' + JSON.stringify(Store.get('settings') && Store.get('settings').updated_at);
    if (key === memoKey) return memoVal;
    const s = S(), td = today(), fd = firstDate();
    const days = fd ? range(fd, td) : [];
    let xp = 0, daysLogged = 0, proteinDays = 0, waterDays = 0, suppDays = 0, cur = 0, best = 0, run = 0;
    const scores = {};
    for (const d of days) {
      const sc = dayScore(d); scores[d] = sc;
      if (dayHasData(d)) daysLogged++;
      xp += dayXP(d);
      if (foodTotals(d).p >= s.protein * 0.9) proteinDays++;
      if (waterMl(d) >= waterTarget(d, s)) waterDays++;
      if (suppsComplete(d)) suppDays++;
      if (sc.pct >= 0.6) { run++; best = Math.max(best, run); } else if (d !== td) run = 0;
    }
    cur = run;
    const ws = workouts().filter(w => w.data.done);
    let prs = 0; ws.forEach(w => (w.data.exercises || []).forEach(e => (e.sets || []).forEach(st => { if (st.pr) prs++; })));
    // e1RM gain per exercise
    let bestGain = 0; const exIds = new Set(); ws.forEach(w => (w.data.exercises || []).forEach(e => exIds.add(e.ex)));
    exIds.forEach(id => { const h = exHistory(id); if (h.length >= 2 && h[0].best > 0) bestGain = Math.max(bestGain, (Math.max(...h.map(x => x.best)) - h[0].best) / h[0].best); });
    const wsum = weightSummary();
    const wm = latestMeasure('waist');
    const swims = Store.list('swim');
    const photoWeeks = new Set(Store.list('photo').map(p => weekStart(p.date))).size;
    // streaks
    let wStreak = 0; // consecutive scheduled RT days done (going back)
    for (let d = td, guard = 0; guard < 400; d = addDays(d, -1), guard++) {
      if (fd && d < fd) break;
      const p = planFor(d, s); if (!p.rt) continue;
      if (rtDoneAny(d)) wStreak++; else if (d === td) continue; else break;
    }
    let nStreak = 0;
    for (let d = td, guard = 0; guard < 400; d = addDays(d, -1), guard++) {
      if (fd && d < fd) break;
      const ft = foodTotals(d); const ok = ft.n && ft.p >= s.protein * 0.9 && ft.kcal <= kcalRange(d, s).max;
      if (ok) nStreak++; else if (d === td) continue; else break;
    }
    const lvlIdx = LEVELS.reduce((a, l, i) => xp >= l[0] ? i : a, 0);
    const out = {
      xp, daysLogged, proteinDays, waterDays, suppDays, streak: cur, bestStreak: best, workoutStreak: wStreak, nutritionStreak: nStreak,
      workouts: ws.length + (hkOK() ? [...new Set(HK.workouts().filter(w => w.cat === 'strength' && (w.durMin || 0) >= 15).map(w => w.date))].filter(d => !rtDone(d)).length : 0), prs, bestE1rmGain: bestGain, swims: swims.length + (hkOK() ? [...new Set(HK.workouts().filter(w => w.cat === 'swim').map(w => w.date))].filter(d => !swimOn(d)).length : 0), maxSwim: Math.max(swims.reduce((m, r) => Math.max(m, +r.data.dist || 0), 0), hkOK() ? Math.max(0, ...HK.workouts().filter(w => w.cat === 'swim' && w.distKm).map(w => w.distKm * 1000)) : 0),
      treadmills: Store.list('treadmill').length + (hkOK() ? [...new Set(HK.workouts().filter(w => (w.cat === 'walk' || w.cat === 'run') && (w.durMin || 0) >= 15).map(w => w.date))].filter(d => !tmOn(d)).length : 0), lostKg: wsum.start && wsum.trend ? wsum.start - wsum.trend : 0,
      waistLost: wm && s.startWaist ? s.startWaist - wm.v : 0, bpReadings: Store.list('bp').length, photoWeeks, reviews: Store.list('review').length,
      level: lvlIdx + 1, levelName: LEVELS[lvlIdx][1], levelFloor: LEVELS[lvlIdx][0], levelNext: LEVELS[lvlIdx + 1] ? LEVELS[lvlIdx + 1][0] : null,
      scores,
      finisher: n => { const dn = dayNum(td, s); if (dn < n) return false; const ds = range(s.start, addDays(s.start, n - 1)); return ds.filter(dayHasData).length >= n * 0.8; }
    };
    memoKey = key; memoVal = out; return out;
  }
  function badges() { if (typeof AN !== 'undefined') return AN.achievements(); const st = stats(); return BADGES.map(b => Object.assign({}, b, { on: !!(b.test && b.test(st)) })); }

  /* ---------- weekly ---------- */
  function weekData(ws) {
    const s = S(), we = addDays(ws, 6), days = range(ws, we).filter(d => d <= today());
    const wts = weights(); const avgW = avgIn(ws, we, wts), prevW = avgIn(addDays(ws, -7), addDays(ws, -1), wts), prev2 = avgIn(addDays(ws, -14), addDays(ws, -8), wts);
    const fdays = days.filter(d => foods(d).length);
    const avgK = fdays.length ? fdays.reduce((a, d) => a + foodTotals(d).kcal, 0) / fdays.length : null;
    const avgP = fdays.length ? fdays.reduce((a, d) => a + foodTotals(d).p, 0) / fdays.length : null;
    const adher = fdays.length ? fdays.filter(d => { const t = foodTotals(d); const kr = kcalRange(d, s); return t.kcal <= kr.max && t.kcal >= kr.min * 0.85 && t.p >= s.protein * 0.9; }).length / fdays.length : null;
    let rtPlan = 0, rtDoneN = 0, cPlan = 0, cDone = 0, swimsN = 0;
    for (const d of range(ws, we)) {
      const p = planFor(d, s);
      if (p.rt) { rtPlan++; if (rtDoneAny(d)) rtDoneN++; }
      if (p.tm && !p.tmOptional) { cPlan++; if (tmAny(d)) cDone++; }
      if (p.swim) { cPlan++; if (swimAny(d)) cDone++; }
      if (swimAny(d)) swimsN++;
    }
    const ck = days.map(d => checkin(d) || (hkOK() && HK.metric('sleep', d) ? { sleep: HK.metric('sleep', d).v } : null)).filter(Boolean);
    const avgSleep = ck.filter(c => c.sleep > 0).length ? ck.filter(c => c.sleep > 0).reduce((a, c) => a + +c.sleep, 0) / ck.filter(c => c.sleep > 0).length : null;
    const rec = days.map(d => recovery(d).status).filter(x => x !== 'none');
    const meas = Store.list('measure', r => r.date >= ws && r.date <= we && r.data.waist > 0);
    const prevMeas = Store.list('measure', r => r.date < ws && r.data.waist > 0);
    const waist = meas.length ? +meas[meas.length - 1].data.waist : null, prevWaist = prevMeas.length ? +prevMeas[prevMeas.length - 1].data.waist : null;
    let prs = 0; const lifts = [];
    workouts().filter(w => w.date >= ws && w.date <= we && w.data.done).forEach(w => (w.data.exercises || []).forEach(e => { (e.sets || []).forEach(st => { if (st.pr) prs++; }); }));
    const score = days.length ? days.reduce((a, d) => a + dayScore(d).pct, 0) / days.length : null;
    const weighDays = days.filter(d => Store.get('weight:' + d)).length;
    const st = days.map(d => stepsEff(d).v).filter(x => x > 0);
    const cheatIn = range(ws, we).filter(d => isCheatDay(d, s));
    return { ws, we, days, cheatIn, avgW, prevW, prev2, dW: avgW != null && prevW != null ? avgW - prevW : null, pctW: avgW != null && prevW ? (prevW - avgW) / prevW * 100 : null,
      waist, prevWaist, dWaist: waist != null && prevWaist != null ? waist - prevWaist : null, avgK, avgP, adher, foodDays: fdays.length, rtPlan, rtDone: rtDoneN, cPlan, cDone, swims: swimsN,
      avgSleep, rec, prs, score, weighDays, avgSteps: st.length ? st.reduce((a, b) => a + b, 0) / st.length : null,
      proteinDays: days.filter(d => foodTotals(d).p >= s.protein * 0.9).length, waterDays: days.filter(d => waterMl(d) >= waterTarget(d, s)).length,
      sleepDays: days.filter(d => (checkin(d) && +checkin(d).sleep >= 7) || (!checkin(d) && hkOK() && (HK.metric('sleep', d) || {}).v >= 7)).length };
  }
  function assess(wd) {
    const out = [];
    if (wd.weighDays < 4 || wd.foodDays < 4) { out.push({ cls: 'info', t: 'Not enough data for a reliable call this week (' + wd.weighDays + ' weigh-ins, ' + wd.foodDays + ' food-logged days). No target changes — aim for 5+ of each next week.' }); }
    else {
      const prevWd = weekData(addDays(wd.ws, -7));
      const flat2 = wd.pctW != null && prevWd.pctW != null && Math.abs(wd.pctW) < 0.2 && Math.abs(prevWd.pctW) < 0.2 && (wd.dWaist == null || wd.dWaist >= -0.3);
      const fast2 = wd.pctW != null && prevWd.pctW != null && wd.pctW > 1.5 && prevWd.pctW > 1.5;
      if (wd.adher != null && wd.adher < 0.8) out.push({ cls: 'warn', t: 'Nutrition adherence ' + Math.round(wd.adher * 100) + '% (target ≥80%). Fix adherence before changing targets — the plan only works if it is followed.' });
      if (fast2) out.push({ cls: 'warn', t: 'Losing more than 1.5% per week for 2 weeks. Add back 100–150 kcal/day, especially if strength or energy is dropping.' });
      else if (flat2 && wd.adher >= 0.8) out.push({ cls: 'warn', t: 'Weight and waist flat for 2 weeks with good adherence. Pull ONE lever: −100 to −150 kcal/day OR +1,000–1,500 steps/day.' });
      else if (wd.pctW != null && wd.pctW >= 0.4) out.push({ cls: '', t: 'Weekly average down ' + wd.pctW.toFixed(2) + '% — right on track. Stay the course; no changes.' });
      else if (wd.pctW != null && wd.pctW > -0.3) out.push({ cls: 'info', t: 'Small change this week (' + wd.pctW.toFixed(2) + '%). One week is noise — judge again next Friday before changing anything.' });
      else if (wd.pctW != null) out.push({ cls: 'info', t: 'Weekly average up ' + Math.abs(wd.pctW).toFixed(2) + '%. Check for water factors (salt, late heavy meal, soreness, creatine start). Do not cut calories on one week.' });
    }
    if (wd.cheatIn && wd.cheatIn.length) out.push({ cls: 'info', t: 'Cheat meal week (' + fmt(wd.cheatIn[0]) + '). Expect the scale to jump 1–2 kg for 2–3 days from salt, carbs and water — the 7-day average and next week\u2019s figure are what count. Average intake this week includes the planned cheat day.' });
    if (wd.rtPlan && wd.rtDone < wd.rtPlan) out.push({ cls: 'info', t: 'Resistance sessions ' + wd.rtDone + '/' + wd.rtPlan + '. What blocked the missed one(s)? Plan the fix (gym bag in car, go straight from work).' });
    if (wd.avgSleep != null && wd.avgSleep < 6.5) out.push({ cls: 'warn', t: 'Average sleep ' + wd.avgSleep.toFixed(1) + ' h. Sleep is a fat-loss and recovery lever — protect a 7 h window before adding training.' });
    if (wd.rec.filter(x => x === 'red').length >= 2) out.push({ cls: 'bad', t: 'Two or more red recovery days. Consider a lighter week (−30% volume).' });
    if (wd.prs) out.push({ cls: '', t: wd.prs + ' personal record' + (wd.prs > 1 ? 's' : '') + ' this week — strength is holding/increasing in a deficit. That is muscle being kept.' });
    if (!out.length) out.push({ cls: '', t: 'Solid week. Keep doing exactly this.' });
    return out;
  }

  /* ---------- adaptive TDEE ---------- */
  function adaptiveTDEE() {
    const td = today(), from = addDays(td, -27), s = S();
    const fdays = range(from, addDays(td, -1)).filter(d => foods(d).length && foodTotals(d).kcal > 800);
    const tr = trendSeries(weights()).filter(x => x.date >= from);
    if (fdays.length < 14 || tr.length < 14) return { ready: false, need: 'Needs 14+ food-logged days and 2+ weeks of weigh-ins within the last 4 weeks (' + fdays.length + ' food days so far).' };
    const avgK = fdays.reduce((a, d) => a + foodTotals(d).kcal, 0) / fdays.length;
    const daysSpan = diff(tr[0].date, tr[tr.length - 1].date) || 1;
    const dKg = tr[tr.length - 1].kg - tr[0].kg;
    const tdee = Math.round(avgK - dKg * 7700 / daysSpan);
    const ratePerWk = -dKg / daysSpan * 7;
    return { ready: true, tdee, avgK: Math.round(avgK), ratePerWk, suggested: Math.round((tdee - s.deficit) / 50) * 50 - (s.cheatOn ? s.cheatBank : 0) };
  }

  /* ---------- daily message ---------- */
  function message(date) {
    const s = S(), p = planFor(date, s), day = p.day, st = stats(), sc = dayScore(date), ft = foodTotals(date), ws = weekStart(date);
    const msgs = [];
    if (day < 1) return 'Day 1 is ' + fmtLong(s.start) + ' — ' + (1 - day) + ' day' + (1 - day > 1 ? 's' : '') + ' to go. Use them to rehearse: weigh in, log one full day of food, pack the gym bag.';
    if (day > PROGRAM_DAYS) return 'Day ' + day + '. The 300 days are done — the habits stay. Set your next goal in Settings.';
    const ch = cheat(date);
    if (ch.on && ch.today) return 'Day ' + day + '. Cheat meal day — budget ' + ch.dayTarget.toLocaleString() + ' kcal for the whole day (' + ch.bank.toLocaleString() + ' banked). One great meal, not a whole day off. Protein still matters.';
    if (ch.on && ch.daysTo > 0 && ch.daysTo <= 3) msgs.push('Cheat meal in ' + ch.daysTo + ' day' + (ch.daysTo > 1 ? 's' : '') + ' — about ' + ch.mealBudget.toLocaleString() + ' kcal available for it if you stay on target until then.');
    if (MILESTONE_DAYS.includes(day)) { const a = badges().find(b => b.id === 'day' + day); msgs.push(a && a.on ? 'Day ' + day + '. Milestone earned — ' + a.name + '. Look how far the trend has moved.' : 'Day ' + day + '. Milestone day — it unlocks with 80% of days logged and 70% of workouts done. See My Transformation.'); }
    if (p.rest) msgs.push('Day ' + day + '. Rest day — and review day. Ten honest minutes on the weekly review sets up the next 6.');
    if (p.phase.key === 'baby') msgs.push('Day ' + day + '. New-baby phase: any session counts, maintenance calories are the plan. Family first, consistency second, nothing third.');
    if (p.deload) msgs.push('Day ' + day + '. Deload week — fewer sets, easy reps. Recovery is when the adaptation happens.');
    if (ft.p >= s.protein * 0.9 && sc.pct < 1) msgs.push('Protein target done. ' + (sc.total - sc.done) + ' more win' + (sc.total - sc.done > 1 ? 's' : '') + ' on today’s checklist.');
    if (sc.pct >= 0.99) msgs.push('Day ' + day + ': every box ticked. That is what a perfect day looks like — bank it.');
    const wk = weekData(ws);
    if (wk.rtPlan && wk.rtDone > 0) msgs.push('You have completed ' + wk.rtDone + ' of ' + wk.rtPlan + ' scheduled resistance sessions this week.');
    if (st.streak >= 3) msgs.push('Day ' + day + '. ' + st.streak + '-day consistency streak — consistency is becoming your strongest muscle.');
    if (p.rt && rtWatch(date) && !rtDone(date)) msgs.push('Apple Watch logged your strength session — add your sets in Train to track progression.');
    if (p.rt && !rtDoneAny(date)) msgs.push('Day ' + day + '. ' + SESSION_NAMES[p.rt] + ' day. Bag in the car, straight from work — remove the decision.');
    if (st.lostKg >= 1) msgs.push('Trend weight is ' + st.lostKg.toFixed(1) + ' kg below your start. The trend, not the daily number, is the truth.');
    const nxt = MILESTONE_DAYS.find(m => m > day); if (nxt && nxt - day <= 5) msgs.push(nxt - day + ' days to the Day-' + nxt + ' milestone.');
    if (!msgs.length) msgs.push('Day ' + day + '. ' + p.phase.name + ' phase. One good day at a time.');
    return msgs[(day + sc.done) % msgs.length];
  }

  /* ---------- weekly challenge ---------- */
  function challenge(date) {
    const ws = weekStart(date), w = weekNum(dayNum(ws));
    const ch = WEEKLY_CHALLENGES[((w % WEEKLY_CHALLENGES.length) + WEEKLY_CHALLENGES.length) % WEEKLY_CHALLENGES.length];
    const wd = weekData(ws);
    const target = ch.target === 'planned' ? wd.rtPlan : ch.target;
    const val = ch.metric === 'rtDone' ? wd.rtDone : ch.metric === 'avgSteps' ? Math.round(wd.avgSteps || 0) : wd[ch.metric] || 0;
    return { text: ch.text, val, target, pct: target ? Math.min(1, val / target) : 0, done: target && val >= target };
  }

  return { iso, today, parse, addDays, diff, dow, fmt, fmtLong, weekStart, range, S, saveS, DEFAULTS,
    cheat, isCheatDay, nextCheat, cheatBankUntil, kcalRange, cheatBase,
    dayNum, weekNum, phases, phaseFor, babyActive, installMode, planFor, templateFor,
    foods, foodTotals, waterMl, waterTarget, caffeine, mifflin, macroSplit,
    weights, avgIn, roll7, trendSeries, weightSummary, measures, latestMeasure,
    e1rm, workouts, workoutOn, rtDone, exHistory, lastPerf, bestBefore, sessionBest, volume, progressHint, fmtKg,
    tmOn, swimOn, stepsOn, checkin, bpList, bpCategory, recovery, rhrBaseline,
    suppsDue, suppLog, stepsEff, rtDoneAny, tmAny, swimAny, rtWatch, suppsComplete, checklist, dayScore, dayHasData, dayXP, stats, badges, weekData, assess, adaptiveTDEE, message, challenge };
})();
