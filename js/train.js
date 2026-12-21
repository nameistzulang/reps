// Training: Startseite, Pläne, Live-Training mit Ziffernfeld, Abschluss, Verlauf
import { state, save, currentBW } from './store.js';
import { getEx, exCfg, sessionsFor, perHand, e1rm, lastInfo } from './data.js';
import { suggestion, prsIn } from './strength.js';
import { $, $$, html, raw, toast, sheet, confirmSheet, num, fmt, fmtDate, fmtDur, fmtMin, uid, weekStart } from './util.js';
import { thumb, pickExercises, editCfg } from './exlib.js';
import { go, CHEV, countUp } from './app.js';
import { springPop, bump, celebrate } from './fx.js';
import { playerCard, bindPlayer, questsCard, floatXP, ICO } from './rewards.js';
import { duelCard } from './friends.js';
import { newPlanSheet } from './templates.js';
import { mod } from './privacy.js';
import { game, preview, beatsGhost, XP, dayFood, weekQuests } from './game.js';
import { bodySVG, legsSVG } from './body.js';
import { scheduleRest, cancelRest } from './notify.js';
import { bestE1rm, setLoad, bwFactor } from './data.js';

const I = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  dn: '<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
  eq: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path class="play" d="M8 5.5v13l11-6.5z"/></svg>',
};
const DAY = 864e5;
const todayKeyOf = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fmtW = (v) => (v == null ? '–' : String(Math.round(v * 100) / 100).replace('.', ','));

// ================= Startseite =================
const real = () => state.workouts.filter((w) => !w.baseline);

export function home(el) {
  const now = Date.now();
  const W = real();
  const ws = weekStart(now);
  const thisWeek = W.filter((w) => w.start >= ws);
  const setsWeek = thisWeek.reduce((a, w) => a + w.items.reduce((b, it) => b + it.sets.filter((s) => s.done && !s.warm).length, 0), 0);
  const todayIdx = (new Date(now).getDay() + 6) % 7;
  const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((d, i) => {
    const a = ws + i * DAY;
    return { d, done: W.some((w) => w.start >= a && w.start < a + DAY), today: i === todayIdx };
  });
  // Nächster Plan: der, der am längsten her ist
  const lastOf = (p) => { const w = [...W].reverse().find((x) => x.planId === p.id); return w ? w.start : 0; };
  const next = state.plans.length ? [...state.plans].sort((a, b) => lastOf(a) - lastOf(b))[0] : null;
  const dateStr = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const nm = (state.settings.name || '').trim();

  el.innerHTML = html`
    <h1>Training</h1>
    <p class="page-sub">${nm ? `Hey ${nm}. ` : ''}${dateStr}</p>
    ${mod('game') ? playerCard(game()) : ''}
    ${next ? html`<div class="hero beam">
      <div class="k">${W.length ? 'Als Nächstes dran' : 'Bereit für dein erstes Training'}</div>
      <div class="t">${next.name}</div>
      <div class="s">${next.items.length} Übungen, ${next.items.reduce((a, it) => a + it.sets, 0)} Sätze, etwa ${Math.max(20, Math.round(next.items.reduce((a, it) => a + it.sets, 0) * 2.3 / 5) * 5)} Minuten</div>
      <div class="list">${next.items.slice(0, 4).map((it) => getEx(it.exId).n.split(' – ')[0]).join(', ')}${next.items.length > 4 ? ' und mehr' : ''}</div>
      ${questHint(next)}
      <button class="btn primary metal shimmer block" data-start="${next.id}">${raw(I.play)} Training starten</button>
    </div>` : html`<div class="hero"><div class="t">Leg los</div><div class="s">Erstell deinen ersten Plan, dann geht's los.</div><button class="btn primary block" id="new-plan2">Plan erstellen</button></div>`}

    ${mod('game') ? questsCard() : ''}
    ${mod('game') ? duelCard() : ''}
    <h2>Diese Woche <span class="act">Ziel: ${game().target} Trainings</span></h2>
    <div class="week">${days.map((d) => html`<div class="${d.done ? 'done' : ''} ${d.today ? 'today' : ''}">${d.d}<i></i></div>`)}</div>
    <div class="inline-stats">
      <div><b data-count="${thisWeek.length}">${thisWeek.length}</b><span>Trainings</span></div>
      <div><b data-count="${setsWeek}">${setsWeek}</b><span>Arbeitssätze</span></div>
      <div><b data-count="${game().streak}">${game().streak}</b><span>Wochen im Rhythmus</span></div>
    </div>

    <h2>Pläne <button class="act" id="new-plan">Neuer Plan</button></h2>
    <div class="group">
      ${state.plans.map((p) => html`<div class="li" data-edit="${p.id}">
        <div class="meta"><div class="name">${p.name}</div><div class="sub">${p.items.length} Übungen${lastOf(p) ? ', zuletzt ' + fmtDate(lastOf(p), false) : ''}</div></div>
        <button class="btn small primary" data-start="${p.id}" style="min-height:34px">Start</button></div>`)}
      <div class="li" id="free"><div class="meta"><div class="name">Freies Training</div><div class="sub">Ohne Plan, Übungen spontan wählen</div></div>${raw(CHEV)}</div>
    </div>

    ${W.length ? html`<h2>Verlauf ${W.length > 5 ? html`<button class="act" id="all-hist">Alle</button>` : ''}</h2>
      <div class="group">${W.slice(-5).reverse().map(histRow)}</div>` : ''}`;

  const newPlan = () => newPlanSheet(go);
  $('#new-plan').onclick = newPlan;
  const np2 = $('#new-plan2'); if (np2) np2.onclick = newPlan;
  $('#free').onclick = () => startWorkout(null);
  $$('[data-start]').forEach((b) => b.onclick = (e) => { e.stopPropagation(); startWorkout(b.dataset.start); });
  $$('[data-edit]').forEach((b) => b.onclick = () => go('/plan/' + b.dataset.edit));
  $$('[data-hist]').forEach((b) => b.onclick = () => go('/history/' + b.dataset.hist));
  const ah = $('#all-hist'); if (ah) ah.onclick = () => go('/history');
  bindPlayer(el, go);
  const fo = $('#fr-open'); if (fo) fo.onclick = () => go('/friends');
  $$('.board [data-fr]').forEach((r) => r.onclick = () => go('/friends'));
}

// Zahlt der nächste Plan auf eine offene Quest ein?
function questHint(plan) {
  if (!mod('game')) return '';
  const q = weekQuests().list.find((x) => x.k === 'sets' && !x.done);
  if (!q || !plan.items.some((it) => getEx(it.exId).p.includes(q.m))) return '';
  return html`<div class="q-hint">${raw(ICO.bolt)}<span>Zählt für deine Quest: ${q.t}</span></div>`;
}

const histRow = (w) => {
  const sets = w.items.reduce((a, it) => a + it.sets.filter((s) => !s.warm).length, 0);
  return html`<div class="li" data-hist="${w.id}">
    <div class="meta"><div class="name">${w.name}</div><div class="sub">${fmtDate(w.start)}, ${fmtMin(w.end - w.start)}, ${sets} Sätze</div></div>${raw(CHEV)}</div>`;
};

// ================= Plan bearbeiten =================
export function planEdit(el, id) {
  const p = state.plans.find((x) => x.id === id);
  if (!p) { go('/train'); return; }
  el.innerHTML = html`
    <div class="top"><button class="iconbtn" id="back">${raw(I.back)}</button><div class="grow"></div><button class="iconbtn" id="pmenu">${raw(I.dots)}</button></div>
    <input class="inp title" id="pname" value="${p.name}" style="background:transparent;padding:4px 0;font-size:30px;border-radius:0">
    <p class="page-sub">${p.items.length} Übungen. Gewichte kommen automatisch aus deinem letzten Training, egal in welchem Plan.</p>
    <div class="group">${p.items.map((it, i) => {
      const e = getEx(it.exId), cfg = exCfg(it.exId), li = lastInfo(it.exId);
      return html`<div class="li has-thumb" data-i="${i}" style="align-items:flex-start;flex-wrap:wrap">
        ${raw(thumb(e))}
        <div class="meta"><div class="name">${e.n}</div>
          <div class="sub">${cfg.rmin === cfg.rmax ? cfg.rmin : cfg.rmin + '–' + cfg.rmax} Wdh.${it.note ? ', ' + it.note : ''}</div>
          <div class="sub" style="color:var(--platinum)">${li ? `Zuletzt ${fmtW(li.w)} kg × ${li.r}` : 'Noch kein Gewicht'}</div>
          <div class="row gap-s mt" style="margin-top:10px">
            <button class="step" data-sm="${i}" aria-label="Satz weniger">−</button>
            <span class="d" style="min-width:74px;text-align:center;font-weight:650">${it.sets} Sätze</span>
            <button class="step" data-sp="${i}" aria-label="Satz mehr">+</button>
            <span class="grow"></span>
            <button class="iconbtn plain" data-up="${i}" ${i === 0 ? 'disabled style="opacity:.25"' : ''}>${raw(I.up)}</button>
            <button class="iconbtn plain" data-down="${i}" ${i === p.items.length - 1 ? 'disabled style="opacity:.25"' : ''}>${raw(I.dn)}</button>
            <button class="iconbtn plain" data-menu="${i}">${raw(I.dots)}</button>
          </div></div></div>`;
    })}</div>
    ${p.items.length ? '' : html`<div class="empty small">Noch keine Übungen im Plan.</div>`}
    <button class="btn block" id="add">${raw(I.plus)} Übungen hinzufügen</button>
    <button class="btn primary block mt" id="start" ${p.items.length ? '' : 'disabled'}>${raw(I.play)} Training starten</button>`;
  const rer = () => { const y = window.scrollY; planEdit(el, id); window.scrollTo(0, y); };
  $('#back').onclick = () => go('/train');
  $('#pname').onchange = (e) => { p.name = e.target.value.trim() || 'Plan'; save(); };
  $('#add').onclick = () => pickExercises((ids) => { ids.forEach((exId) => p.items.push({ id: uid('i'), exId, sets: 3 })); save(); rer(); });
  $('#start').onclick = () => startWorkout(p.id);
  $$('[data-up]').forEach((b) => b.onclick = () => { const i = +b.dataset.up; [p.items[i - 1], p.items[i]] = [p.items[i], p.items[i - 1]]; save(); rer(); });
  $$('[data-down]').forEach((b) => b.onclick = () => { const i = +b.dataset.down; [p.items[i + 1], p.items[i]] = [p.items[i], p.items[i + 1]]; save(); rer(); });
  $$('[data-sm]').forEach((b) => b.onclick = () => { const it = p.items[+b.dataset.sm]; it.sets = Math.max(1, it.sets - 1); save(); rer(); });
  $$('[data-sp]').forEach((b) => b.onclick = () => { const it = p.items[+b.dataset.sp]; it.sets = Math.min(12, it.sets + 1); save(); rer(); });
  $$('[data-menu]').forEach((b) => b.onclick = () => {
    const i = +b.dataset.menu, it = p.items[i];
    const s = sheet(html`<div class="pad"><h3>${getEx(it.exId).n}</h3>
      <div class="field mt"><label>Notiz</label><input class="inp" id="nt" value="${it.note || ''}" placeholder="z. B. explosiv, Sitz auf Stufe 4"></div>
      <div class="menu"><button class="btn" id="m-cfg">Wiederholungen und Steigerung</button><button class="btn" id="m-info">Ausführung ansehen</button>
      <button class="btn" id="m-del" style="color:var(--red)">Aus dem Plan entfernen</button></div>
      <button class="btn primary block mt" id="nok">Fertig</button></div>`);
    $('#nok', s).onclick = () => { it.note = $('#nt', s).value.trim(); save(); s.close(); rer(); };
    $('#m-cfg', s).onclick = () => { s.close(); editCfg(it.exId, rer); };
    $('#m-info', s).onclick = () => { s.close(); go('/ex/' + encodeURIComponent(it.exId)); };
    $('#m-del', s).onclick = () => { p.items.splice(i, 1); save(); s.close(); rer(); };
  });
  $('#pmenu').onclick = () => {
    const s = sheet(html`<div class="pad"><h3>${p.name}</h3><div class="menu">
      <button class="btn" id="dup">Plan duplizieren</button>
      <button class="btn" id="del" style="color:var(--red)">Plan löschen</button></div></div>`);
    $('#dup', s).onclick = () => { const c = JSON.parse(JSON.stringify(p)); c.id = uid('p'); c.name += ' Kopie'; c.items.forEach((x) => x.id = uid('i')); state.plans.push(c); save(); s.close(); go('/plan/' + c.id); };
    $('#del', s).onclick = async () => { s.close(); if (await confirmSheet('Plan löschen?', 'Deine bisherigen Trainings bleiben erhalten.', 'Löschen', true)) { state.plans = state.plans.filter((x) => x.id !== p.id); save(); go('/train'); } };
  };
}

// ================= Training starten =================
// Werte kommen aus dem letzten Training dieser Übung – planübergreifend
function buildItem(exId, nSets = 3, note = '', tmpl = null) {
  const last = sessionsFor(exId)[0];
  const prev = last ? last.sets : (tmpl || []);
  const sug = suggestion(exId, tmpl);
  const n = Math.max(nSets, 1), hasWarm = n >= 2; // Regel: der erste Satz ist immer der Aufwärmsatz
  let work = prev.filter((x) => !x.warm);
  let pWarm = prev.find((x) => x.warm) || null;
  // Altes Training ohne W-Markierung, aber mit genauso vielen Sätzen: der erste war das Aufwärmen
  if (!pWarm && hasWarm && prev.length >= n) { pWarm = prev[0]; work = prev.slice(1); }
  const inc = exCfg(exId).inc || 2.5;
  const lastTop = work.length ? Math.max(...work.map((x) => x.w || 0)) : null; // nie der Vorschlag: Aufwärmen bleibt, wie es war
  const sets = Array.from({ length: n }, (_, i) => {
    if (hasWarm && i === 0) {
      const w = pWarm ? pWarm.w : lastTop ? Math.max(inc, Math.round((lastTop * 0.6) / inc) * inc) : lastTop;
      const r = pWarm ? pWarm.r : lastTop != null ? 8 : null;
      return { r, w: w ?? null, done: false, warm: true, auto: true, prev: pWarm ? { r: pWarm.r, w: pWarm.w } : null };
    }
    const k = hasWarm ? i - 1 : i;
    const pv = work[k] || work.at(-1) || null;
    const tg = sug ? (sug.rs && sug.rs[Math.min(k, sug.rs.length - 1)]) ?? sug.r : null;
    // Felder bleiben, wie du es letztes Mal gemacht hast. Ziel und Vorschlag sind nur Hinweise
    const w = pv ? pv.w : sug ? sug.w : null;
    const r = pv ? pv.r : tg;
    return { r: r ?? null, w: w ?? null, tg: tg ?? null, done: false, warm: false, auto: true, prev: pv ? { r: pv.r, w: pv.w } : null };
  });
  return { id: uid('i'), exId, note, sets, tmpl, sug };
}

export async function startWorkout(planId, fromItems = null) {
  if (state.active) {
    const ok = await confirmSheet('Es läuft schon ein Training', 'Willst du es verwerfen und neu starten?', 'Neu starten', true);
    if (!ok) { go('/workout'); return; }
  }
  const plan = planId ? state.plans.find((p) => p.id === planId) : null;
  const items = fromItems || (plan ? plan.items.map((it) => buildItem(it.exId, it.sets, it.note, it.tmpl)) : []);
  state.active = { id: uid('w'), planId, name: plan ? plan.name : 'Freies Training', start: Date.now(), bw: currentBW(), items, rest: null };
  save();
  go('/workout');
}

// ================= Live-Training =================
let tickTimer;
let kp = null; // { i, j, f, buf, fresh }

export function workout(el) {
  const a = state.active;
  if (!a) { go('/train'); return; }
  const y = window.scrollY;
  el.innerHTML = html`
    <div class="wk-top">
      <button class="iconbtn" id="min" aria-label="Minimieren">${raw(I.down)}</button>
      <div class="name">${a.name}</div>
      <button class="btn primary small" id="finish">Beenden</button>
    </div>
    <div class="wk-clock" id="wtimer">${fmtDur(Date.now() - a.start)}</div>
    <div class="wk-prog"><div id="wprog"></div></div>
    <div class="wk-prog-l" id="wprog-l"></div>
    ${a.bw ? '' : html`<div class="tip hold" style="margin:0 0 14px">Trag unter Profil dein Körpergewicht ein, dann funktioniert die Kraft-Balance.</div>`}
    <div id="exlist">${a.items.map((it, i) => exBlock(it, i))}</div>
    ${a.items.length ? '' : html`<div class="empty">Füg deine erste Übung hinzu.</div>`}
    <button class="btn block" id="addex">${raw(I.plus)} Übung hinzufügen</button>
    <button class="btn ghost block mt" id="discard">Training verwerfen</button>`;
  window.scrollTo(0, y);
  updateProgress();
  bindWorkout(el);
  clearInterval(tickTimer);
  tickTimer = setInterval(() => {
    if (location.hash !== '#/workout' || !state.active) { clearInterval(tickTimer); return; }
    const t = $('#wtimer'); if (t) t.textContent = fmtDur(Date.now() - state.active.start);
    renderRest();
  }, 1000);
  renderRest();
}

// Mehr als letztes Mal mit demselben Gewicht? Dann zeigt ein kleines +1 / +2, worum es heute geht
function pushBadge(s) {
  if (s.warm || s.done || s.tg == null || s.r == null || s.r >= s.tg) return '';
  return html`<i class="push-b" aria-label="Ziel heute ${s.tg} Wiederholungen">Ziel ${s.tg}</i>`;
}
function exBlock(it, i) {
  const e = getEx(it.exId), cfg = exCfg(it.exId), li = lastInfo(it.exId);
  const sug = it.sug;
  const allDone = it.sets.length && it.sets.every((s) => s.done);
  const other = !li || !li.wname || li.wname === state.active.name ? '' : li.wname === 'Startwerte' ? ' (dein Startwert)' : ` in ${li.wname}`;
  const tipIcon = sug && (sug.kind === 'up' || sug.push ? I.up : sug.kind === 'down' ? I.dn : I.eq);
  let no = 0;
  // Ghost: der nächste offene Satz tritt gegen denselben Satz vom letzten Mal an
  const gj = it.sets.findIndex((x) => !x.done && !x.warm && x.prev && x.prev.r);
  const gp = gj >= 0 ? it.sets[gj].prev : null;
  const ghostTxt = gp ? (!gp.w ? `${gp.r} Wdh.` : `${fmtW(gp.w)} kg × ${gp.r}`) : '';
  const cur = curPos();
  return html`<section class="exb ${allDone ? 'done' : ''} ${cur && cur.i === i ? 'has-cur' : ''}" data-i="${i}">
    <div class="exb-h">${raw(thumb(e, { anim: true }))}
      <div class="meta" data-info="${i}"><div class="name">${e.n}</div>
        <div class="sub">${cfg.rmin === cfg.rmax ? cfg.rmin : cfg.rmin + '–' + cfg.rmax} Wdh.${perHand(e) ? ', kg pro Hantel' : ''}${it.note ? ', ' + it.note : ''}</div>
        ${li ? html`<div class="sub">Zuletzt ${fmtW(li.w)} kg × ${li.r}${other}</div>` : ''}</div>
      <button class="iconbtn plain" data-menu="${i}" aria-label="Optionen">${raw(I.dots)}</button></div>
    ${sug ? html`<div class="tip ${sug.kind}">${raw(tipIcon)}<div class="tip-b"><span>${sug.text}</span>${sug.step ? html`<div class="steps" role="group" aria-label="Steigerung wählen">${STEPS.map((v) => html`<button class="${sug.inc === v ? 'on' : ''}" data-step="${v}" data-si="${i}">+${String(v).replace('.', ',')} kg</button>`)}</div>` : ''}${(sug.kind === 'down' || (sug.kind === 'up' && sug.inc != null)) && it.sets.some((x) => !x.warm && !x.done && x.w !== sug.w) ? html`<button class="tip-apply" data-apply="${i}">${String(sug.w).replace('.', ',')} kg übernehmen</button>` : ''}</div></div>` : ''}
    <div class="sets">${it.sets.map((s, j) => {
      if (!s.warm) no++;
      const isCur = cur && cur.i === i && cur.j === j;
      return html`<div class="srow ${s.done ? 'done' : ''} ${isCur ? 'cur' : ''}" data-s="${j}">
        <button class="no ${s.warm ? 'w' : ''} ${s.done && s.gw ? 'gw' : ''}" data-warm="${j}" aria-label="${isCur ? 'Aktueller Satz' : 'Diesen Satz als aktuell markieren'}. Gedrückt halten: Aufwärmsatz umschalten" aria-pressed="${isCur ? 'true' : 'false'}">${s.warm ? 'W' : no}</button>
        <button class="val ${s.w == null ? 'empty' : ''}" data-f="w" data-j="${j}"><b>${fmtW(s.w)}</b><small>kg</small></button>
        <span class="x">×</span>
        <button class="val ${s.r == null ? 'empty' : ''}" data-f="r" data-j="${j}"><b>${s.r ?? '–'}</b><small>Wdh.</small>${pushBadge(s)}</button>
        <button class="ok" data-ok="${j}" aria-label="Satz abhaken">${raw(I.check)}</button></div>${j === gj ? html`<div class="ghost-line">${raw(ICO.ghost)}<span>Dein Ghost: <b>${ghostTxt}</b></span></div>` : ''}`;
    })}</div>
    <div class="exb-actions"><button class="btn" data-add="${i}">${raw(I.plus)} Satz</button>${it.sets.length > 1 ? html`<button class="btn" data-rm="${i}">Satz entfernen</button>` : ''}</div>
  </section>`;
}

function updateProgress() {
  const a = state.active; if (!a) return;
  const tot = a.items.reduce((n, it) => n + it.sets.length, 0);
  const done = a.items.reduce((n, it) => n + it.sets.filter((s) => s.done).length, 0);
  const p = $('#wprog'), l = $('#wprog-l');
  if (p) p.style.width = (tot ? (done / tot) * 100 : 0) + '%';
  if (l) l.textContent = tot ? `${done} von ${tot} Sätzen` : 'Noch keine Sätze';
}

function cardEl(i) { return $(`#exlist .exb[data-i="${i}"]`); }
function rerCard(i, flash = -1) {
  const old = cardEl(i); if (!old) return;
  const tmp = document.createElement('div');
  tmp.innerHTML = String(exBlock(state.active.items[i], i));
  const nu = tmp.firstElementChild;
  old.replaceWith(nu);
  if (flash >= 0) {
    const r = nu.querySelector(`.srow[data-s="${flash}"]`);
    if (r) { r.classList.add('pop'); springPop(r.querySelector('.ok')); }
    if (nu.classList.contains('done')) bump(nu);
  }
  if (kp && kp.i === i) markActive();
}

function bindWorkout(el) {
  const a = state.active;
  $('#min').onclick = () => go('/train');
  $('#finish').onclick = () => { closeKeypad(); finishScreen(); };
  $('#addex').onclick = () => pickExercises((ids) => { ids.forEach((id) => a.items.push(buildItem(id, 3))); save(); workout(el); });
  $('#discard').onclick = async () => {
    if (await confirmSheet('Training verwerfen?', 'Alle Sätze dieses Trainings gehen verloren.', 'Verwerfen', true)) { closeKeypad(); cancelRest(); state.active = null; save(); go('/train'); }
  };
  // Gedrückt halten auf der Satznummer: Aufwärmsatz an/aus. Kurz tippen: dieser Satz ist jetzt dran
  let lpT = null;
  const lpStop = () => { clearTimeout(lpT); lpT = null; };
  $('#exlist').addEventListener('pointerdown', (ev) => {
    const b = ev.target.closest('.srow .no'); if (!b) return;
    lpDone = false; lpStop();
    lpT = setTimeout(() => {
      const card = b.closest('.exb'), i = +card.dataset.i, j = +b.dataset.warm, s = a.items[i].sets[j];
      lpDone = true; s.warm = !s.warm; save(); rerCard(i);
      toast(s.warm ? 'Aufwärmsatz' : 'Arbeitssatz');
      try { navigator.vibrate && navigator.vibrate(10); } catch { /* egal */ }
    }, 500);
  });
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) $('#exlist').addEventListener(t, lpStop);
  $('#exlist').addEventListener('click', (ev) => {
    const card = ev.target.closest('.exb'); if (!card) return;
    const i = +card.dataset.i, it = a.items[i];
    const t = ev.target.closest('button,[data-info]'); if (!t) return;
    const d = t.dataset;
    if (d.step != null) return pickStep(i, +d.step);
    if (d.apply != null) return applySug(i);
    if (d.f) { setCur(i, +d.j); return openKeypad(i, +d.j, d.f); }
    if (d.ok != null) return toggleSet(i, +d.ok);
    if (d.warm != null) {
      if (lpDone) { lpDone = false; return; } // war langes Drücken: Aufwärmsatz wurde schon umgeschaltet
      return setCur(i, +d.warm);
    }
    if (d.add != null) {
      const last = it.sets.at(-1);
      it.sets.push({ r: last ? last.r : null, w: last ? last.w : null, done: false, warm: false, auto: true, prev: last ? last.prev : null });
      save(); rerCard(i); updateProgress(); return;
    }
    if (d.rm != null) { if (it.sets.length > 1) { it.sets.pop(); save(); rerCard(i); updateProgress(); } return; }
    if (d.menu != null) return exMenu(el, i);
    if (d.info != null) return go('/ex/' + encodeURIComponent(it.exId));
  });
}

function toggleSet(i, j, fromKeypad = false) {
  const it = state.active.items[i], s = it.sets[j];
  if (s.done) { s.done = false; s.gw = false; save(); rerCard(i); updateProgress(); return; }
  if (!s.r) { toast('Wiederholungen eintragen'); openKeypad(i, j, 'r'); return; }
  if (s.w == null) s.w = 0;
  s.done = true;
  state.active.lastI = i; // aktuelle Übung merken: dort geht's nach der Pause weiter
  state.active.cur = null; // weiter zum nächsten offenen Satz
  const e = getEx(it.exId), bw = state.active.bw;
  s.gw = !s.warm && beatsGhost(e, s, s.prev, bw);
  // Live-Rekord: geschätztes Maximum über allem, was es je gab (einmal pro Übung)
  let pr = false;
  if (!s.warm) {
    const cur = e1rm(setLoad(e, s.w, bw), s.r);
    const allBest = sessionsFor(it.exId).reduce((m, x) => Math.max(m, bestE1rm(x, e)), 0);
    if (allBest && cur > allBest + 0.01 && cur > (it.prBest || 0)) { pr = !it.prBest; it.prBest = cur; }
  }
  save();
  rerCard(i, j);
  { const nc = curPos(); if (nc && nc.i !== i) rerCard(nc.i); } // nächste Übung zeigt den aktuellen Satz
  updateProgress();
  const row = cardEl(i) && cardEl(i).querySelector(`.srow[data-s="${j}"]`);
  if (pr) { floatXP(row, mod('game') ? `Rekord! +${XP.pr} XP` : 'Neuer Rekord!'); try { navigator.vibrate && navigator.vibrate([20, 40, 30]); } catch { /* egal */ } }
  else if (s.gw) floatXP(row, mod('game') ? `+${XP.ghost} XP Ghost geschlagen` : 'Ghost geschlagen');
  else if (!s.warm && s.tg != null && s.r != null) floatXP(row, s.r >= s.tg ? 'Ziel geschafft' : `Ziel war ${s.tg}. Nächstes Mal!`);
  const cfg = exCfg(it.exId);
  const restSec = cfg.rest; // gleiche Pause nach jedem Satz
  const remaining = state.active.items.some((x) => x.sets.some((y) => !y.done));
  state.active.rest = remaining ? { end: Date.now() + restSec * 1000, total: restSec, beeped: false, ask: s.warm || s.r >= cfg.rmax + 2 ? null : { i, j } } : null;
  save();
  const sl = $('#rest-slot'); if (sl) sl.innerHTML = ''; // neue Pause: Leiste frisch aufbauen
  if (state.active.rest) scheduleRest(state.active.rest.end, restText()); else cancelRest();
  renderRest();
  if (!s.warm && s.w > 0 && s.r >= cfg.rmax + 2) setTimeout(() => moreWeight(i, j, `${s.r} statt ${cfg.rmax} Wdh.`), 700);
  if (!remaining) toast('Alle Sätze geschafft. Stark!');
  if (fromKeypad) {
    const nj = it.sets.findIndex((x, k) => k > j && !x.done);
    if (nj >= 0) openKeypad(i, nj, 'w');
    else closeKeypad();
  }
}

// ---------- Ziffernfeld ----------
function openKeypad(i, j, f) {
  const s = state.active.items[i].sets[j];
  const v = s[f];
  kp = { i, j, f, buf: v == null ? '' : fmtW(v), fresh: true };
  const box = $('#kp');
  const ex = getEx(state.active.items[i].exId);
  const inc = exCfg(ex.id).inc || 2.5;
  box.innerHTML = `<div class="kp-head"><span id="kp-l"></span><span id="kp-rest" class="d"></span><button data-k="close">Fertig</button></div>
    <div class="kp-grid">
      <button data-k="1">1</button><button data-k="2">2</button><button data-k="3">3</button><button class="fn" data-k="minus" id="kp-minus"></button>
      <button data-k="4">4</button><button data-k="5">5</button><button data-k="6">6</button><button class="fn" data-k="plus" id="kp-plus"></button>
      <button data-k="7">7</button><button data-k="8">8</button><button data-k="9">9</button><button class="fn" data-k="next">Weiter</button>
      <button data-k="comma" id="kp-comma">,</button><button data-k="0">0</button><button data-k="del" aria-label="Löschen">⌫</button><button class="go" data-k="done">Satz ✓</button>
    </div>`;
  box.dataset.inc = inc;
  box.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) key(b.dataset.k); };
  box.classList.add('open');
  document.body.classList.add('kp-open');
  labelKeypad();
  markActive();
  // Zeile sichtbar halten
  requestAnimationFrame(() => {
    const row = $(`#exlist .exb[data-i="${i}"] .srow[data-s="${j}"]`);
    if (!row) return;
    const r = row.getBoundingClientRect(), limit = window.innerHeight - 360;
    if (r.bottom > limit) window.scrollBy({ top: r.bottom - limit + 20, behavior: 'smooth' });
    else if (r.top < 120) window.scrollBy({ top: r.top - 140, behavior: 'smooth' });
  });
}
function labelKeypad() {
  if (!kp) return;
  const it = state.active.items[kp.i];
  const inc = +$('#kp').dataset.inc;
  $('#kp-l').textContent = `${kp.f === 'w' ? 'Gewicht' : 'Wiederholungen'}, Satz ${kp.j + 1}`;
  $('#kp-minus').textContent = kp.f === 'w' ? `−${fmtW(inc)}` : '−1';
  $('#kp-plus').textContent = kp.f === 'w' ? `+${fmtW(inc)}` : '+1';
  $('#kp-comma').style.visibility = kp.f === 'w' ? '' : 'hidden';
  void it;
}
function markActive() {
  $$('#exlist .val.active').forEach((x) => x.classList.remove('active'));
  if (!kp) return;
  const b = $(`#exlist .exb[data-i="${kp.i}"] .val[data-f="${kp.f}"][data-j="${kp.j}"]`);
  b && b.classList.add('active');
}
export function closeKeypad() {
  kp = null;
  const box = $('#kp');
  if (box) box.classList.remove('open');
  document.body.classList.remove('kp-open');
  $$('#exlist .val.active').forEach((x) => x.classList.remove('active'));
}
function key(k) {
  if (!kp || !state.active) return;
  const it = state.active.items[kp.i], s = it.sets[kp.j];
  const inc = +$('#kp').dataset.inc;
  if (k === 'close') { closeKeypad(); return; }
  if (k === 'next') {
    if (kp.f === 'w') openKeypad(kp.i, kp.j, 'r');
    else if (kp.j + 1 < it.sets.length) openKeypad(kp.i, kp.j + 1, 'w');
    else closeKeypad();
    return;
  }
  if (k === 'done') { const { i, j } = kp; toggleSet(i, j, true); return; }
  let buf = kp.fresh ? '' : kp.buf;
  if (/^\d$/.test(k)) { if (buf.replace(',', '').length < 5) buf = (buf === '0' ? '' : buf) + k; }
  else if (k === 'comma') { if (kp.f === 'w' && !buf.includes(',')) buf = (buf || '0') + ','; }
  else if (k === 'del') { buf = (kp.fresh ? kp.buf : buf).slice(0, -1); }
  else if (k === 'minus' || k === 'plus') {
    const cur = num(kp.buf) ?? 0;
    const step = kp.f === 'w' ? inc : 1;
    buf = fmtW(Math.max(0, Math.round((cur + (k === 'plus' ? step : -step)) * 100) / 100));
  }
  kp.buf = buf; kp.fresh = false;
  s[kp.f] = buf === '' ? null : num(buf);
  s.auto = false;
  if (s.done && s[kp.f] == null) s.done = false;
  save();
  const b = $(`#exlist .exb[data-i="${kp.i}"] .val[data-f="${kp.f}"][data-j="${kp.j}"]`);
  if (b) { b.querySelector('b').textContent = buf === '' ? '–' : buf; b.classList.toggle('empty', buf === ''); }
}

// ---------- Steigerung wählen ----------
const STEPS = [0.5, 1, 2.5, 5];
function pickStep(i, v) {
  const it = state.active.items[i];
  state.exSettings[it.exId] = { ...(state.exSettings[it.exId] || {}), inc: v, incSet: true };
  it.sug = suggestion(it.exId, it.tmpl);
  if (it.sug) for (const s of it.sets) if (!s.warm && !s.done && s.auto) { s.w = it.sug.w; s.tg = it.sug.r; }
  save(); rerCard(i);
  toast(`Gemerkt: +${String(v).replace('.', ',')} kg bei ${getEx(it.exId).n}`);
}

// ---------- Da geht mehr: Vorschlag mit Hantel-Animation ----------
function moreWeight(i, j, why) {
  const a = state.active; if (!a) return;
  const it = a.items[i]; if (!it) return;
  const cfg = exCfg(it.exId), s = it.sets[j];
  const open = it.sets.filter((x) => !x.done && !x.warm);
  const nw = Math.round(((s.w || 0) + cfg.inc) * 100) / 100;
  document.querySelector('.more-pop')?.remove();
  const el = document.createElement('div');
  el.className = 'more-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Da geht mehr');
  el.innerHTML = String(html`<div class="mp-card">
    <svg class="mp-bar" viewBox="0 0 220 70" aria-hidden="true"><rect x="6" y="32" width="208" height="6" rx="3" class="b"/>
      <rect x="52" y="10" width="13" height="50" rx="3" class="p"/><rect x="155" y="10" width="13" height="50" rx="3" class="p"/>
      <rect x="38" y="14" width="11" height="42" rx="3" class="n l"/><rect x="171" y="14" width="11" height="42" rx="3" class="n r"/></svg>
    <h2>Da geht mehr</h2><p>${why}. ${open.length ? html`Willst du die nächsten Sätze mit <b>${String(nw).replace('.', ',')} kg</b> machen?` : 'Beim nächsten Training geht das Gewicht hoch, ist gemerkt.'}</p>
    <div class="mp-b">${open.length ? html`<button class="btn" id="mp-no">Lieber nicht</button><button class="btn primary" id="mp-yes">Ja, +${String(cfg.inc).replace('.', ',')} kg</button>` : html`<button class="btn primary block" id="mp-no">Stark</button>`}</div></div>`);
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  try { navigator.vibrate && navigator.vibrate([15, 30, 15]); } catch { /* egal */ }
  const close = () => { el.classList.remove('in'); setTimeout(() => el.remove(), 300); };
  el.querySelector('#mp-no').onclick = close;
  const yes = el.querySelector('#mp-yes');
  if (yes) yes.onclick = () => {
    for (const x of open) { x.w = nw; x.auto = false; }
    save(); rerCard(i); close();
    toast(`Nächste Sätze: ${String(nw).replace('.', ',')} kg`);
  };
  setTimeout(() => { if (el.isConnected && !yes) close(); }, 6000);
}

// ---------- Aktueller Satz ----------
let lpDone = false;
// Der Satz, an dem du gerade bist: angetippt, sonst der nächste offene ab der aktuellen Übung
function curPos() {
  const a = state.active; if (!a) return null;
  const c = a.cur;
  if (c && a.items[c.i] && a.items[c.i].sets[c.j] && !a.items[c.i].sets[c.j].done) return c;
  const n = a.items.length, from = Math.min(Math.max(a.lastI ?? 0, 0), Math.max(n - 1, 0));
  for (let k = 0; k < n; k++) {
    const i = (from + k) % n, j = a.items[i].sets.findIndex((s) => !s.done);
    if (j >= 0) return { i, j };
  }
  return null;
}
function setCur(i, j) {
  const a = state.active, old = curPos();
  if (a.items[i].sets[j].done) return;
  a.cur = { i, j }; a.lastI = i; save();
  if (old && old.i !== i) rerCard(old.i);
  rerCard(i);
}

// Vorschlag fürs Gewicht übernehmen: nur auf Knopfdruck, nie von allein
function applySug(i) {
  const it = state.active.items[i], sug = it.sug; if (!sug) return;
  for (const s of it.sets) if (!s.warm && !s.done) { s.w = sug.w; s.tg = sug.r; }
  save(); rerCard(i);
  toast(`Übernommen: ${String(sug.w).replace('.', ',')} kg`);
}

// ---------- Pause vorbei: Pop-up, egal wo du in der App bist ----------
function nextSetInfo() {
  // Der aktuelle Satz (angetippt oder der nächste offene ab der Übung, bei der du gerade bist)
  const c = curPos(); if (!c) return null;
  const items = state.active.items;
  {
    const idx = c.i, it = items[idx], j = c.j;
    const s = it.sets[j], no = it.sets.slice(0, j + 1).filter((x) => !x.warm).length;
    const what = s.warm ? 'Aufwärmsatz' : `Satz ${no}`;
    const load = s.w ? `${String(s.w).replace('.', ',')} kg × ${s.r ?? '–'}` : `${s.r ?? '–'} Wdh.`;
    const p = s.prev, more = !s.warm && p && p.r != null && s.tg != null && (s.w || 0) === (p.w || 0) && s.tg > p.r ? s.tg - p.r : 0;
    const push = more ? `Letztes Mal ${p.r}. Hol dir ${more === 1 ? 'die eine' : 'die ' + more} mehr.` : '';
    return { name: getEx(it.exId).n, what, load, idx, j, push };
  }
  return null;
}
function restText() {
  const nx = nextSetInfo();
  return nx ? `${nx.name}, ${nx.what}: ${nx.load}${nx.push ? '. ' + nx.push : ''}` : 'Weiter geht\'s mit dem nächsten Satz.';
}
function restDone() {
  const r = state.active && state.active.rest;
  if (!r || Date.now() < r.end || r.popped) return;
  if (Date.now() - r.end > 15 * 60000) { r.popped = true; save(); return; } // viel zu alt
  r.popped = true; r.beeped = true; save(); // bewusst ohne Ton
  if (!document.hidden) cancelRest(); // App ist offen: keine zweite Mitteilung über ntfy
  const nx = nextSetInfo();
  document.querySelector('.rest-pop')?.remove();
  const el = document.createElement('div');
  el.className = 'rest-pop'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-label', 'Pause vorbei');
  el.innerHTML = String(html`<div class="rp-card"><div class="rp-ic">${raw(I.check)}</div><h2>Pause vorbei</h2>
    ${nx ? html`<p class="rp-n">${nx.name}</p><p class="rp-s">${nx.what}: <b>${nx.load}</b></p>${nx.push ? html`<p class="rp-push">${nx.push}</p>` : ''}` : ''}
    <button class="btn primary block" id="rp-go">Los geht's</button></div>`);
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  const close = () => {
    el.classList.remove('in'); setTimeout(() => el.remove(), 250);
    if (location.hash !== '#/workout') go('/workout');
    // zur aktuellen Übung springen
    if (nx) setTimeout(() => { const row = document.querySelector(`#exlist .exb[data-i="${nx.idx}"] .srow[data-s="${nx.j}"]`); if (row) row.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 350);
  };
  el.querySelector('#rp-go').onclick = close;
  el.onclick = (ev) => { if (ev.target === el) close(); };
}
export function watchRest() {
  setInterval(restDone, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) restDone(); });
}

// ---------- Pause ----------
function renderRest() {
  const slot = $('#rest-slot');
  const r = state.active && state.active.rest;
  if (!slot) return;
  const kr = $('#kp-rest');
  if (!r || location.hash !== '#/workout') { slot.innerHTML = ''; if (kr) kr.textContent = ''; return; }
  const left = Math.ceil((r.end - Date.now()) / 1000);
  if (left <= 0) restDone();
  if (left < -20 && r.popped) { state.active.rest = null; save(); slot.innerHTML = ''; return; }
  const C = 2 * Math.PI * 19;
  if (!slot.firstElementChild) {
    slot.innerHTML = `<div class="rest"><svg class="ring" viewBox="0 0 46 46"><circle class="bg" cx="23" cy="23" r="19"/><circle class="fg" id="r-fg" cx="23" cy="23" r="19" stroke-dasharray="${C}"/></svg>
      <div class="t" id="rt"></div><button class="btn small" id="r-m">−15</button><button class="btn small" id="r-p">+15</button><button class="btn small primary" id="r-x">Weiter</button></div>`;
    $('#r-m').onclick = () => { r.end -= 15000; save(); scheduleRest(r.end, restText()); renderRest(); };
    $('#r-p').onclick = () => { r.end += 15000; r.total += 15; r.beeped = false; r.popped = false; save(); scheduleRest(r.end, restText()); renderRest(); };
    $('#r-x').onclick = () => { cancelRest(); state.active.rest = null; save(); renderRest(); };
    if (r.ask) {
      const q = document.createElement('div');
      q.className = 'rir'; q.id = 'rir';
      q.innerHTML = `<span>Wie viele wären noch gegangen?</span><div>${[0, 1, 2, 3].map((v) => `<button data-rir="${v}">${v === 3 ? '3+' : v}</button>`).join('')}</div>`;
      slot.appendChild(q);
      q.onclick = (ev) => {
        const b = ev.target.closest('[data-rir]'); if (!b || !r.ask) return;
        const v = +b.dataset.rir, { i, j } = r.ask, set = state.active.items[i] && state.active.items[i].sets[j];
        r.ask = null; if (set) set.rir = v; save();
        q.innerHTML = '<span>Gemerkt</span>'; setTimeout(() => q.remove(), 900);
        if (set && v >= 2 && set.w > 0) setTimeout(() => moreWeight(i, j, v === 3 ? '3 oder mehr Wdh. im Tank' : '2 Wdh. im Tank'), 400);
      };
    }
  }
  const box = slot.firstElementChild;
  box.classList.toggle('over', left <= 0);
  $('#rt').innerHTML = left > 0 ? `${fmtDur(left * 1000)}<small>Pause</small>` : `Los<small>Nächster Satz</small>`;
  $('#r-fg').style.strokeDashoffset = C * (1 - Math.max(0, left) / r.total);
  if (kr) kr.textContent = left > 0 ? 'Pause ' + fmtDur(left * 1000) : 'Pause vorbei';
}

function exMenu(el, i) {
  const a = state.active, it = a.items[i], e = getEx(it.exId);
  const s = sheet(html`<div class="pad"><h3>${e.n}</h3><div class="menu">
    <div class="row gap"><button class="btn grow" id="m-up" ${i === 0 ? 'disabled' : ''}>Nach oben</button><button class="btn grow" id="m-down" ${i === a.items.length - 1 ? 'disabled' : ''}>Nach unten</button></div>
    <button class="btn" id="m-swap">Übung tauschen</button>
    <button class="btn" id="m-cfg">Wiederholungen und Steigerung</button>
    <button class="btn" id="m-info">Ausführung und Verlauf</button>
    <button class="btn" id="m-del" style="color:var(--red)">Übung entfernen</button></div></div>`);
  const done = () => { save(); s.close(); workout(el); };
  $('#m-up', s).onclick = () => { [a.items[i - 1], a.items[i]] = [a.items[i], a.items[i - 1]]; done(); };
  $('#m-down', s).onclick = () => { [a.items[i + 1], a.items[i]] = [a.items[i], a.items[i + 1]]; done(); };
  $('#m-swap', s).onclick = () => { s.close(); pickExercises(([id]) => { a.items[i] = buildItem(id, it.sets.length, it.note); save(); workout(el); }, { multi: false, title: 'Übung tauschen' }); };
  $('#m-cfg', s).onclick = () => { s.close(); editCfg(it.exId, () => { it.sug = suggestion(it.exId, it.tmpl); save(); workout(el); }); };
  $('#m-info', s).onclick = () => { s.close(); go('/ex/' + encodeURIComponent(it.exId)); };
  $('#m-del', s).onclick = () => { a.items.splice(i, 1); done(); };
}

// ================= Abschluss =================
function finishScreen() {
  const a = state.active;
  const loose = a.items.reduce((n, it) => n + it.sets.filter((s) => !s.done && !s.auto && s.r).length, 0);
  let keepLoose = true;
  const build = () => {
    const items = a.items.map((it) => ({ exId: it.exId, note: it.note,
      sets: it.sets.filter((s) => s.done || (keepLoose && !s.auto && s.r)).map(({ r, w, warm, rir }) => ({ r, w: w || 0, warm, done: true, ...(rir != null ? { rir } : {}) })) })).filter((it) => it.sets.length);
    return { id: a.id, planId: a.planId, name: a.name, start: a.start, end: Date.now(), bw: a.bw, items };
  };
  const w0 = build();
  if (!w0.items.length && !loose) {
    confirmSheet('Noch kein Satz abgehakt', 'Training ohne Sätze verwerfen?', 'Verwerfen', true).then((ok) => { if (ok) { cancelRest(); state.active = null; save(); go('/train'); } });
    return;
  }
  const stats = (w) => {
    const sets = w.items.reduce((n, it) => n + it.sets.filter((s) => !s.warm).length, 0);
    const vol = w.items.reduce((n, it) => { const ph = perHand(getEx(it.exId)) ? 2 : 1; return n + it.sets.filter((s) => !s.warm).reduce((m, s) => m + s.r * (s.w || 0) * ph, 0); }, 0);
    return { sets, vol };
  };
  const st = stats(w0);
  const prs = prsIn(w0);
  const plan = a.planId && state.plans.find((p) => p.id === a.planId);
  const changed = plan && (plan.items.map((x) => x.exId + ':' + x.sets).join() !== a.items.map((x) => x.exId + ':' + x.sets.length).join());
  const mins = Math.max(1, Math.round((w0.end - w0.start) / 60000));
  // XP-Vorschau: so stünde alles da, wenn das Training gespeichert ist
  const { before, after } = preview(w0);
  const bx = after.byW[w0.id] || { workout: 0, sets: 0, prs: [], ghosts: 0, ghostTot: 0, nSets: 0, xp: 0, musc: {} };
  const gained = Math.max(0, after.xp - before.xp);
  const dk = bx.day;
  const comboNow = ((after.day[dk] || {}).combo || 0) - ((before.day[dk] || {}).combo || 0);
  const f = dayFood(dk);
  const rows = [['Training abgeschlossen', bx.workout]];
  rows.push([`${bx.nSets} Arbeitssätze`, bx.sets]);
  if (bx.prs.length) rows.push([`${bx.prs.length} ${bx.prs.length === 1 ? 'neuer Rekord' : 'neue Rekorde'}`, bx.prs.length * XP.pr, 1]);
  if (bx.ghostTot) rows.push([`${bx.ghosts} von ${bx.ghostTot} Sätzen stärker als dein Ghost`, bx.ghosts * XP.ghost, bx.ghosts ? 1 : 0]);
  if (comboNow > 0) rows.push(['Combo ×1,5: Protein-Ziel heute geschafft', comboNow, 1]);
  const dq = after.parts.xpQuests - before.parts.xpQuests; if (dq > 0) rows.push(['Wochen-Quest geschafft', dq, 1]);
  const dw = after.parts.xpWeeks - before.parts.xpWeeks; if (dw > 0) rows.push([`Wochenziel erreicht (${after.target} Trainings)`, dw, 1]);
  const dr = after.parts.xpRanks - before.parts.xpRanks; if (dr > 0) rows.push(['Rang-Aufstieg', dr, 1]);
  const da = after.parts.xpAch - before.parts.xpAch; if (da > 0) rows.push(['Erfolg freigeschaltet', da, 1]);
  const tease = comboNow <= 0 && dk === todayKeyOf(Date.now()) ? Math.round(bx.xp * XP.comboMul) : 0;
  const pNeed = Math.max(1, Math.ceil(f.pGoal * 0.95 - f.p));
  // Trainierte Muskeln (Haupt- und Nebenmuskeln)
  const mcol = {};
  for (const it of w0.items) { const e = getEx(it.exId); for (const m of e.s || []) mcol[m] ||= 'ok'; for (const m of e.p) mcol[m] = 'strong'; }
  const lvUp = after.L > before.L;
  const s = sheet(html`<div class="finish">
    <div class="title">Stark.</div>
    <div class="sub">${a.name}, ${fmtDate(a.start)}</div>
    ${mod('game') ? html`<div class="fin-xp"><div class="big">+<span data-count="${gained}">${gained}</span><small> XP</small></div>
      <div class="lvl"><b>Lv ${lvUp ? after.L : before.L}</b><div class="xpbar"><i id="fx-bar" style="width:${(lvUp ? 0 : before.frac * 100).toFixed(1)}%"></i></div><b>${lvUp ? 'Level up!' : (after.L + 1)}</b></div></div>
    <div class="xp-rows">${rows.map(([l, v, hot], k) => html`<div class="${hot ? 'hot' : ''}" style="animation-delay:${0.25 + k * 0.12}s"><span>${l}</span><b>+${v}</b></div>`)}
      ${tease && mod('food') ? html`<div class="tease" style="animation-delay:${0.25 + rows.length * 0.12}s"><span>Noch ${pNeed} g Protein heute, dann zählt dieses Training 1,5-fach.</span><b>+${tease} Combo</b></div>` : ''}</div>` : ''}
    <div class="stats" style="text-align:left;margin-bottom:12px">
      <div><b data-count="${mins}">${mins}</b><span>${mins === 1 ? 'Minute' : 'Minuten'}</span></div>
      <div><b data-count="${st.sets}">${st.sets}</b><span>Arbeitssätze</span></div>
      <div><b data-count="${Math.round(st.vol / 100) / 10}" data-dec="1">${fmt(st.vol / 1000, 1)}</b><span>Tonnen bewegt</span></div>
    </div>
    <div class="fin-body vault"><div class="cap">Trainierte Muskeln</div>${raw(bodySVG(mcol))}<div class="onb-legs">${raw(legsSVG(mcol))}</div></div>
    ${prs.length ? html`<h2 style="text-align:left">Neue Rekorde</h2>${prs.map((p) => html`<div class="pr"><div class="medal"></div><div class="grow"><b>${p.name}</b><div class="muted small">Geschätztes Maximum ${fmt(p.e1rm, 1)} kg, vorher ${fmt(p.prev, 1)} kg</div></div></div>`)}` : ''}
    ${loose ? html`<label class="card row gap mt" style="text-align:left"><input type="checkbox" id="keep-loose" checked style="width:22px;height:22px"><span class="small">${loose} ${loose === 1 ? 'Satz ist' : 'Sätze sind'} eingetragen, aber nicht abgehakt. Trotzdem speichern</span></label>` : ''}
    ${changed ? html`<label class="card row gap" style="text-align:left"><input type="checkbox" id="upd-plan" style="width:22px;height:22px"><span class="small">Geänderte Übungen und Satzzahl in den Plan „${plan.name}“ übernehmen</span></label>` : ''}
    <button class="btn primary block mt" id="save-w">Training speichern</button>
    <button class="btn ghost block" data-close>Weiter trainieren</button></div>`, { full: true });
  setTimeout(() => { const b = $('#fx-bar', s); if (b) b.style.width = (after.frac * 100).toFixed(1) + '%'; }, 450);
  setTimeout(() => { $$('[data-count]', s).forEach(countUp); celebrate(prs.length > 0); }, 300);
  const kl = $('#keep-loose', s); if (kl) kl.onchange = () => { keepLoose = kl.checked; };
  $('#save-w', s).onclick = () => {
    const w = build();
    if (!w.items.length) { toast('Kein Satz zum Speichern'); return; }
    if (changed && $('#upd-plan', s).checked) {
      plan.items = a.items.map((it) => {
        const old = plan.items.find((x) => x.exId === it.exId);
        return { id: old ? old.id : uid('i'), exId: it.exId, sets: it.sets.length, note: it.note || (old && old.note) || '', tmpl: null };
      });
    }
    state.workouts.push(w);
    state.workouts.sort((x, y) => x.start - y.start);
    cancelRest();
    state.active = null;
    save(true);
    s.close();
    toast(prs.length ? `Gespeichert, ${prs.length} neue ${prs.length === 1 ? 'Rekord' : 'Rekorde'}` : 'Training gespeichert');
    go('/history/' + w.id);
  };
}

// ================= Verlauf =================
export function historyList(el) {
  el.innerHTML = html`<div class="top"><button class="iconbtn" onclick="history.back()">${raw(I.back)}</button></div>
    <h1>Verlauf</h1><p class="page-sub">${real().length} Trainings</p>
    ${real().length ? html`<div class="group">${real().reverse().map(histRow)}</div>` : html`<div class="empty">Noch keine Trainings.</div>`}`;
  $$('[data-hist]').forEach((b) => b.onclick = () => go('/history/' + b.dataset.hist));
}

export function historyDetail(el, id) {
  const w = state.workouts.find((x) => x.id === id);
  if (!w) { go('/train'); return; }
  const prs = new Set(prsIn(w).map((p) => p.name));
  const sets = w.items.reduce((n, it) => n + it.sets.filter((s) => !s.warm).length, 0);
  const vol = w.items.reduce((n, it) => { const ph = perHand(getEx(it.exId)) ? 2 : 1; return n + it.sets.filter((s) => !s.warm).reduce((m, s) => m + s.r * (s.w || 0) * ph, 0); }, 0);
  const planOk = w.planId && state.plans.some((p) => p.id === w.planId);
  el.innerHTML = html`<div class="top"><button class="iconbtn" id="back">${raw(I.back)}</button><div class="grow"></div><button class="iconbtn" id="hmenu">${raw(I.dots)}</button></div>
    <h1>${w.name}</h1>
    <p class="page-sub">${fmtDate(w.start)}, ${new Date(w.start).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr</p>
    <div class="stats">
      <div><b data-count="${Math.max(1, Math.round((w.end - w.start) / 60000))}">${Math.max(1, Math.round((w.end - w.start) / 60000))}</b><span>${Math.round((w.end - w.start) / 60000) <= 1 ? 'Minute' : 'Minuten'}</span></div>
      <div><b data-count="${sets}">${sets}</b><span>Arbeitssätze</span></div>
      <div><b>${fmt(vol / 1000, 1)}</b><span>Tonnen</span></div>
    </div>
    <div class="group mt">${w.items.map((it) => {
      const e = getEx(it.exId);
      const best = Math.max(0, ...it.sets.filter((s) => !s.warm).map((s) => e1rm(s.w || 0, s.r || 0)));
      return html`<div class="li has-thumb ${prs.has(e.n) ? 'pr-glow' : ''}" data-ex="${it.exId}" style="align-items:flex-start">${raw(thumb(e))}
        <div class="meta"><div class="name">${e.n}${prs.has(e.n) ? ', neuer Rekord' : ''}</div>
          <div class="setchips">${it.sets.map((s) => html`<span class="setchip ${s.warm ? 'w' : ''}">${fmtW(s.w)} × ${s.r}</span>`)}</div>
          ${best ? html`<div class="sub">Geschätztes Maximum ${fmt(best, 1)} kg</div>` : ''}</div></div>`;
    })}</div>
    <button class="btn primary block mt" id="again">${raw(I.play)} Nochmal machen</button>`;
  $('#back').onclick = () => go('/train');
  $$('[data-ex]').forEach((c) => c.onclick = () => go('/ex/' + encodeURIComponent(c.dataset.ex)));
  $('#again').onclick = () => startWorkout(planOk ? w.planId : null, planOk ? null : w.items.map((it) => buildItem(it.exId, it.sets.length, it.note)));
  $('#hmenu').onclick = () => {
    const s = sheet(html`<div class="pad"><h3>Training</h3><div class="menu">
      <button class="btn" id="mkplan">Als neuen Plan speichern</button>
      <button class="btn" id="hdel" style="color:var(--red)">Training löschen</button></div></div>`);
    $('#mkplan', s).onclick = () => {
      const p = { id: uid('p'), name: w.name, items: w.items.map((it) => ({ id: uid('i'), exId: it.exId, sets: it.sets.length, note: it.note || '' })) };
      state.plans.push(p); save(); s.close(); go('/plan/' + p.id);
    };
    $('#hdel', s).onclick = async () => { s.close(); if (await confirmSheet('Training löschen?', '', 'Löschen', true)) { state.workouts = state.workouts.filter((x) => x.id !== id); save(); go('/train'); } };
  };
}
