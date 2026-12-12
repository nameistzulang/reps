// Training: Startseite, Pläne, Live-Workout, Verlauf
import { state, save, currentBW } from './store.js';
import { getEx, exCfg, sessionsFor, perHand, e1rm } from './data.js';
import { suggestion, prsIn } from './strength.js';
import { $, $$, html, raw, toast, sheet, confirmSheet, num, fmt, fmtDate, fmtDur, fmtMin, uid, weekStart, beep, barChart } from './util.js';
import { thumb, pickExercises, editCfg, muscleLine } from './exlib.js';
import { go } from './app.js';

const I = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>',
  dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play: '<svg viewBox="0 0 24 24" style="fill:currentColor;stroke:none"><path d="M8 5.5v13l11-6.5z"/></svg>',
};
const DAY = 864e5;

// ---------- Startseite ----------
export function home(el) {
  const ws = weekStart(Date.now());
  const thisWeek = state.workouts.filter((w) => w.start >= ws);
  const setsWeek = thisWeek.reduce((a, w) => a + w.items.reduce((b, it) => b + it.sets.filter((s) => s.done && !s.warm).length, 0), 0);
  // Wochen-Serie
  let streak = 0;
  for (let k = 0; k < 520; k++) {
    const a = ws - k * 7 * DAY, b = a + 7 * DAY;
    if (state.workouts.some((w) => w.start >= a && w.start < b)) streak++;
    else if (k > 0) break;
  }
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const a = ws - (7 - i) * 7 * DAY;
    const d = new Date(a);
    return { label: `${d.getDate()}.${d.getMonth() + 1}`, v: state.workouts.filter((w) => w.start >= a && w.start < a + 7 * DAY).length };
  });
  el.innerHTML = html`
    <div class="top"><h1>Training</h1></div>
    <div class="stat-row">
      <div class="stat"><b>${thisWeek.length}</b><span>Trainings diese Woche</span></div>
      <div class="stat"><b>${setsWeek}</b><span>Sätze diese Woche</span></div>
      <div class="stat"><b>${streak}</b><span>Wochen am Stück</span></div>
    </div>
    ${state.workouts.length ? html`<div class="card mt">${raw(barChart(weeks, { h: 110 }))}<div class="chart-unit">Trainings pro Woche</div></div>` : ''}

    <div class="row between"><h2>Deine Pläne</h2><button class="btn ghost small" id="new-plan">+ Neuer Plan</button></div>
    ${state.plans.length ? state.plans.map((p) => html`
      <div class="card">
        <div class="card-h"><div class="t">${p.name}</div><button class="iconbtn plain" data-edit="${p.id}">${raw(I.dots)}</button></div>
        <div class="muted small">${p.items.length} Übungen · ${p.items.reduce((a, it) => a + it.sets, 0)} Sätze${lastDone(p.id)}</div>
        <div class="dim small" style="margin-top:4px">${p.items.slice(0, 5).map((it) => getEx(it.exId).n.split(' – ')[0]).join(' · ')}${p.items.length > 5 ? ' …' : ''}</div>
        <button class="btn outline block mt" data-start="${p.id}">${raw(I.play)} Training starten</button>
      </div>`) : html`<div class="empty small">Noch kein Plan. Leg einen an!</div>`}
    <button class="btn ghost block" id="free">Freies Training starten</button>

    <div class="row between"><h2>Letzte Trainings</h2>${state.workouts.length > 5 ? html`<a href="#/history" class="small">Alle</a>` : ''}</div>
    ${state.workouts.length ? state.workouts.slice(-5).reverse().map(histRow) : html`<div class="empty small">Hier erscheinen deine Trainings.</div>`}`;

  $('#new-plan').onclick = () => { const p = { id: uid('p'), name: 'Neuer Plan', items: [] }; state.plans.push(p); save(); go('/plan/' + p.id); };
  $('#free').onclick = () => startWorkout(null);
  $$('[data-start]').forEach((b) => b.onclick = () => startWorkout(b.dataset.start));
  $$('[data-edit]').forEach((b) => b.onclick = () => go('/plan/' + b.dataset.edit));
  $$('[data-hist]').forEach((b) => b.onclick = () => go('/history/' + b.dataset.hist));
}
function lastDone(planId) {
  const w = [...state.workouts].reverse().find((x) => x.planId === planId);
  return w ? ` · zuletzt ${fmtDate(w.start, false)}` : '';
}
const histRow = (w) => {
  const sets = w.items.reduce((a, it) => a + it.sets.filter((s) => s.done).length, 0);
  return html`<div class="list-item" data-hist="${w.id}" style="padding:12px 14px">
    <div class="meta"><div class="name">${w.name}</div><div class="sub">${fmtDate(w.start)} · ${fmtMin(w.end - w.start)} · ${w.items.length} Übungen · ${sets} Sätze</div></div>
    <span class="dim">›</span></div>`;
};

// ---------- Plan bearbeiten ----------
export function planEdit(el, id) {
  const p = state.plans.find((x) => x.id === id);
  if (!p) { go('/train'); return; }
  el.innerHTML = html`
    <div class="top"><button class="iconbtn" id="back">${raw(I.back)}</button><div class="title-s">Plan</div><button class="iconbtn plain" id="pmenu">${raw(I.dots)}</button></div>
    <div class="field"><input class="inp" id="pname" value="${p.name}" style="font-size:20px;font-weight:700"></div>
    <div id="items">${p.items.map((it, i) => {
      const e = getEx(it.exId);
      const cfg = exCfg(it.exId);
      return html`<div class="card" data-i="${i}" style="padding:10px">
        <div class="row gap">${raw(thumb(e))}<div class="grow" style="min-width:0"><div style="font-weight:600;line-height:1.25">${e.n}</div>
          <div class="dim small">${cfg.rmin}–${cfg.rmax} Wdh.${it.note ? ' · ' + it.note : ''}</div></div>
          <div style="display:flex;flex-direction:column;gap:2px">
            <button class="iconbtn plain" data-up="${i}" style="height:30px" ${i === 0 ? 'disabled' : ''}>${raw(I.up)}</button>
            <button class="iconbtn plain" data-down="${i}" style="height:30px" ${i === p.items.length - 1 ? 'disabled' : ''}>${raw(I.down)}</button></div></div>
        <div class="row gap mt">
          <div class="row gap-s"><button class="btn small" data-sm="${i}">−</button><b style="min-width:62px;text-align:center">${it.sets} Sätze</b><button class="btn small" data-sp="${i}">+</button></div>
          <div class="grow"></div><button class="btn small ghost" data-note="${i}">Notiz</button><button class="btn small ghost" data-del="${i}" style="color:var(--bad)">${raw(I.x)}</button>
        </div></div>`;
    })}</div>
    ${p.items.length ? '' : html`<div class="empty small">Noch keine Übungen im Plan.</div>`}
    <button class="btn ghost block" id="add">${raw(I.plus)} Übungen hinzufügen</button>
    <button class="btn outline block mt" id="start" ${p.items.length ? '' : 'disabled'}>${raw(I.play)} Training starten</button>`;
  const rer = () => planEdit(el, id);
  $('#back').onclick = () => go('/train');
  $('#pname').onchange = (e) => { p.name = e.target.value.trim() || 'Plan'; save(); };
  $('#add').onclick = () => pickExercises((ids) => { ids.forEach((exId) => p.items.push({ id: uid('i'), exId, sets: 3 })); save(); rer(); });
  $('#start').onclick = () => startWorkout(p.id);
  $$('[data-up]').forEach((b) => b.onclick = () => { const i = +b.dataset.up; [p.items[i - 1], p.items[i]] = [p.items[i], p.items[i - 1]]; save(); rer(); });
  $$('[data-down]').forEach((b) => b.onclick = () => { const i = +b.dataset.down; [p.items[i + 1], p.items[i]] = [p.items[i], p.items[i + 1]]; save(); rer(); });
  $$('[data-sm]').forEach((b) => b.onclick = () => { const it = p.items[+b.dataset.sm]; it.sets = Math.max(1, it.sets - 1); save(); rer(); });
  $$('[data-sp]').forEach((b) => b.onclick = () => { const it = p.items[+b.dataset.sp]; it.sets = Math.min(12, it.sets + 1); save(); rer(); });
  $$('[data-del]').forEach((b) => b.onclick = () => { p.items.splice(+b.dataset.del, 1); save(); rer(); });
  $$('[data-note]').forEach((b) => b.onclick = () => {
    const it = p.items[+b.dataset.note];
    const s = sheet(html`<div class="pad"><h3>Notiz</h3><input class="inp mt" id="nt" value="${it.note || ''}" placeholder="z. B. explosiv, Sitz Stufe 4"><button class="btn primary block mt" id="nok">Speichern</button></div>`);
    $('#nok', s).onclick = () => { it.note = $('#nt', s).value.trim(); save(); s.close(); rer(); };
  });
  $('#pmenu').onclick = () => {
    const s = sheet(html`<div class="pad"><h3>${p.name}</h3>
      <button class="btn block mt" id="dup">Plan duplizieren</button>
      <button class="btn block mt" id="del" style="color:var(--bad)">Plan löschen</button></div>`);
    $('#dup', s).onclick = () => { const c = JSON.parse(JSON.stringify(p)); c.id = uid('p'); c.name += ' (Kopie)'; c.items.forEach((x) => x.id = uid('i')); state.plans.push(c); save(); s.close(); go('/plan/' + c.id); };
    $('#del', s).onclick = async () => { s.close(); if (await confirmSheet('Plan löschen?', 'Deine bisherigen Trainings bleiben erhalten.', 'Löschen', true)) { state.plans = state.plans.filter((x) => x.id !== p.id); save(); go('/train'); } };
  };
}

// ---------- Workout starten ----------
function buildItem(exId, nSets = 3, note = '', tmpl = null) {
  const last = sessionsFor(exId)[0];
  const prev = last ? last.sets : (tmpl || []);
  const n = Math.max(nSets, 1);
  const sets = Array.from({ length: n }, (_, i) => {
    const pv = prev[i] || prev.filter((x) => !x.warm).at(-1) || null;
    return { r: null, w: null, done: false, warm: !!(prev[i] && prev[i].warm), prev: pv ? { r: pv.r, w: pv.w } : null };
  });
  return { id: uid('i'), exId, note, sets, tmpl };
}

export async function startWorkout(planId, fromItems = null) {
  if (state.active) {
    const ok = await confirmSheet('Es läuft schon ein Training', 'Das laufende Training verwerfen und neu starten?', 'Neu starten', true);
    if (!ok) { go('/workout'); return; }
  }
  const plan = planId ? state.plans.find((p) => p.id === planId) : null;
  const items = fromItems || (plan ? plan.items.map((it) => buildItem(it.exId, it.sets, it.note, it.tmpl)) : []);
  state.active = { id: uid('w'), planId, name: plan ? plan.name : 'Freies Training', start: Date.now(), bw: currentBW(), items, rest: null };
  save();
  go('/workout');
}

// ---------- Live-Workout ----------
let tickTimer;
export function workout(el) {
  const a = state.active;
  if (!a) { go('/train'); return; }
  const scrollY = window.scrollY;
  el.innerHTML = html`
    <div class="wk-head">
      <div class="row gap">
        <button class="iconbtn" id="min" title="Minimieren">${raw(I.down)}</button>
        <div class="grow center"><div style="font-weight:750;letter-spacing:.1em;text-transform:uppercase;font-size:15px">${a.name}</div><div class="timer" id="wtimer">${fmtDur(Date.now() - a.start)}</div></div>
        <button class="btn primary small" id="finish">Beenden</button>
      </div>
    </div>
    ${a.bw ? '' : html`<div class="tip hold" style="margin:0 0 10px">Tipp: Trag unter „Mehr“ dein Körpergewicht ein – dann klappt die Kraft-Balance.</div>`}
    <div id="exlist">${a.items.map((it, i) => exCard(it, i))}</div>
    ${a.items.length ? '' : html`<div class="empty">Füg deine erste Übung hinzu.</div>`}
    <button class="btn ghost block" id="addex">${raw(I.plus)} Übung hinzufügen</button>
    <button class="btn ghost block mt" id="discard" style="color:var(--bad)">Training verwerfen</button>
    <div id="rest-slot"></div>`;
  window.scrollTo(0, scrollY);
  bindWorkout(el);
  clearInterval(tickTimer);
  const tick = () => {
    if (!document.body.contains(el) || location.hash !== '#/workout') { clearInterval(tickTimer); return; }
    const t = $('#wtimer'); if (t) t.textContent = fmtDur(Date.now() - a.start);
    renderRest();
  };
  tickTimer = setInterval(tick, 1000);
  renderRest();
}

function exCard(it, i) {
  const e = getEx(it.exId);
  const sug = suggestion(it.exId, it.tmpl);
  const allDone = it.sets.length && it.sets.every((s) => s.done);
  const ph = perHand(e);
  return html`<div class="ex-card ${allDone ? 'done' : ''}" data-i="${i}">
    <div class="hd">${raw(thumb(e, { anim: true }))}
      <div class="meta" data-info="${i}"><div class="name">${e.n}</div><div class="sub">${it.note ? it.note + ' · ' : ''}${ph ? 'kg pro Hantel' : muscleLine(e)}</div></div>
      <button class="iconbtn plain" data-menu="${i}">${raw(I.dots)}</button></div>
    ${sug ? html`<div class="tip ${sug.kind === 'down' ? 'down' : sug.kind === 'hold' ? 'hold' : ''}"><span>${sug.kind === 'up' ? '⬆' : sug.kind === 'down' ? '⬇' : '💡'}</span><span>${sug.text}</span></div>` : ''}
    <div class="sets">
      <div class="set-h"><span class="center">#</span><span class="center">Vorher</span><span class="center">Wdh.</span><span class="center">kg</span><span></span></div>
      ${it.sets.map((s, j) => {
        const [pr, pw] = placeholders(it, s, sug);
        let no = 0; for (let k = 0; k <= j; k++) if (!it.sets[k].warm) no++;
        return html`<div class="set ${s.done ? 'done' : ''}" data-s="${j}">
          <button class="no ${s.warm ? 'w' : ''}" data-warm="${j}">${s.warm ? 'W' : no}</button>
          <span class="prev">${s.prev ? `${s.prev.r ?? '–'}×${fmt(s.prev.w, 2)}` : '–'}</span>
          <input data-r="${j}" inputmode="numeric" placeholder="${pr ?? ''}" value="${s.r ?? ''}">
          <input data-w="${j}" inputmode="decimal" placeholder="${pw != null ? fmt(pw, 2) : ''}" value="${s.w != null ? fmt(s.w, 2) : ''}">
          <button class="ok" data-ok="${j}">${raw(I.check)}</button></div>`;
      })}
      <div class="set-actions"><button class="btn small" data-rm="${i}" ${it.sets.length <= 1 ? 'disabled' : ''}>−</button><button class="btn small" data-add="${i}">+ Satz</button>
        <span class="grow"></span><span class="dim tiny">Tipp auf # = Aufwärmsatz</span></div>
    </div></div>`;
}

function placeholders(it, s, sug) {
  if (s.warm || !sug) return [s.prev?.r ?? null, s.prev?.w ?? null];
  return [sug.r, sug.w];
}

function bindWorkout(el) {
  const a = state.active;
  const list = $('#exlist', el);
  $('#min').onclick = () => go('/train');
  $('#finish').onclick = () => finishSheet();
  $('#addex').onclick = () => pickExercises((ids) => { ids.forEach((id) => a.items.push(buildItem(id, 3))); save(); workout(el); });
  $('#discard').onclick = async () => {
    if (await confirmSheet('Training verwerfen?', 'Alle Sätze dieses Trainings gehen verloren.', 'Verwerfen', true)) { state.active = null; save(); go('/train'); }
  };
  list.addEventListener('input', (ev) => {
    const card = ev.target.closest('.ex-card'); if (!card) return;
    const it = a.items[+card.dataset.i];
    if (ev.target.dataset.r != null) it.sets[+ev.target.dataset.r].r = num(ev.target.value);
    if (ev.target.dataset.w != null) it.sets[+ev.target.dataset.w].w = num(ev.target.value);
    save();
  });
  list.addEventListener('click', (ev) => {
    const card = ev.target.closest('.ex-card'); if (!card) return;
    const i = +card.dataset.i, it = a.items[i];
    const t = ev.target.closest('button,[data-info]'); if (!t) return;
    const d = t.dataset;
    if (d.ok != null) return toggleSet(el, it, +d.ok, card);
    if (d.warm != null) { const s = it.sets[+d.warm]; s.warm = !s.warm; save(); rerCard(card, it, i); return; }
    if (d.add != null) {
      const last = it.sets.at(-1);
      it.sets.push({ r: null, w: null, done: false, warm: false, prev: last ? (last.done ? { r: last.r, w: last.w } : last.prev) : null });
      save(); rerCard(card, it, i); return;
    }
    if (d.rm != null) { if (it.sets.length > 1) { it.sets.pop(); save(); rerCard(card, it, i); } return; }
    if (d.menu != null) return exMenu(el, i);
    if (d.info != null) return go('/ex/' + encodeURIComponent(it.exId));
  });
}

function rerCard(card, it, i) {
  const tmp = document.createElement('div');
  tmp.innerHTML = String(exCard(it, i));
  card.replaceWith(tmp.firstElementChild);
}

function toggleSet(el, it, j, card) {
  const s = it.sets[j];
  if (s.done) { s.done = false; save(); rerCard(card, it, +card.dataset.i); return; }
  const sug = suggestion(it.exId, it.tmpl);
  const [pr, pw] = placeholders(it, s, sug);
  const row = card.querySelector(`[data-s="${j}"]`);
  const rIn = num(row.querySelector('[data-r]').value), wIn = num(row.querySelector('[data-w]').value);
  s.r = rIn ?? pr; s.w = wIn ?? pw ?? 0;
  if (!s.r) { toast('Wiederholungen eintragen'); return; }
  s.done = true;
  save();
  rerCard(card, it, +card.dataset.i);
  // Pause starten (nicht nach dem letzten Satz der letzten Übung)
  const cfg = exCfg(it.exId);
  const restSec = s.warm ? Math.min(60, cfg.rest) : cfg.rest;
  state.active.rest = { end: Date.now() + restSec * 1000, total: restSec, beeped: false };
  save();
  renderRest();
}

function renderRest() {
  const slot = $('#rest-slot');
  const r = state.active && state.active.rest;
  if (!slot) return;
  if (!r) { slot.innerHTML = ''; return; }
  const left = Math.ceil((r.end - Date.now()) / 1000);
  if (left <= 0) {
    if (!r.beeped) { r.beeped = true; beep(3); toast('Pause vorbei – nächster Satz! 💪'); }
    if (left < -5) { state.active.rest = null; save(); slot.innerHTML = ''; return; }
  }
  const pct = Math.max(0, Math.min(100, (left / r.total) * 100));
  if (!slot.firstElementChild) {
    slot.innerHTML = `<div class="rest"><div class="t" id="rt"></div><div class="grow small muted">Pause</div>
      <button class="btn small" id="r-m">−15</button><button class="btn small" id="r-p">+15</button><button class="btn small primary" id="r-x">Weiter</button><div class="bar" id="rbar"></div></div>`;
    $('#r-m').onclick = () => { r.end -= 15000; save(); renderRest(); };
    $('#r-p').onclick = () => { r.end += 15000; r.total += 15; r.beeped = false; save(); renderRest(); };
    $('#r-x').onclick = () => { state.active.rest = null; save(); renderRest(); };
  }
  $('#rt').textContent = left > 0 ? fmtDur(left * 1000) : '0:00';
  $('#rbar').style.width = pct + '%';
}

function exMenu(el, i) {
  const a = state.active, it = a.items[i], e = getEx(it.exId);
  const s = sheet(html`<div class="pad"><h3>${e.n}</h3>
    <div class="row gap mt"><button class="btn grow" id="m-up" ${i === 0 ? 'disabled' : ''}>Nach oben</button><button class="btn grow" id="m-down" ${i === a.items.length - 1 ? 'disabled' : ''}>Nach unten</button></div>
    <button class="btn block mt" id="m-swap">Übung tauschen</button>
    <button class="btn block mt" id="m-cfg">Wdh.-Bereich & Steigerung</button>
    <button class="btn block mt" id="m-info">Ausführung & Verlauf</button>
    <button class="btn block mt" id="m-del" style="color:var(--bad)">Übung entfernen</button></div>`);
  const done = () => { save(); s.close(); workout(el); };
  $('#m-up', s).onclick = () => { [a.items[i - 1], a.items[i]] = [a.items[i], a.items[i - 1]]; done(); };
  $('#m-down', s).onclick = () => { [a.items[i + 1], a.items[i]] = [a.items[i], a.items[i + 1]]; done(); };
  $('#m-swap', s).onclick = () => { s.close(); pickExercises(([id]) => { a.items[i] = buildItem(id, it.sets.length, it.note); save(); workout(el); }, { multi: false, title: 'Übung tauschen' }); };
  $('#m-cfg', s).onclick = () => { s.close(); editCfg(it.exId, () => workout(el)); };
  $('#m-info', s).onclick = () => { s.close(); go('/ex/' + encodeURIComponent(it.exId)); };
  $('#m-del', s).onclick = () => { a.items.splice(i, 1); done(); };
}

function finishSheet() {
  const a = state.active;
  const items = a.items.map((it) => ({ ...it, sets: it.sets.filter((s) => s.done) })).filter((it) => it.sets.length);
  const open = a.items.reduce((n, it) => n + it.sets.filter((s) => !s.done).length, 0);
  if (!items.length) {
    confirmSheet('Noch keine Sätze erledigt', 'Training ohne Sätze verwerfen?', 'Verwerfen', true).then((ok) => { if (ok) { state.active = null; save(); go('/train'); } });
    return;
  }
  const w = { id: a.id, planId: a.planId, name: a.name, start: a.start, end: Date.now(), bw: a.bw, items: items.map((it) => ({ exId: it.exId, note: it.note, sets: it.sets.map(({ r, w: kg, warm }) => ({ r, w: kg, warm, done: true })) })) };
  const sets = w.items.reduce((n, it) => n + it.sets.filter((s) => !s.warm).length, 0);
  const vol = w.items.reduce((n, it) => { const ph = perHand(getEx(it.exId)) ? 2 : 1; return n + it.sets.filter((s) => !s.warm).reduce((m, s) => m + s.r * (s.w || 0) * ph, 0); }, 0);
  const prs = prsIn(w);
  const plan = a.planId && state.plans.find((p) => p.id === a.planId);
  const changed = plan && (plan.items.map((x) => x.exId + ':' + x.sets).join() !== a.items.map((x) => x.exId + ':' + x.sets.length).join());
  const s = sheet(html`<div class="pad">
    <h3>Training beenden?</h3>
    ${open ? html`<p class="muted small">${open} offene Sätze werden nicht gespeichert.</p>` : ''}
    <div class="stat-row mt">
      <div class="stat"><b>${fmtMin(w.end - w.start)}</b><span>Dauer</span></div>
      <div class="stat"><b>${sets}</b><span>Arbeitssätze</span></div>
      <div class="stat"><b>${fmt(vol / 1000, 1)} t</b><span>Volumen</span></div>
    </div>
    ${prs.length ? html`<h2>Neue Rekorde 🏆</h2>${prs.map((p) => html`<div class="insight"><span>🏆</span><span><b>${p.name}</b><br><span class="muted small">1RM ~${fmt(p.e1rm, 1)} kg (vorher ${fmt(p.prev, 1)})</span></span></div>`)}` : ''}
    ${changed ? html`<label class="row gap mt small"><input type="checkbox" id="upd-plan"> Änderungen (Übungen/Satzanzahl) in den Plan „${plan.name}“ übernehmen</label>` : ''}
    <div class="row gap mt"><button class="btn ghost grow" data-close>Weiter trainieren</button><button class="btn primary grow" id="save-w">Speichern</button></div></div>`);
  $('#save-w', s).onclick = () => {
    if (changed && $('#upd-plan', s).checked) {
      plan.items = a.items.map((it) => {
        const old = plan.items.find((x) => x.exId === it.exId);
        return { id: old ? old.id : uid('i'), exId: it.exId, sets: it.sets.length, note: it.note || (old && old.note) || '', tmpl: null };
      });
    }
    state.workouts.push(w);
    state.workouts.sort((x, y) => x.start - y.start);
    state.active = null;
    save(true);
    s.close();
    toast(prs.length ? `Gespeichert – ${prs.length} neue Rekorde! 🏆` : 'Training gespeichert 💪');
    go('/history/' + w.id);
  };
}

// ---------- Verlauf ----------
export function historyList(el) {
  el.innerHTML = html`<div class="top"><button class="iconbtn" onclick="history.back()">${raw(I.back)}</button><h1>Verlauf</h1></div>
    ${state.workouts.length ? state.workouts.slice().reverse().map(histRow) : html`<div class="empty">Noch keine Trainings.</div>`}`;
  $$('[data-hist]').forEach((b) => b.onclick = () => go('/history/' + b.dataset.hist));
}

export function historyDetail(el, id) {
  const w = state.workouts.find((x) => x.id === id);
  if (!w) { go('/train'); return; }
  const prs = new Set(prsIn(w).map((p) => p.name));
  const sets = w.items.reduce((n, it) => n + it.sets.filter((s) => !s.warm).length, 0);
  el.innerHTML = html`<div class="top"><button class="iconbtn" id="back">${raw(I.back)}</button><div class="title-s">Training</div><button class="iconbtn plain" id="hmenu">${raw(I.dots)}</button></div>
    <h1>${w.name}</h1>
    <p class="muted" style="margin-top:-8px">${fmtDate(w.start)} · ${new Date(w.start).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr</p>
    <div class="stat-row mt"><div class="stat"><b>${fmtMin(w.end - w.start)}</b><span>Dauer</span></div>
      <div class="stat"><b>${w.items.length}</b><span>Übungen</span></div><div class="stat"><b>${sets}</b><span>Arbeitssätze</span></div></div>
    <div class="mt">${w.items.map((it) => {
      const e = getEx(it.exId);
      const best = Math.max(0, ...it.sets.filter((s) => !s.warm).map((s) => e1rm(s.w || 0, s.r || 0)));
      return html`<div class="card tap ${prs.has(e.n) ? 'pr-glow' : ''}" data-ex="${it.exId}"><div class="row gap">${raw(thumb(e))}<div class="grow"><div style="font-weight:600">${e.n}${prs.has(e.n) ? ' 🏆' : ''}</div>
        <div class="muted small">${it.sets.map((s) => `${s.warm ? 'W ' : ''}${s.r}×${fmt(s.w, 2)}`).join('  ·  ')}</div>
        ${best ? html`<div class="dim tiny">1RM ~${fmt(best, 1)} kg</div>` : ''}</div></div></div>`;
    })}</div>
    <button class="btn outline block mt" id="again">${raw(I.play)} Nochmal machen</button>`;
  $('#back').onclick = () => go('/train');
  $$('[data-ex]').forEach((c) => c.onclick = () => go('/ex/' + encodeURIComponent(c.dataset.ex)));
  $('#again').onclick = () => startWorkout(w.planId && state.plans.some((p) => p.id === w.planId) ? w.planId : null,
    w.planId && state.plans.some((p) => p.id === w.planId) ? null : w.items.map((it) => buildItem(it.exId, it.sets.length, it.note)));
  $('#hmenu').onclick = () => {
    const s = sheet(html`<div class="pad"><h3>Training</h3>
      <button class="btn block mt" id="mkplan">Als neuen Plan speichern</button>
      <button class="btn block mt" id="hdel" style="color:var(--bad)">Training löschen</button></div>`);
    $('#mkplan', s).onclick = () => {
      const p = { id: uid('p'), name: w.name + ' (aus Training)', items: w.items.map((it) => ({ id: uid('i'), exId: it.exId, sets: it.sets.length, note: it.note || '' })) };
      state.plans.push(p); save(); s.close(); go('/plan/' + p.id);
    };
    $('#hdel', s).onclick = async () => { s.close(); if (await confirmSheet('Training löschen?', '', 'Löschen', true)) { state.workouts = state.workouts.filter((x) => x.id !== id); save(); go('/train'); } };
  };
}
