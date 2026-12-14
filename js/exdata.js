// Bewegungsdaten der 3D-Übungen. Figur schaut nach +Z, Boden y = 0, Maße in Metern.
// p: Becken-Mitte · pr: Becken [Neigung vor, Drehung, Seitneigung] · c: Oberkörper relativ · h: Kopf
// fl/fr: Knöchel [x, y, z, Ferse hoch°, Zehen-Drehung°, Fuß kippen°] · kl/kr: Kniebeuge-Richtung
// hl/hr: Hände ('hang', ['run', Schwung] oder [x,y,z]) · bar: Stange · db: Kurzhanteln (1 = beide, 'L' = links, 'goblet')
export const D = { hipW: 0.082, thigh: 0.443, shin: 0.445, ankleH: 0.084, pelvisH: 0.068 };
const A = D.ankleH;
const S = 1.02; // Becken im Stand (Knie minimal gebeugt)

// Knöchelhöhe, wenn die Ferse um a° angehoben ist und der Fußballen am Boden bleibt
const heel = (a, groundY = 0) => {
  const r = (a * Math.PI) / 180;
  return { y: groundY + 0.084 * Math.cos(r) + 0.107 * Math.sin(r), dz: 0.084 * Math.sin(r) - 0.107 * Math.cos(r) };
};

export const EXERCISES = {
  // ---------- Kniebeuge ----------
  squat: {
    name: 'Kniebeuge', dur: 3.2,
    musc: { quads: 1, glutes: 1, adductors: 0.5, hamstrings: 0.35, lowerback: 0.35 },
    cam: { pos: [1.7, 1.3, 2.9], look: [0, 0.85, 0] },
    attach: { bar: 'back' },
    keys: [
      [0, { p: [0, S, 0.02], pr: [6, 0, 0], c: [-4, 0, 0], h: -2, fl: [0.15, A, 0], fr: [-0.15, A, 0], kl: [0.35, 0, 1], kr: [-0.35, 0, 1] }],
      [0.12, {}],
      [0.5, { p: [0, 0.56, -0.2], pr: [38, 0, 0], c: [-6, 0, 0], h: -14, kl: [0.42, 0, 1], kr: [-0.42, 0, 1] }],
      [0.58, {}],
      [0.9, { p: [0, S, 0.02], pr: [6, 0, 0], c: [-4, 0, 0], h: -2, kl: [0.35, 0, 1], kr: [-0.35, 0, 1] }],
      [1, {}],
    ],
  },
  // ---------- Bulgarische Split Squats ----------
  bss: {
    name: 'Bulgarische Split Squats', dur: 3.0, bench: [-0.1, 0, -1.36],
    musc: { quads: 1, glutes: 1, adductors: 0.5, hamstrings: 0.3, forearms: 0.3 },
    cam: { pos: [3, 1.3, 1.2], look: [0, 0.75, -0.3] },
    keys: [
      [0, { p: [0, 0.95, -0.12], pr: [8, 0, 0], c: [-2, 0, 0], h: 0, fl: [0.1, A, 0.2, 0, 6], fr: [-0.1, 0.52, -0.9, 0, 0, 160], kl: [0.1, 0, 1], kr: [0, -1, 0.2], db: 1 }],
      [0.1, {}],
      [0.48, { p: [0, 0.59, -0.22], pr: [16, 0, 0], c: [-4, 0, 0], h: -4, kr: [0, -1, 0.35] }],
      [0.56, {}],
      [0.9, { p: [0, 0.95, -0.12], pr: [8, 0, 0], c: [-2, 0, 0], h: 0, kr: [0, -1, 0.2] }],
      [1, {}],
    ],
  },
  // ---------- Rumänisches Kreuzheben ----------
  rdl: {
    name: 'Rumänisches Kreuzheben', dur: 3.4,
    musc: { hamstrings: 1, glutes: 1, lowerback: 0.6, forearms: 0.3 },
    cam: { pos: [2.6, 1.15, 2.0], look: [0, 0.8, 0] },
    keys: [
      [0, { p: [0, S, 0.02], pr: [4, 0, 0], c: [-2, 0, 0], h: 0, fl: [0.12, A, 0.02, 0, 5], fr: [-0.12, A, 0.02, 0, -5], kl: [0.1, 0, 1], kr: [-0.1, 0, 1], bar: [0, 0.74, 0.12], hl: [0.23, 0.74, 0.12], hr: [-0.23, 0.74, 0.12] }],
      [0.1, {}],
      [0.5, { p: [0, 0.94, -0.27], pr: [74, 0, 0], c: [0, 0, 0], h: 12, bar: [0, 0.46, 0.14], hl: [0.23, 0.46, 0.14], hr: [-0.23, 0.46, 0.14] }],
      [0.58, {}],
      [0.92, { p: [0, S, 0.02], pr: [4, 0, 0], c: [-2, 0, 0], h: 0, bar: [0, 0.74, 0.12], hl: [0.23, 0.74, 0.12], hr: [-0.23, 0.74, 0.12] }],
      [1, {}],
    ],
  },
  // ---------- Glute Bridge (Langhantel auf der Hüfte) ----------
  glutebridge: {
    name: 'Glute Bridge', dur: 3.0, mat: true,
    musc: { glutes: 1, hamstrings: 0.55, lowerback: 0.3, abs: 0.2 },
    cam: { pos: [2.6, 1.0, 0.9], look: [0, 0.3, -0.1] },
    attach: { bar: 'hips' },
    keys: [
      [0, { p: [0, 0.125, 0], pr: [-90, 0, 0], c: [0, 0, 0], h: 8, fl: [0.13, A, 0.56, 0, 4], fr: [-0.13, A, 0.56, 0, -4], kl: [0.25, 1, 0.3], kr: [-0.25, 1, 0.3] }],
      [0.08, {}],
      [0.42, { p: [0, 0.43, -0.07], pr: [-124, 0, 0], c: [6, 0, 0], h: 30 }],
      [0.58, {}],
      [0.92, { p: [0, 0.125, 0], pr: [-90, 0, 0], c: [0, 0, 0], h: 8 }],
      [1, {}],
    ],
  },
  // ---------- Seitliche Ausfallschritte (Goblet) ----------
  sidelunge: {
    name: 'Seitliche Ausfallschritte', dur: 4.6,
    musc: { adductors: 1, glutes: 1, quads: 0.8 },
    cam: { pos: [0.9, 1.35, 3.3], look: [0, 0.8, 0] },
    effort: (t) => Math.abs(Math.sin(2 * Math.PI * t)),
    keys: [
      [0, { p: [0, 0.99, 0], pr: [8, 0, 0], c: [-4, 0, 0], h: 0, fl: [0.46, A, 0, 0, 18], fr: [-0.46, A, 0, 0, -18], kl: [0.5, 0, 1], kr: [-0.5, 0, 1], db: 'goblet' }],
      [0.05, {}],
      [0.24, { p: [0.29, 0.6, -0.14], pr: [34, -6, 8], c: [-8, 0, -6], h: -10, kl: [0.6, 0, 1], kr: [-0.2, 0, 1] }],
      [0.3, {}],
      [0.47, { p: [0, 0.99, 0], pr: [8, 0, 0], c: [-4, 0, 0], h: 0, kl: [0.5, 0, 1], kr: [-0.5, 0, 1] }],
      [0.53, {}],
      [0.74, { p: [-0.29, 0.6, -0.14], pr: [34, 6, -8], c: [-8, 0, 6], h: -10, kl: [0.2, 0, 1], kr: [-0.6, 0, 1] }],
      [0.8, {}],
      [0.97, { p: [0, 0.99, 0], pr: [8, 0, 0], c: [-4, 0, 0], h: 0, kl: [0.5, 0, 1], kr: [-0.5, 0, 1] }],
      [1, {}],
    ],
  },
  // ---------- Wadenheben einbeinig auf der Stufe ----------
  calf: (() => {
    const g = 0.1, bx = 0.09, low = heel(-22, g), mid = heel(0, g), top = heel(38, g);
    const foot = (h, a) => [bx, h.y, h.dz, a, 4];
    const pel = (h) => [0.05, h.y + 0.885 + 0.068 - 0.012, h.dz + 0.02];
    return {
      name: 'Wadenheben einbeinig', dur: 2.6, step: [0.05, 0.05, 0.1],
      musc: { calves: 1, forearms: 0.25 },
      cam: { pos: [2.7, 1.05, 1.5], look: [0, 0.6, 0] },
      effort: (t) => Math.max(0, Math.sin(Math.PI * Math.min(1, t / 0.85))),
      keys: [
        [0, { p: pel(low), pr: [3, 0, -2], c: [-2, 0, 2], h: 0, fl: foot(low, -22), fr: [-0.1, 0.34, -0.2, 35, 0], kl: [0.1, 0, 1], kr: [0, -0.3, 1], db: 'L' }],
        [0.12, {}],
        [0.45, { p: pel(top), fl: foot(top, 38) }],
        [0.58, {}],
        [0.88, { p: pel(low), fl: foot(low, -22) }],
        [1, {}],
      ],
    };
  })(),
  // ---------- Split-Sprünge ----------
  splitjump: (() => {
    const lunge = (front) => {
      const s = front === 'L' ? 1 : -1;
      return { p: [0, 0.62, 0], pr: [6, 0, 0], c: [-6, 0, 0], h: 0,
        fl: s > 0 ? [0.1, A, 0.36, 0, 4] : [0.1, 0.13, -0.42, 42, 0], fr: s < 0 ? [-0.1, A, 0.36, 0, -4] : [-0.1, 0.13, -0.42, 42, 0],
        kl: s > 0 ? [0.1, 0, 1] : [0, -1, 0.3], kr: s < 0 ? [-0.1, 0, 1] : [0, -1, 0.3], hl: ['run', -s], hr: ['run', s] };
    };
    const air = { p: [0, 1.2, 0], pr: [2, 0, 0], c: [-4, 0, 0], fl: [0.1, 0.36, 0.06, 25, 0], fr: [-0.1, 0.36, -0.06, 25, 0], kl: [0.1, 0, 1], kr: [-0.1, 0, 1], hl: ['run', 0], hr: ['run', 0] };
    const push = (front) => {
      const s = front === 'L' ? 1 : -1;
      return { p: [0, 1.0, 0], pr: [3, 0, 0], c: [-4, 0, 0], fl: s > 0 ? [0.1, 0.11, 0.3, 30, 0] : [0.1, 0.22, -0.3, 50, 0], fr: s < 0 ? [-0.1, 0.11, 0.3, 30, 0] : [-0.1, 0.22, -0.3, 50, 0], kl: [0.1, 0, 1], kr: [-0.1, 0, 1] };
    };
    return {
      name: 'Split-Sprünge', dur: 2.2,
      musc: { quads: 1, glutes: 1, calves: 0.6, hamstrings: 0.4 },
      cam: { pos: [2.9, 1.15, 1.1], look: [0, 0.8, 0] },
      effort: (t) => 0.55 + 0.45 * Math.abs(Math.cos(2 * Math.PI * t)),
      keys: [
        [0, lunge('L')], [0.12, push('L')], [0.25, air], [0.36, push('R')], [0.5, lunge('R')],
        [0.62, push('R')], [0.75, air], [0.86, push('L')], [1, lunge('L')],
      ],
    };
  })(),
  // ---------- Einbeinige Sprünge (Pogo) ----------
  hop: (() => {
    const ground = { p: [0.03, 1.0, 0.0], fl: [0.1, A, 0.02, 0, 6] };
    const air = { p: [0.03, 1.12, 0.0], fl: [0.1, 0.17, 0.02, 32, 6] };
    const base = { pr: [4, 0, -2], c: [-4, 0, 2], h: 0, fr: [-0.11, 0.5, 0.2, 30, 0], kl: [0.1, 0, 1], kr: [0, -0.2, 1], hl: ['run', -1], hr: ['run', 1] };
    return {
      name: 'Einbeinige Sprünge', dur: 1.5,
      musc: { calves: 1, quads: 0.7, glutes: 0.3 },
      cam: { pos: [2.7, 1.15, 1.7], look: [0, 0.8, 0] },
      effort: () => 0.8,
      keys: [
        [0, { ...base, ...ground }], [0.06, ground], [0.17, air], [0.28, ground], [0.39, ground],
        [0.5, air], [0.61, ground], [0.72, ground], [0.83, air], [0.94, ground], [1, ground],
      ],
    };
  })(),
};

// Speed-Kniebeuge: gleiche Bewegung, runter kontrolliert, hoch explosiv
EXERCISES.speedsquat = {
  ...EXERCISES.squat, name: 'Speed-Kniebeuge', dur: 2.3,
  effort: (t) => (t > 0.42 && t < 0.7 ? 1 : 0.45),
  keys: [
    [0, EXERCISES.squat.keys[0][1]],
    [0.1, {}],
    [0.48, { p: [0, 0.6, -0.18], pr: [36, 0, 0], c: [-6, 0, 0], h: -12, kl: [0.42, 0, 1], kr: [-0.42, 0, 1] }],
    [0.68, { p: [0, 1.04, 0.03], pr: [4, 0, 0], c: [-4, 0, 0], h: -2, fl: [0.15, A, 0, 18, 6], fr: [-0.15, A, 0, 18, -6], kl: [0.35, 0, 1], kr: [-0.35, 0, 1] }],
    [0.82, { p: [0, S, 0.02], pr: [6, 0, 0], fl: [0.15, A, 0], fr: [-0.15, A, 0] }],
    [1, {}],
  ],
};
// Einbeinige Glute Bridge ohne Gewicht: freies Bein bleibt in Verlängerung gestreckt
EXERCISES.slgb = {
  name: 'Glute Bridge einbeinig', dur: 2.6, mat: true,
  musc: { glutes: 1, hamstrings: 0.6, abs: 0.2 },
  cam: { pos: [2.6, 1.0, 0.9], look: [0, 0.3, -0.1] },
  effort: (t) => Math.sin(Math.PI * Math.min(1, t / 0.9)),
  keys: [
    [0, { p: [0, 0.125, 0], pr: [-90, 0, 0], c: [0, 0, 0], h: 8, fl: [0.11, A, 0.56, 0, 4], fr: [-0.1, 0.74, 0.68, 20, 0], kl: [0.25, 1, 0.3], kr: [0, 0, 1], hl: [0.25, 0.03, 0.1], hr: [-0.25, 0.03, 0.1], el: [1, 0.3, 0], er: [-1, 0.3, 0] }],
    [0.08, {}],
    [0.36, { p: [0, 0.43, -0.07], pr: [-124, 0, 0], c: [6, 0, 0], h: 30, fr: [-0.1, 0.94, 0.7, 20, 0] }],
    [0.52, {}],
    [0.9, { p: [0, 0.125, 0], pr: [-90, 0, 0], c: [0, 0, 0], h: 8, fr: [-0.1, 0.74, 0.68, 20, 0] }],
    [1, {}],
  ],
};

// Bizeps-Curls mit Kurzhanteln: Ellenbogen bleiben am Körper, Unterarm schwingt im Bogen
EXERCISES.curl = (() => {
  const stand = { p: [0, S, 0.02], pr: [2, 0, 0], c: [-3, 0, 0], h: -4, fl: [0.12, A, 0.02, 0, 5], fr: [-0.12, A, 0.02, 0, -5], kl: [0.1, 0, 1], kr: [-0.1, 0, 1], db: 1, ea: [0.12, -1, -0.3], sup: 85 };
  const hand = (v) => ({ hl: ['sh', ...v], hr: ['sh', ...v] });
  const low = [0.03, -0.545, 0.02], mid = [0.035, -0.29, 0.26], top = [0.035, -0.06, 0.19];
  return {
    name: 'Bizeps-Curls', dur: 2.6, hinge: true,
    musc: { biceps: 1, forearms: 0.6, shoulders: 0.15 },
    cam: { pos: [1.55, 1.35, 2.5], look: [0, 1.08, 0] },
    effort: (t) => Math.sin(Math.PI * clamp(t / 0.92, 0, 1)),
    keys: [
      [0, { ...stand, ...hand(low) }], [0.08, {}],
      [0.26, { ...hand(mid), c: [-4, 0, 0] }],
      [0.42, { ...hand(top), c: [-5, 0, 0], h: -6 }], [0.54, {}],
      [0.74, { ...hand(mid), c: [-4, 0, 0] }],
      [0.92, { ...hand(low), c: [-3, 0, 0], h: -4 }], [1, {}],
    ],
  };
})();
// Langhantelrudern vorgebeugt: Oberkörper bleibt ruhig, Ellenbogen ziehen nach hinten oben
EXERCISES.row = (() => {
  const base = { p: [0, 0.9, -0.2], pr: [48, 0, 0], c: [2, 0, 0], h: 20, fl: [0.13, A, 0.04, 0, 5], fr: [-0.13, A, 0.04, 0, -5], kl: [0.15, 0, 1], kr: [-0.15, 0, 1], ea: [0.35, 0.45, -0.85], sup: -90 };
  const hand = (v) => ({ hl: ['sh', ...v], hr: ['sh', ...v] });
  const low = [0.07, -0.545, 0.0], mid = [0.075, -0.45, -0.08], top = [0.08, -0.31, -0.15];
  return {
    name: 'Langhantelrudern', dur: 2.6, hinge: true,
    attach: { bar: 'hands' },
    musc: { lats: 1, traps: 0.6, biceps: 0.5, shoulders: 0.4, lowerback: 0.4, forearms: 0.35 },
    cam: { pos: [2.5, 1.75, -1.5], look: [0, 0.8, 0] },
    effort: (t) => Math.sin(Math.PI * clamp(t / 0.92, 0, 1)),
    keys: [
      [0, { ...base, ...hand(low) }], [0.1, {}],
      [0.3, hand(mid)],
      [0.45, { ...hand(top), c: [0, 0, 0] }], [0.58, {}],
      [0.76, { ...hand(mid), c: [2, 0, 0] }],
      [0.92, hand(low)], [1, {}],
    ],
  };
})();
// Varianten: Hammer-Curls (neutraler Griff) und Rudern im Untergriff
const withSup = (ex, name, sup) => ({ ...ex, name, keys: ex.keys.map(([t, k]) => [t, 'sup' in k ? { ...k, sup } : k]) });
EXERCISES.hammer = withSup(EXERCISES.curl, 'Hammer-Curls', 0);
EXERCISES.rowug = withSup(EXERCISES.row, 'Rudern im Untergriff', 90);

// Welche Übung aus der Datenbank welche Animation bekommt
export const ANIM = {
  Barbell_Squat: 'squat', Barbell_Full_Squat: 'squat', Wide_Stance_Barbell_Squat: 'squat',
  Split_Squat_with_Dumbbells: 'bss',
  Romanian_Deadlift: 'rdl', 'Stiff-Legged_Barbell_Deadlift': 'rdl',
  Barbell_Glute_Bridge: 'glutebridge',
  Barbell_Side_Split_Squat: 'sidelunge',
  Standing_Dumbbell_Calf_Raise: 'calf',
  Split_Jump: 'splitjump',
  'Single-Leg_Hop_Progression': 'hop',
  Speed_Squats: 'speedsquat',
  Single_Leg_Glute_Bridge: 'slgb',
  Dumbbell_Bicep_Curl: 'curl', Hammer_Curls: 'hammer',
  Bent_Over_Barbell_Row: 'row', 'Reverse_Grip_Bent-Over_Rows': 'rowug',
};

// ---------- Interpolation ----------
// Monotone kubische Kurven (Fritsch–Carlson): weich, ohne Überschwingen, Pausen bleiben ruhig.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function resolveKeys(ex) {
  if (ex._k) return ex._k;
  let last = {};
  ex._k = ex.keys.map(([t, k]) => { last = { ...last, ...k }; return [t, last]; });
  return ex._k;
}
function tangents(T, v) {
  const n = v.length, d = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) d.push((v[i + 1] - v[i]) / Math.max(1e-6, T[i + 1] - T[i]));
  const cyc = Math.abs(v[0] - v[n - 1]) < 1e-6; // Schleife: Anfang = Ende
  for (let i = 0; i < n; i++) {
    const a = i > 0 ? d[i - 1] : (cyc ? d[n - 2] : d[0]);
    const b = i < n - 1 ? d[i] : (cyc ? d[0] : d[n - 2]);
    if (a * b <= 0) { m[i] = 0; continue; }
    const h0 = i > 0 ? T[i] - T[i - 1] : (T[n - 1] - T[n - 2]), h1 = i < n - 1 ? T[i + 1] - T[i] : (T[1] - T[0]);
    const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
    m[i] = (w1 + w2) / (w1 / a + w2 / b);
  }
  return m;
}
function prep(ex) {
  if (ex._c) return ex._c;
  const K = resolveKeys(ex), T = K.map((k) => k[0]);
  const props = new Set(); K.forEach(([, o]) => Object.keys(o).forEach((k) => props.add(k)));
  const ch = {};
  for (const p of props) {
    const vals = K.map(([, o]) => o[p]);
    if (vals.every((v) => typeof v === 'number')) ch[p] = { k: 'n', vals, m: tangents(T, vals) };
    else if (vals.every((v) => Array.isArray(v)) && vals.every((v) => v.length === vals[0].length)) {
      const comps = vals[0].map((_, j) => (vals.every((v) => typeof v[j] === 'number') ? { vals: vals.map((v) => v[j]), m: tangents(T, vals.map((v) => v[j])) } : null));
      ch[p] = { k: 'a', vals, comps };
    } else ch[p] = { k: 's', vals };
  }
  ex._c = { T, ch };
  return ex._c;
}
const herm = (v0, v1, m0, m1, h, s) => {
  const s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * v0 + (s3 - 2 * s2 + s) * h * m0 + (-2 * s3 + 3 * s2) * v1 + (s3 - s2) * h * m1;
};
export function poseAt(ex, t) {
  const { T, ch } = prep(ex);
  t = ((t % 1) + 1) % 1;
  let i = 0;
  while (i < T.length - 2 && t > T[i + 1]) i++;
  const h = Math.max(1e-6, T[i + 1] - T[i]);
  const s = clamp((t - T[i]) / h, 0, 1);
  const out = {};
  for (const [p, c] of Object.entries(ch)) {
    if (c.k === 'n') out[p] = herm(c.vals[i], c.vals[i + 1], c.m[i], c.m[i + 1], h, s);
    else if (c.k === 'a') out[p] = c.comps.map((cc, j) => (cc ? herm(cc.vals[i], cc.vals[i + 1], cc.m[i], cc.m[i + 1], h, s) : (s < 0.5 ? c.vals[i][j] : c.vals[i + 1][j])));
    else out[p] = (s < 0.5 ? c.vals[i] : c.vals[i + 1]) ?? c.vals[i] ?? c.vals[i + 1];
  }
  out._effort = ex.effort ? ex.effort(t) : Math.sin(Math.PI * clamp(t / 0.9, 0, 1));
  return out;
}
