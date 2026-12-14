// Spielmechanik: XP, Level, Muskel-Ränge, Rhythmus-Serie, Wochen-Quests, Ghost-Duell, Erfolge, Freischaltungen.
// Idee: Andere Apps belohnen, dass du da warst. REPS belohnt, dass du stärker wirst – genau da, wo du schwach bist.
// Alles wird aus dem Verlauf berechnet (rückwirkend), gespeichert wird nur, was schon gefeiert wurde.
import { state, save, currentBW } from './store.js';
import { getEx, e1rm, setLoad, bwFactor, exCfg, perHand, nameKey, MUSCLES, sessionsFor } from './data.js';
import { muscleStrength, STRENGTH_MUSCLES } from './strength.js';
import { weekStart, todayKey } from './util.js';
import { mod } from './privacy.js';

const DAY = 864e5, WEEK = 7 * DAY;

// ---------- Ränge ----------
export const TIERS = [
  { id: 'eisen', n: 'Eisen', min: 0 },
  { id: 'bronze', n: 'Bronze', min: 35 },
  { id: 'silber', n: 'Silber', min: 55 },
  { id: 'gold', n: 'Gold', min: 75 },
  { id: 'platin', n: 'Platin', min: 95 },
  { id: 'obsidian', n: 'Obsidian', min: 120 },
];
const ROMAN = ['III', 'II', 'I'];
// Kraft-Index (100 = solides Fortgeschrittenen-Niveau) → Rang mit Unterstufe
export function rankOf(idx) {
  let t = 0;
  for (let i = TIERS.length - 1; i >= 0; i--) if (idx >= TIERS[i].min) { t = i; break; }
  const tier = TIERS[t];
  if (t === TIERS.length - 1) return { t, tier, sub: 0, step: t * 3, label: tier.n, frac: 1, nextAt: null };
  const lo = tier.min, hi = TIERS[t + 1].min, w = (hi - lo) / 3;
  const sub = Math.min(2, Math.floor((idx - lo) / w));
  const subLo = lo + sub * w;
  return { t, tier, sub, step: t * 3 + sub, label: `${tier.n} ${ROMAN[sub]}`, frac: Math.max(0, Math.min(1, (idx - subLo) / w)), nextAt: subLo + w, tierNext: hi };
}
export const stepLabel = (step) => {
  const t = Math.min(TIERS.length - 1, Math.floor(step / 3));
  return t === TIERS.length - 1 ? TIERS[t].n : `${TIERS[t].n} ${ROMAN[step % 3]}`;
};

// Was muss ich heben, um den nächsten Rang zu holen? Gerechnet an der Übung, die du am häufigsten machst.
export function nextTarget(m, ms) {
  const mm = ms.muscles[m];
  if (!mm) return null;
  const r = rankOf(mm.score);
  if (r.t === TIERS.length - 1) return null;
  const since = Date.now() - 90 * DAY;
  const pick = [...mm.list].sort((a, b) => sessionsFor(b.id).filter((s) => s.date >= since).length - sessionsFor(a.id).filter((s) => s.date >= since).length || b.idx - a.idx)[0];
  if (!pick) return null;
  const goal = r.tierNext;
  const needIdx = pick.idx + (goal - mm.score) * mm.list.length;
  const needE1 = (needIdx / 100) * pick.std;
  const e = getEx(pick.id), cfg = exCfg(pick.id);
  const reps = Math.round((cfg.rmin + cfg.rmax) / 2);
  const bw = currentBW() || 0;
  const load = needE1 / (1 + Math.min(reps, 15) / 30);
  let w = load - (bwFactor(e) || 0) * bw;
  const inc = cfg.inc || 2.5;
  w = Math.max(0, Math.ceil(w / inc) * inc);
  return { tier: TIERS[r.t + 1], exId: pick.id, name: e.n, w, reps, perHand: perHand(e), bwEx: !!bwFactor(e) };
}

export function muscleRanks(ms = muscleStrength()) {
  const out = {};
  for (const m of STRENGTH_MUSCLES) if (ms.muscles[m]) out[m] = { ...rankOf(ms.muscles[m].score), score: ms.muscles[m].score };
  return out;
}

// ---------- Level ----------
export const needFor = (L) => 400 + 150 * (L - 1);            // XP von Level L nach L+1
export const xpAt = (L) => 400 * (L - 1) + 75 * (L - 1) * (L - 2); // Gesamt-XP für Level L
export function levelOf(xp) {
  let L = 1;
  while (xp >= xpAt(L + 1)) L++;
  const into = xp - xpAt(L), need = needFor(L);
  return { L, into, need, frac: into / need };
}
const TITLES = [[1, 'Neuling'], [3, 'Stammgast'], [5, 'Eisenbeißer'], [8, 'Hantelheld'], [12, 'Kraftpaket'], [16, 'Maschine'], [20, 'Koloss'], [25, 'Titan'], [30, 'Legende'], [40, 'Mythos'], [50, 'Unsterblich']];
export const titleFor = (L) => TITLES.filter(([l]) => L >= l).at(-1)[1];
export const TITLE_LIST = TITLES;

// ---------- Freischaltungen ----------
export const ACCENTS = [
  { id: 'platin', n: 'Platin', lvl: 1, sw: 'linear-gradient(135deg,#8e8e94,#f4f4f6 45%,#a3a3a9)' },
  { id: 'gold', n: 'Gold', lvl: 3, sw: 'linear-gradient(135deg,#8a6a2a,#f6dc96 45%,#b88a3a)' },
  { id: 'kupfer', n: 'Kupfer', lvl: 6, sw: 'linear-gradient(135deg,#7a3f2a,#f0b493 45%,#a95f43)' },
  { id: 'jade', n: 'Jade', lvl: 10, sw: 'linear-gradient(135deg,#1f5e4b,#9be3c6 45%,#2f8a6c)' },
  { id: 'amethyst', n: 'Amethyst', lvl: 15, sw: 'linear-gradient(135deg,#4b2c7a,#cdb2ff 45%,#6d47b0)' },
  { id: 'rubin', n: 'Rubin', lvl: 20, sw: 'linear-gradient(135deg,#6e1020,#ff8a9a 45%,#a51d33)' },
  { id: 'prisma', n: 'Prisma', lvl: 25, sw: 'linear-gradient(135deg,#ffd6e8,#d6f0ff 33%,#e8ffd6 66%,#fff0c9)' },
];
export const SECRET_LVL = 30;

// ---------- XP-Regeln ----------
export const XP = { workout: 100, set: 5, setCap: 40, pr: 50, ghost: 10, protein: 40, kcal: 30, comboMul: 0.5, quest: 150, questAll: 200, perfectWeek: 150, rankStep: 60, achievement: 100 };

const entryVals = (e) => {
  const k = e.quick ? 1 : (e.g || 0) / 100;
  return { kcal: (e.per100.kcal || 0) * k, p: (e.per100.p || 0) * k };
};
export function dayFood(key) {
  const list = state.food.log[key] || [];
  const t = list.reduce((a, e) => { const v = entryVals(e); a.kcal += v.kcal; a.p += v.p; return a; }, { kcal: 0, p: 0 });
  const g = state.settings.foodGoals;
  return { ...t, n: list.length, pHit: list.length > 0 && t.p >= g.p * 0.95, kHit: list.length > 0 && t.kcal >= g.kcal * 0.9 && t.kcal <= g.kcal * 1.1, pGoal: g.p };
}
export const weeklyTarget = () => Math.max(2, Math.min(6, state.profile.days || 3));

// Satz schlägt Ghost (gleicher Satz im letzten Training dieser Übung)?
export function beatsGhost(e, s, ghost, bw) {
  if (!ghost || !ghost.r || s.warm || !s.r) return false;
  return e1rm(setLoad(e, s.w, bw), s.r) > e1rm(setLoad(e, ghost.w, bw), ghost.r) + 0.01;
}

// ---------- Kern: alles aus dem Verlauf berechnen ----------
function compute() {
  const g = state.game || {};
  const W = [...state.workouts].sort((a, b) => a.start - b.start);
  const best = {}, last = {};
  const byW = {};             // Aufschlüsselung je Training
  const day = {};             // Tageswerte
  const wk = {};              // Wochenwerte
  const tot = { workouts: 0, sets: 0, prs: 0, ghosts: 0, tons: 0, proteinDays: 0, comboDays: 0, quests: 0 };
  const wkOf = (ts) => (wk[weekStart(ts)] ||= { ws: weekStart(ts), sessions: 0, sets: {}, ghosts: 0, prs: 0, protein: 0, logged: 0, xp: 0 });

  for (const w of W) {
    const base = !!w.baseline;
    let sets = 0, prs = [], ghosts = 0, ghostTot = 0, vol = 0;
    const musc = {};
    for (const it of w.items) {
      const e = getEx(it.exId), k = nameKey(it.exId);
      const work = it.sets.filter((s) => !s.warm && s.r);
      if (!work.length) continue;
      const ph = perHand(e) ? 2 : 1;
      let top = 0;
      const prev = last[k];
      const prevWork = prev ? prev.filter((x) => !x.warm) : [];
      it.sets.forEach((s, j) => {
        if (s.warm || !s.r) return;
        top = Math.max(top, e1rm(setLoad(e, s.w, w.bw), s.r));
        vol += s.r * (s.w || 0) * ph;
        if (!base && prev) {
          const pv = prev[j] && !prev[j].warm ? prev[j] : prevWork.at(-1);
          if (pv) { ghostTot++; if (beatsGhost(e, s, pv, w.bw)) ghosts++; }
        }
      });
      if (!base) {
        sets += work.length;
        for (const m of e.p) musc[m] = (musc[m] || 0) + work.length;
        if (best[k] && top > best[k] + 0.01) prs.push({ exId: it.exId, name: e.n, e1rm: top, prev: best[k] });
      }
      best[k] = Math.max(best[k] || 0, top);
      last[k] = it.sets;
    }
    if (base) continue;
    const parts = { workout: XP.workout, sets: Math.min(sets, XP.setCap) * XP.set, prs: prs.length * XP.pr, ghosts: ghosts * XP.ghost };
    const xp = parts.workout + parts.sets + parts.prs + parts.ghosts;
    byW[w.id] = { ...parts, xp, nSets: sets, prs, ghosts, ghostTot, vol, musc, day: todayKey(new Date(w.start)) };
    const d = (day[byW[w.id].day] ||= { train: 0, xp: 0 });
    d.train++; d.xp += xp;
    const wkk = wkOf(w.start);
    wkk.xp += xp;
    wkk.sessions++; wkk.ghosts += ghosts; wkk.prs += prs.length;
    for (const [m, n] of Object.entries(musc)) wkk.sets[m] = (wkk.sets[m] || 0) + n;
    tot.workouts++; tot.sets += sets; tot.prs += prs.length; tot.ghosts += ghosts; tot.tons += vol / 1000;
  }

  // Ernährung + Combo
  let xpFood = 0, xpCombo = 0;
  for (const key of Object.keys(state.food.log)) {
    const f = dayFood(key);
    if (!f.n) continue;
    const d = (day[key] ||= { train: 0, xp: 0 });
    d.food = f;
    const [y, mo, dd] = key.split('-').map(Number);
    const wkk = wkOf(new Date(y, mo - 1, dd).getTime());
    wkk.logged++;
    if (f.pHit) { xpFood += XP.protein; wkk.protein++; tot.proteinDays++; wkk.xp += XP.protein; }
    if (f.kHit) { xpFood += XP.kcal; wkk.xp += XP.kcal; }
    if (f.pHit && d.train) { d.combo = Math.round(d.xp * XP.comboMul); xpCombo += d.combo; tot.comboDays++; wkk.xp += d.combo; }
  }

  // Rhythmus: Wochen am Stück mit Wochenziel, Schutzschild für verpasste Wochen
  const target = weeklyTarget();
  const nowWs = weekStart(Date.now());
  const realW = W.filter((w) => !w.baseline);
  let streak = 0, shields = 0, run = 0, bestStreak = 0, perfectWeeks = 0;
  const weeks = [];
  if (realW.length) {
    for (let ws = weekStart(realW[0].start); ws <= nowWs; ws = weekStart(ws + WEEK + 3 * 36e5)) {
      const n = (wk[ws] || {}).sessions || 0;
      const cur = ws === nowWs;
      const perfect = n >= target;
      let st = 'miss';
      if (perfect) { streak++; run++; perfectWeeks++; st = 'perfect'; if (run % 4 === 0) shields = Math.min(2, shields + 1); }
      else if (cur) st = 'open';
      else if (shields > 0) { shields--; st = 'shield'; }
      else { streak = 0; run = 0; }
      bestStreak = Math.max(bestStreak, streak);
      weeks.push({ ws, n, st });
    }
  }
  const xpWeeks = perfectWeeks * XP.perfectWeek;

  // Wochen-Quests (gespeicherte Wochen)
  let xpQuests = 0;
  for (const [ws, qs] of Object.entries(g.quests || {})) {
    const res = qs.map((q) => questProgress(q, wk[+ws] || {}));
    const done = res.filter((r) => r.done).length;
    const qx = done * XP.quest + (done === qs.length && qs.length ? XP.questAll : 0);
    xpQuests += qx; if (wk[+ws]) wk[+ws].xp += qx;
    tot.quests += done;
  }

  // Ränge: höchster je erreichter Schritt zählt (sinkt nie)
  const ms = muscleStrength();
  const ranks = muscleRanks(ms);
  const bestSteps = { ...(g.best || {}) };
  for (const [m, r] of Object.entries(ranks)) bestSteps[m] = Math.max(bestSteps[m] || 0, r.step);
  const xpRanks = Object.values(bestSteps).reduce((a, b) => a + b, 0) * XP.rankStep;

  // Erfolge
  const rk = Object.values(ranks);
  const big = ['chest', 'shoulders', 'lats', 'midback', 'quads', 'hamstrings', 'biceps', 'triceps'];
  const minBig = big.every((m) => ranks[m]) ? Math.min(...big.map((m) => ranks[m].t)) : -1;
  const ach = [
    { id: 'first', n: 'Erster Schritt', d: 'Dein erstes Training', v: tot.workouts, of: 1 },
    { id: 'ten', n: 'Gewohnheit', d: '10 Trainings', v: tot.workouts, of: 10 },
    { id: 'fifty', n: 'Inventar', d: '50 Trainings', v: tot.workouts, of: 50 },
    { id: 'pr25', n: 'Rekordjäger', d: '25 neue Rekorde', v: tot.prs, of: 25 },
    { id: 'ghost100', n: 'Ghostbuster', d: '100 Sätze stärker als letztes Mal', v: tot.ghosts, of: 100 },
    { id: 'tons', n: '100 Tonnen', d: '100 Tonnen insgesamt bewegt', v: Math.floor(tot.tons), of: 100 },
    { id: 'protein30', n: 'Proteinmaschine', d: '30 Tage Protein-Ziel', v: tot.proteinDays, of: 30 },
    { id: 'combo10', n: 'Combo-König', d: '10 Tage Training plus Protein-Ziel', v: tot.comboDays, of: 10 },
    { id: 'streak8', n: 'Eiserner Rhythmus', d: '8 Wochen am Stück dein Wochenziel', v: bestStreak, of: 8 },
    { id: 'quests', n: 'Questmeister', d: '20 Wochen-Quests geschafft', v: tot.quests, of: 20 },
    { id: 'silver', n: 'Allrounder', d: 'Alle großen Muskeln mindestens Silber', v: Math.max(0, big.filter((m) => ranks[m] && ranks[m].t >= 2).length), of: big.length },
    { id: 'gold', n: 'Goldstandard', d: 'Alle großen Muskeln mindestens Gold', v: Math.max(0, big.filter((m) => ranks[m] && ranks[m].t >= 3).length), of: big.length },
    { id: 'obsidian', n: 'Obsidian', d: 'Ein Muskel auf Obsidian', v: rk.some((r) => r.t === 5) ? 1 : 0, of: 1 },
  ].map((a) => ({ ...a, done: a.v >= a.of }));
  const xpAch = ach.filter((a) => a.done).length * XP.achievement;

  const xpTrain = Object.values(byW).reduce((a, b) => a + b.xp, 0);
  const xp = xpTrain + xpFood + xpCombo + xpWeeks + xpQuests + xpRanks + xpAch;
  const lvl = levelOf(xp);
  return {
    xp, ...lvl, title: titleFor(lvl.L), parts: { xpTrain, xpFood, xpCombo, xpWeeks, xpQuests, xpRanks, xpAch },
    byW, day, wk, weeks, streak, shields, bestStreak, target, ranks, bestSteps, ms, ach, tot, minBig,
  };
}

let memo = null;
export function game() {
  if (memo) return memo;
  memo = compute();
  setTimeout(() => { memo = null; }, 0);
  return memo;
}
export const fresh = () => { memo = null; return game(); };

// Vorschau: so stünde alles da, wenn dieses Training gespeichert wäre
export function preview(w) {
  const before = fresh();
  state.workouts.push(w);
  let after;
  try { memo = null; after = compute(); } finally { state.workouts.pop(); memo = null; }
  return { before, after };
}

// ---------- Wochen-Quests ----------
function questProgress(q, wkk) {
  let v = 0;
  if (q.k === 'sets') v = (wkk.sets || {})[q.m] || 0;
  else if (q.k === 'protein') v = wkk.protein || 0;
  else if (q.k === 'log') v = wkk.logged || 0;
  else if (q.k === 'ghost') v = wkk.ghosts || 0;
  else if (q.k === 'pr') v = wkk.prs || 0;
  else if (q.k === 'sessions') v = wkk.sessions || 0;
  return { v: Math.min(v, q.of), of: q.of, done: v >= q.of };
}
export function questText(q) {
  switch (q.k) {
    case 'sets': return { t: `${MUSCLES[q.m]} aufholen`, s: `${q.of} Arbeitssätze diese Woche` };
    case 'protein': return { t: 'Protein-Ziel treffen', s: `An ${q.of} Tagen diese Woche` };
    case 'log': return { t: 'Essen tracken', s: `An ${q.of} Tagen eintragen` };
    case 'ghost': return { t: 'Schlag deinen Ghost', s: `${q.of} Sätze stärker als letztes Mal` };
    case 'pr': return { t: 'Rekordjagd', s: `${q.of} neue Rekorde aufstellen` };
    case 'sessions': return { t: 'Rhythmus halten', s: `${q.of} Trainings diese Woche` };
    default: return { t: 'Quest', s: '' };
  }
}
function genQuests(ws) {
  const ms = muscleStrength();
  const q = [];
  const weak = Object.entries(ms.muscles).filter(([m]) => STRENGTH_MUSCLES.includes(m) && m !== 'traps' && m !== 'lowerback').sort((a, b) => a[1].rel - b[1].rel)[0];
  q.push({ k: 'sets', m: weak ? weak[0] : ['hamstrings', 'midback', 'shoulders', 'chest'][Math.floor(ws / WEEK) % 4], of: 8 });
  const recentFood = Object.keys(state.food.log).some((k) => (state.food.log[k] || []).length && Date.now() - new Date(k).getTime() < 21 * DAY);
  q.push(!mod('food') ? { k: 'sessions', of: weeklyTarget() } : recentFood ? { k: 'protein', of: 4 } : { k: 'log', of: 3 });
  const rot = Math.floor(ws / WEEK) % 3;
  q.push(rot === 0 ? { k: 'ghost', of: 8 } : rot === 1 || !mod('food') ? { k: 'pr', of: 2 } : { k: 'sessions', of: weeklyTarget() });
  return q;
}
// Quests dieser Woche (einmal pro Woche festgelegt, damit sie sich nicht verschieben)
export function weekQuests() {
  const ws = weekStart(Date.now());
  state.game.quests ||= {};
  if (!state.game.quests[ws]) {
    state.game.quests[ws] = genQuests(ws);
    // Nur die letzten 26 Wochen aufheben
    const keys = Object.keys(state.game.quests).map(Number).sort((a, b) => b - a);
    for (const k of keys.slice(26)) delete state.game.quests[k];
    save(); memo = null;
  }
  const G = game();
  const wkk = G.wk[ws] || {};
  return { ws, list: state.game.quests[ws].map((q) => ({ ...q, ...questText(q), ...questProgress(q, wkk) })), left: Math.max(0, Math.ceil((ws + WEEK - Date.now()) / DAY)) };
}

// ---------- Akzentfarbe ----------
export function applyAccent(id) {
  const d = document.documentElement;
  if (!id || id === 'platin') delete d.dataset.accent; else d.dataset.accent = id;
  try { localStorage.setItem('reps-accent', id || 'platin'); } catch { /* egal */ }
}
export function initGame() {
  state.game ||= {};
  if (!state.game.uid) { state.game.uid = Math.random().toString(36).slice(2, 10); save(); }
  applyAccent(state.game.accent);
}

// Was wurde noch nicht gefeiert? (Level-Ups, ganze Rang-Aufstiege, Erfolge)
export function pending() {
  const G = game();
  const g = state.game;
  const out = [];
  if (g.shownLevel == null) return out; // Erststart: wird über das Intro gesetzt
  if (G.L > g.shownLevel) out.push({ type: 'level', from: g.shownLevel, to: G.L });
  for (const [m, s] of Object.entries(G.bestSteps)) {
    const seen = (g.shownSteps || {})[m];
    if (seen != null && Math.floor(s / 3) > Math.floor(seen / 3)) out.push({ type: 'rank', m, step: s, from: seen });
  }
  for (const a of G.ach) if (a.done && !(g.shownAch || []).includes(a.id)) out.push({ type: 'ach', a });
  return out;
}
export function markShown() {
  const G = fresh();
  const g = state.game;
  g.shownLevel = G.L;
  g.shownSteps = { ...G.bestSteps };
  g.best = { ...G.bestSteps };
  g.shownAch = G.ach.filter((a) => a.done).map((a) => a.id);
  save();
}
// Kleine Schritte still übernehmen: neue Muskeln und Unterstufen. Gefeiert werden nur ganze Ränge.
export function syncSteps() {
  const G = game();
  const g = state.game;
  if (g.shownLevel == null) return;
  let ch = false;
  g.shownSteps ||= {};
  for (const [m, s] of Object.entries(G.bestSteps)) {
    const seen = g.shownSteps[m];
    if (seen == null || (s > seen && Math.floor(s / 3) === Math.floor(seen / 3))) { g.shownSteps[m] = s; ch = true; }
  }
  if (G.L < g.shownLevel) { g.shownLevel = G.L; ch = true; }
  if (JSON.stringify(g.best || {}) !== JSON.stringify(G.bestSteps)) { g.best = { ...G.bestSteps }; ch = true; }
  if (ch) save();
}
