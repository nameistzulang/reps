// Kraft-Balance, Volumen und Progressions-Vorschläge
import { state, currentBW } from './store.js';
import { getEx, sessionsFor, bestE1rm, e1rm, exCfg, perHand, MUSCLES, allExercises } from './data.js';
import { weekStart } from './util.js';

// Richtwerte: geschätztes 1RM / Körpergewicht für solides Fortgeschrittenen-Niveau (Männer).
// Bei Kurzhanteln: pro Hantel. Bei Körpergewicht-Übungen: inkl. Körpergewicht.
const STD = {
  'Barbell_Bench_Press_-_Medium_Grip': 1.25, 'Wide-Grip_Barbell_Bench_Press': 1.2, 'Close-Grip_Barbell_Bench_Press': 1.1,
  'Barbell_Incline_Bench_Press_-_Medium_Grip': 1.05, Decline_Barbell_Bench_Press: 1.3, Dumbbell_Bench_Press: 0.45,
  Incline_Dumbbell_Press: 0.39, Decline_Dumbbell_Bench_Press: 0.45, Dumbbell_Bench_Press_with_Neutral_Grip: 0.42,
  Hammer_Grip_Incline_DB_Bench_Press: 0.37, Dumbbell_Flyes: 0.2, Incline_Dumbbell_Flyes: 0.18, Cable_Crossover: 0.28,
  Low_Cable_Crossover: 0.2, Flat_Bench_Cable_Flyes: 0.25, Incline_Cable_Flye: 0.22, Butterfly: 0.95,
  Machine_Bench_Press: 1.1, Leverage_Chest_Press: 1.1, Leverage_Incline_Chest_Press: 0.95, Smith_Machine_Bench_Press: 1.2,
  Smith_Machine_Incline_Bench_Press: 1.0, Cable_Chest_Press: 0.7, 'Dips_-_Chest_Version': 1.45,
  'Wide-Grip_Lat_Pulldown': 1.0, 'Close-Grip_Front_Lat_Pulldown': 1.0, 'V-Bar_Pulldown': 1.0, Underhand_Cable_Pulldowns: 1.0,
  One_Arm_Lat_Pulldown: 0.5, 'Full_Range-Of-Motion_Lat_Pulldown': 0.95, Pullups: 1.35, 'Chin-Up': 1.4, Weighted_Pull_Ups: 1.35,
  Seated_Cable_Rows: 1.0, 'Seated_One-arm_Cable_Pulley_Rows': 0.5, Bent_Over_Barbell_Row: 1.0, 'Reverse_Grip_Bent-Over_Rows': 1.0,
  'Bent_Over_Two-Dumbbell_Row': 0.42, 'One-Arm_Dumbbell_Row': 0.5, 'T-Bar_Row_with_Handle': 1.0, 'Lying_T-Bar_Row': 0.85,
  Dumbbell_Incline_Row: 0.4, Leverage_Iso_Row: 1.0, Leverage_High_Row: 1.0, Inverted_Row: 1.05, 'Straight-Arm_Pulldown': 0.5,
  'Rope_Straight-Arm_Pulldown': 0.45, Smith_Machine_Bent_Over_Row: 1.0,
  Barbell_Deadlift: 1.75, Sumo_Deadlift: 1.75, Trap_Bar_Deadlift: 1.85, Romanian_Deadlift: 1.4, 'Stiff-Legged_Barbell_Deadlift': 1.35,
  'Stiff-Legged_Dumbbell_Deadlift': 0.55, Rack_Pulls: 2.0, Hyperextensions_Back_Extensions: 0.6, Good_Morning: 0.85,
  Barbell_Shrug: 1.5, Dumbbell_Shrug: 0.55, Face_Pull: 0.45,
  Barbell_Shoulder_Press: 0.8, Standing_Military_Press: 0.75, Seated_Barbell_Military_Press: 0.8, Dumbbell_Shoulder_Press: 0.3,
  Seated_Dumbbell_Press: 0.31, Arnold_Dumbbell_Press: 0.27, Machine_Shoulder_Military_Press: 0.8, Leverage_Shoulder_Press: 0.8,
  Smith_Machine_Overhead_Shoulder_Press: 0.8, Cable_Shoulder_Press: 0.5, Side_Lateral_Raise: 0.16, Seated_Side_Lateral_Raise: 0.15,
  'One-Arm_Side_Laterals': 0.16, Cable_Seated_Lateral_Raise: 0.12, 'Standing_Low-Pulley_Deltoid_Raise': 0.12,
  Front_Dumbbell_Raise: 0.18, Front_Cable_Raise: 0.2, Front_Plate_Raise: 0.25, Reverse_Flyes: 0.15, Reverse_Machine_Flyes: 0.7,
  Cable_Rear_Delt_Fly: 0.12, 'Seated_Bent-Over_Rear_Delt_Raise': 0.15, 'Bent_Over_Low-Pulley_Side_Lateral': 0.1,
  Upright_Barbell_Row: 0.6, Upright_Cable_Row: 0.55, Standing_Dumbbell_Upright_Row: 0.25,
  Barbell_Curl: 0.55, 'EZ-Bar_Curl': 0.55, Dumbbell_Bicep_Curl: 0.22, Dumbbell_Alternate_Bicep_Curl: 0.22, Hammer_Curls: 0.24,
  'Cable_Hammer_Curls_-_Rope_Attachment': 0.5, Incline_Dumbbell_Curl: 0.18, Preacher_Curl: 0.45, Machine_Preacher_Curls: 0.5,
  One_Arm_Dumbbell_Preacher_Curl: 0.18, Cable_Preacher_Curl: 0.4, Concentration_Curls: 0.18, Standing_Biceps_Cable_Curl: 0.5,
  Overhead_Cable_Curl: 0.25, Spider_Curl: 0.4, Machine_Bicep_Curl: 0.55, Reverse_Barbell_Curl: 0.42, Zottman_Curl: 0.18, Drag_Curl: 0.45,
  Triceps_Pushdown: 0.65, 'Triceps_Pushdown_-_Rope_Attachment': 0.55, 'Triceps_Pushdown_-_V-Bar_Attachment': 0.65,
  Reverse_Grip_Triceps_Pushdown: 0.45, Cable_One_Arm_Tricep_Extension: 0.28, Triceps_Overhead_Extension_with_Rope: 0.5,
  'EZ-Bar_Skullcrusher': 0.5, Lying_Triceps_Press: 0.5, Standing_Dumbbell_Triceps_Extension: 0.35,
  'Dumbbell_One-Arm_Triceps_Extension': 0.15, Tricep_Dumbbell_Kickback: 0.14, 'Dips_-_Triceps_Version': 1.45, Bench_Dips: 1.2,
  Parallel_Bar_Dip: 1.45, Machine_Triceps_Extension: 0.7, Dip_Machine: 1.0, 'Close-Grip_EZ-Bar_Press': 0.9,
  Barbell_Squat: 1.5, Barbell_Full_Squat: 1.45, Front_Barbell_Squat: 1.2, Goblet_Squat: 0.55, Dumbbell_Squat: 0.45,
  Smith_Machine_Squat: 1.4, Hack_Squat: 1.8, Barbell_Hack_Squat: 1.2, Leg_Press: 2.8, Narrow_Stance_Leg_Press: 2.6,
  Leg_Extensions: 1.0, Lying_Leg_Curls: 0.75, Seated_Leg_Curl: 0.8, Standing_Leg_Curl: 0.35, Barbell_Lunge: 0.9, Dumbbell_Lunges: 0.35,
  Barbell_Walking_Lunge: 0.85, Split_Squat_with_Dumbbells: 0.35, Dumbbell_Step_Ups: 0.3, Barbell_Hip_Thrust: 1.75,
  Barbell_Glute_Bridge: 1.6, Thigh_Abductor: 1.0, Thigh_Adductor: 1.0, Standing_Calf_Raises: 1.4, Seated_Calf_Raise: 1.1,
  Calf_Press_On_The_Leg_Press_Machine: 2.2, Smith_Machine_Calf_Raise: 1.4, Pull_Through: 0.6, 'One-Legged_Cable_Kickback': 0.3,
  Cable_Crunch: 0.8, Ab_Crunch_Machine: 0.8,
};
// Fallback nach Hauptmuskel (Langhantel/Maschine), Grundübung vs. Isolation
const FB = {
  c: { chest: 1.1, lats: 1.0, midback: 1.0, shoulders: 0.75, quads: 1.4, hamstrings: 1.3, glutes: 1.6, lowerback: 1.5, traps: 1.4, triceps: 0.9, biceps: 0.55, calves: 1.3 },
  i: { chest: 0.8, lats: 0.6, midback: 0.7, shoulders: 0.4, quads: 1.0, hamstrings: 0.7, glutes: 0.8, triceps: 0.55, biceps: 0.45, calves: 1.2, traps: 1.2, lowerback: 0.8 },
};
const EQF = { bar: 1, ez: 1, machine: 1, cable: 0.8, db: 0.4, kb: 0.4 };
// Muskeln, die in die Kraft-Balance eingehen
export const STRENGTH_MUSCLES = ['chest', 'shoulders', 'biceps', 'triceps', 'lats', 'midback', 'traps', 'lowerback', 'quads', 'hamstrings', 'glutes', 'calves'];
const SEXF = { m: { up: 1, low: 1 }, w: { up: 0.58, low: 0.7 } };
const LOWER = new Set(['quads', 'hamstrings', 'glutes', 'calves', 'lowerback', 'adductors', 'abductors']);

export function standardFor(e) {
  if (e.custom && e.std) return e.std;
  let v = STD[e.id];
  if (v == null) {
    const m = e.p[0];
    const f = EQF[e.eq];
    const base = FB[e.m === 'i' ? 'i' : 'c'][m];
    if (!f || !base || e.c !== 'str') return null;
    v = base * f;
  }
  const sx = SEXF[state.settings.sex] || SEXF.m;
  return v * (LOWER.has(e.p[0]) ? sx.low : sx.up);
}

const DAY = 864e5;
// Kraft-Index einer Übung: 100 = solides Fortgeschrittenen-Niveau
export function exerciseIndex(exId, windowDays = 90, bwFallback = 0) {
  const e = getEx(exId);
  const std = standardFor(e);
  const bw = currentBW() || bwFallback;
  if (!std || !bw) return null;
  const since = Date.now() - windowDays * DAY;
  let best = 0, bestAll = 0;
  for (const s of sessionsFor(exId)) {
    const v = bestE1rm(s, e);
    if (v > bestAll) bestAll = v;
    if (s.date >= since && v > best) best = v;
  }
  if (!bestAll) return null;
  const val = best || bestAll;
  return { idx: (val / (std * bw)) * 100, e1rm: val, old: !best, std: std * bw };
}

// Kraft-Score je Muskel (Mittel der Übungen, bei denen der Muskel Hauptmuskel ist)
// bwFallback: für die Balance reicht ein Platzhalter-Gewicht, weil dort nur Muskeln untereinander verglichen werden
export function muscleStrength(bwFallback = 0) {
  const done = new Set();
  for (const w of state.workouts) for (const it of w.items) if (it.sets.some((s) => s.done && !s.warm)) done.add(it.exId);
  const per = {};
  for (const id of done) {
    const e = getEx(id);
    const r = exerciseIndex(id, 90, bwFallback);
    if (!r) continue;
    for (const m of e.p) {
      if (!STRENGTH_MUSCLES.includes(m)) continue;
      (per[m] ||= []).push({ id, name: e.n, ...r });
    }
  }
  const out = {};
  for (const [m, list] of Object.entries(per)) {
    list.sort((a, b) => b.idx - a.idx);
    out[m] = { score: list.reduce((a, b) => a + b.idx, 0) / list.length, list };
  }
  const vals = Object.values(out).map((o) => o.score);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  for (const o of Object.values(out)) o.rel = avg ? o.score / avg : 1;
  return { muscles: out, avg };
}

export function strengthColor(rel) {
  if (rel == null) return null;
  if (rel < 0.8) return 'bad';
  if (rel < 0.92) return 'warn';
  if (rel <= 1.12) return 'ok';
  return 'strong';
}
export const LEVEL = (idx) => idx < 50 ? 'Einsteiger' : idx < 80 ? 'Anfänger' : idx < 110 ? 'Fortgeschritten' : idx < 140 ? 'Stark' : 'Sehr stark';

// Vergleichspaare
export function balancePairs(ms) {
  const g = (keys) => {
    const v = keys.map((k) => ms.muscles[k]?.score).filter((x) => x != null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  const pairs = [
    ['Brust', g(['chest']), 'Rücken', g(['lats', 'midback'])],
    ['Bizeps', g(['biceps']), 'Trizeps', g(['triceps'])],
    ['Drücken', g(['chest', 'shoulders', 'triceps']), 'Ziehen', g(['lats', 'midback', 'biceps'])],
    ['Oberkörper', g(['chest', 'shoulders', 'biceps', 'triceps', 'lats', 'midback']), 'Beine', g(['quads', 'hamstrings', 'glutes'])],
    ['Quadrizeps', g(['quads']), 'Beinbeuger', g(['hamstrings'])],
  ];
  return pairs.map(([a, va, b, vb]) => ({ a, va, b, vb }));
}

// Effektive Sätze pro Woche je Muskel (Ø der letzten 4 Wochen; Nebenmuskel zählt halb)
export function weeklySets(weeks = 4) {
  const since = weekStart(Date.now()) - (weeks - 1) * 7 * DAY;
  const realW = state.workouts.filter((w) => !w.baseline);
  const firstWorkout = realW.length ? weekStart(realW[0].start) : Date.now();
  const effWeeks = Math.max(1, Math.min(weeks, Math.round((Date.now() - Math.max(since, firstWorkout)) / (7 * DAY)) || 1));
  const out = {};
  for (const w of state.workouts) {
    if (w.start < since || w.baseline) continue;
    for (const it of w.items) {
      const e = getEx(it.exId);
      const n = it.sets.filter((s) => s.done && !s.warm).length;
      if (!n) continue;
      for (const m of e.p) out[m] = (out[m] || 0) + n;
      for (const m of e.s) out[m] = (out[m] || 0) + n * 0.5;
    }
  }
  for (const k of Object.keys(out)) out[k] /= effWeeks;
  return out;
}
// Sätze pro Muskelgruppe: jeder Arbeitssatz zählt einmal für jede Gruppe, die die Übung trifft
// (Hauptmuskel voll, nur Nebenmuskel halb). So ergeben Latzug + Rudern zusammen die Rücken-Sätze.
export function weeklyGroupSets(groups, weeks = 4) {
  const since = weekStart(Date.now()) - (weeks - 1) * 7 * DAY;
  const realW = state.workouts.filter((w) => !w.baseline);
  const firstWorkout = realW.length ? weekStart(realW[0].start) : Date.now();
  const effWeeks = Math.max(1, Math.min(weeks, Math.round((Date.now() - Math.max(since, firstWorkout)) / (7 * DAY)) || 1));
  const out = {};
  for (const w of state.workouts) {
    if (w.start < since || w.baseline) continue;
    for (const it of w.items) {
      const e = getEx(it.exId);
      const n = it.sets.filter((s) => s.done && !s.warm).length;
      if (!n) continue;
      for (const [name, keys] of groups) {
        if (e.p.some((m) => keys.includes(m))) out[name] = (out[name] || 0) + n;
        else if (e.s.some((m) => keys.includes(m))) out[name] = (out[name] || 0) + n * 0.5;
      }
    }
  }
  for (const k of Object.keys(out)) out[k] /= effWeeks;
  return out;
}
export function volumeColor(sets) {
  if (!sets) return null;
  if (sets < 5) return 'bad';
  if (sets < 10) return 'warn';
  if (sets <= 20) return 'ok';
  return 'strong';
}

// Übungsvorschläge für einen Muskel
export function recommendFor(m, n = 4) {
  return allExercises().filter((e) => e.pop && e.p[0] === m && e.c === 'str').slice(0, n);
}

export const TIPS = {
  chest: 'Mehr Druckübungen für die Brust: Bank- oder Schrägbankdrücken, 2–4 Sätze extra pro Woche.',
  shoulders: 'Schulterdrücken für Kraft, dazu Seitheben und Reverse Flys für alle Schulteranteile.',
  biceps: 'Curls mit sauberer Technik und vollem Bewegungsumfang; Rudern und Latziehen mit Untergriff helfen mit.',
  triceps: 'Enges Bankdrücken oder Dips für Kraft, dazu Trizepsdrücken am Kabel.',
  lats: 'Latziehen oder Klimmzüge priorisieren – am Anfang des Trainings, wenn du frisch bist.',
  midback: 'Mehr Rudern (Kabel, Kurzhantel, T-Bar). Ruderbewegungen gleichen viel Bankdrücken aus.',
  traps: 'Shrugs und schweres Rudern bzw. Kreuzheben stärken den Trapez.',
  lowerback: 'Kreuzheben-Varianten, Rückenstrecker und Good Mornings – Technik vor Gewicht.',
  quads: 'Kniebeuge, Beinpresse oder Hack Squat – mindestens einmal pro Woche Beine.',
  hamstrings: 'Rumänisches Kreuzheben plus Beinbeuger-Maschine – oft das schwächste Glied.',
  glutes: 'Hip Thrusts und tiefe Kniebeugen bzw. Ausfallschritte.',
  calves: 'Wadenheben stehend und sitzend, eher höhere Wiederholungen und volle Dehnung.',
};

// ---------- Progressions-Vorschlag ----------
// Gibt {w, r, kind, text} für die nächste Einheit zurück oder null
export function suggestion(exId, tmpl) {
  const e = getEx(exId);
  const cfg = exCfg(exId);
  const sess = sessionsFor(exId);
  const lastSets = sess[0] ? sess[0].sets.filter((s) => !s.warm) : (tmpl || []).filter((s) => !s.warm).map((s) => ({ ...s, done: true }));
  if (!lastSets.length) return null;
  const topW = Math.max(...lastSets.map((s) => s.w || 0));
  const atTop = lastSets.filter((s) => (s.w || 0) === topW);
  const minR = Math.min(...atTop.map((s) => s.r || 0));
  const unit = perHand(e) ? ' pro Hantel' : '';
  const round = (v) => Math.round(v / (cfg.inc || 1)) * (cfg.inc || 1);
  if (topW === 0) {
    if (minR >= cfg.rmax) return { w: 0, r: cfg.rmax + 1, kind: 'up', text: `Überall ${cfg.rmax}+ Wdh. geschafft. Zeit für Zusatzgewicht oder eine schwerere Variante.` };
    return { w: 0, r: minR + 1, kind: 'reps', text: `Heute eine Wiederholung mehr pro Satz. Ziel sind ${cfg.rmax}.` };
  }
  // Wie viel war letztes Mal noch drin? (angetippt oder mehr Wdh. als das Ziel)
  const rirs = atTop.map((s) => s.rir).filter((v) => v != null);
  const rirAvg = rirs.length ? rirs.reduce((a, b) => a + b, 0) / rirs.length : null;
  const extra = minR - cfg.rmax;
  const big = topW > 0 && minR >= cfg.rmax && (extra >= 2 || (rirAvg != null && rirAvg >= 2));
  if (minR >= cfg.rmax) {
    // Schritt pro Übung: wird beim ersten Mal abgefragt (0,5 / 1 / 2,5 / 5 kg) und dann gemerkt
    const set = !!(state.exSettings[exId] && state.exSettings[exId].incSet);
    const nw = set ? topW + cfg.inc * (big ? 2 : 1) : topW;
    const luft = extra >= 2 ? `sogar ${minR} statt ${cfg.rmax} Wdh.` : `noch ${Math.round(rirAvg)} Wdh. im Tank`;
    const text = big
      ? (set ? `Da geht mehr: letztes Mal ${luft}. Heute ${fmtW(nw)} kg${unit}, ein doppelter Schritt.` : `Da geht mehr: letztes Mal ${luft}. Wie viel packst du drauf? Es wird der doppelte Schritt.`)
      : set
        ? `Heute ${fmtW(nw)} kg${unit}. Letztes Mal hast du in jedem Arbeitssatz ${cfg.rmax} Wdh. geschafft.`
        : `${lastSets.length === 2 ? '2×' : 'Überall'} ${cfg.rmax} Wdh. geschafft. Wie viel packst du drauf?`;
    // Ziel mit dem neuen Gewicht: aus deiner Leistung hochgerechnet (Epley), zwischen Minimum und Ziel
    const e1 = topW * (1 + minR / 30);
    const rt = nw > topW ? Math.max(cfg.rmin, Math.min(cfg.rmax, Math.round((e1 / nw - 1) * 30))) : cfg.rmax;
    return { w: nw, r: rt, rs: lastSets.map(() => rt), kind: 'up', step: true, base: topW, inc: set ? cfg.inc : null, big, text };
  }
  if (minR < cfg.rmin) {
    // Zweimal hintereinander unter dem Bereich? → Gewicht runter
    const prev = sess[1] ? sess[1].sets.filter((s) => !s.warm) : [];
    const prevTop = prev.length ? Math.max(...prev.map((s) => s.w || 0)) : null;
    const prevFail = prevTop === topW && prev.filter((s) => (s.w || 0) === topW).some((s) => (s.r || 0) < cfg.rmin);
    if (prevFail) {
      const nw = Math.max(cfg.inc || 1, round(topW * 0.9));
      return { w: nw, r: cfg.rmin, kind: 'down', text: `Zweimal unter ${cfg.rmin} Wdh. Geh auf ${fmtW(nw)} kg runter und bau sauber neu auf.` };
    }
  }
  // Gleiches Gewicht, aber jeder Satz bekommt sein eigenes Ziel: letztes Mal + 1 (mit 2 im Tank + 2)
  const rs = lastSets.map((x) => {
    const r0 = x.r || 0;
    if ((x.w || 0) < topW) return Math.max(r0, cfg.rmin);
    return Math.min(cfg.rmax, r0 + (x.rir != null && x.rir >= 2 ? 2 : 1));
  });
  const und = (a) => a.length > 1 ? a.slice(0, -1).join(', ') + ' und ' + a.at(-1) : String(a[0]);
  const was = atTop.map((x) => x.r || 0);
  const ziel = rs.filter((_, k) => (lastSets[k].w || 0) === topW);
  const allMax = ziel.every((v) => v >= cfg.rmax);
  const text = `Letztes Mal ${und(was)}. Heute holst du ${und(ziel)} raus.${allMax ? ` Packst du das, geht beim nächsten Mal das Gewicht hoch.` : ''}`;
  return { w: topW, r: Math.max(...rs), rs, kind: 'reps', push: true, text };
}
const fmtW = (v) => String(Math.round(v * 100) / 100).replace('.', ',');

// Persönliche Rekorde in einem Workout erkennen
export function prsIn(workout) {
  const prs = [];
  const before = state.workouts.filter((w) => w.start < workout.start);
  for (const it of workout.items) {
    const e = getEx(it.exId);
    const cur = bestE1rm({ sets: it.sets.filter((s) => s.done), bw: workout.bw }, e);
    if (!cur) continue;
    const prev = sessionsFor(it.exId, before).reduce((m, s) => Math.max(m, bestE1rm(s, e)), 0);
    if (prev && cur > prev + 0.01) prs.push({ name: e.n, e1rm: cur, prev });
  }
  return prs;
}

export const muscleName = (m) => MUSCLES[m] || m;
export { e1rm };
