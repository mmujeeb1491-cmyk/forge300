/* FORGE 300 — analytics: evidence-based achievements (with dates), consistency score, period reports,
   10 × 30-day transformation chapters. Read-only: never writes or alters records. Uses actual records only. */
'use strict';

const AN = (() => {
  const S = () => C.S();

  /* ---------- 30-day transformation chapters (separate from the 7 training phases) ---------- */
  const CHAPTERS = [
    { t: 'Ignition', obj: ['Log weight, food and training daily — build the routine', 'Return to the gym safely at 60–70% loads', 'Book the GP: blood pressure and sleep screening', 'First progress photos and measurements'] },
    { t: 'Momentum', obj: ['Climb back to previous working weights', 'Hit protein on most days', 'Weekly measurements every Friday', 'First fortnightly cheat meals within budget'] },
    { t: 'Discipline', obj: ['Hold strength and routine (Ramadan likely falls here — adjust dates in Settings)', 'Keep logging every meal, even at iftar and suhoor', 'Keep the weekly average trending down or flat, not up'] },
    { t: 'Progressive Overload', obj: ['Earn the top of every rep range, then add load', 'Deload week 17 — recover on purpose', 'Treadmill incline progression when RPE stays ≤ 4'] },
    { t: 'Halfway Forged', obj: ['Reach the halfway point (Day 150) with consistent logging', 'Review the 5-month trend and recalculate targets', 'New photo set against Day 1'] },
    { t: 'Strength Block', obj: ['Heavier compounds (5–8 reps)', 'Personal records on key lifts', 'Swim towards longer continuous distances'] },
    { t: 'Prepared', obj: ['Lighter pre-baby week (week 30)', 'Build a simple routine you can keep with a newborn', 'Stock easy high-protein foods'] },
    { t: 'New Arrival', obj: ['Maintenance calories; 3 short full-body sessions', 'Any session counts — protect the habit, not the volume', 'Sleep when you can'] },
    { t: 'Rebuild', obj: ['Back to the 5-day split', 'Resume the deficit gradually', 'Re-test strength and measurements'] },
    { t: 'Final Forge', obj: ['Finish strong: Day-300 testing week', 'Final photos, measurements and report', 'Plan what comes after Day 300'] }
  ];
  const NO_BABY = { 6: { t: 'Consolidate', obj: ['Hold heavier compound loads with clean technique', 'Keep the weekly average trending down', 'Deload properly when scheduled'] },
                   7: { t: 'Endurance', obj: ['Keep five training days consistent', 'Push steps and swim distance', 'Protect sleep and recovery'] } };
  function chapters() {
    const s = S(), td = C.today();
    return CHAPTERS.map((c, i) => {
      const fromD = i * 30 + 1, toD = fromD + 29, from = C.addDays(s.start, fromD - 1), to = C.addDays(s.start, toD - 1);
      const status = td < from ? 'upcoming' : td > to ? 'ended' : 'current';
      const daysIn = status === 'upcoming' ? 0 : Math.min(30, C.diff(from, td) + 1);
      const nb = !C.babyActive(s) && NO_BABY[i]; // chapters 7–8 are neutral unless the New Arrival phase is on
      return { n: i + 1, title: nb ? nb.t : c.t, obj: nb ? nb.obj : c.obj, from, to, fromD, toD, status, daysIn, pct: daysIn / 30 };
    });
  }

  /* ---------- consistency score ---------- */
  const WEIGHTS = { workouts: 30, nutrition: 20, protein: 20, cardio: 15, measure: 5, review: 10 };
  function nutritionDay(d, s) {
    const t = C.foodTotals(d);
    if (!t.n || t.kcal < 600) return { v: 0, why: t.n ? 'incomplete log' : 'not logged' };
    const kr = C.kcalRange(d, s), floor = Math.round(s.kcal * (s.calFloorPct || 85) / 100);
    if (t.kcal < floor) return { v: 0.5, why: 'logged but below floor ' + floor };
    if (t.kcal > kr.max) return { v: 0.5, why: 'logged but above range' };
    return { v: 1, why: 'logged, in range' };
  }
  function consistency(from, to) {
    const s = S(), td = C.today(), last = to < td ? to : C.addDays(td, -1);
    const start = from > s.start ? from : s.start;
    const days = start <= last ? C.range(start, last) : [];
    const c = { workouts: [0, 0], nutrition: [0, 0], protein: [0, 0], cardio: [0, 0], measure: [0, 0], review: [0, 0] };
    for (const d of days) {
      const p = C.planFor(d, s);
      if (p.rt) { c.workouts[1]++; if (C.rtDone(d)) c.workouts[0]++; }
      if (p.tm && !p.tmOptional) { c.cardio[1]++; if (C.tmOn(d)) c.cardio[0]++; }
      if (p.swim) { c.cardio[1]++; if (C.swimOn(d)) c.cardio[0]++; }
      c.nutrition[1]++; c.nutrition[0] += nutritionDay(d, s).v;
      c.protein[1]++; const t = C.foodTotals(d); if (t.n && t.p >= s.protein * 0.9) c.protein[0]++;
    }
    // complete weeks (Sat–Fri) fully inside the period
    for (let ws = C.weekStart(start) < start ? C.addDays(C.weekStart(start), 7) : C.weekStart(start); C.addDays(ws, 6) <= last; ws = C.addDays(ws, 7)) {
      const we = C.addDays(ws, 6);
      c.measure[1]++; if (Store.list('measure', r => r.date >= ws && r.date <= we).length) c.measure[0]++;
      c.review[1]++; if (Store.get('review:' + ws)) c.review[0]++;
    }
    let num = 0, den = 0; const parts = {};
    for (const [k, [a, b]] of Object.entries(c)) {
      const pct = b ? Math.min(1, a / b) : null; parts[k] = { done: a, of: b, pct, weight: WEIGHTS[k] };
      if (pct != null) { num += pct * WEIGHTS[k]; den += WEIGHTS[k]; }
    }
    return { score: den ? Math.round(num / den * 100) : null, parts, days: days.length };
  }

  /* ---------- achievements engine ---------- */
  // every find() returns { date } from recorded evidence, or null. Nothing is awarded because a date has passed.
  function ctx() {
    const s = S(), td = C.today();
    const dates = k => [...new Set(Store.list(k).map(r => r.date))].filter(Boolean).sort();
    const nth = (arr, n) => arr.length >= n ? arr[n - 1] : null;
    const rtDays = [...new Set(C.workouts().filter(w => w.data.done).map(w => w.date))].sort();
    const st = C.stats();
    const scoreDays = Object.keys(st.scores).sort();
    const streakDate = n => { let run = 0; for (const d of scoreDays) { if (st.scores[d].pct >= 0.6) { run++; if (run >= n) return d; } else if (d !== td) run = 0; } return null; };
    const nutStreakDate = n => { let run = 0; for (const d of C.range(s.start, td)) { const t = C.foodTotals(d); const ok = t.n && t.p >= s.protein * 0.9 && t.kcal <= C.kcalRange(d, s).max && nutritionDay(d, s).v === 1; if (ok) { run++; if (run >= n) return d; } else if (d !== td) run = 0; } return null; };
    const proteinDays = C.range(s.start < (scoreDays[0] || td) ? s.start : (scoreDays[0] || td), td).filter(d => { const t = C.foodTotals(d); return t.n && t.p >= s.protein * 0.9; });
    const waterDays = C.range(scoreDays[0] || td, td).filter(d => C.waterMl(d) >= C.waterTarget(d, s));
    const stepDays = n => Store.list('steps').filter(r => +r.data.n >= n).map(r => r.date).sort();
    const suppDays = scoreDays.filter(d => C.suppsComplete(d));
    const prDates = []; C.workouts().filter(w => w.data.done).forEach(w => w.data.exercises.forEach(e => e.sets.forEach(x => { if (x.pr) prDates.push(w.date); }))); prDates.sort();
    // weight: first weigh-in date where start − 7-day average ≥ X (needs ≥2 weigh-ins in that 7-day window)
    const ws = C.weights();
    const lostDate = x => { if (!s.startWeight) return null; for (const w of ws) { const win = ws.filter(y => y.date >= C.addDays(w.date, -6) && y.date <= w.date); if (win.length < 2) continue; const avg = win.reduce((a, y) => a + y.kg, 0) / win.length; if (s.startWeight - avg >= x) return w.date; } return null; };
    const waistDate = x => { const m = Store.list('measure', r => +r.data.waist > 0); for (const r of m) if (s.startWaist - +r.data.waist >= x) return r.date; return null; };
    const strengthDate = g => { let best = null; const ids = new Set(); C.workouts().forEach(w => w.data.exercises.forEach(e => ids.add(e.ex))); ids.forEach(id => { const h = C.exHistory(id); if (h.length < 2 || !h[0].best) return; const hit = h.find(x => x.best >= h[0].best * (1 + g)); if (hit && (!best || hit.date < best)) best = hit.date; }); return best; };
    const swimRecs = Store.list('swim'); const swimDays = [...new Set(swimRecs.map(r => r.date))].sort();
    const swim1k = swimRecs.filter(r => +r.data.dist >= 1000).map(r => r.date).sort()[0] || null;
    const measureWeeks = [...new Set(Store.list('measure').map(r => C.weekStart(r.date)))].sort();
    const photoWeeks = [...new Set(Store.list('photo').map(r => C.weekStart(r.date)))].sort();
    const reviews = Store.list('review').map(r => r.date).sort();
    const bp = Store.list('bp').map(r => r.date).sort();
    const tm = dates('treadmill');
    const anyLogged = scoreDays.filter(d => d >= s.start && C.dayHasData(d));
    // day milestone: activity-verified — ≥80% of days 1..N logged AND ≥70% of scheduled workouts done in 1..N
    const dayMilestone = n => {
      const dN = C.addDays(s.start, n - 1); if (dN > td) return null;
      if (n === 1) return anyLogged[0] || null;
      const ds = C.range(s.start, dN); const logged = ds.filter(C.dayHasData).length;
      let sch = 0, done = 0; ds.forEach(d => { if (C.planFor(d, s).rt) { sch++; if (C.rtDone(d)) done++; } });
      return logged >= n * 0.8 && (!sch || done >= sch * 0.7) ? dN : null;
    };
    const dayProgress = n => {
      const dN = C.addDays(s.start, n - 1), end = dN < td ? dN : td; if (end < s.start) return 'Starts ' + C.fmt(s.start);
      const ds = C.range(s.start, end); const logged = ds.filter(C.dayHasData).length; let sch = 0, done = 0;
      ds.forEach(d => { if (C.planFor(d, s).rt) { sch++; if (C.rtDone(d)) done++; } });
      return 'Logged ' + logged + '/' + ds.length + ' days · workouts ' + done + '/' + sch + (dN > td ? ' · reached on ' + C.fmt(dN) : '');
    };
    return { s, td, nth, rtDays, streakDate, nutStreakDate, proteinDays, waterDays, stepDays, suppDays, prDates, lostDate, waistDate, strengthDate, swimDays, swim1k, measureWeeks, photoWeeks, reviews, bp, tm, anyLogged, dayMilestone, dayProgress, st };
  }
  const M = (n, name, icon, desc) => ({ id: 'day' + n, cat: 'Milestones', name, icon, desc: 'Day ' + n + ' · ' + desc, find: x => x.dayMilestone(n), prog: x => x.dayProgress(n), day: n });
  const ACH = [
    { id: 'first_entry', cat: 'Getting started', name: 'First Entry', icon: '◆', desc: 'Log anything for the first time', find: x => x.st.daysLogged ? Object.keys(x.st.scores).sort().find(d => C.dayHasData(d)) || null : null },
    M(1, 'Transformation Started', 'D1', 'first activity logged on or after Day 1'),
    M(7, 'First Week Completed', 'D7', '80% of days logged + 70% of workouts'),
    M(14, 'First Fortnight Completed', 'D14', '80% logged + 70% of workouts'),
    M(30, 'First Month Completed', 'D30', '80% logged + 70% of workouts'),
    M(60, 'Two Months Completed', 'D60', '80% logged + 70% of workouts'),
    M(90, '90-Day Milestone', 'D90', '80% logged + 70% of workouts'),
    M(100, '100-Day Warrior', 'C', '80% logged + 70% of workouts'),
    M(120, 'Four Months Completed', 'D120', '80% logged + 70% of workouts'),
    M(150, 'Halfway Point', '½', '80% logged + 70% of workouts'),
    M(180, 'Six Months Completed', 'D180', '80% logged + 70% of workouts'),
    M(210, 'Seven Months Completed', 'D210', '80% logged + 70% of workouts'),
    M(240, 'Eight Months Completed', 'D240', '80% logged + 70% of workouts'),
    M(270, 'Final Month Begins', 'D270', '80% logged + 70% of workouts'),
    M(300, 'Transformation Completed', 'CCC', '80% logged + 70% of workouts'),
    { id: 'streak7', cat: 'Consistency', name: 'Seven-Day Streak', icon: '7', desc: '7 days in a row with ≥60% of the daily checklist', find: x => x.streakDate(7) },
    { id: 'streak30', cat: 'Consistency', name: 'Thirty-Day Streak', icon: '30', desc: '30-day checklist streak', find: x => x.streakDate(30) },
    { id: 'streak60', cat: 'Consistency', name: 'Sixty-Day Streak', icon: '60', desc: '60-day checklist streak', find: x => x.streakDate(60) },
    { id: 'workouts10', cat: 'Workouts', name: 'First 10 Workouts', icon: '10', desc: 'Complete 10 resistance sessions', find: x => x.nth(x.rtDays, 10) },
    { id: 'workouts50', cat: 'Workouts', name: 'Iron Habit', icon: '50', desc: '50 resistance sessions', find: x => x.nth(x.rtDays, 50) },
    { id: 'workouts100', cat: 'Workouts', name: 'Century of Iron', icon: '100', desc: '100 resistance sessions', find: x => x.nth(x.rtDays, 100) },
    { id: 'workouts200', cat: 'Workouts', name: 'Iron Discipline', icon: '200', desc: '200 resistance sessions', find: x => x.nth(x.rtDays, 200) },
    { id: 'pr1', cat: 'Strength', name: 'First PR', icon: '★', desc: 'Set your first personal record', find: x => x.nth(x.prDates, 1) },
    { id: 'pr10', cat: 'Strength', name: 'PR Hunter', icon: '★★', desc: '10 personal records', find: x => x.nth(x.prDates, 10) },
    { id: 'pr25', cat: 'Strength', name: 'Record Breaker', icon: '25★', desc: '25 personal records', find: x => x.nth(x.prDates, 25) },
    { id: 'strength', cat: 'Strength', name: 'Strength Builder', icon: '↑', desc: 'Any lift\u2019s estimated 1RM up 20% from its first session', find: x => x.strengthDate(0.2) },
    { id: 'strength50', cat: 'Strength', name: 'Stronger Than Ever', icon: '⇑', desc: 'Any lift\u2019s estimated 1RM up 50%', find: x => x.strengthDate(0.5) },
    { id: 'aqua10', cat: 'Swimming', name: 'Into the Water', icon: '~', desc: '10 swim sessions', find: x => x.nth(x.swimDays, 10) },
    { id: 'aqua20', cat: 'Swimming', name: 'Aqua Warrior', icon: '≈', desc: '20 swim sessions', find: x => x.nth(x.swimDays, 20) },
    { id: 'aqua60', cat: 'Swimming', name: 'Open-Water Mindset', icon: '≋', desc: '60 swim sessions', find: x => x.nth(x.swimDays, 60) },
    { id: 'swim1k', cat: 'Swimming', name: '1 km Swimmer', icon: '1K', desc: 'Log a 1,000 m swim', find: x => x.swim1k },
    { id: 'steps7', cat: 'Steps', name: 'Step It Up', icon: '👣', desc: '7 days at or above your step target', find: x => x.nth(x.stepDays(x.s.steps), 7) },
    { id: 'steps10k', cat: 'Steps', name: '10K Club', icon: '10K', desc: 'A day with 10,000+ steps', find: x => x.nth(x.stepDays(10000), 1) },
    { id: 'steps10k30', cat: 'Steps', name: '10K Habit', icon: '10K×30', desc: '30 days with 10,000+ steps', find: x => x.nth(x.stepDays(10000), 30) },
    { id: 'treadmill50', cat: 'Cardio', name: 'Road Builder', icon: '⟶', desc: '50 treadmill sessions', find: x => x.nth(x.tm, 50) },
    { id: 'protein30', cat: 'Nutrition', name: 'Protein Consistency', icon: 'P', desc: 'Protein target hit on 30 days', find: x => x.nth(x.proteinDays, 30) },
    { id: 'protein100', cat: 'Nutrition', name: 'Protein Pro', icon: 'P100', desc: 'Protein target hit on 100 days', find: x => x.nth(x.proteinDays, 100) },
    { id: 'nutrition14', cat: 'Nutrition', name: 'Clean Fortnight', icon: '14', desc: '14 days in a row logged in range with protein hit', find: x => x.nutStreakDate(14) },
    { id: 'hydration30', cat: 'Nutrition', name: 'Hydration Hero', icon: 'H₂O', desc: 'Water target hit on 30 days', find: x => x.nth(x.waterDays, 30) },
    { id: 'supps30', cat: 'Nutrition', name: 'Stack Steady', icon: '✚', desc: '30 days with all scheduled supplements', find: x => x.nth(x.suppDays, 30) },
    { id: 'lost5', cat: 'Weight', name: 'First 5 kg Lost', icon: '−5', desc: '7-day average 5 kg below start', find: x => x.lostDate(5) },
    { id: 'lost10', cat: 'Weight', name: 'Double Digits', icon: '−10', desc: '7-day average 10 kg below start', find: x => x.lostDate(10) },
    { id: 'pct10', cat: 'Weight', name: '10% Lighter', icon: '10%', desc: '7-day average 10% below start weight', find: x => x.lostDate((x.s.startWeight || 0) * 0.1) },
    { id: 'lost20', cat: 'Weight', name: 'Twenty Down', icon: '−20', desc: '7-day average 20 kg below start', find: x => x.lostDate(20) },
    { id: 'lost30', cat: 'Weight', name: 'Thirty Down', icon: '−30', desc: '7-day average 30 kg below start', find: x => x.lostDate(30) },
    { id: 'waist5', cat: 'Measurements', name: 'Notch Down', icon: '◎', desc: 'Waist 5 cm below start', find: x => x.waistDate(5) },
    { id: 'waist10', cat: 'Measurements', name: 'Belt Notch ×10', icon: '◎◎', desc: 'Waist 10 cm below start', find: x => x.waistDate(10) },
    { id: 'measure4', cat: 'Measurements', name: 'Tape Discipline', icon: '📏', desc: 'Measurements logged in 4 different weeks', find: x => x.nth(x.measureWeeks, 4) },
    { id: 'photos4', cat: 'Measurements', name: 'Photo Journal', icon: '▣', desc: 'Progress photos in 4 different weeks', find: x => x.nth(x.photoWeeks, 4) },
    { id: 'review4', cat: 'Consistency', name: 'Reflective Mind', icon: '✎', desc: 'Complete 4 Friday reviews', find: x => x.nth(x.reviews, 4) },
    { id: 'bp7', cat: 'Health', name: 'Know Your Numbers', icon: '♥', desc: '12+ blood-pressure readings (7-day protocol)', find: x => x.nth(x.bp, 12) }
  ];
  let memo = { key: null, val: null };
  function achievements() {
    const key = C.stats().xp + '|' + Store.list('weight').length + '|' + Store.list('measure').length + '|' + Store.list('steps').length + '|' + Store.list('swim').length + '|' + Store.list('review').length + '|' + Store.list('photo').length + '|' + Store.list('bp').length + '|' + Store.list('workout').map(w => w.updated_at).join() + '|' + JSON.stringify(Store.get('settings') && Store.get('settings').updated_at) + C.today();
    if (memo.key === key) return memo.val;
    const x = ctx(); const state = Store.get('badgestate'); const prev = new Set(state ? state.data.ids || [] : []); const seen = (state && state.data.dates) || {};
    const out = ACH.map(a => {
      let date = null; try { date = a.find(x) || null; } catch (e) { date = null; }
      const on = !!date;
      return Object.assign({}, a, { on, date, verified: on, prev: !on && prev.has(a.id), seenOn: seen[a.id] || null, progress: !on && a.prog ? a.prog(x) : null });
    });
    memo = { key, val: out }; return out;
  }

  /* ---------- period reports (week / chapter / calendar month) ---------- */
  function period(from, to, label) {
    const s = S(), td = C.today(), end = to < td ? to : td;
    const days = from <= end ? C.range(from, end) : [];
    const wts = C.weights().filter(w => w.date >= from && w.date <= end);
    const avgBetween = (a, b) => { const v = C.weights().filter(w => w.date >= a && w.date <= b).map(w => w.kg); return v.length ? v.reduce((p, c) => p + c, 0) / v.length : null; };
    const startAvg = days.length ? avgBetween(from, C.addDays(from, Math.min(6, days.length - 1))) : null;
    const endAvg = days.length ? avgBetween(C.addDays(end, -Math.min(6, days.length - 1)), end) : null;
    const fdays = days.filter(d => C.foods(d).length && C.foodTotals(d).kcal >= 600);
    const avgK = fdays.length ? fdays.reduce((a, d) => a + C.foodTotals(d).kcal, 0) / fdays.length : null;
    const avgP = fdays.length ? fdays.reduce((a, d) => a + C.foodTotals(d).p, 0) / fdays.length : null;
    let rtSch = 0, rtDone = 0, tmSch = 0, tmDone = 0, swSch = 0, swDone = 0;
    days.forEach(d => { const p = C.planFor(d, s); if (p.rt) { rtSch++; if (C.rtDone(d)) rtDone++; } if (p.tm && !p.tmOptional) { tmSch++; if (C.tmOn(d)) tmDone++; } if (p.swim) { swSch++; if (C.swimOn(d)) swDone++; } });
    const tmSessions = Store.list('treadmill', r => r.date >= from && r.date <= end).length, swims = Store.list('swim', r => r.date >= from && r.date <= end);
    const steps = days.map(C.stepsOn).filter(v => v > 0);
    // strength: best e1RM inside the period vs best before it
    const ids = new Set(); C.workouts().filter(w => w.date >= from && w.date <= end && w.data.done).forEach(w => w.data.exercises.forEach(e => ids.add(e.ex)));
    const strength = [...ids].map(id => { const h = C.exHistory(id); const before = h.filter(x => x.date < from).reduce((m, x) => Math.max(m, x.best), 0); const inP = h.filter(x => x.date >= from && x.date <= end).reduce((m, x) => Math.max(m, x.best), 0); return { id, name: (EX[id] || {}).name || id, before, now: inP, gain: before ? (inP - before) / before : null }; }).filter(x => x.now > 0).sort((a, b) => (b.gain || 0) - (a.gain || 0));
    let prs = 0; C.workouts().filter(w => w.date >= from && w.date <= end && w.data.done).forEach(w => w.data.exercises.forEach(e => e.sets.forEach(x => { if (x.pr) prs++; })));
    const MEAS_KEYS = ['waist', 'belly', 'chest', 'shoulders', 'arms', 'forearms', 'thighs', 'calves', 'hips', 'neck'];
    const meas = MEAS_KEYS.map(k => { const all = Store.list('measure', r => +r.data[k] > 0); const before = all.filter(r => r.date < from).slice(-1)[0] || all.filter(r => r.date >= from && r.date <= end)[0]; const last = all.filter(r => r.date >= from && r.date <= end).slice(-1)[0]; return before && last && before.id !== last.id ? { k, from: +before.data[k], to: +last.data[k], d: +last.data[k] - +before.data[k] } : null; }).filter(Boolean);
    const cons = consistency(from, to);
    const sleeps = days.map(d => C.checkin(d)).filter(c => c && +c.sleep > 0).map(c => +c.sleep);
    const r = { label, from, to, end, days: days.length, weighIns: wts.length, startW: wts[0] ? wts[0].kg : null, endW: wts.length ? wts[wts.length - 1].kg : null, startAvg, endAvg,
      change: startAvg != null && endAvg != null && wts.length >= 2 ? endAvg - startAvg : null, foodDays: fdays.length, avgK, avgP, rtSch, rtDone, tmSch, tmDone, swSch, swDone, tmSessions, swims: swims.length,
      swimM: swims.reduce((a, r) => a + (+r.data.dist || 0), 0), avgSteps: steps.length ? steps.reduce((a, b) => a + b, 0) / steps.length : null, stepDays: steps.length, strength, prs, meas, cons,
      avgSleep: sleeps.length ? sleeps.reduce((a, b) => a + b, 0) / sleeps.length : null, unlogged: days.filter(d => !C.dayHasData(d)).length };
    r.summary = summarise(r, s);
    return r;
  }
  function summarise(r, s) {
    const well = [], better = [], attention = [], focus = [];
    if (!r.days) return { well, better, attention: ['This period has not started yet.'], focus };
    const P = r.cons.parts; const pc = k => P[k].pct;
    if (pc('workouts') != null && pc('workouts') >= 0.8) well.push('Workouts: ' + P.workouts.done + ' of ' + P.workouts.of + ' scheduled sessions completed.');
    if (pc('protein') != null && pc('protein') >= 0.8) well.push('Protein target hit on ' + P.protein.done + ' of ' + P.protein.of + ' days.');
    if (pc('nutrition') != null && pc('nutrition') >= 0.8) well.push('Food logged and in range on most days.');
    if (r.change != null && r.change < 0) well.push('Average weight down ' + Math.abs(r.change).toFixed(1) + ' kg (' + r.weighIns + ' weigh-ins).');
    if (r.prs) well.push(r.prs + ' personal record' + (r.prs > 1 ? 's' : '') + ' set.');
    r.strength.filter(x => x.gain != null && x.gain > 0).slice(0, 3).forEach(x => better.push(x.name + ': estimated 1RM ' + Math.round(x.before) + ' → ' + Math.round(x.now) + ' kg (+' + Math.round(x.gain * 100) + '%).'));
    r.meas.filter(m => m.d < 0).slice(0, 3).forEach(m => better.push(m.k[0].toUpperCase() + m.k.slice(1) + ' ' + m.from + ' → ' + m.to + ' cm.'));
    if (r.weighIns < Math.min(4, r.days)) attention.push('Only ' + r.weighIns + ' weigh-ins recorded — weight change cannot be judged reliably.');
    if (r.unlogged) attention.push(r.unlogged + ' day' + (r.unlogged > 1 ? 's' : '') + ' with nothing logged (treated as not done, never as done).');
    Object.entries(P).forEach(([k, v]) => { if (v.pct != null && v.pct < 0.6) attention.push(({ workouts: 'Workouts', nutrition: 'Nutrition logging', protein: 'Protein', cardio: 'Cardio', measure: 'Weekly measurements', review: 'Friday reviews' })[k] + ' at ' + Math.round(v.pct * 100) + '% (' + (k === 'nutrition' ? Math.round(v.done) : v.done) + '/' + v.of + ').'); });
    if (r.avgSleep != null && r.avgSleep < 6.5) attention.push('Average sleep ' + r.avgSleep.toFixed(1) + ' h.');
    if (r.change != null && r.change > 0.3) attention.push('Average weight up ' + r.change.toFixed(1) + ' kg — check logging accuracy, salt and cheat-meal budget before changing targets.');
    const parts = Object.entries(P).filter(([, v]) => v.pct != null).sort((a, b) => a[1].pct * a[1].weight - b[1].pct * b[1].weight);
    const tips = { workouts: 'Remove friction: gym bag in the car and go straight from work on lifting days.', nutrition: 'Log every meal the moment you eat it — saved meals make it one tap.', protein: 'Front-load protein: a 60–80 g lunch (chicken, Greek yogurt, a whey scoop).', cardio: 'Attach the treadmill walk to the end of every lifting session so it is never a separate decision.', measure: 'Measure every Friday morning during the review — 2 minutes.', review: 'Block 10 minutes every Friday for the weekly review.' };
    if (parts.length && parts[0][1].pct < 0.9) focus.push(tips[parts[0][0]]);
    if (parts.length > 1 && parts[1][1].pct < 0.8) focus.push(tips[parts[1][0]]);
    if (!focus.length) focus.push('Keep everything the same — consistency is working.');
    return { well, better, attention, focus };
  }

  return { CHAPTERS, chapters, consistency, nutritionDay, WEIGHTS, achievements, period, ACH };
})();
BADGES = AN.ACH;
