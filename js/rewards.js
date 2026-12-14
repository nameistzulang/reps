// Oberfläche des Fortschritts-Systems: Spielerkarte, Quests, Rang-Embleme, Ränge-Ansicht,
// Belohnungen-Seite, Feier-Bildschirme, XP-Pops und Teilen-Karte.
import { state, save } from './store.js';
import { MUSCLES } from './data.js';
import { bodySVG, legsSVG } from './body.js';
import { $, $$, html, raw, toast, fmt, todayKey, weekStart } from './util.js';
import { game, fresh, weekQuests, rankOf, stepLabel, nextTarget, TIERS, ACCENTS, SECRET_LVL, XP, applyAccent, pending, markShown, syncSteps, titleFor, TITLE_LIST, dayFood, levelOf } from './game.js';
import { celebrate } from './fx.js';
import { initLsd } from './theme.js';
import { mod } from './privacy.js';

const n0 = (v) => Math.round(v).toLocaleString('de-DE');
const CHEV = '<svg class="chev" viewBox="0 0 8 13"><path d="M1.5 1.5l5 5-5 5"/></svg>';
export const ICO = {
  flame: '<svg viewBox="0 0 24 24"><path d="M12 2.5c.6 3.2 2.6 4.9 4.3 6.8 1.6 1.8 2.7 3.6 2.7 6.1A7 7 0 0 1 12 22a7 7 0 0 1-7-6.6c-.1-2.2.8-4 2.2-5.4.2 1.6.9 2.8 2.1 3.4-.4-3.9 1.1-7.6 2.7-10.9z"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M9 12l2.2 2.2L15.5 10"/></svg>',
  bolt: '<svg viewBox="0 0 24 24"><path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>',
  ghost: '<svg viewBox="0 0 24 24"><path d="M12 2.5a7.5 7.5 0 0 0-7.5 7.5v11.2l2.5-1.8 2.5 1.8 2.5-1.8 2.5 1.8 2.5-1.8 2.5 1.8V10A7.5 7.5 0 0 0 12 2.5zM9.2 11.6a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8zm5.6 0a1.4 1.4 0 1 1 0-2.8 1.4 1.4 0 0 1 0 2.8z"/></svg>',
  medal: '<svg viewBox="0 0 24 24"><path d="M7 3.5h10v5a5 5 0 0 1-10 0z"/><path d="M7 5.5H4.5v1.5A3 3 0 0 0 7.5 10M17 5.5h2.5v1.5a3 3 0 0 1-3 3M12 13.5v3.5M8.5 20.5h7M9.5 20.5c0-2 1-3.5 2.5-3.5s2.5 1.5 2.5 3.5"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 15V3.5M7.5 8L12 3.5 16.5 8"/><path d="M5 12.5v6A2 2 0 0 0 7 20.5h10a2 2 0 0 0 2-2v-6"/></svg>',
  duel: '<svg viewBox="0 0 24 24"><path d="M4 20l7-7M4 16v4h4M14.5 4.5L20 4l-.5 5.5L10 19l-5-5z"/><path d="M20 20l-7-7M20 16v4h-4M9.5 4.5L4 4l.5 5.5L8 13"/></svg>',
  rank: '<svg viewBox="0 0 24 24"><path d="M12 2.5l8.5 4.9v9.2L12 21.5l-8.5-4.9V7.4z"/><path d="M12 8l4 2.3v4.4L12 17l-4-2.3v-4.4z"/></svg>',
};

// ---------- Rang-Embleme ----------
const TC = [
  ['#d2d5da', '#80858d', '#3a3d43', '#fff'],
  ['#ffd2a8', '#c27a42', '#5e3214', '#fff'],
  ['#ffffff', '#cdd1d7', '#787e86', '#16171a'],
  ['#fff3c4', '#e8b23e', '#7d520a', '#2a1a02'],
  ['#f5feff', '#a6e2ec', '#4a838f', '#0c2328'],
  ['#d9c2ff', '#6c3cdb', '#110726', '#fff'],
];
export const TIER_HEX = ['#9095a0', '#d0773a', '#dfe3e8', '#f2b42c', '#8fe6f2', '#a77cff'];
export const TIER_COLOR = TIER_HEX.map((_, i) => `var(--t${i})`);
let embN = 0;
export function emblem(t, sub = 0, size = 44) {
  const c = TC[t] || TC[0], id = 'em' + (++embN);
  const mark = t === 5
    ? `<path d="M24 22l4.5 5-4.5 5-4.5-5z" fill="${c[3]}" opacity=".95"/>`
    : `<text x="24" y="31.6" text-anchor="middle" font-size="${sub === 0 ? 11 : 13}" fill="${c[3]}">${['III', 'II', 'I'][sub]}</text>`;
  return `<svg class="emb t${t}" width="${size}" height="${Math.round(size * 54 / 48)}" viewBox="0 0 48 54" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".5" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient></defs>
    <path d="M24 2L45 14v26L24 52 3 40V14z" fill="url(#${id})"/>
    <path d="M24 2L45 14 24 26.5 3 14z" fill="#fff" opacity=".22"/>
    <path d="M24 26.5L45 40 24 52 3 40z" fill="#000" opacity=".16"/>
    <path d="M24 7.5l16 9.2v20.6L24 46.5 8 37.3V16.7z" fill="none" stroke="#fff" stroke-opacity=".42" stroke-width="1"/>
    ${mark}</svg>`;
}

// ---------- Spielerkarte ----------
function comboState(G) {
  const k = todayKey();
  const d = G.day[k] || {}, f = dayFood(k);
  const trained = (d.train || 0) > 0;
  if (trained && f.pHit) return { on: true, t: `aktiv, +${n0(d.combo || 0)} XP` };
  if (trained) return { on: false, t: `noch ${n0(Math.max(1, f.pGoal * 0.95 - f.p))} g Protein` };
  if (f.pHit) return { on: false, t: 'jetzt noch trainieren' };
  return { on: false, t: 'heute möglich' };
}
export function playerCard(G = game()) {
  const C = 2 * Math.PI * 27;
  const cs = comboState(G);
  return html`<div class="pcard" id="pcard" role="button" aria-label="Belohnungen öffnen">
    <div class="pc-top">
      <div class="lv-ring"><svg viewBox="0 0 62 62"><circle class="bg" cx="31" cy="31" r="27" fill="none" stroke-width="4"/>
        <circle class="fg" cx="31" cy="31" r="27" fill="none" stroke-width="4" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - G.frac)}"/></svg><div class="lv-n">${G.L}</div></div>
      <div class="pc-meta"><div class="pc-t"><b>Level ${G.L}</b><span>${G.title}</span></div>
        <div class="xpbar"><i style="width:${(G.frac * 100).toFixed(1)}%"></i></div>
        <div class="pc-s">${n0(G.into)} von ${n0(G.need)} XP bis Level ${G.L + 1}</div></div>
      ${raw(CHEV)}
    </div>
    <div class="pc-row">
      <div class="pc-chip flame" title="Wochen am Stück mit deinem Wochenziel">${raw(ICO.flame)}<div><b>${G.streak}</b> ${G.streak === 1 ? 'Woche' : 'Wochen'}</div></div>
      ${G.shields ? html`<div class="pc-chip" title="Schutzschild: rettet eine verpasste Woche">${raw(ICO.shield)}<b>${G.shields}</b></div>` : ''}
      ${mod('food') ? html`<div class="pc-chip combo ${cs.on ? 'on' : ''}" id="pc-combo">${raw(ICO.bolt)}<div class="tx"><b>Combo ×1,5</b><span>${cs.t}</span></div></div>` : ''}
    </div>
  </div>`;
}
export function bindPlayer(root, go) {
  const c = $('#pcard', root); if (!c) return;
  c.onclick = () => go('/rewards');
  const cb = $('#pc-combo', root); if (cb) cb.onclick = (e) => { e.stopPropagation(); go('/food'); };
}

// ---------- Quests ----------
export function questsCard() {
  const Q = weekQuests();
  const done = Q.list.filter((q) => q.done).length;
  const C = 2 * Math.PI * 16;
  return html`<h2>Wochen-Quests <span class="act">${Q.left <= 1 ? 'nur noch heute' : 'bis Sonntag'}</span></h2>
    <div class="group quests">${Q.list.map((q) => html`<div class="li ${q.done ? 'done' : ''}">
      <div class="q-ring"><svg class="r" viewBox="0 0 38 38"><circle class="bg" cx="19" cy="19" r="16" fill="none" stroke-width="3.5"/>
        <circle class="fg" cx="19" cy="19" r="16" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - q.v / q.of)}"/></svg>
        <div class="ic">${q.done ? raw(ICO.check) : `${n0(q.v)}/${q.of}`}</div></div>
      <div class="meta"><div class="name">${q.t}</div><div class="sub">${q.s}</div></div>
      <div class="q-xp">+${XP.quest}</div></div>`)}
      <div class="q-bonus"><span>${done === Q.list.length ? 'Alle drei geschafft. Stark.' : 'Bonus für alle drei'}</span><b>+${XP.questAll} XP</b></div></div>`;
}

// ---------- Ränge (Fortschritt) ----------
const ORDER = ['chest', 'shoulders', 'lats', 'midback', 'traps', 'lowerback', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves'];
export function ranksView(G = game()) {
  const ranks = G.ranks;
  const list = ORDER.filter((m) => ranks[m]);
  if (!list.length) return html`<div class="card"><div class="row gap">${raw(emblem(0, 0, 40))}<div class="grow"><b>Noch keine Ränge</b>
    <p class="muted small">Trag ein paar Trainings mit Gewicht ein${state.bodyweight.length ? '' : ' und dein Körpergewicht'}. Jeder Muskel bekommt dann einen Rang von Eisen bis Obsidian, gemessen an deinem Körpergewicht.</p></div></div></div>`;
  const avg = list.reduce((a, m) => a + ranks[m].step, 0) / list.length;
  const ov = Math.floor(avg);
  const colors = {};
  for (const m of Object.keys(MUSCLES)) colors[m] = ranks[m] ? 't' + ranks[m].t : null;
  const sorted = [...list].sort((a, b) => ranks[a].score - ranks[b].score);
  return html`<div class="card rank-hero">${raw(emblem(Math.min(5, Math.floor(ov / 3)), ov % 3, 58))}
      <div class="grow"><div class="k">Dein Gesamtrang</div><div class="v">${stepLabel(ov)}</div>
      <div class="muted small">Schnitt aus ${list.length} Muskeln, relativ zu deinem Körpergewicht</div></div></div>
    <div class="card body-card" style="padding:12px 12px 10px">
      ${raw(bodySVG(colors))}
      <div class="legs-wrap">${raw(legsSVG(colors))}
        <div class="legs-list"><div class="tiny" style="letter-spacing:.3em;color:var(--ash)">BEINE</div>${['quads', 'hamstrings', 'glutes', 'calves'].map((m) => html`<div class="r" data-m="${m}"><i style="background:${raw(ranks[m] ? TIER_COLOR[ranks[m].t] : 'var(--none)')}"></i><span>${MUSCLES[m]}</span><b>${ranks[m] ? ranks[m].tier.n : '–'}</b></div>`)}</div></div>
      <div class="tier-legend">${TIERS.map((t, i) => html`<span>${raw(emblem(i, 2, 22))}${t.n}</span>`)}</div>
    </div>
    <h2>Dein nächster Aufstieg</h2>
    <div class="group rank-list">${sorted.map((m) => {
      const r = ranks[m], nt = nextTarget(m, G.ms);
      return html`<div class="li" data-rank="${m}">${raw(emblem(r.t, r.sub, 38))}
        <div class="meta"><div class="row between"><div class="name">${MUSCLES[m]}</div><span class="rk-lbl" style="color:${raw(TIER_COLOR[r.t])}">${r.label}</span></div>
          <div class="rk-bar"><i style="width:${(r.frac * 100).toFixed(0)}%;background:${raw(TIER_COLOR[r.t])}"></i></div>
          <div class="rk-next">${nt ? raw(html`${nt.tier.n}: <b>${nt.name.split(' – ')[0]}</b> ${nt.bwEx ? (nt.w ? `+${fmt(nt.w, 1)} kg` : 'Körpergewicht') : fmt(nt.w, 1) + ' kg'}${nt.perHand ? ' je Hand' : ''} × ${nt.reps}`) : 'Höchster Rang. Respekt.'}</div></div></div>`;
    })}</div>
    <p class="dim small" style="margin:0 6px">Ränge vergleichen dein geschätztes Maximum mit deinem Körpergewicht. Jeder Aufstieg gibt ${XP.rankStep} XP pro Stufe, ein ganzer Rang wird gefeiert.</p>`;
}

// ---------- Belohnungen-Seite ----------
export function rewardsPage(el, go) {
  const G = fresh();
  const C = 2 * Math.PI * 58;
  const cur = state.game.accent || 'platin';
  const nextTitle = TITLE_LIST.find(([l]) => l > G.L);
  const secretOpen = G.L >= SECRET_LVL || state.game.lsdFound;
  const achDone = G.ach.filter((a) => a.done).length;
  el.innerHTML = html`<div class="top"><button class="iconbtn" id="rw-back" aria-label="Zurück">${raw(ICO.back)}</button><div class="title-s">Belohnungen</div><div style="width:44px"></div></div>
    <div class="rw-head">
      <div class="lv-ring big"><svg viewBox="0 0 128 128"><circle class="bg" cx="64" cy="64" r="58" fill="none" stroke-width="6"/>
        <circle class="fg" cx="64" cy="64" r="58" fill="none" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - G.frac)}"/></svg><div class="lv-n">${G.L}</div></div>
      <div class="t">Level ${G.L}</div><div class="ti">${G.title}</div>
      <div class="xpbar"><i style="width:${(G.frac * 100).toFixed(1)}%"></i></div>
      <div class="pc-s">${n0(G.into)} von ${n0(G.need)} XP · insgesamt ${n0(G.xp)} XP</div>
      ${nextTitle ? html`<div class="dim small mt">Nächster Titel: ${nextTitle[1]} ab Level ${nextTitle[0]}</div>` : ''}
    </div>
    <div class="row gap mt"><button class="btn primary metal grow" id="rw-share">${raw(ICO.share)} Teilen</button><button class="btn grow" id="rw-friends">${raw(ICO.duel)} Duelle</button></div>

    <h2>Akzentfarbe</h2>
    <div class="sw-grid">${ACCENTS.map((a) => {
      const lock = G.L < a.lvl;
      return html`<button class="sw ${a.id === cur ? 'on' : ''} ${lock ? 'lock' : ''}" data-acc="${a.id}" data-lvl="${a.lvl}"><i style="background:${raw(a.sw)}"></i>${lock ? raw(ICO.lock.replace('<svg', '<svg class="lk"')) : ''}<span>${lock ? 'Level ' + a.lvl : a.n}</span></button>`;
    })}</div>
    <div class="secret ${secretOpen ? '' : 'lock'}" id="rw-secret"><i></i><div class="grow"><b>${secretOpen ? 'LSD-Modus' : 'Geheimer Modus'}</b>
      <div class="muted small">${secretOpen ? (state.settings.lsd ? 'Läuft gerade. Tippen zum Beenden.' : 'Tippen zum Einschalten.') : `Ab Level ${SECRET_LVL}. Oder du findest ihn vorher …`}</div></div></div>

    <h2>Erfolge <span class="act">${achDone} von ${G.ach.length}</span></h2>
    <div class="ach-grid">${G.ach.map((a) => html`<div class="ach ${a.done ? 'done' : ''}"><div class="md">${raw(a.done ? ICO.medal : ICO.lock)}</div><b>${a.n}</b><span>${a.d}</span>
      ${a.done ? '' : html`<div class="rk-bar"><i style="width:${Math.min(100, (a.v / a.of) * 100).toFixed(0)}%"></i></div><span>${n0(Math.min(a.v, a.of))} / ${n0(a.of)}</span>`}</div>`)}</div>

    <h2>Titel</h2>
    <div class="row wrap gap-s">${TITLE_LIST.map(([l, t]) => html`<span class="chip ${titleFor(G.L) === t ? 'on' : ''}" style="${raw(G.L < l ? 'opacity:.45' : '')}">${t} · ${l}</span>`)}</div>

    <h2>So sammelst du XP</h2>
    <div class="xp-how">
      <span>Training abschließen</span><b>+${XP.workout}</b>
      <span>Je Arbeitssatz (bis ${XP.setCap})</span><b>+${XP.set}</b>
      <span>Satz stärker als dein Ghost</span><b>+${XP.ghost}</b>
      <span>Neuer Rekord</span><b>+${XP.pr}</b>
      <span>Protein-Ziel am Tag</span><b>+${XP.protein}</b>
      <span>Kalorien im Ziel (±10 %)</span><b>+${XP.kcal}</b>
      <span>Combo: Training + Protein am selben Tag</span><b>×1,5</b>
      <span>Wochenziel erreicht (${G.target} Trainings)</span><b>+${XP.perfectWeek}</b>
      <span>Wochen-Quest</span><b>+${XP.quest}</b>
      <span>Rang-Stufe aufgestiegen</span><b>+${XP.rankStep}</b>
      <span>Erfolg freigeschaltet</span><b>+${XP.achievement}</b>
    </div>
    <p class="dim small" style="margin:10px 6px 0">Alle 4 perfekten Wochen gibt's ein Schutzschild. Es rettet deine Serie, wenn du mal eine Woche nicht kannst (Urlaub, krank). Maximal 2.</p>`;

  $('#rw-back').onclick = () => (history.length > 1 ? history.back() : go('/train'));
  $$('.sw', el).forEach((b) => b.onclick = () => {
    if (b.classList.contains('lock')) { toast(`Schaltest du mit Level ${b.dataset.lvl} frei`); return; }
    state.game.accent = b.dataset.acc; save(); applyAccent(b.dataset.acc);
    $$('.sw', el).forEach((x) => x.classList.toggle('on', x === b));
  });
  $('#rw-secret').onclick = (ev) => {
    if (!secretOpen) { toast('Noch gesperrt. Es gibt einen geheimen Weg …'); return; }
    state.settings.lsd = !state.settings.lsd; save();
    initLsd(state.settings.lsd);
    rewardsPage(el, go);
  };
  $('#rw-share').onclick = () => shareCard(G);
  $('#rw-friends').onclick = () => go('/friends');
}

// ---------- XP-Pop im Training ----------
export function floatXP(anchor, text) {
  if (!anchor) return;
  const s = document.createElement('span');
  s.className = 'xp-float';
  s.textContent = text;
  anchor.appendChild(s);
  setTimeout(() => s.remove(), 1600);
}

// ---------- Feiern ----------
let busy = false;
function overlay(inner, acts) {
  return new Promise((resolve) => {
    const o = document.createElement('div');
    o.className = 'celeb';
    o.innerHTML = `<div class="rays"></div><div class="stage">${inner}</div><div class="acts">${acts.map((a, i) => `<button class="btn block ${i === 0 ? 'primary' : 'ghost'}" data-i="${i}">${a}</button>`).join('')}</div>`;
    document.body.appendChild(o);
    o.querySelectorAll('[data-i]').forEach((b) => b.onclick = () => {
      o.classList.add('out');
      setTimeout(() => o.remove(), 300);
      resolve(+b.dataset.i);
    });
  });
}
async function showOne(it) {
  const G = game();
  if (it.type === 'level') {
    const unl = ACCENTS.filter((a) => a.lvl > it.from && a.lvl <= it.to);
    const newT = titleFor(it.to) !== titleFor(it.from) ? titleFor(it.to) : null;
    const secret = it.from < SECRET_LVL && it.to >= SECRET_LVL;
    setTimeout(() => celebrate(true), 350);
    const r = await overlay(`<div class="big-lv">${it.to}</div><div class="k">LEVEL UP</div><div class="h">Level ${it.to}</div>
      <div class="p">${newT ? `Neuer Titel: <b>${newT}</b>` : `Noch ${n0(G.need - G.into)} XP bis Level ${it.to + 1}.`}</div>
      ${unl.map((a) => `<div class="unl"><i style="background:${a.sw}"></i><div><b>Akzentfarbe ${a.n}</b><span>freigeschaltet</span></div></div>`).join('')}
      ${secret ? '<div class="unl"><i style="background:conic-gradient(#ff006e,#ffbe0b,#06d6a0,#3a86ff,#8338ec,#ff006e)"></i><div><b>Geheimer Modus</b><span>unter Belohnungen</span></div></div>' : ''}`,
      unl.length ? [`${unl.at(-1).n} ausprobieren`, 'Weiter'] : ['Weiter']);
    if (unl.length && r === 0) { state.game.accent = unl.at(-1).id; applyAccent(unl.at(-1).id); save(); }
  } else if (it.type === 'rank') {
    const t = Math.floor(it.step / 3);
    const nt = nextTarget(it.m, G.ms);
    setTimeout(() => celebrate(true), 350);
    await overlay(`${emblem(Math.min(5, t), t >= 5 ? 0 : it.step % 3, 132)}<div class="k">NEUER RANG</div><div class="h">${TIERS[Math.min(5, t)].n}</div>
      <div class="p"><b>${MUSCLES[it.m]}</b> ist aufgestiegen. +${XP.rankStep * (it.step - it.from)} XP.${nt ? `<br>Nächstes Ziel ${nt.tier.n}: ${nt.name.split(' – ')[0]} ${nt.bwEx ? (nt.w ? '+' + fmt(nt.w, 1) + ' kg' : '') : fmt(nt.w, 1) + ' kg'} × ${nt.reps}.` : ''}</div>`, ['Weiter']);
  } else if (it.type === 'ach') {
    setTimeout(() => celebrate(false), 300);
    await overlay(`<div class="big-lv" style="font-size:0">${ICO.medal.replace('<svg', '<svg style="width:78px;height:78px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round"')}</div>
      <div class="k">ERFOLG FREIGESCHALTET</div><div class="h">${it.a.n}</div><div class="p">${it.a.d}. <b>+${XP.achievement} XP</b></div>`, ['Weiter']);
  }
}
// Einmaliges Intro für alle, die REPS schon benutzen
async function intro(go) {
  const G = fresh();
  const r = await overlay(`<div class="big-lv">${G.L}</div><div class="k">NEU IN REPS</div><div class="h">Dein Training zählt jetzt</div>
    <div class="p">${state.workouts.filter((w) => !w.baseline).length > 1 ? 'Aus deinem bisherigen Verlauf hast du' : 'Mit deinem ersten Training hast du'} <b>${n0(G.xp)} XP</b> gesammelt. Das ist Level ${G.L}, <b>${G.title}</b>.</div>
    <div class="feat">
      <div>${ICO.rank}<span><b>Muskel-Ränge</b>Eisen bis Obsidian, je nachdem wie stark du im Verhältnis zu deinem Körpergewicht bist.</span></div>
      <div>${ICO.ghost.replace('<svg', '<svg style="fill:#fff;stroke:none"')}<span><b>Ghost-Duell</b>Jeder Satz tritt gegen dein letztes Training an. Stärker = XP.</span></div>
      <div>${ICO.bolt}<span><b>Combo ×1,5</b>Trainieren und am selben Tag dein Protein-Ziel treffen.</span></div>
    </div>`, ['Meine Ränge ansehen', 'Los geht\'s']);
  markShown();
  state.game.recap = weekStart(weekStart(Date.now()) - 3 * 864e5); save();
  if (r === 0) { sessionStorage.setItem('reps-prog-mode', 'ranks'); go('/progress'); }
}
// Wochenrückblick: beim ersten Öffnen in einer neuen Woche
const isoWeek = (ts) => { const d = new Date(ts); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const w1 = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - w1) / 864e5 - 3 + ((w1.getDay() + 6) % 7)) / 7); };
async function recap() {
  const G = fresh();
  const ws = weekStart(Date.now());
  const last = weekStart(ws - 3 * 864e5);
  if ((state.game.recap || 0) >= last) return false;
  state.game.recap = last; save();
  const wk = G.wk[last];
  if (!wk || !wk.sessions) return false;
  const qs = (state.game.quests || {})[last] || [];
  const wkInfo = G.weeks.find((w) => w.ws === last) || {};
  const qd = qs.filter((q) => { const v = q.k === 'sets' ? (wk.sets || {})[q.m] || 0 : q.k === 'protein' ? wk.protein : q.k === 'log' ? wk.logged : q.k === 'ghost' ? wk.ghosts : q.k === 'pr' ? wk.prs : wk.sessions; return (v || 0) >= q.of; }).length;
  const fr = (state.friends || []).filter((f) => f.ws === last);
  const place = fr.length ? 1 + fr.filter((f) => f.xpWeek > Math.round(wk.xp)).length : 0;
  const cell = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
  const r = await overlay(`<div class="k">KW ${isoWeek(last)} IM RÜCKBLICK</div><div class="h">+${n0(wk.xp)} XP</div>
    <div class="p">${wkInfo.st === 'perfect' ? `Wochenziel geschafft. Deine Serie steht bei <b>${G.streak} ${G.streak === 1 ? 'Woche' : 'Wochen'}</b>.` : wkInfo.st === 'shield' ? 'Wochenziel verpasst, aber dein <b>Schutzschild</b> hat die Serie gerettet.' : `Wochenziel diesmal verpasst (${wk.sessions} von ${G.target}). Neue Woche, neue Chance.`}</div>
    <div class="recap">${cell(wk.sessions, 'Trainings')}${cell(wk.prs, 'Rekorde')}${cell(wk.ghosts, 'Ghost besiegt')}${cell(wk.protein || 0, 'Protein-Tage')}${qs.length ? cell(`${qd}/${qs.length}`, 'Quests') : ''}${place ? cell(`#${place}`, `von ${fr.length + 1} im Duell`) : ''}</div>`,
    ['Teilen', 'Weiter']);
  if (r === 0) shareCard(G, last);
  return true;
}

export async function maybeCelebrate(go) {
  if (busy || document.body.classList.contains('onb-open') || document.querySelector('.onb, .sheet-wrap, .celeb')) return;
  if (location.hash === '#/workout') return;
  const g = state.game;
  if (g.shownLevel == null) {
    const real = state.workouts.filter((w) => !w.baseline).length;
    if (!real) return; // Intro kommt nach dem ersten Training
    busy = true;
    try { await intro(go); } finally { busy = false; }
    return;
  }
  busy = true;
  try { await recap(); } finally { busy = false; }
  const list = pending();
  if (!list.length) { syncSteps(); return; }
  busy = true;
  try {
    for (const it of list.slice(0, 4)) await showOne(it);
  } finally { busy = false; markShown(); }
}

// ---------- Teilen-Karte (Instagram-Story-Format) ----------
function hexPath(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i - Math.PI / 2;
    const x = cx + r * Math.cos(a) * 0.9, y = cy + r * Math.sin(a);
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function drawEmblem(ctx, cx, cy, r, t, sub) {
  const c = TC[t];
  const g = ctx.createLinearGradient(cx - r * 0.3, cy - r, cx + r * 0.3, cy + r);
  g.addColorStop(0, c[0]); g.addColorStop(0.5, c[1]); g.addColorStop(1, c[2]);
  hexPath(ctx, cx, cy, r); ctx.fillStyle = g; ctx.fill();
  ctx.save(); hexPath(ctx, cx, cy, r * 0.8); ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  ctx.fillStyle = c[3]; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(r * 0.42)}px Archivo, sans-serif`;
  ctx.fillText(t === 5 ? '◆' : ['III', 'II', 'I'][sub], cx, cy + 2);
}
export async function shareCard(G = game(), weekTs = null) {
  try { await document.fonts.load('800 40px Archivo'); } catch { /* egal */ }
  const W = 1080, H = 1920;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d');
  try { ctx.fontStretch = 'expanded'; } catch { /* älteres Safari */ }
  const acc = getComputedStyle(document.documentElement).getPropertyValue('--acc-ink').trim() || '#ededef';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const rg = ctx.createRadialGradient(W * 0.8, 200, 0, W * 0.8, 200, 1100);
  rg.addColorStop(0, 'rgba(255,255,255,.12)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  const metal = (x0, x1) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); [['#7c7c82', 0], ['#f4f4f6', .3], ['#9d9ea3', .48], ['#ffffff', .64], ['#85858b', 1]].forEach(([c, o]) => g.addColorStop(o, c)); return g; };
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = metal(340, 740); ctx.font = '800 96px Archivo, sans-serif';
  ctx.fillText('REPS', W / 2, 200);
  // Level-Medaille
  const cx = W / 2, cy = 520;
  ctx.beginPath(); ctx.arc(cx, cy, 190, 0, Math.PI * 2); ctx.strokeStyle = '#1c1c20'; ctx.lineWidth = 18; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 190, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * G.frac); ctx.strokeStyle = acc; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, 150, 0, Math.PI * 2); ctx.fillStyle = metal(cx - 150, cx + 150); ctx.fill();
  ctx.fillStyle = '#050505'; ctx.font = '800 150px Archivo, sans-serif'; ctx.textBaseline = 'middle'; ctx.fillText(String(G.L), cx, cy + 8);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ededef'; ctx.font = '800 84px Archivo, sans-serif'; ctx.fillText(`Level ${G.L}`, W / 2, 840);
  ctx.fillStyle = acc; ctx.font = '600 46px -apple-system, system-ui, sans-serif'; ctx.fillText(G.title, W / 2, 910);
  // Woche
  const ws = weekTs || weekStart(Date.now()), wk = G.wk[ws] || {};
  const stats = [[wk.sessions || 0, 'Trainings'], [wk.prs || 0, 'Rekorde'], [wk.ghosts || 0, 'Ghosts geschlagen']];
  ctx.fillStyle = '#8b8b91'; ctx.font = '500 38px -apple-system, system-ui, sans-serif'; ctx.fillText(weekTs ? 'Letzte Woche' : 'Diese Woche', W / 2, 1040);
  stats.forEach(([v, l], i) => {
    const x = 200 + i * 340;
    ctx.fillStyle = '#ededef'; ctx.font = '800 96px Archivo, sans-serif'; ctx.fillText(String(v), x, 1150);
    ctx.fillStyle = '#8b8b91'; ctx.font = '500 32px -apple-system, system-ui, sans-serif'; ctx.fillText(l, x, 1200);
  });
  // Ränge je Gruppe
  const groups = [['Brust', ['chest']], ['Rücken', ['lats', 'midback']], ['Schultern', ['shoulders']], ['Arme', ['biceps', 'triceps']], ['Beine', ['quads', 'hamstrings', 'glutes']]];
  const shown = groups.map(([n, ms]) => { const v = ms.filter((m) => G.ranks[m]); return v.length ? [n, Math.floor(v.reduce((a, m) => a + G.ranks[m].step, 0) / v.length)] : [n, null]; });
  shown.forEach(([n, st], i) => {
    const x = 130 + i * 205, y = 1400;
    if (st == null) { hexPath(ctx, x, y, 70); ctx.fillStyle = '#16161a'; ctx.fill(); }
    else drawEmblem(ctx, x, y, 70, Math.min(5, Math.floor(st / 3)), st % 3);
    ctx.fillStyle = '#ededef'; ctx.font = '600 32px -apple-system, system-ui, sans-serif'; ctx.textBaseline = 'alphabetic'; ctx.fillText(n, x, y + 125);
    ctx.fillStyle = st == null ? '#4d4d53' : TIER_HEX[Math.min(5, Math.floor(st / 3))]; ctx.font = '600 28px -apple-system, system-ui, sans-serif';
    ctx.fillText(st == null ? '–' : TIERS[Math.min(5, Math.floor(st / 3))].n, x, y + 165);
  });
  ctx.fillStyle = '#ededef'; ctx.font = '700 44px -apple-system, system-ui, sans-serif';
  ctx.fillText(`${G.streak} ${G.streak === 1 ? 'Woche' : 'Wochen'} Rhythmus am Stück`, W / 2, 1720);
  ctx.fillStyle = '#4d4d53'; ctx.font = '500 32px -apple-system, system-ui, sans-serif'; ctx.fillText('Trainiert mit REPS', W / 2, 1820);
  const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
  const file = new File([blob], `REPS-Level-${G.L}.png`, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Mein REPS-Fortschritt' }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  toast('Bild gespeichert');
}
export { levelOf };
