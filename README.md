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
3. *(First-time setup only — for updates see "Updating" below.)* In the repo, click **Add file → Upload files**. Drag in **everything inside the `forge` folder**: `index.html`, `manifest.webmanifest`, `sw.js`, `supabase.sql`, `README.md`, and the folders `css/`, `js/` and `icons/`. Click **Commit changes**.
   *Keep the folder structure: `index.html` must be at the top level of the repo.*
4. Go to **Settings → Pages**. Under *Build and deployment*, set Source to **Deploy from a branch**, Branch to **main** and folder to **/ (root)**, then click **Save**.
5. After 1–2 minutes the page shows your URL, e.g. `https://YOUR-USERNAME.github.io/forge300/`. Open it to check.

*Alternative:* Netlify Drop (app.netlify.com/drop). Drag the `forge` folder onto the page and you get an https URL instantly. Create a free account to keep it permanently.

**Updating to v1.4.1 (your data stays):** in the same repo, **Add file → Upload files** and drag in `index.html`, `sw.js`, `README.md`, `supabase.sql` (comment change only, do **not** run it), the `css/` and `js/` folders, and the `img/` folder (contains `img/everkinetic/`). Overwrite when asked and commit. Do **not** delete or recreate the repo, do **not** create a new Supabase project, and do **not** run any SQL. Don't use *Erase local data* or *Reset connection* as part of updating, and don't sign out. Then open the app once online, close it fully and reopen it so the new service worker (v5) takes over. *Optional:* Exercise Library → **Save illustrations offline**.

**Updating later:** upload changed files to the repo again. The app fetches the new version next time it opens online. Your data is untouched, because data and code are separate.

---

## 3. Set up cloud sync with Supabase (≈10 minutes, free tier)

> ⚠️ **Already using sync? Skip this whole section.** It is only for setting up sync for the **first time** in a **new, empty** Supabase project. `supabase.sql` is an initial setup script. **Do not run it against your existing project** and do not create a new project. Updates need **no** Supabase changes: your existing `records` table, Row Level Security policies, email login and private `photos` bucket work as they are. To add a new device, open the app URL on it, go to **Settings → Cloud sync**, enter the same Project URL and key, and tap **Sign in** (not *Create account*).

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

**Achievements:** now part of **My Transformation → Achievements** (see 6a). XP rewards consistency only, never extreme deficits or extra sessions.

**Exercise Library (v1.4):** all 59 exercises (including 4 new forearm exercises) have a complete, exercise-specific **How-to-Perform guide**: starting position, numbered steps, breathing, form cues, range of motion, common mistakes with the fix, muscles (primary / secondary / supporting), grip and stance variations, machine setup, an easier version, safety notes and alternatives. Filter by muscle group, equipment, **🖼 With illustration** or ★ favourites, or search by name, muscle or equipment. 25 exercises show a verified start ⇄ finish illustration (loop, or hold Start / Finish); the other 34 are clearly labelled **Written guide only**. **Save illustrations offline** stores all 50 drawings on the device (1.2 MB).
During a workout, every exercise card has a **View demonstration / How to perform** button. The guide opens as a sheet over the workout. Your sets, typed values, rest timer and workout timer keep running underneath (tested mid-rest).

**Settings & Data:** a **Consistency score** card sets the calorie floor (see 6a). Also profile, Day 1 date, Ramadan dates and baby due date (phases recalculate from these), all targets, **Recalculate from current weight** (Mifflin-St Jeor), cloud sync, backup, restore, CSV export, and erasing local data.

---

## 6a. My Transformation (v1.4)

Open it from the side menu (desktop) or **More → My Transformation** (iPhone). It is display-only on top of your existing records. It never changes your training phases, targets or past entries.

| Tab | What it shows |
|---|---|
| **Overview** | Day X of 300 ring, start date, completion date, days done and left, current training phase. **10 chapters of 30 days** (Ignition → Final Forge): tap one for its dates, status, objectives, milestones, achievements unlocked in that window and a short chapter summary. Then whole-journey figures: start / current 7-day average / lost / % towards target, workout and nutrition consistency, strength change, waist change, and the consistency score with its breakdown. |
| **Body** | Weight with 7/30/90/180-day/All filters and Daily / Weekly-average / Monthly-average views. Tap any point for its date and value. The dashed **plan trajectory** appears only when a target weight is set, and it is labelled as a plan, not data. Weekly and 30-day change use averages, not single weigh-ins. **Measurements:** waist, belly, chest, shoulders, arms, forearms, thighs, calves, hips and neck, each with initial, latest, total change, chart and a dated table (change vs previous and vs initial). |
| **Photos** | Grouped by month. **Compare two photos** → a before/after drag slider plus side-by-side. Photos are never edited. |
| **Strength** | Pick any exercise (● = has history), filter by muscle group. Best working weight, **estimated 1RM** (Epley, always labelled as an estimate), **tested 1RM** (only maxes you record yourself with *+ Tested 1RM*, shown as separate amber points), PRs, sessions, frequency per week (last 4 weeks), session table. Cardio progression: treadmill minutes, distance and pace, swim distance and time. |
| **Reports** | **Weekly** (Sat–Fri), **30-day chapter** (primary) and **calendar month**, with ‹ › to move between periods. Start and end 7-day average weight, change (only shown with 2+ weigh-ins), average calories and protein over logged days, sessions done vs scheduled, swims and metres, steps, PRs, strength improvements, measurement changes, consistency, plus *what went well / where you improved / needs attention / recommended focus*, all written from your records. **Export CSV** or **Export PDF** (opens the print dialog → *Save as PDF*). |
| **Achievements** | 14 day milestones and ~40 badges in categories (workouts, strength, swimming, steps, nutrition, weight, measurements, consistency, health). |

### Consistency score: how it is calculated
Only **completed days** count (yesterday and earlier, from Day 1). It's a weighted average:

| Component | Weight | Rule |
|---|---|---|
| Workouts | 30% | scheduled resistance sessions done ÷ scheduled. Rest days are neutral. Extra sessions don't inflate it (capped at 100%). |
| Nutrition | 20% | per day: **1** if food is logged and calories are between the floor and your range maximum; **0.5** if logged but below the floor or above the maximum; **0 if not logged** (or under 600 kcal, treated as an incomplete log). Missing records never count as success, and eating less never raises the score. |
| Protein | 20% | days with ≥90% of the protein target (unlogged = 0) |
| Cardio | 15% | scheduled treadmill + swim sessions done ÷ scheduled (optional treadmill days excluded) |
| Measurements | 5% | complete Sat–Fri weeks with a measurement entry |
| Friday review | 10% | complete weeks with a review saved |

**Calorie floor** = *floor %* × normal-day target. The default is 85% × 2,700 = **2,295 kcal**. Change it in **Settings → Consistency score** (70–100%). On cheat days the maximum is the cheat-day budget. Weight change is deliberately **not** part of the score. Components with nothing scheduled yet are left out and the remaining weights re-balanced.

### How achievements are earned
* **Nothing unlocks because a date passed.** Day milestones (1, 7, 14, 30, 60, 90, 100, 120, 150, 180, 210, 240, 270, 300) need **≥80% of days with something logged and ≥70% of scheduled workouts done** up to that day. If you reach the day without that, it shows *Day reached, not earned* with your figures.
* Every badge is checked against your records, and its date is the date your records show it happened (e.g. the 10th completed workout, the first day your 7-day average was 5 kg below start). If the records can't prove a date, it is **not marked earned**. Badges that an older version showed but current records can't confirm are labelled *Unverified*.
* Weight badges use the 7-day average and need at least 2 weigh-ins in that window, so one low reading can't unlock them.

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
| My Transformation (v1.4) | Seeded 75 days of test data in an isolated browser (never your account): Day 76 / 300 and chapter 3 correct; 10 chapters; consistency 79/100; milestones Day 1–60 earned with their actual dates, Day 90+ "upcoming"; tooltips (e.g. "7-day avg · Tue 13 Oct 2026 · 159.5 kg"); range and daily/weekly/monthly filters; chapter and month report navigation; CSV export; tested-1RM save; pre-start state (Day 0, all "—", nothing earned) on iPhone 390×844 | ✅ |
| Exercise guides (v1.4) | All 59 open with every section; illustration shown for exactly the 25 mapped exercises and none of the others; images load; forearm filter shows the 4 new exercises; guide opened mid-rest during a workout: set values, ticked set, rest timer and inputs unchanged after closing | ✅ |
| Offline (v1.4) | Service worker v5 controls the page; offline reload opens My Transformation and guides; "Save illustrations offline" then offline → illustrations load | ✅ |
| Regression after v1.4 | Forms/backup/restore, cheat-meal maths (bank 400 → projected 700 → cheat day 3,500), two-device sync incl. photo via a mock Supabase server, animations on mobile, desktop and Reduce Motion: all unchanged | ✅ |
| Animations (v1.3) | Tested on mobile 390×844, desktop 1440×900 and with Reduce Motion on: page-enter on navigation only; ring sweeps from empty (308→171 over ~1 s) and from previous value on change (water 266→206); count-up 84→1,200; only newly done checklist item/set animates; exercise glow; timer slide-in and rest swap; workout-complete card removed after ~3 s; ordinary badge = no confetti, significant badge and Day-30 milestone = confetti (shown once), canvas removed; modal close→open swap; typing kept during background refresh; reduced motion → no animation, no confetti, final values instantly | ✅ |
| Cheat meal | Defaults 2,700 / P200 C295 F80 (= 2,700 kcal); cheat days every 14 from 1 Jan; bank 7×100 − 2×150 overs + 0 for unlogged day = 400 (correct); 3-day projection 700; cheat-day budget 3,500 with live “left”; next cycle resets; settings move date / change bank (normal day 2,650) / switch off (2,800) | ✅ |
| Offline | Service worker installed; app loads with network off | ✅ |
| Sync (mock server) | Phone creates account → laptop signs in and sees data and photo → laptop edit reaches phone → phone delete reaches laptop → offline entry uploads on reconnect → wrong password shows error | ✅ |
| Performance | Home renders in ~15 ms with 70 days of full data | ✅ |

**Not testable from here:** a live Supabase project (sync was tested against a local server that copies the Supabase endpoints the app uses) and a physical iPhone. After setup, do a 2-minute check: log a weight on the phone → laptop Settings → *Sync now* → confirm it appears.

---

## Changelog

### v1.4.1 — Safe defaults & upgrade safety (17 Dec 2026)
* **Settings precedence:** values you saved always win. Installs that existed before v1.4.1 keep exactly the values they were already using (verified identical: settings and all 300 planned days). **New installs** start with no personal assumptions: empty profile, placeholder targets marked *not confirmed*, and a banner until Profile and Targets are saved.
* **New Arrival phase is optional:** Settings → *New Arrival phase* On/Off + due date. Existing installs keep it **on with 21 Jul 2027** (unchanged schedule) until you switch it. Changing it asks for confirmation. When off, the strength block runs to Day 245, week 30 is a normal week, and chapters 7–8 are called *Consolidate* and *Endurance*. Past workouts are never changed.
* **Sync fix (pre-existing bug):** earlier versions created a placeholder settings record (`{name}`) on first launch. On a new device opened *before* signing in, that placeholder was newer than your saved settings, so it was pushed over them (reproduced: targets 2,650 / bank 150 reverted to defaults on both devices). v1.4.1 no longer creates it, never uploads such a placeholder, and lets real synced settings replace it.
* `supabase.sql` and README marked **initial setup only**. No database, policy, auth or storage changes. Photos: unchanged.

### v1.4 — Transformation & Exercise Intelligence (17 Dec 2026)
* **New: My Transformation** (Overview with 10 × 30-day chapters, Body analytics, Photos with before/after slider, Strength & cardio progression, Weekly / Chapter / Month reports with CSV + PDF, Achievements).
* **Exercise Library v2:** complete written guides for all 59 exercises; 25 verified Everkinetic illustrations; muscle/equipment/illustrated filters; 4 new forearm exercises (DB wrist curl, DB reverse wrist curl, dumbbell reverse curl, farmer's carry); "How to perform" button on every workout card.
* **Achievements rebuilt on evidence:** day milestones need real activity; every date comes from your records.
* **Consistency score** with configurable calorie floor (default 85%) and an in-app explanation.
* Measurements now include shoulders, forearms, calves (10 sites). All charts have tap tooltips.
* Training phases, programming, cheat meal/bank, sync, storage and animations unchanged. **No database changes, no migration SQL.** New record kind `test1rm` uses the existing `records` table.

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
js/guides.js           v1.4: How-to-Perform guides, illustration map, muscle/equipment metadata, forearm exercises
js/analytics.js        v1.4: chapters, consistency score, evidence-based achievements, period reports
js/library.js          v1.4: exercise library + guide sheet
js/transform.js        v1.4: My Transformation section
img/everkinetic/       v1.4: 50 exercise illustrations (CC BY-SA 4.0) + licence file
supabase.sql           INITIAL SETUP ONLY (new empty project) — never re-run on an existing project
```

*FORGE 300 provides general fitness and nutrition education, not medical advice or diagnosis. Get your blood pressure and sleep (snoring) assessed by a doctor, and follow their guidance over the app's.*

---

## 9. Upgrade safety: what is and isn't touched

| Item | During an update |
|---|---|
| Records in IndexedDB (`forge300` database: `records`, `blobs` photo bytes, `meta`) | **Kept.** The database version is unchanged (1); the upgrade code only creates a store if it is missing and never deletes or clears one. |
| Sync metadata (project URL/key, session, last-pull cursor) | **Kept** (in `meta`). You stay signed in, and sync resumes from where it stopped. |
| Supabase records, RLS policies, email auth, private `photos` bucket | **Unchanged.** The app only reads and writes your own rows and photo files, as before. No SQL to run. |
| Saved settings | **Kept and take precedence.** Nothing is written to settings during the update; they change only when you press a Save button. |
| Things that *do* delete data (only when you choose them) | *Erase local data* (asks first; cloud copy kept) and deleting a single entry or photo. *Restore* merges a backup (the newer copy of each entry wins); it doesn't wipe anything. Sign out only forgets the session on that device. |

Service-worker cache names change on each release (`forge300-v6` now). Only the app's own **code** cache is replaced; your data is never in that cache.

## 10. Credits & licences (v1.4)

Exercise illustrations: **Everkinetic** (everkinetic.com, github.com/everkinetic/data), licensed **CC BY-SA 4.0** (https://creativecommons.org/licenses/by-sa/4.0/). The SVG files in `img/everkinetic/` are unmodified; only file names were kept as in the source (`<id>-relaxation.svg` = start, `<id>-tension.svg` = finish). The credit is shown under every illustration and in the library. The licence text is in `img/everkinetic/LICENSE-CC-BY-SA-4.0.md`.

**Illustrated (25):** Machine Chest Press, Smith Bench Press, Smith Incline Press, Dumbbell Bench Press, Dumbbell Incline Press, Dumbbell Lateral Raise, Cable Triceps Pressdown, Machine Triceps Extension, Neutral-Grip Pulldown, Seated Cable Row, Cable Curl, Dumbbell Hammer Curl, Preacher Curl, Hack Squat, 45° Leg Press, Smith Machine Squat, Leg Extension, Seated Leg Curl, Lying Leg Curl, 45° Back Extension, Hip Abduction Machine, Standing Calf Raise, Seated Calf Raise, Leg Press Calf Raise, Dumbbell Reverse Curl.

**Written guide only (34):** everything else. Candidate drawings were checked visually and rejected when they showed a different exercise (e.g. standing one-arm press for the seated dumbbell press, barbell RDL for dumbbell RDL, standing T-bar for chest-supported T-bar, high-pulley crossover for mid-cable fly, seated cable crunch for kneeling). No drawing is reused for a different exercise.

Other image sources were not used: free-exercise-db (image copyright unclear) and WorkoutLabs (paid licence).

**Progress photo storage:** checked and unchanged. Photos stay in your existing private `photos` bucket with owner-only policies (no public URLs). The Supabase free tier (1 GB files, 50 MB per file) is enough. Nothing to set up or pay for.
