// Übungsdatenbank, Labels und Verlaufs-Helfer
import { state } from './store.js';

export const MUSCLES = {
  chest: 'Brust', shoulders: 'Schultern', biceps: 'Bizeps', triceps: 'Trizeps', forearms: 'Unterarme',
  lats: 'Latissimus', midback: 'Oberer Rücken', traps: 'Trapez', lowerback: 'Unterer Rücken',
  abs: 'Bauch', quads: 'Quadrizeps', hamstrings: 'Beinbeuger', glutes: 'Gesäß', calves: 'Waden',
  adductors: 'Adduktoren', abductors: 'Abduktoren', neck: 'Nacken',
};
// Filtergruppen in der Übungsliste
export const GROUPS = [
  ['chest', 'Brust', ['chest']],
  ['back', 'Rücken', ['lats', 'midback', 'traps', 'lowerback']],
  ['shoulders', 'Schultern', ['shoulders']],
  ['biceps', 'Bizeps', ['biceps']],
  ['triceps', 'Trizeps', ['triceps']],
  ['legs', 'Beine', ['quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors']],
  ['abs', 'Bauch', ['abs']],
  ['forearms', 'Unterarme', ['forearms']],
];
export const EQUIP = {
  bar: 'Langhantel', db: 'Kurzhantel', cable: 'Kabelzug', machine: 'Maschine', body: 'Körpergewicht',
  ez: 'SZ-Stange', kb: 'Kettlebell', band: 'Band', mball: 'Medizinball', ball: 'Gymnastikball', foam: 'Faszienrolle', other: 'Sonstiges',
};
export const CATS = { str: 'Kraft', stretch: 'Dehnen', plyo: 'Plyometrie', oly: 'Olympisch', strong: 'Strongman', cardio: 'Cardio' };

let EX = [];
let byId = new Map();

export async function loadExercises() {
  const r = await fetch('data/exercises.json');
  EX = await r.json();
  reindex();
}
export function reindex() {
  byId = new Map(EX.map((e) => [e.id, e]));
  for (const c of state.customEx || []) byId.set(c.id, c);
}
export const allExercises = () => [...(state.customEx || []), ...EX];
export const getEx = (id) => byId.get(id) || { id, n: 'Unbekannte Übung', p: [], s: [], eq: 'other', c: 'str', img: 0, in: [] };

export const exImg = (e, i = 0) => {
  if (e.custom) return e.photo || null;
  if (!e.img) return null;
  return `img/ex/${e.id}/${Math.min(i, e.img - 1)}.jpg`;
};

// Gewicht pro Hantel?
export const perHand = (e) => e.eq === 'db' || e.eq === 'kb';
// Wird mit Körpergewicht gerechnet (Klimmzug, Dips, ...)?
const BW_LOAD = {
  Pullups: 1, 'Chin-Up': 1, Weighted_Pull_Ups: 1, 'Dips_-_Chest_Version': 1, 'Dips_-_Triceps_Version': 1,
  Parallel_Bar_Dip: 1, Pushups: 0.65, 'Push-Up_Wide': 0.65, 'Push-Ups_-_Close_Triceps_Position': 0.65, Inverted_Row: 0.6,
};
export const bwFactor = (e) => BW_LOAD[e.id] ?? (e.eq === 'body' ? 0 : 0);

// ---------- Übungs-Einstellungen (Wdh.-Bereich, Steigerung, Pause) ----------
const INC = { bar: 2.5, ez: 2.5, machine: 2.5, cable: 2.5, db: 2, kb: 4, body: 2.5, band: 0, other: 2.5 };
export function exCfg(id) {
  const e = getEx(id);
  const iso = e.m === 'i' || ['abs', 'calves', 'forearms'].includes(e.p[0]);
  const high = ['abs', 'calves', 'forearms'].includes(e.p[0]) || /Lateral|Seitheben|Reverse_Fly|Face_Pull/i.test(e.id);
  const def = {
    rmin: high ? 10 : iso ? 8 : 6,
    rmax: high ? 15 : iso ? 12 : 10,
    inc: INC[e.eq] ?? 2.5,
    rest: iso ? 75 : (state.settings.restSec || 90) + (e.m === 'c' && ['bar', 'machine'].includes(e.eq) ? 30 : 0),
  };
  return { ...def, ...(state.exSettings[id] || {}) };
}

// ---------- Kraft-Formeln ----------
// Epley, ab 15 Wdh. gedeckelt
export const e1rm = (w, r) => (r <= 0 || w <= 0 ? 0 : r === 1 ? w : w * (1 + Math.min(r, 15) / 30));

// Effektive Last eines Satzes (Körpergewicht-Übungen inkl. Körpergewicht)
export function setLoad(e, w, bw) {
  const f = bwFactor(e);
  return f && bw ? bw * f + (w || 0) : w || 0;
}

// Alle erledigten Arbeitssätze einer Übung, neueste Einheit zuerst
export function sessionsFor(exId, workouts = state.workouts) {
  const out = [];
  // Gleiche Übung = gleiche ID oder gleicher Name (z. B. doppelt angelegte eigene Übung)
  const key = nameKey(exId);
  for (let i = workouts.length - 1; i >= 0; i--) {
    const w = workouts[i];
    for (const it of w.items) {
      if (it.exId !== exId && nameKey(it.exId) !== key) continue;
      const sets = it.sets.filter((s) => s.done);
      if (sets.length) out.push({ date: w.start, wid: w.id, wname: w.name, sets, bw: w.bw });
    }
  }
  return out;
}
export const nameKey = (id) => (getEx(id).n || id).toLowerCase().replace(/\s+/g, ' ').trim();

// Letzter Stand einer Übung – egal aus welchem Plan
export function lastInfo(exId) {
  const s = sessionsFor(exId)[0];
  if (!s) return null;
  const work = s.sets.filter((x) => !x.warm);
  const top = work.length ? work.reduce((a, b) => ((b.w || 0) > (a.w || 0) ? b : a)) : s.sets[0];
  return { date: s.date, wname: s.wname, w: top.w || 0, r: top.r || 0, sets: s.sets };
}

export function bestE1rm(sess, e) {
  let best = 0;
  for (const s of sess.sets) {
    if (s.warm) continue;
    const v = e1rm(setLoad(e, s.w, sess.bw), s.r);
    if (v > best) best = v;
  }
  return best;
}
