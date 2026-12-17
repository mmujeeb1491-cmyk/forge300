/* FORGE 300 — static reference data: exercise library, programme, phases, foods, supplements, badges */
'use strict';

const PROGRAM_START_DEFAULT = '2026-12-19'; // Saturday, Day 1
const PROGRAM_DAYS = 300;

/* ---------- PHASES (by programme day) ---------- */
const PHASES = [
  { key: 'reentry',   name: 'Re-entry',               from: 1,   to: 21,  rir: '3',   setDelta: -1, setMult: 1,   repShift: null,
    focus: 'Rebuild the habit. Loads at 60–70% of your old numbers, 3 reps in reserve, flawless technique. Book the GP visit (BP + sleep screening).' },
  { key: 'foundation',name: 'Foundation',             from: 22,  to: 51,  rir: '2',   setDelta: 0,  setMult: 1,   repShift: null,
    focus: 'Climb back to your previous working weights. Full set counts, 2 reps in reserve.' },
  { key: 'ramadan',   name: 'Ramadan block',          from: 52,  to: 81,  rir: '2–3', setDelta: 0,  setMult: 0.7, repShift: null,
    focus: 'Train after iftar, ~30% less volume, same calorie target over two meals. Goal: hold strength, do not regain. Treadmill optional. (Dates approximate — adjust in Settings.)' },
  { key: 'overload',  name: 'Progressive overload',   from: 82,  to: 140, rir: '1–2', setDelta: 0,  setMult: 1,   repShift: null,
    focus: 'Double progression in earnest. Earn the top of the rep range on every set, then add the smallest increment. Deload in week 17.' },
  { key: 'strength',  name: 'Strength + hypertrophy', from: 141, to: 210, rir: '1–2', setDelta: 0,  setMult: 1,   repShift: 'heavy',
    focus: 'Heavier compounds (5–8 reps), accessories stay in hypertrophy ranges. Deload in week 25; week 30 is a lighter pre-baby week.' },
  { key: 'baby',      name: 'New-baby phase',         from: 211, to: 245, rir: '2–3', setDelta: 0,  setMult: 1,   repShift: null,
    focus: 'Maintenance calories, 3 × 45-min full-body sessions (Sat/Mon/Wed), walks. Any session counts. Family first — the streak is protected.' },
  { key: 'rebuild',   name: 'Rebuild + refine',       from: 246, to: 300, rir: '1–2', setDelta: 0,  setMult: 1,   repShift: null,
    focus: 'Back to 5 days. Final fat-loss push, then Day-300 testing week (week 43).' }
];
const DELOAD_WEEKS = [17, 25];
const LIGHT_WEEKS = [30];
const MILESTONE_DAYS = [1, 7, 14, 30, 60, 90, 100, 120, 150, 180, 210, 240, 270, 300];
const BABY_DUE = '2027-07-21';

/* ---------- WEEKLY SCHEDULE (JS getDay: 0 Sun … 6 Sat) ---------- */
const SCHEDULE = {
  6: { rt: 'push',  tm: true,  swim: false, label: 'Push + treadmill' },
  0: { rt: 'pull',  tm: true,  swim: true,  label: 'Pull + swim + recovery + treadmill' },
  1: { rt: 'legs',  tm: true,  swim: false, label: 'Legs + treadmill' },
  2: { rt: null,    tm: true,  swim: true,  label: 'Resistance rest · swim + recovery + treadmill' },
  3: { rt: 'upper', tm: true,  swim: false, label: 'Upper + treadmill' },
  4: { rt: 'lower', tm: true,  swim: true,  label: 'Lower + swim + recovery + treadmill' },
  5: { rt: null,    tm: false, swim: false, rest: true, label: 'Mandatory full rest · weekly review' }
};
const BABY_SCHEDULE = { 6: 'fullA', 1: 'fullB', 3: 'fullA' };
const DAY_NAMES = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

const SESSION_NAMES = { push: 'Push', pull: 'Pull', legs: 'Legs', upper: 'Upper', lower: 'Lower', fullA: 'Full Body A', fullB: 'Full Body B', custom: 'Custom' };

/* ---------- PROGRAMME TEMPLATES ---------- */
// sets, reps "lo-hi", rest seconds, heavy = reps used in strength phase for compounds
const TEMPLATES = {
  push: [
    { ex: 'chest_press',       sets: 3, reps: '8-12',  rest: 150, heavy: '6-8' },
    { ex: 'incline_machine',   sets: 3, reps: '8-12',  rest: 120 },
    { ex: 'shoulder_press_machine', sets: 2, reps: '10-12', rest: 120 },
    { ex: 'cable_lateral',     sets: 3, reps: '12-15', rest: 75 },
    { ex: 'pec_deck',          sets: 2, reps: '12-15', rest: 75 },
    { ex: 'pressdown',         sets: 2, reps: '10-15', rest: 75 }
  ],
  pull: [
    { ex: 'pulldown_neutral',  sets: 3, reps: '8-12',  rest: 120, heavy: '6-8' },
    { ex: 'chest_supported_row', sets: 3, reps: '8-12', rest: 120, heavy: '6-8' },
    { ex: 'seated_cable_row',  sets: 2, reps: '10-12', rest: 90 },
    { ex: 'reverse_pec_deck',  sets: 2, reps: '12-15', rest: 75 },
    { ex: 'cable_curl',        sets: 2, reps: '10-15', rest: 75 },
    { ex: 'hammer_curl',       sets: 2, reps: '10-12', rest: 75 }
  ],
  legs: [
    { ex: 'hack_squat',        sets: 3, reps: '6-10',  rest: 180, heavy: '5-8' },
    { ex: 'seated_leg_curl',   sets: 3, reps: '8-12',  rest: 90 },
    { ex: 'leg_press',         sets: 2, reps: '10-15', rest: 120 },
    { ex: 'leg_extension',     sets: 2, reps: '12-15', rest: 75 },
    { ex: 'hip_thrust_machine',sets: 2, reps: '8-12',  rest: 120 },
    { ex: 'standing_calf',     sets: 3, reps: '10-15', rest: 60 }
  ],
  upper: [
    { ex: 'smith_bench',       sets: 3, reps: '6-10',  rest: 180, heavy: '5-8' },
    { ex: 'tbar_row',          sets: 3, reps: '6-10',  rest: 150, heavy: '5-8' },
    { ex: 'pulldown_wide',     sets: 2, reps: '8-12',  rest: 120 },
    { ex: 'shoulder_press_machine', sets: 2, reps: '8-10', rest: 120 },
    { ex: 'cable_lateral',     sets: 2, reps: '12-15', rest: 75 },
    { ex: 'cable_curl',        sets: 2, reps: '10-12', rest: 60, note: 'Superset with pressdown' },
    { ex: 'pressdown',         sets: 2, reps: '10-12', rest: 60 }
  ],
  lower: [
    { ex: 'leg_press',         sets: 3, reps: '6-10',  rest: 180, heavy: '5-8' },
    { ex: 'db_rdl',            sets: 3, reps: '8-10',  rest: 150 },
    { ex: 'lying_leg_curl',    sets: 2, reps: '10-12', rest: 90 },
    { ex: 'hip_abduction',     sets: 2, reps: '12-15', rest: 60 },
    { ex: 'seated_calf',       sets: 2, reps: '12-15', rest: 60 },
    { ex: 'cable_crunch',      sets: 2, reps: '10-15', rest: 60 }
  ],
  fullA: [
    { ex: 'chest_press',       sets: 2, reps: '8-12',  rest: 120 },
    { ex: 'chest_supported_row', sets: 2, reps: '8-12', rest: 120 },
    { ex: 'leg_press',         sets: 2, reps: '10-12', rest: 120 },
    { ex: 'seated_leg_curl',   sets: 2, reps: '10-12', rest: 90 },
    { ex: 'cable_lateral',     sets: 2, reps: '12-15', rest: 60 },
    { ex: 'pressdown',         sets: 1, reps: '10-15', rest: 60 }
  ],
  fullB: [
    { ex: 'smith_incline',     sets: 2, reps: '8-12',  rest: 120 },
    { ex: 'pulldown_neutral',  sets: 2, reps: '8-12',  rest: 120 },
    { ex: 'hack_squat',        sets: 2, reps: '8-10',  rest: 150 },
    { ex: 'db_rdl',            sets: 2, reps: '8-10',  rest: 120 },
    { ex: 'cable_curl',        sets: 1, reps: '10-15', rest: 60 },
    { ex: 'cable_crunch',      sets: 2, reps: '10-15', rest: 60 }
  ]
};

/* ---------- EXERCISE LIBRARY ---------- */
// cats: push pull legs upper lower core cardio
const EX = {};
function ex(id, o) { EX[id] = Object.assign({ id, compound: false, inc: 2.5, alts: [] }, o); }

ex('chest_press', { name: 'Machine Chest Press', cats: ['push','upper'], muscle: 'Chest, front delts, triceps', equip: 'Chest press machine (plate-loaded or selectorized)', compound: true, inc: 5,
  steps: ['Set seat so handles sit at mid-chest height.', 'Shoulder blades pulled back and down, feet flat.', 'Press out without locking elbows hard; 2–3 s controlled return.', 'Stop the return where the shoulder still feels comfortable.'],
  mistakes: ['Seat too low (stresses front of shoulder).', 'Shoulders rolling forward at lockout.', 'Bouncing the stack between reps.'],
  alts: ['smith_bench','db_bench','incline_machine'] });
ex('incline_machine', { name: 'Machine Incline Press', cats: ['push','upper'], muscle: 'Upper chest, front delts, triceps', equip: 'Incline press machine', compound: true, inc: 5,
  steps: ['Handles start around upper-chest level.', 'Chest up, blades retracted.', 'Press up and slightly in; control 2–3 s down.'],
  mistakes: ['Arching the low back to turn it into a flat press.', 'Elbows flared to 90°.'], alts: ['smith_incline','db_incline','chest_press'] });
ex('smith_bench', { name: 'Smith Machine Flat Bench', cats: ['push','upper'], muscle: 'Chest, triceps, front delts', equip: 'Smith machine + flat bench', compound: true, inc: 2.5,
  steps: ['Bench placed so the bar touches lower chest.', 'Grip slightly wider than shoulders, wrists stacked.', 'Lower under control to a pain-free depth; press up.', 'Use the safety stops set just above chest.'],
  mistakes: ['Bar path to the neck.', 'Holding breath through multiple reps (keep breathing — BP).', 'Elbows fully flared.'], alts: ['chest_press','db_bench'] });
ex('smith_incline', { name: 'Smith Incline Press', cats: ['push','upper'], muscle: 'Upper chest, front delts', equip: 'Smith machine + adjustable bench (~30°)', compound: true, inc: 2.5,
  steps: ['Bench at 25–30°.', 'Bar touches upper chest.', 'Press straight up, controlled descent.'], mistakes: ['Bench too steep (becomes a shoulder press).'], alts: ['incline_machine','db_incline'] });
ex('db_bench', { name: 'Dumbbell Bench Press', cats: ['push','upper'], muscle: 'Chest, triceps', equip: 'Dumbbells + flat bench', compound: true, inc: 2,
  steps: ['Kick dumbbells up from thighs.', 'Lower with forearms vertical, slight elbow tuck.', 'Stop where shoulder is comfortable.'], mistakes: ['Dropping too deep with a cranky shoulder.'], alts: ['chest_press','smith_bench'] });
ex('db_incline', { name: 'Low-Incline Dumbbell Press', cats: ['push','upper'], muscle: 'Upper chest', equip: 'Dumbbells + bench', compound: true, inc: 2,
  steps: ['Bench 15–30°.', 'Neutral or slightly angled grip if shoulder prefers.', 'Controlled 2–3 s lower.'], mistakes: ['Excessive range at the bottom.'], alts: ['incline_machine','smith_incline'] });
ex('shoulder_press_machine', { name: 'Machine Shoulder Press (neutral grip)', cats: ['push','upper'], muscle: 'Front/side delts, triceps', equip: 'Shoulder press machine', compound: true, inc: 2.5,
  steps: ['Seat so handles start at ear/shoulder height.', 'Use neutral handles if available.', 'Press up without shrugging; control down.', 'Keep it light in Phase 1 — shoulder comfort score after.'],
  mistakes: ['Arching back off the pad.', 'Going heavy too soon after the old shoulder issue.'], alts: ['landmine_press','db_shoulder_press'] });
ex('db_shoulder_press', { name: 'Seated Dumbbell Shoulder Press', cats: ['push','upper'], muscle: 'Delts, triceps', equip: 'Dumbbells + upright bench', compound: true, inc: 2,
  steps: ['Back supported, dumbbells at shoulder height.', 'Press up and slightly in.', 'Neutral grip if shoulder prefers.'], mistakes: ['Leaning back excessively.'], alts: ['shoulder_press_machine','landmine_press'] });
ex('landmine_press', { name: 'Half-Kneeling Landmine Press', cats: ['push','upper'], muscle: 'Front delts, upper chest', equip: 'Landmine / barbell in corner', compound: true, inc: 2.5,
  steps: ['Half kneeling, bar at shoulder.', 'Press up and forward, ribs down.'], mistakes: ['Twisting the torso.'], alts: ['shoulder_press_machine'] });
ex('cable_lateral', { name: 'Cable Lateral Raise', cats: ['push','upper'], muscle: 'Side delts', equip: 'Cable station, D-handle', inc: 1.25,
  steps: ['Cable at lowest setting, stand side-on.', 'Raise to shoulder height leading with elbow.', '2 s lowering.'], mistakes: ['Shrugging.', 'Swinging the body.'], alts: ['db_lateral','machine_lateral'] });
ex('db_lateral', { name: 'Dumbbell Lateral Raise', cats: ['push','upper'], muscle: 'Side delts', equip: 'Dumbbells', inc: 1,
  steps: ['Slight forward lean, soft elbows.', 'Raise to shoulder height.', 'Slow lowering.'], mistakes: ['Going too heavy and swinging.'], alts: ['cable_lateral','machine_lateral'] });
ex('machine_lateral', { name: 'Machine Lateral Raise', cats: ['push','upper'], muscle: 'Side delts', equip: 'Lateral raise machine', inc: 2.5,
  steps: ['Pads on outer forearm/elbow.', 'Raise to shoulder height, pause.'], mistakes: ['Shrugging the traps up.'], alts: ['cable_lateral','db_lateral'] });
ex('pec_deck', { name: 'Pec Deck Fly', cats: ['push','upper'], muscle: 'Chest', equip: 'Pec deck machine', inc: 2.5,
  steps: ['Set handles so the stretch is comfortable — not maximal.', 'Squeeze together with soft elbows.', 'Control back to pain-free range.'], mistakes: ['Forcing deep stretch (watch the shoulder).'], alts: ['cable_fly'] });
ex('cable_fly', { name: 'Mid-Cable Fly', cats: ['push','upper'], muscle: 'Chest', equip: 'Dual cable station', inc: 1.25,
  steps: ['Cables at chest height, staggered stance.', 'Hug forward, squeeze, controlled return.'], mistakes: ['Turning it into a press.'], alts: ['pec_deck'] });
ex('pressdown', { name: 'Cable Triceps Pressdown', cats: ['push','upper'], muscle: 'Triceps', equip: 'Cable + rope or straight bar', inc: 2.5,
  steps: ['Elbows pinned at sides.', 'Extend fully, spread rope at the bottom.', 'Control up to ~90°.'], mistakes: ['Elbows drifting forward.', 'Using body weight to push.'], alts: ['oh_cable_ext','machine_triceps_ext'] });
ex('oh_cable_ext', { name: 'Overhead Cable Triceps Extension', cats: ['push','upper'], muscle: 'Triceps (long head)', equip: 'Cable + rope', inc: 2.5,
  steps: ['Face away from the cable, rope behind head.', 'Extend forward/up.', 'Only if the shoulder is comfortable overhead.'], mistakes: ['Flaring elbows wide.'], alts: ['pressdown','machine_triceps_ext'] });
ex('machine_triceps_ext', { name: 'Machine Triceps Extension', cats: ['push','upper'], muscle: 'Triceps', equip: 'Triceps extension machine', inc: 2.5,
  steps: ['Elbows aligned with machine pivot.', 'Extend fully, controlled return.'], mistakes: ['Lifting elbows off the pad.'], alts: ['pressdown'] });

ex('pulldown_neutral', { name: 'Neutral-Grip Lat Pulldown', cats: ['pull','upper'], muscle: 'Lats, biceps', equip: 'Lat pulldown + V/neutral handle', compound: true, inc: 5,
  steps: ['Thighs locked under pad.', 'Chest up, pull handle to upper chest.', 'Drive elbows down to the hips.', 'Full stretch at the top, controlled.'], mistakes: ['Leaning far back and rowing.', 'Pulling with the arms only.'], alts: ['pulldown_wide','assisted_pullup'] });
ex('pulldown_wide', { name: 'Wide-Grip Lat Pulldown', cats: ['pull','upper'], muscle: 'Lats, upper back', equip: 'Lat pulldown + long bar', compound: true, inc: 5,
  steps: ['Grip just outside shoulders.', 'Pull bar to collarbone, slight lean.', 'Control the return.'], mistakes: ['Pulling behind the neck.'], alts: ['pulldown_neutral','assisted_pullup'] });
ex('assisted_pullup', { name: 'Assisted Pull-up (machine)', cats: ['pull','upper'], muscle: 'Lats, biceps', equip: 'Assisted pull-up machine', compound: true, inc: 5,
  steps: ['Knees on the pad, neutral grip.', 'Pull chin over handles.', 'Note: more assistance = easier; log assistance as negative weight if you like.'], mistakes: ['Kipping.'], alts: ['pulldown_neutral'] });
ex('chest_supported_row', { name: 'Chest-Supported Row (machine)', cats: ['pull','upper'], muscle: 'Mid-back, lats, rear delts', equip: 'Chest-supported row machine', compound: true, inc: 5,
  steps: ['Chest on pad, back neutral.', 'Row elbows back, squeeze blades.', 'Full stretch forward.'], mistakes: ['Lifting chest off the pad to cheat.'], alts: ['seated_cable_row','tbar_row','one_arm_db_row'] });
ex('seated_cable_row', { name: 'Seated Cable Row', cats: ['pull','upper'], muscle: 'Mid-back, lats', equip: 'Low cable row + V handle', compound: true, inc: 5,
  steps: ['Tall torso, slight knee bend.', 'Pull to lower ribs.', 'Reach forward to stretch, without rounding hard.'], mistakes: ['Big torso swing.'], alts: ['chest_supported_row','machine_row'] });
ex('tbar_row', { name: 'Chest-Supported T-Bar Row', cats: ['pull','upper'], muscle: 'Upper/mid back, lats', equip: 'T-bar row with chest pad', compound: true, inc: 5,
  steps: ['Chest on pad.', 'Row handles toward lower chest.', 'Controlled lowering.'], mistakes: ['Shrugging instead of rowing.'], alts: ['chest_supported_row','one_arm_db_row'] });
ex('machine_row', { name: 'Plate-Loaded High Row', cats: ['pull','upper'], muscle: 'Lats, upper back', equip: 'High-row machine', compound: true, inc: 5,
  steps: ['Chest on pad, pull down and back.', 'Squeeze, then full stretch.'], mistakes: ['Short range.'], alts: ['pulldown_neutral','chest_supported_row'] });
ex('one_arm_db_row', { name: 'One-Arm Dumbbell Row', cats: ['pull','upper'], muscle: 'Lats, mid-back', equip: 'Dumbbell + bench', compound: true, inc: 2,
  steps: ['Hand and knee on bench, back flat.', 'Row to hip.', 'Stretch at the bottom.'], mistakes: ['Twisting the torso.'], alts: ['chest_supported_row'] });
ex('reverse_pec_deck', { name: 'Reverse Pec Deck', cats: ['pull','upper'], muscle: 'Rear delts, upper back', equip: 'Pec deck (reverse)', inc: 2.5,
  steps: ['Face the pad, arms at shoulder height.', 'Sweep back with soft elbows.', 'Pause, return slowly.'], mistakes: ['Using momentum.'], alts: ['face_pull'] });
ex('face_pull', { name: 'Cable Face Pull', cats: ['pull','upper'], muscle: 'Rear delts, rotator cuff', equip: 'Cable + rope', inc: 2.5,
  steps: ['Rope at eye height.', 'Pull to face, elbows high, rotate out.'], mistakes: ['Too heavy — turns into a row.'], alts: ['reverse_pec_deck'] });
ex('cable_curl', { name: 'Cable Curl', cats: ['pull','upper'], muscle: 'Biceps', equip: 'Cable + straight/EZ bar', inc: 2.5,
  steps: ['Elbows by sides.', 'Curl up, squeeze.', '2 s lowering.'], mistakes: ['Swinging hips.'], alts: ['preacher_curl','hammer_curl'] });
ex('hammer_curl', { name: 'Dumbbell Hammer Curl', cats: ['pull','upper'], muscle: 'Brachialis, biceps, forearm', equip: 'Dumbbells', inc: 1,
  steps: ['Neutral grip.', 'Curl without swinging.'], mistakes: ['Elbows drifting forward.'], alts: ['cable_curl'] });
ex('preacher_curl', { name: 'Machine Preacher Curl', cats: ['pull','upper'], muscle: 'Biceps', equip: 'Preacher curl machine', inc: 2.5,
  steps: ['Armpits snug on pad.', 'Curl, control the stretch.'], mistakes: ['Dropping fast to the bottom.'], alts: ['cable_curl'] });

ex('hack_squat', { name: 'Hack Squat', cats: ['legs','lower'], muscle: 'Quads, glutes', equip: 'Hack squat machine', compound: true, inc: 10,
  steps: ['Feet shoulder-width, mid-platform.', 'Descend under control to a comfortable depth.', 'Drive through mid-foot; do not lock knees hard.', 'Breathe — avoid long breath-holds while BP is being assessed.'],
  mistakes: ['Heels lifting.', 'Knees caving in.', 'Bouncing out of the bottom.'], alts: ['leg_press','smith_squat'] });
ex('leg_press', { name: '45° Leg Press', cats: ['legs','lower'], muscle: 'Quads, glutes', equip: 'Leg press', compound: true, inc: 10,
  steps: ['Feet shoulder-width, mid-plate.', 'Lower until hips are about to roll off the pad.', 'Press through whole foot.'], mistakes: ['Lower back peeling off the seat.', 'Locking knees.'], alts: ['hack_squat','smith_squat'] });
ex('smith_squat', { name: 'Smith Machine Squat', cats: ['legs','lower'], muscle: 'Quads, glutes', equip: 'Smith + box/bench', compound: true, inc: 5,
  steps: ['Feet slightly forward.', 'Sit back to a box at a comfortable height.', 'Stand tall.'], mistakes: ['Depth beyond comfort.'], alts: ['hack_squat','leg_press'] });
ex('leg_extension', { name: 'Leg Extension', cats: ['legs','lower'], muscle: 'Quads', equip: 'Leg extension machine', inc: 5,
  steps: ['Knee aligned with machine pivot.', 'Extend, squeeze 1 s.', 'Lower in 2–3 s.'], mistakes: ['Kicking with momentum.'], alts: ['leg_press'] });
ex('seated_leg_curl', { name: 'Seated Leg Curl', cats: ['legs','lower'], muscle: 'Hamstrings', equip: 'Seated leg curl', inc: 5,
  steps: ['Thigh pad snug.', 'Curl fully, pause.', 'Control return.'], mistakes: ['Hips lifting.'], alts: ['lying_leg_curl'] });
ex('lying_leg_curl', { name: 'Lying Leg Curl', cats: ['legs','lower'], muscle: 'Hamstrings', equip: 'Lying leg curl', inc: 5,
  steps: ['Hips pressed into the pad.', 'Curl heel toward glutes.'], mistakes: ['Hips popping up.'], alts: ['seated_leg_curl'] });
ex('db_rdl', { name: 'Dumbbell Romanian Deadlift', cats: ['legs','lower'], muscle: 'Hamstrings, glutes', equip: 'Dumbbells', compound: true, inc: 2,
  steps: ['Soft knees, push hips back.', 'Dumbbells close to legs, flat back.', 'Stop at mid-shin or when hamstrings are tight.', 'Squeeze glutes to stand.'], mistakes: ['Rounding the lower back.', 'Squatting it down.'], alts: ['back_ext_45','lying_leg_curl'] });
ex('back_ext_45', { name: '45° Back Extension (hip hinge)', cats: ['legs','lower','core'], muscle: 'Glutes, hamstrings, spinal erectors', equip: '45° hyperextension bench', compound: true, inc: 2.5,
  steps: ['Pad below hip crease.', 'Hinge at hips, neutral spine.', 'Rise to straight line.'], mistakes: ['Hyperextending at the top.'], alts: ['db_rdl'] });
ex('hip_thrust_machine', { name: 'Hip Thrust Machine', cats: ['legs','lower'], muscle: 'Glutes', equip: 'Hip thrust machine / glute drive', compound: true, inc: 5,
  steps: ['Upper back on pad, belt over hips.', 'Drive hips up, chin tucked.', 'Pause 1 s at the top.'], mistakes: ['Arching the low back instead of extending hips.'], alts: ['smith_glute_bridge'] });
ex('smith_glute_bridge', { name: 'Smith Glute Bridge', cats: ['legs','lower'], muscle: 'Glutes', equip: 'Smith + pad', compound: true, inc: 5,
  steps: ['Lie on floor/bench, bar padded on hips.', 'Bridge up, squeeze.'], mistakes: ['Pushing through toes.'], alts: ['hip_thrust_machine'] });
ex('hip_abduction', { name: 'Hip Abduction Machine', cats: ['legs','lower'], muscle: 'Glute medius', equip: 'Abduction machine', inc: 5,
  steps: ['Sit tall, push knees out.', 'Pause, control back.'], mistakes: ['Range beyond comfort for tight hips.'], alts: ['hip_thrust_machine'] });
ex('standing_calf', { name: 'Standing Calf Raise', cats: ['legs','lower'], muscle: 'Calves', equip: 'Standing calf machine', inc: 5,
  steps: ['Balls of feet on edge.', 'Full stretch, pause, rise high.'], mistakes: ['Bouncing.'], alts: ['seated_calf','leg_press_calf'] });
ex('seated_calf', { name: 'Seated Calf Raise', cats: ['legs','lower'], muscle: 'Calves (soleus)', equip: 'Seated calf machine', inc: 5,
  steps: ['Pad on lower thighs.', 'Full range, 1 s pause in stretch.'], mistakes: ['Half reps.'], alts: ['standing_calf','leg_press_calf'] });
ex('leg_press_calf', { name: 'Leg Press Calf Raise', cats: ['legs','lower'], muscle: 'Calves', equip: 'Leg press', inc: 10,
  steps: ['Balls of feet at bottom of plate.', 'Press through toes, controlled.'], mistakes: ['Releasing the safety with bent knees.'], alts: ['standing_calf'] });

ex('cable_crunch', { name: 'Cable Crunch', cats: ['core'], muscle: 'Abs', equip: 'Cable + rope', inc: 2.5,
  steps: ['Kneel, rope by head.', 'Crunch ribs toward pelvis.', 'Control up.'], mistakes: ['Pulling with arms / sitting back.'], alts: ['machine_crunch','dead_bug'] });
ex('machine_crunch', { name: 'Machine Crunch', cats: ['core'], muscle: 'Abs', equip: 'Ab crunch machine', inc: 2.5,
  steps: ['Curl the spine, exhale.', 'Slow return.'], mistakes: ['Using arms.'], alts: ['cable_crunch'] });
ex('pallof_press', { name: 'Pallof Press', cats: ['core'], muscle: 'Obliques, anti-rotation', equip: 'Cable + D-handle', inc: 1.25,
  steps: ['Side-on to cable at chest height.', 'Press out, resist rotation 2 s.', 'Both sides.'], mistakes: ['Twisting toward the stack.'], alts: ['dead_bug'] });
ex('dead_bug', { name: 'Dead Bug', cats: ['core'], muscle: 'Deep core', equip: 'Mat', inc: 0,
  steps: ['Back flat, arms up, knees 90°.', 'Extend opposite arm/leg slowly.', 'Breathe out as you extend.'], mistakes: ['Low back arching off the floor.'], alts: ['pallof_press'] });
ex('incline_plank', { name: 'Incline Plank (hands on bench)', cats: ['core'], muscle: 'Core', equip: 'Bench', inc: 0,
  steps: ['Hands on bench, straight line.', 'Hold 20–40 s, breathe normally.'], mistakes: ['Sagging hips; holding breath.'], alts: ['dead_bug'] });

ex('treadmill_walk', { name: 'Treadmill Walk', cats: ['cardio'], muscle: 'Cardiovascular', equip: 'Treadmill', inc: 0,
  steps: ['30 min at your usual speed level 4–5, incline 0–3.', 'Conversational effort (RPE 3–5).', 'Progress incline +1 only after 2 easy weeks.'], mistakes: ['Holding the handrails.', 'Increasing speed before incline.'], alts: ['incline_walk','bike','elliptical'] });
ex('incline_walk', { name: 'Incline Walk', cats: ['cardio'], muscle: 'Cardiovascular, glutes, calves', equip: 'Treadmill', inc: 0,
  steps: ['Moderate speed, incline 4–6%.', 'Hands off rails.'], mistakes: ['Too steep too soon (shins/Achilles).'], alts: ['treadmill_walk'] });
ex('bike', { name: 'Stationary Bike', cats: ['cardio'], muscle: 'Cardiovascular (joint-friendly)', equip: 'Upright/recumbent bike', inc: 0,
  steps: ['Seat so knee has slight bend at bottom.', 'Easy-moderate cadence.'], mistakes: ['Seat too low.'], alts: ['elliptical'] });
ex('elliptical', { name: 'Elliptical', cats: ['cardio'], muscle: 'Cardiovascular (low impact)', equip: 'Cross-trainer', inc: 0,
  steps: ['Upright posture, steady rhythm.'], mistakes: ['Leaning on handles.'], alts: ['bike'] });
ex('swim_free', { name: 'Freestyle Swimming', cats: ['cardio'], muscle: 'Full body, cardiovascular', equip: 'Pool', inc: 0,
  steps: ['Easy pace, rest at the wall as needed.', 'Focus on breathing rhythm and long strokes.', 'Build toward 1 km continuous by Day 300.'], mistakes: ['Sprinting lengths then stopping long.'], alts: ['swim_breast'] });
ex('swim_breast', { name: 'Breaststroke', cats: ['cardio'], muscle: 'Full body', equip: 'Pool', inc: 0,
  steps: ['Glide after each kick.', 'Easy, conversational.'], mistakes: ['Excessive neck extension.'], alts: ['swim_free'] });

/* ---------- FOOD DATABASE (per 100 g, labelled estimates based on USDA FoodData Central / typical labels) ---------- */
// [name, kcal, protein, carbs, fat, fibre, servingG, servingLabel, caffeineMgPer100]
const FOOD_SEED = [
  ['Chicken breast, cooked (skinless)', 165, 31, 0, 3.6, 0, 150, 'portion'],
  ['Chicken thigh, cooked (skinless)', 209, 26, 0, 10.9, 0, 150, 'portion'],
  ['Grilled chicken (shish tawook)', 170, 27, 3, 5.5, 0, 200, 'skewer plate'],
  ['Chicken breast, raw', 120, 22.5, 0, 2.6, 0, 200, 'portion'],
  ['Egg, whole (large)', 143, 12.6, 0.7, 9.5, 0, 50, 'egg'],
  ['Egg white', 52, 10.9, 0.7, 0.2, 0, 33, 'white'],
  ['Basmati rice, cooked', 121, 3.5, 25.2, 0.4, 0.4, 200, 'cup-ish'],
  ['White rice, cooked', 130, 2.7, 28.2, 0.3, 0.4, 200, 'portion'],
  ['Brown rice, cooked', 123, 2.7, 25.6, 1, 1.6, 200, 'portion'],
  ['Arabic bread (khubz)', 275, 9.1, 55.7, 1.2, 2.2, 60, 'loaf'],
  ['Chapati / roti (wholewheat)', 297, 11, 46, 7.5, 4.9, 40, 'roti'],
  ['Paratha', 326, 6.4, 45, 13, 3.3, 80, 'paratha'],
  ['Oats, dry', 379, 13.2, 67.7, 6.5, 10.1, 40, 'serving'],
  ['Greek yogurt, plain 0% fat', 59, 10.3, 3.6, 0.4, 0, 170, 'pot'],
  ['Greek yogurt, plain 2% fat', 73, 9.9, 3.9, 2, 0, 170, 'pot'],
  ['Laban (low fat)', 40, 3.3, 4.7, 1, 0, 250, 'cup'],
  ['Milk, low fat 1.5%', 46, 3.4, 4.9, 1.5, 0, 250, 'glass'],
  ['Milk, full fat', 61, 3.2, 4.8, 3.3, 0, 250, 'glass'],
  ['Whey — ON Gold Standard (per 30 g scoop)', 400, 80, 10, 5, 0, 30, 'scoop'],
  ['Protein milk (high-protein drink, typical)', 60, 8, 5, 0.8, 0, 330, 'bottle'],
  ['Baked potato chips', 440, 6.5, 74, 13, 5, 28, 'small bag'],
  ['Diet cola (330 ml can)', 0.4, 0, 0.1, 0, 0, 330, 'can', 12],
  ['Coffee, black (brewed)', 1, 0.1, 0, 0, 0, 240, 'cup', 40],
  ['Arabic coffee (qahwa)', 2, 0.1, 0.3, 0, 0, 60, 'finjan x3', 30],
  ['Tea, black, no sugar', 1, 0, 0.3, 0, 0, 240, 'cup', 20],
  ['Karak chai (sweetened, milk)', 70, 2, 10, 2.5, 0, 200, 'cup', 15],
  ['Banana', 89, 1.1, 22.8, 0.3, 2.6, 120, 'medium'],
  ['Apple', 52, 0.3, 13.8, 0.2, 2.4, 180, 'medium'],
  ['Orange', 47, 0.9, 11.8, 0.1, 2.4, 150, 'medium'],
  ['Dates (Medjool)', 277, 1.8, 75, 0.2, 6.7, 24, 'date'],
  ['Dates (Sukkari/Khalas, small)', 282, 2.5, 75, 0.4, 8, 10, 'date'],
  ['Mixed salad (lettuce, cucumber, tomato)', 18, 1, 3.5, 0.2, 1.4, 150, 'bowl'],
  ['Cucumber', 15, 0.7, 3.6, 0.1, 0.5, 100, 'medium'],
  ['Tomato', 18, 0.9, 3.9, 0.2, 1.2, 120, 'medium'],
  ['Broccoli, cooked', 35, 2.4, 7.2, 0.4, 3.3, 100, 'cup'],
  ['Mixed vegetables, cooked', 60, 2.9, 12, 0.2, 4, 150, 'cup'],
  ['Potato, boiled', 87, 1.9, 20.1, 0.1, 1.8, 150, 'medium'],
  ['Sweet potato, baked', 90, 2, 20.7, 0.2, 3.3, 150, 'medium'],
  ['Dal / lentils, cooked', 116, 9, 20.1, 0.4, 7.9, 200, 'bowl'],
  ['Chickpeas, cooked', 164, 8.9, 27.4, 2.6, 7.6, 150, 'cup'],
  ['Hummus', 166, 7.9, 14.3, 9.6, 6, 50, 'serving'],
  ['Paneer', 296, 18.3, 3.6, 23.4, 0, 100, 'portion'],
  ['Mutton / lamb, cooked lean', 258, 25.5, 0, 16.5, 0, 150, 'portion'],
  ['Fish, white (hamour), grilled', 118, 24, 0, 2, 0, 200, 'fillet'],
  ['Salmon, cooked', 206, 22.1, 0, 12.4, 0, 150, 'fillet'],
  ['Tuna, canned in water (drained)', 116, 25.5, 0, 0.8, 0, 120, 'can'],
  ['Shrimp, cooked', 99, 24, 0.2, 0.3, 0, 150, 'portion'],
  ['Beef, lean mince, cooked', 250, 26, 0, 15, 0, 150, 'portion'],
  ['Olive oil', 884, 0, 0, 100, 0, 10, 'tbsp-ish'],
  ['Ghee', 900, 0, 0, 100, 0, 10, 'tsp x2'],
  ['Butter', 717, 0.9, 0.1, 81, 0, 10, 'pat'],
  ['Almonds', 579, 21.2, 21.6, 49.9, 12.5, 28, 'handful'],
  ['Peanut butter', 588, 25, 20, 50, 6, 32, 'tbsp x2'],
  ['Cheese slice (processed)', 300, 18, 6, 23, 0, 20, 'slice'],
  ['Feta cheese', 264, 14.2, 4.1, 21.3, 0, 30, 'serving'],
  ['Avocado', 160, 2, 8.5, 14.7, 6.7, 100, 'half'],
  ['Honey', 304, 0.3, 82.4, 0, 0.2, 21, 'tbsp'],
  ['Sugar', 387, 0, 100, 0, 0, 5, 'tsp'],
  ['Chicken biryani (estimate)', 175, 9, 21, 6, 1, 350, 'plate'],
  ['Mutton biryani (estimate)', 195, 9, 20, 8.5, 1, 350, 'plate'],
  ['Chicken shawarma sandwich (estimate)', 230, 13, 22, 10, 1.5, 250, 'sandwich'],
  ['Chicken kabsa (estimate)', 165, 10, 20, 5, 1, 400, 'plate'],
  ['Chicken curry, home-style (estimate)', 150, 14, 5, 8, 1, 250, 'bowl'],
  ['Haleem (estimate)', 140, 9, 13, 6, 3, 300, 'bowl'],
  ['Foul medames (estimate)', 110, 6.5, 13, 3.5, 5, 250, 'bowl'],
  ['Pizza, cheese (estimate)', 266, 11, 33, 10, 2.3, 110, 'slice'],
  ['Burger, fast food (estimate)', 250, 13, 24, 11, 1.5, 220, 'burger'],
  ['French fries', 312, 3.4, 41, 15, 3.8, 115, 'medium'],
  ['Pre-workout (caffeine 200 mg scoop)', 0, 0, 0, 0, 0, 10, 'scoop', 2000]
];

/* ---------- SUPPLEMENTS (defaults from onboarding) ---------- */
const SUPP_DEFAULTS = [
  { id: 'creatine', name: 'Creatine monohydrate', dose: '5 g (1 scoop)', timing: 'Any time, daily — incl. rest days', schedule: 'daily', caffeine: 0 },
  { id: 'd3',       name: 'Vitamin D3',           dose: '5,000 IU',      timing: 'With dinner (contains fat)', schedule: 'daily', caffeine: 0 },
  { id: 'fishoil',  name: 'Fish oil / Omega-3',   dose: '1.5 g EPA+DHA', timing: 'With dinner', schedule: 'daily', caffeine: 0 },
  { id: 'mg',       name: 'Magnesium glycinate',  dose: '2 caps = 242 mg elemental', timing: 'Evening, away from zinc', schedule: 'daily', caffeine: 0 },
  { id: 'zinc',     name: 'Zinc picolinate (NOW 50 mg)', dose: '1 cap (50 mg elemental)', timing: 'With lunch — alternate days', schedule: 'alt', caffeine: 0 },
  { id: 'whey',     name: 'Whey protein (ON Gold Standard)', dose: '1 scoop = 30 g / 24 g protein', timing: 'When food alone will not reach 200 g protein', schedule: 'asneeded', caffeine: 0 },
  { id: 'preworkout', name: 'Pre-workout (caffeine)', dose: '200 mg caffeine', timing: 'ON HOLD until BP assessed. Later: ½ dose max, not after 5 pm', schedule: 'hold', caffeine: 200 }
];

const SUPP_GUIDE = [
  { id: 'creatine', title: 'Creatine monohydrate', purpose: 'The best-evidenced supplement for strength, power and lean-mass gains alongside resistance training.', useful: 'Yes — helps preserve and build muscle during the deficit.', timing: '3–5 g daily at any time; consistency matters, timing does not. No loading phase needed.', cautions: 'Expect ~1–2 kg of water weight in week 1 (intracellular water, not fat). Drink an extra ~500 ml/day. Raises blood creatinine on lab reports — tell the doctor ordering your tests. Kidney function in your Nov 2025 panel was normal.', freq: 'Daily' },
  { id: 'd3', title: 'Vitamin D3 — 5,000 IU', purpose: 'Your Nov 2025 level was 14.7 ng/mL (insufficient; sufficient ≥30).', useful: 'Yes — correcting insufficiency supports bone, muscle and immune function. It does not cause fat loss.', timing: 'With your largest fat-containing meal (dinner).', cautions: '5,000 IU is a common repletion dose but above the 4,000 IU long-term upper limit for unsupervised use. Retest 25-OH vitamin D after ~3 months and step down to maintenance (often 1,000–2,000 IU) as your GP advises.', freq: 'Daily (review at 3 months)' },
  { id: 'fishoil', title: 'Fish oil / Omega-3 (1.5 g EPA+DHA)', purpose: 'Supports cardiovascular health and triglycerides; modest blood-pressure benefit in some studies.', useful: 'Reasonable — you eat fish only occasionally.', timing: 'With dinner to reduce fishy burps.', cautions: 'Mention it to your doctor if you are ever prescribed blood thinners or before surgery.', freq: 'Daily' },
  { id: 'mg', title: 'Magnesium glycinate (242 mg elemental per 2 caps)', purpose: 'Supports normal muscle and nerve function; glycinate is well tolerated. Some people find it helps sleep quality.', useful: 'Optional but sensible; within the 350 mg/day supplemental upper limit.', timing: 'Evening. Separate from zinc by a few hours.', cautions: 'Loose stools at higher doses. Avoid if you develop kidney disease.', freq: 'Daily' },
  { id: 'zinc', title: 'Zinc picolinate (NOW, 50 mg elemental)', purpose: 'Immune function, testosterone support only if deficient.', useful: 'Only modestly — most people meeting protein from meat/eggs get enough.', timing: 'With lunch, on alternate days (≈25 mg/day average).', cautions: '50 mg daily exceeds the 40 mg/day upper limit; long-term excess causes copper deficiency. Hence alternate days. When this bottle ends, choose a 15–25 mg product.', freq: 'Alternate days' },
  { id: 'whey', title: 'Whey protein (ON Gold Standard, 24 g protein / 30 g scoop)', purpose: 'Convenient high-quality protein.', useful: 'Yes as a gap-filler for your 200 g target — it is not a replacement for balanced meals.', timing: 'Whenever food alone will fall short — ideal for the weak lunch slot or post-gym if dinner is late.', cautions: 'Count it in your food log. 1–2 scoops/day is plenty.', freq: 'As needed' },
  { id: 'preworkout', title: 'Pre-workout (200 mg caffeine)', purpose: 'Alertness and training performance.', useful: 'Not essential.', timing: 'ON HOLD until a doctor has assessed your blood pressure. Afterwards: at most ½ dose, and not after ~5 pm given a midnight bedtime.', cautions: 'Caffeine raises BP for a few hours. Total caffeine cap 400 mg/day across coffee, diet cola and pre-workout — the app counts it for you.', freq: 'Only when needed (currently on hold)' }
];

/* ---------- BADGES ---------- */
// fn receives stats object computed in app.js
let BADGES = [
  { id: 'first_entry',  name: 'First Entry',          icon: '◆', desc: 'Log anything for the first time', test: s => s.daysLogged >= 1 },
  { id: 'streak7',      name: 'Seven-Day Streak',     icon: '7', desc: '7-day consistency streak', test: s => s.bestStreak >= 7 },
  { id: 'streak30',     name: 'Thirty-Day Streak',    icon: '30', desc: '30-day consistency streak', test: s => s.bestStreak >= 30 },
  { id: 'workouts10',   name: 'First 10 Workouts',    icon: '10', desc: 'Complete 10 resistance sessions', test: s => s.workouts >= 10 },
  { id: 'workouts50',   name: 'Iron Habit',           icon: '50', desc: 'Complete 50 resistance sessions', test: s => s.workouts >= 50 },
  { id: 'workouts100',  name: 'Century of Iron',      icon: '100', desc: 'Complete 100 resistance sessions', test: s => s.workouts >= 100 },
  { id: 'workouts200',  name: 'Iron Discipline',      icon: '200', desc: 'Complete 200 resistance sessions', test: s => s.workouts >= 200 },
  { id: 'protein30',    name: 'Protein Consistency',  icon: 'P', desc: 'Hit protein target on 30 days', test: s => s.proteinDays >= 30 },
  { id: 'hydration30',  name: 'Hydration Hero',       icon: 'H₂O', desc: 'Hit water target on 30 days', test: s => s.waterDays >= 30 },
  { id: 'aqua20',       name: 'Aqua Warrior',         icon: '≈', desc: 'Complete 20 swim sessions', test: s => s.swims >= 20 },
  { id: 'aqua60',       name: 'Open-Water Mindset',   icon: '≋', desc: 'Complete 60 swim sessions', test: s => s.swims >= 60 },
  { id: 'swim1k',       name: '1 km Swimmer',         icon: '1K', desc: 'Log a 1,000 m swim', test: s => s.maxSwim >= 1000 },
  { id: 'treadmill50',  name: 'Road Builder',         icon: '⟶', desc: '50 treadmill sessions', test: s => s.treadmills >= 50 },
  { id: 'strength',     name: 'Strength Builder',     icon: '↑', desc: 'Raise any lift’s estimated 1RM by 20%', test: s => s.bestE1rmGain >= 0.2 },
  { id: 'pr10',         name: 'PR Hunter',            icon: '★', desc: 'Set 10 personal records', test: s => s.prs >= 10 },
  { id: 'lost5',        name: 'First 5 kg Lost',      icon: '−5', desc: 'Trend weight 5 kg below start', test: s => s.lostKg >= 5 },
  { id: 'lost10',       name: 'Double Digits',        icon: '−10', desc: 'Trend weight 10 kg below start', test: s => s.lostKg >= 10 },
  { id: 'lost20',       name: 'Twenty Down',          icon: '−20', desc: 'Trend weight 20 kg below start', test: s => s.lostKg >= 20 },
  { id: 'lost30',       name: 'Thirty Down',          icon: '−30', desc: 'Trend weight 30 kg below start', test: s => s.lostKg >= 30 },
  { id: 'waist10',      name: 'Belt Notch ×10',       icon: '◎', desc: 'Waist down 10 cm from start', test: s => s.waistLost >= 10 },
  { id: 'bp7',          name: 'Know Your Numbers',    icon: '♥', desc: 'Complete the 7-day BP protocol (12+ readings)', test: s => s.bpReadings >= 12 },
  { id: 'photos4',      name: 'Photo Journal',        icon: '▣', desc: 'Log progress photos on 4 different weeks', test: s => s.photoWeeks >= 4 },
  { id: 'review4',      name: 'Reflective Mind',      icon: '✎', desc: 'Complete 4 Friday reviews', test: s => s.reviews >= 4 },
  { id: 'supps30',      name: 'Stack Steady',         icon: '✚', desc: '30 days with all scheduled supplements taken', test: s => s.suppDays >= 30 },
  { id: 'day30',        name: '30-Day Finisher',      icon: 'D30', desc: 'Reach Day 30 with 80% of days logged', test: s => s.finisher(30) },
  { id: 'day60',        name: '60-Day Finisher',      icon: 'D60', desc: 'Reach Day 60 with 80% of days logged', test: s => s.finisher(60) },
  { id: 'day90',        name: '90-Day Finisher',      icon: 'D90', desc: 'Reach Day 90 with 80% of days logged', test: s => s.finisher(90) },
  { id: 'day100',       name: '100-Day Warrior',      icon: 'C', desc: 'Reach Day 100 with 80% of days logged', test: s => s.finisher(100) },
  { id: 'day180',       name: '180-Day Finisher',     icon: 'D180', desc: 'Reach Day 180 with 80% of days logged', test: s => s.finisher(180) },
  { id: 'day300',       name: '300-Day Finisher',     icon: 'CCC', desc: 'Reach Day 300 with 80% of days logged', test: s => s.finisher(300) }
];

const LEVELS = [
  [0, 'Rookie Mover'], [500, 'Habit Builder'], [1500, 'Consistency Crusher'], [3000, 'Iron Apprentice'],
  [5000, 'Fat-Loss Warrior'], [8000, 'Metabolic Machine'], [12000, 'Transformation Titan'],
  [17000, 'Discipline Legend'], [23000, '300-Day Champion']
];

const XP = { weight: 5, checkin: 5, calories: 15, protein: 15, water: 10, steps: 10, sleep: 10, workout: 20, treadmill: 10, swim: 15, supps: 5, perfect: 25 };

const WEEKLY_CHALLENGES = [
  { key: 'protein6',  text: 'Hit your protein target on 6 of 7 days', target: 6, metric: 'proteinDays' },
  { key: 'rt5',       text: 'Complete every scheduled resistance session', target: 'planned', metric: 'rtDone' },
  { key: 'water6',    text: 'Reach your water target on 6 days', target: 6, metric: 'waterDays' },
  { key: 'weigh6',    text: 'Weigh in on 6 mornings', target: 6, metric: 'weighDays' },
  { key: 'steps8k',   text: 'Average 8,000+ steps this week', target: 8000, metric: 'avgSteps' },
  { key: 'swim3',     text: 'Complete all 3 swim sessions', target: 3, metric: 'swims' },
  { key: 'sleep4',    text: 'Sleep 7 h or more on 4 nights', target: 4, metric: 'sleepDays' },
  { key: 'foodlog6',  text: 'Log your food on 6 days', target: 6, metric: 'foodDays' }
];
