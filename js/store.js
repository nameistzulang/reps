// Datenhaltung: ganzer App-Zustand als ein Objekt in IndexedDB (Fallback localStorage)
import { uid, todayKey } from './util.js';

const DB_NAME = 'reps-db', STORE = 'kv', KEY = 'state', PHOTOS = 'photos';
const LS_KEY = 'reps-state';

export const state = {};

function defaults() {
  return {
    v: 1,
    created: Date.now(),
    settings: {
      sex: 'm',
      restSec: 150,
      theme: 'dark',
      lsd: false,
      foodGoals: { kcal: 2800, p: 160, c: 330, f: 85 },
      seenIntro: false,
    },
    customEx: [],
    exSettings: {},
    plans: [seedPlan()],
    workouts: [],
    active: null,
    bodyweight: [],
    food: { log: {}, recent: [], own: [] },
    profile: { height: null, age: null },
    photos: [],
    game: {},
    friends: [],
    appv: APPV,
  };
}
// Datenstand der App. Steigt er, wird vorher automatisch ein Schnappschuss der alten Daten abgelegt.
export const APPV = 13;

// Oberkörper-Plan aus Bastis Whoop-Screenshots
function seedPlan() {
  const it = (exId, extra = {}) => ({ id: uid('i'), exId, sets: 3, ...extra });
  return {
    id: uid('p'),
    name: 'Oberkörper',
    items: [
      it('Wide-Grip_Lat_Pulldown', { tmpl: [{ r: 10, w: 50, warm: true }, { r: 8, w: 95 }, { r: 8, w: 95 }] }),
      it('Incline_Dumbbell_Press'),
      it('Cable_Crossover'),
      it('One-Arm_Dumbbell_Row', { note: 'explosiv' }),
      it('Side_Lateral_Raise'),
      it('Reverse_Flyes'),
      it('Triceps_Pushdown_-_Rope_Attachment'),
      it('Dumbbell_Bicep_Curl'),
      it('Russian_Twist', { note: 'Core-Drehübung' }),
    ],
  };
}

let db;
function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE);
      if (!d.objectStoreNames.contains(PHOTOS)) d.createObjectStore(PHOTOS);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function idbGet() {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const r = tx.objectStore(STORE).get(KEY);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
function idbPut(val, key = KEY) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(val, key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

export async function load() {
  let data = null;
  try {
    db = await openDB();
    data = await idbGet();
  } catch (e) {
    console.warn('IndexedDB nicht verfügbar, nutze localStorage', e);
    db = null;
  }
  if (!data) {
    try { data = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch { data = null; }
  }
  // Schnappschuss vor einem Update: alter Stand bleibt im Gerät, wiederherstellbar unter Profil → Daten
  if (data && (data.appv || 0) < APPV) {
    try {
      const snap = { at: Date.now(), from: data.appv || 10, state: JSON.parse(JSON.stringify(data)) };
      if (db) await idbPut(snap, 'snap-v' + (data.appv || 10));
      else localStorage.setItem('reps-snap-v' + (data.appv || 10), JSON.stringify(snap));
    } catch (e) { console.warn('Schnappschuss fehlgeschlagen', e); }
  }
  Object.assign(state, migrate(data || defaults()));
  state.appv = APPV;
  // Dauerhaften Speicher anfragen, damit iOS/Browser nichts löscht
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch { /* egal */ }
}

function migrate(s) {
  const d = defaults();
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  s.settings = { ...d.settings, ...s.settings, foodGoals: { ...d.settings.foodGoals, ...(s.settings || {}).foodGoals } };
  s.food = { ...d.food, ...s.food };
  s.profile = { ...d.profile, ...s.profile };
  s.game = s.game || {};
  // v12: 8er-Regel für alle Übungen (2 Arbeitssätze à 8 Wdh. → Gewicht hoch) und erster Satz = Aufwärmsatz
  if ((s.appv || 10) < 12) {
    for (const id of Object.keys(s.exSettings || {})) s.exSettings[id] = { ...s.exSettings[id], rmin: 6, rmax: 8 };
    for (const w of s.workouts || []) for (const it of w.items || []) {
      const sets = it.sets || [];
      if (sets.length < 2 || sets.some((x) => x.warm)) continue;
      const top = Math.max(...sets.map((x) => x.w || 0));
      if ((sets[0].w || 0) < top) sets[0].warm = true; // war leichter: das war das Aufwärmen
    }
  }
  // v13: Satzpause überall 2:30
  if ((s.appv || 10) < 13) {
    s.settings = { ...(s.settings || {}), restSec: 150 };
    for (const id of Object.keys(s.exSettings || {})) s.exSettings[id] = { ...s.exSettings[id], rest: 150 };
  }
  return s;
}

let saveTimer;
export function save(now = false) {
  clearTimeout(saveTimer);
  const run = async () => {
    const snap = JSON.parse(JSON.stringify(state));
    try {
      if (db) await idbPut(snap);
      else localStorage.setItem(LS_KEY, JSON.stringify(snap));
    } catch (e) {
      console.error('Speichern fehlgeschlagen', e);
      try { localStorage.setItem(LS_KEY, JSON.stringify(snap)); } catch { /* voll */ }
    }
  };
  if (now) return run();
  saveTimer = setTimeout(run, 250);
}
window.addEventListener('pagehide', () => save(true));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') save(true); });

// ---------- Backup ----------
// wrap: optional async (text) => verschlüsselter Text (dann landet „verschluesselt“ im Dateinamen)
export async function exportBackup(wrap = null) {
  const photos = {};
  for (const p of state.photos || []) { const d = await getPhoto(p.id); if (d) photos[p.id] = d; }
  let data = JSON.stringify({ app: 'REPS', exported: new Date().toISOString(), state, photos });
  if (wrap) data = await wrap(data);
  const name = `reps-backup-${todayKey()}${wrap ? '-verschluesselt' : ''}.json`;
  const file = new File([data], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'REPS Backup' }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'abort'; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}

// unwrap: async (obj) => entschlüsseltes Objekt, wird nur bei verschlüsselten Dateien gerufen
export async function importBackup(file, unwrap = null) {
  const txt = await file.text();
  let obj = JSON.parse(txt);
  if (obj && obj.enc) {
    if (!unwrap) throw new Error('Backup ist verschlüsselt');
    obj = JSON.parse(await unwrap(obj));
  }
  const s = obj.state || obj;
  if (!s || !Array.isArray(s.workouts) || !Array.isArray(s.plans)) throw new Error('Keine gültige REPS-Backup-Datei');
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, migrate(s));
  for (const [id, d] of Object.entries(obj.photos || {})) await putPhoto(id, d);
  await save(true);
}

export async function resetAll() {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, defaults());
  await save(true);
}

// ---------- Schnappschüsse ----------
export async function listSnapshots() {
  const out = [];
  if (db) {
    const keys = await new Promise((resolve) => {
      const tx = db.transaction(STORE, 'readonly');
      const r = tx.objectStore(STORE).getAllKeys();
      r.onsuccess = () => resolve(r.result || []); r.onerror = () => resolve([]);
    });
    for (const k of keys.filter((k) => String(k).startsWith('snap-'))) {
      const v = await new Promise((resolve) => { const tx = db.transaction(STORE, 'readonly'); const r = tx.objectStore(STORE).get(k); r.onsuccess = () => resolve(r.result); r.onerror = () => resolve(null); });
      if (v) out.push({ key: k, at: v.at, n: (v.state.workouts || []).filter((w) => !w.baseline).length, state: v.state });
    }
  } else {
    for (const k of Object.keys(localStorage).filter((k) => k.startsWith('reps-snap-'))) {
      try { const v = JSON.parse(localStorage.getItem(k)); out.push({ key: k, at: v.at, n: (v.state.workouts || []).filter((w) => !w.baseline).length, state: v.state }); } catch { /* kaputt */ }
    }
  }
  return out.sort((a, b) => b.at - a.at);
}
export async function restoreSnapshot(snap) {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, migrate(JSON.parse(JSON.stringify(snap.state))));
  state.appv = APPV;
  await save(true);
}

// ---------- Komfort-Getter ----------
export const currentBW = () => {
  const bw = state.bodyweight;
  return bw.length ? bw[bw.length - 1].kg : null;
};
export function setBW(kg, day = todayKey()) {
  const i = state.bodyweight.findIndex((b) => b.d === day);
  if (i >= 0) state.bodyweight[i].kg = kg; else state.bodyweight.push({ d: day, kg });
  state.bodyweight.sort((a, b) => a.d.localeCompare(b.d));
  save();
}

// ---------- Fortschrittsfotos (eigener Speicher, damit der Zustand klein bleibt) ----------
function photoTx(mode, fn) {
  return new Promise((resolve, reject) => {
    if (!db) { reject(new Error('Kein Speicher')); return; }
    const tx = db.transaction(PHOTOS, mode);
    const r = fn(tx.objectStore(PHOTOS));
    tx.oncomplete = () => resolve(r && r.result);
    tx.onerror = () => reject(tx.error);
  });
}
export const putPhoto = (id, dataUrl) => photoTx('readwrite', (st) => st.put(dataUrl, id));
export const getPhoto = (id) => photoTx('readonly', (st) => st.get(id)).catch(() => null);
export const delPhoto = (id) => photoTx('readwrite', (st) => st.delete(id));
