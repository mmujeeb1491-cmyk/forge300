# FORGE 300 — Transformation Command Centre

Personal 300-day fat-loss and strength dashboard for Moazzam.
Day 1 = **Saturday 19 December 2026** · Day 300 = **Thursday 14 October 2027** · Baby due ≈ Day 215.

It is an installable web app (PWA): plain HTML/CSS/JavaScript with no build step and no monthly cost. It is **local-first**, meaning every entry saves on the device instantly and works offline. **Supabase** syncs it privately between your iPhone and laptop.

---

## 1. Local storage vs cloud sync (read this first)

| | Local only (default) | With Supabase sync |
|---|---|---|
| Where data lives | IndexedDB inside *this* browser on *this* device | On the device **and** in your private Supabase Postgres database |
| Survives closing the app/browser | Yes | Yes |
| Phone and laptop see the same data | **No**. Each device has its own separate copy. | **Yes**, within seconds of going online |
| Works offline | Yes | Yes. Changes queue and upload when you reconnect. |
| Risk | Clearing Safari website data or losing the phone deletes it. **Back up weekly.** | Cloud copy survives a lost phone |

Browser storage **never** syncs between devices by itself. That's why the app supports Supabase.

---

## 2. Deploy the app (≈10 minutes, free): GitHub Pages

You need the app at an `https://` address so your iPhone can install it and use offline mode.

1. Create a free account at **github.com** if you don't have one.
2. Click **+ → New repository**. Name it `forge300` and set it to **Public** (free GitHub Pages needs a public repo on the free plan; your *data* is never in the repo, only the app code). Tick "Add a README", then click **Create**.
3. In the repo, click **Add file → Upload files**. Drag in **everything inside the `forge` folder**: `index.html`, `manifest.webmanifest`, `sw.js`, `supabase.sql`, `README.md`, and the folders `css/`, `js/` and `icons/`. Click **Commit changes**.
   *Keep the folder structure: `index.html` must be at the top level of the repo.*
4. Go to **Settings → Pages**. Under *Build and deployment*, set Source to **Deploy from a branch**, Branch to **main** and folder to **/ (root)**, then click **Save**.
5. After 1–2 minutes the page shows your URL, e.g. `https://YOUR-USERNAME.github.io/forge300/`. Open it to check.

*Alternative:* Netlify Drop (app.netlify.com/drop). Drag the `forge` folder onto the page and you get an https URL instantly. Create a free account to keep it permanently.

**Updating later:** upload changed files to the repo again. The app fetches the new version next time it opens online. Your data is untouched, because data and code are separate.

---

## 3. Set up cloud sync with Supabase (≈10 minutes, free tier)

1. Go to **supabase.com** → *Start your project* → sign up (GitHub login works).
2. Click **New project**. Choose a name (`forge300`), a strong database password (save it in your password manager) and the region nearest you (e.g. *Frankfurt* or *Mumbai*). Click **Create** and wait about 2 minutes.
3. Click **SQL Editor** (left bar) → **New query**. Open `supabase.sql` from this package, copy all of it, paste it in and click **Run**. You should see "Success. No rows returned".
   This creates one private `records` table and one private `photos` bucket, both locked by **Row Level Security** so only your login can read or write them.
4. Click **Authentication → Sign In / Providers → Email**. For simplest setup, **turn off "Confirm email"** (otherwise you must click a confirmation link before the first sign-in). Keep Email sign-in enabled.
5. Click **Project Settings → API** (or **Data API / API Keys**). Copy:
   - **Project URL**, e.g. `https://abcdxyz.supabase.co`
   - **anon public** key (or the newer **publishable** key, `sb_publishable_…`)
   ⚠️ Never use the `service_role` / secret key in the app.
6. Open FORGE 300 → **More → Settings & Data → Cloud sync**. Paste the URL and key → **Connect project** → enter your email and a password (8+ characters) → **Create account**.
7. On your **second device**, open the same URL → Settings → Connect project with the same URL and key → **Sign in** with the same email and password. Everything downloads.

The coloured dot next to the date shows sync status: green means synced, amber means syncing, red means an error (details in Settings), and grey means local only.
Free-tier note: Supabase pauses free projects after about a week with **no activity at all**. Daily use keeps it awake. If it does pause, click "Restore" in the Supabase dashboard; no data is lost, and the app keeps working offline in the meantime.

---

## 4. Install on iPhone and laptop

- **iPhone:** open your URL in **Safari** → Share button → **Add to Home Screen** → Add. It opens full-screen like an app, with its own icon. Use Safari for this step, because other iPhone browsers can't install it.
- **Android:** Chrome → ⋮ menu → **Install app**.
- **Laptop:** Chrome or Edge → install icon in the address bar, or just bookmark the URL.

---

## 5. Backup and restore

- **Settings → Download full backup (JSON)** saves every entry. **Backup incl. photos** also embeds your photos, so the file is bigger. Back up every Friday during the weekly review.
- **Restore from backup…** merges the file into the app: for each entry, the newer version wins, so nothing is lost by restoring twice.
- **Export to CSV** gives one file per dataset (weight, food, nutrition daily, workout sets, treadmill, swim, recovery facilities, check-ins, blood pressure, supplements, steps, daily scores). The files open directly in Excel.
- With Supabase on, your data also lives in your Supabase project (Table Editor → `records`).

---

## 6. Module guide

**Home (Command Centre):** shows the day number out of 300 with a progress ring, the phase timeline (Ramadan and baby phases marked), a daily message that changes with what you've logged, and **Today's Checklist**. Tap any checklist row to go straight to that log. Below that: calorie, protein and water rings; caffeine total; recovery light; body KPIs (7-day average weight, total lost, waist, belly, weekly average); weekly workout and cardio completion; weekly challenge; streaks; level and XP; milestones.

**Quick add (+ button):** weight, water, food, workout, treadmill, swim, check-in, steps, BP. Logging weight takes two taps and the number.

**Food:** the date arrows at the top pick the day. **+ Add** under a meal opens search across your recent foods, My foods and the built-in library of ~70 common foods (labelled **EST** estimates). **Search online** queries Open Food Facts, which is community data, so check it against the label. **Manual entry** takes label values per 100 g. You can enter grams or servings. Open "Edit nutrition values" to correct any value. Tap a logged item to edit or delete it. Other features: *Save as meal* (reusable meal templates), *Add a saved meal*, *Copy yesterday's food*, and water buttons. The History tab has 14-day calorie and protein charts and weekly averages.

**Train:** shows today's scheduled session for the current phase (sets and RIR adjust automatically for re-entry, Ramadan, deload and baby phases). **Start** creates the session with weights pre-filled from last time. Enter kg and reps, then tick ✓, which starts the rest timer (with a beep and vibration). Next to each exercise you'll see last time's sets plus a progression hint ("top of range → try 65 kg"). ⇄ swaps to an approved alternative and ⓘ shows technique. **Finish** records duration and volume and detects PRs (estimated 1RM, Epley formula). Other tabs: History, Strength progress (e1RM chart per exercise, personal bests) and Programme (300-day roadmap, schedule, progression rules).

**Body:** daily weigh-in plus a chart showing **raw readings (grey dots, noise)** against the **7-day average (lime line, signal)**. Weekly measurements cover waist, belly, chest, arms, thighs, hips and neck. Progress photos are stored privately, and you can compare two dates side by side.

**Cardio & Swim:** separate logs for treadmill (duration, speed level, incline, distance, console kcal, heart rate, RPE, joint comfort), swimming (duration, distance, style, intensity, notes) and **recovery facilities** (hot jacuzzi, cold jacuzzi, steam, sauna in minutes). Facilities are never counted as exercise or calories. There's also a steps log, weekly consistency, and a treadmill progression rule (incline before speed).

**Recovery & BP:** a 15-second daily check-in (sleep, quality, energy, soreness, stress, optional resting HR) produces a **green/yellow/red** status with the reasons listed and a training recommendation. The **blood-pressure log** includes the 7-day home protocol tracker, a 7-day average with category, a trend chart and a CSV export for your GP. Warning-signs reference included.

**Supplements:** a daily checklist of what's due (zinc runs on alternate days automatically; the pre-workout is on hold). You can mark taken or missed, log one whey scoop into your food in one tap, and see weekly adherence. The evidence guide tab has the full supplement notes, and the Set up tab lets you edit doses and schedules.

**Weekly Review (Fridays):** average weight and % change, waist change, average calories and protein, workout and cardio completion, sleep, recovery mix, PRs and consistency score. An **evidence-based assessment** follows your rules: no changes on one weigh-in; one lever after 2 flat weeks with ≥80% adherence; add calories back if losing >1.5%/week. Also: **adaptive TDEE** (real maintenance back-calculated from your logs after about 3 weeks), a reflection form and a weekly trend chart.

**Achievements:** level and XP, 30 badges, streaks, milestones (Day 30, 60, 90, 100, 180, 300). XP rewards consistency only, never extreme deficits or extra sessions.

**Settings & Data:** profile, Day 1 date, Ramadan dates and baby due date (phases recalculate from these), all targets, **Recalculate from current weight** (Mifflin-St Jeor), cloud sync, backup, restore, CSV export, and erasing local data.

---

## 7a. Fortnightly cheat meal (calorie bank)

| | Calories | Protein | Carbs | Fat |
|---|---|---|---|---|
| **Normal days** (13 of every 14) | **2,700** (range 2,600–2,800) | 200 g | 295 g | 80 g |
| **Cheat day** (every 14th day, first = **Fri 1 Jan 2027**, Day 14) | **2,800 base + whatever you banked** (≈ 4,100 if on target) | aim ~200 g | free | free |
| Fortnight average | ≈ 2,800 a day, so the ~1,000 kcal/day deficit is unchanged | | | |

- **How the bank works:** each *logged* normal day banks (2,800 − what you ate), up to 200 kcal a day. Eating over 2,800 withdraws from it. Unlogged days bank nothing. The bank is capped at 1,500 kcal so the cheat meal stays a meal, not a binge.
- **Countdown:** Home shows *Next cheat meal*, what you've banked so far, and the **projected free calories for the cheat meal**: cheat-day total minus your usual breakfast, lunch and snacks, worked out from your recent logs. From 3 days out it's highlighted, and the daily message and Food screen remind you.
- **On cheat day:** Home and Food show the day's budget, what you've eaten and what's left. Log it under the **Cheat meal** slot. The calorie checklist item, streaks and XP use the cheat-day budget, so a planned cheat meal never breaks a streak.
- **The week after:** the Friday review flags cheat-meal weeks. Expect a 1–2 kg water/salt jump on the scale for 2–3 days. The 7-day average handles it, and no targets change because of it.
- **Change it:** Settings → *Fortnightly cheat meal*. You can move the date (the bank follows), change the interval or the bank per day, or switch it off. Switching it off returns normal days to 2,800, so the deficit stays the same either way. *Recalculate from current weight* and the adaptive TDEE suggestion both subtract the bank automatically.

---

## 7. Final testing checklist (run in headless Chrome, iPhone 390×844 and desktop 1440×900)

| Area | Test | Result |
|---|---|---|
| Load | All 12 screens render with no JavaScript errors (mobile and desktop) | ✅ |
| Weight | Save via quick tile; validation rejects "abc"; >6 kg jump asks to confirm; delete | ✅ |
| Water | +250 buttons accumulate (500 ml after 2 taps); edit total | ✅ |
| Food | Search → add 200 g; second item; manual label entry by serving; edit grams (kcal recalculated 770→853); save meal template; delete item | ✅ |
| Workout | Start Push → 6 exercises; set ✓ starts rest timer; next set pre-filled; swap exercise; finish → done, duration, volume 950 kg | ✅ |
| PR detection | Finishing a session that beats the previous e1RM flags a PR | ✅ |
| Cardio | Treadmill, swim, facilities saved separately; facility requires ≥1 minute | ✅ |
| Recovery | 5.5 h sleep → YELLOW; adding BP 144/102 → RED with advice | ✅ |
| Supplements | Taken toggles; due list (zinc alternate days); whey adds 24 g protein to food | ✅ |
| Measurements | Save waist/belly; latest value shows on Home | ✅ |
| Review | Reflection saves; assessment and adaptive TDEE computed on 70 days of test data (TDEE ≈ 3,757 kcal) | ✅ |
| Settings | Profile/targets validation and save | ✅ |
| Backup | JSON download → erase → restore → all records back | ✅ |
| CSV | Export downloads a valid CSV | ✅ |
| Persistence | Reload keeps data (IndexedDB) | ✅ |
| Animations (v1.3) | Tested on mobile 390×844, desktop 1440×900 and with Reduce Motion on: page-enter on navigation only; ring sweeps from empty (308→171 over ~1 s) and from previous value on change (water 266→206); count-up 84→1,200; only newly done checklist item/set animates; exercise glow; timer slide-in and rest swap; workout-complete card removed after ~3 s; ordinary badge = no confetti, significant badge and Day-30 milestone = confetti (shown once), canvas removed; modal close→open swap; typing kept during background refresh; reduced motion → no animation, no confetti, final values instantly | ✅ |
| Cheat meal | Defaults 2,700 / P200 C295 F80 (= 2,700 kcal); cheat days every 14 from 1 Jan; bank 7×100 − 2×150 overs + 0 for unlogged day = 400 (correct); 3-day projection 700; cheat-day budget 3,500 with live “left”; next cycle resets; settings move date / change bank (normal day 2,650) / switch off (2,800) | ✅ |
| Offline | Service worker installed; app loads with network off | ✅ |
| Sync (mock server) | Phone creates account → laptop signs in and sees data and photo → laptop edit reaches phone → phone delete reaches laptop → offline entry uploads on reconnect → wrong password shows error | ✅ |
| Performance | Home renders in ~15 ms with 70 days of full data | ✅ |

**Not testable from here:** a live Supabase project (sync was tested against a local server that copies the Supabase endpoints the app uses) and a physical iPhone. After setup, do a 2-minute check: log a weight on the phone → laptop Settings → *Sync now* → confirm it appears.

---

## Changelog

### v1.3 — Motion and polish (17 Dec 2026)
This release only adds animation. Nothing changes in features, data, calculations, Supabase schema, sync or offline behaviour, and your existing entries load as they are.

| Area | What's new |
|---|---|
| Page transitions | Short fade + rise when you change section, tab or date. Cards cascade in 32 ms apart. Data updates (logging water, ticking a set) **no longer replay the whole page animation**, so there's no flicker while you log. |
| Rings and bars | Calorie, protein, carb, fat, water and progress rings sweep in on page load. When a value changes they animate **from the old value to the new one** instead of restarting from zero. Progress bars, the phase timeline and the milestone line grow in. |
| Numbers | Stats count up on page load (KPIs, ring centres, mini stats, Day number, checklist score). When data changes, only the numbers that changed tick to their new value. Formatting (commas, decimals, units) is kept. |
| Checklist | Only the item you just completed pops with a lime ring pulse. Already-done items stay still. |
| Workouts | Ticking a set pops the ✓ and flashes that row lime. Finishing every set of an exercise gives the card a glow. The workout and rest timer bar slides up when it first appears, rest time fades in, and the "rest over" time pulses amber. **Finish workout** shows a "Workout complete" card with a drawn check mark (duration, volume, sets, PRs), plus a small sparkle burst only when you set a PR. |
| Achievements | Unlocking a badge shows a medal card (spin-in + light sweep). **Confetti only for significant milestones:** Day 30/60/90/100/180/300, 5/10/20/30 kg lost, waist −10 cm, 30-day streak, 50/100/200 workouts, 1 km swim. Reaching Day 30/60/90/100/180/300 also shows a one-time milestone card with confetti on Home. Badge icons pop in on the Achievements page. |
| Buttons and interactions | Tap feedback (press scale) on buttons, tiles, checklist rows, food items, list rows, chips and nav. On desktop with a mouse: buttons lift, primary buttons glow, tiles rise, and badges and photos react to hover. The bottom nav has an animated active indicator. |
| Modals and panels | Sheets slide up and now **slide away when closed** (the next sheet can open instantly). Expandable panels ("Edit nutrition values" etc.) fade in. Toasts slide away. |
| Accessibility | If iPhone **Settings → Accessibility → Motion → Reduce Motion** (or the macOS/Windows equivalent) is on, page, ring, number and celebration animations and confetti are all switched off. Values appear instantly, and celebration cards appear without movement. |
| Layout fix | On narrow phones "/ 300" now sits under the Day number instead of wrapping awkwardly. |

**Performance:** CSS transitions and keyframes only, plus one small canvas for confetti (about 2 s, then removed). No animation libraries; `js/motion.js` is ≈10 KB. Animations only change transform, opacity, stroke offset, width and display text, never inputs. Measured in headless Chrome: page render 3–5 ms, frame time 16.7 ms median and 16.8 ms p95 during a page transition (a steady 60 fps). A real iPhone will differ slightly. Typing in a set field while data refreshes in the background keeps your focus and what you typed.

**Files changed:** `js/motion.js` (new), `css/styles.css`, `js/app.js`, `js/app2.js`, `js/ui.js`, `index.html`, `sw.js`, `README.md`.

**Files needing special handling:**
- **Upload the new `js/motion.js`.** `index.html` loads it. If it's missing, the app still works but without animations.
- **Upload `sw.js` too.** Its cache version moved to `forge300-v4`, which makes phones pick up the new files. After uploading, fully close and reopen the app (twice if it still looks unchanged).
- No Supabase SQL changes, so don't re-run anything. Your data is untouched.

### v1.2 — Fortnightly cheat meal (17 Dec 2026)
Calorie bank: normal days 2,700 kcal and cheat day = 2,800 + banked kcal, with a countdown, free-calorie estimate, cheat-meal slot and settings. See section 7a.

### v1.0 — First release (16 Dec 2026)

---

## 8. Files

```
index.html             app shell
manifest.webmanifest   install metadata (name, icons, colours)
sw.js                  service worker (offline app shell)
css/styles.css         design system (dark charcoal + electric lime)
js/data.js             programme, phases, exercise library, food library, supplements, badges
js/store.js            local IndexedDB store + Supabase REST sync
js/calc.js             all calculations (phases, nutrition, trends, e1RM, recovery, scores, reviews, TDEE)
js/ui.js               charts, rings, modals, toasts, validation, export
js/motion.js           animation layer: page transitions, ring/bar/number tweening, celebrations, confetti, reduced-motion
js/app.js, js/app2.js  screens
supabase.sql           database + photo bucket + security policies
```

*FORGE 300 provides general fitness and nutrition education, not medical advice or diagnosis. Get your blood pressure and sleep (snoring) assessed by a doctor, and follow their guidance over the app's.*
