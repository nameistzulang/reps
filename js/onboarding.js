// Einrichtung beim ersten Start: Ziel, Körper, Alltag, Training, Kraft-Check mit Live-Körperkarte, Ergebnis
import { state, save, setBW, currentBW } from './store.js';
import { getEx, e1rm, perHand, lastInfo } from './data.js';
import { standardFor, strengthColor } from './strength.js';
import { bodySVG, legsSVG } from './body.js';
import { calcNeeds, ACT, GOALS } from './food.js';
import { $, $$, html, raw, num, fmt, uid } from './util.js';
import { celebrate } from './fx.js';

const LIFTS = [
  ['chest', 'Brust', [['Barbell_Bench_Press_-_Medium_Grip', 'Bankdrücken'], ['Incline_Dumbbell_Press', 'Schrägbank KH']], ['chest']],
  ['back', 'Rücken', [['Wide-Grip_Lat_Pulldown', 'Latziehen'], ['Seated_Cable_Rows', 'Rudern Kabel']], ['lats', 'midback']],
  ['shoulders', 'Schultern', [['Dumbbell_Shoulder_Press', 'Kurzhantel'], ['Machine_Shoulder_Military_Press', 'Maschine']], ['shoulders']],
  ['biceps', 'Bizeps', [['Dumbbell_Bicep_Curl', 'Kurzhantel'], ['EZ-Bar_Curl', 'SZ-Stange']], ['biceps']],
  ['triceps', 'Trizeps', [['Triceps_Pushdown_-_Rope_Attachment', 'Seil'], ['Triceps_Pushdown', 'Stange']], ['triceps']],
  ['legs', 'Beine', [['Barbell_Squat', 'Kniebeuge'], ['Leg_Press', 'Beinpresse']], ['quads', 'glutes']],
  ['hams', 'Beinbeuger', [['Lying_Leg_Curls', 'Liegend'], ['Seated_Leg_Curl', 'Sitzend']], ['hamstrings']],
];

const TEMPLATES = {
  full: [['Ganzkörper A', ['Barbell_Squat', 'Barbell_Bench_Press_-_Medium_Grip', 'Seated_Cable_Rows', 'Dumbbell_Shoulder_Press', 'Lying_Leg_Curls', 'Dumbbell_Bicep_Curl', 'Triceps_Pushdown_-_Rope_Attachment']],
    ['Ganzkörper B', ['Leg_Press', 'Incline_Dumbbell_Press', 'Wide-Grip_Lat_Pulldown', 'Side_Lateral_Raise', 'Romanian_Deadlift', 'Hammer_Curls', 'Cable_Crunch']]],
  split: [['Oberkörper', ['Wide-Grip_Lat_Pulldown', 'Incline_Dumbbell_Press', 'Cable_Crossover', 'One-Arm_Dumbbell_Row', 'Side_Lateral_Raise', 'Reverse_Flyes', 'Triceps_Pushdown_-_Rope_Attachment', 'Dumbbell_Bicep_Curl']],
    ['Unterkörper', ['Barbell_Squat', 'Leg_Press', 'Romanian_Deadlift', 'Lying_Leg_Curls', 'Leg_Extensions', 'Standing_Calf_Raises', 'Cable_Crunch']]],
  ppl: [['Push', ['Barbell_Bench_Press_-_Medium_Grip', 'Incline_Dumbbell_Press', 'Cable_Crossover', 'Dumbbell_Shoulder_Press', 'Side_Lateral_Raise', 'Triceps_Pushdown_-_Rope_Attachment']],
    ['Pull', ['Wide-Grip_Lat_Pulldown', 'Seated_Cable_Rows', 'One-Arm_Dumbbell_Row', 'Face_Pull', 'Reverse_Flyes', 'Dumbbell_Bicep_Curl', 'Hammer_Curls']],
    ['Beine', ['Barbell_Squat', 'Leg_Press', 'Romanian_Deadlift', 'Lying_Leg_Curls', 'Leg_Extensions', 'Standing_Calf_Raises']]],
};
const splitFor = (days) => (days <= 3 ? 'full' : days === 4 ? 'split' : 'ppl');
const SPLIT_NAME = { full: 'Ganzkörper A und B', split: 'Oberkörper und Unterkörper', ppl: 'Push, Pull und Beine' };

export const needsOnboarding = () => !state.settings.onboarded;

export function startOnboarding(after) {
  const pr = state.profile || {};
  const fresh = !state.workouts.some((w) => !w.baseline);
  const d = {
    name: state.settings.name || '', goal: pr.goal || 'def', sex: state.settings.sex || 'm',
    w: currentBW(), h: pr.height || null, a: pr.age || null, act: pr.activity || 1.55,
    days: pr.days || 4, exp: pr.exp || 'mid', plans: fresh && state.plans.length <= 1, lifts: {},
  };
  // Kraft-Check mit vorhandenen Werten vorbelegen
  for (const [key, , vars] of LIFTS) {
    let pick = vars[0][0], li = lastInfo(pick);
    if (!li && lastInfo(vars[1][0])) { pick = vars[1][0]; li = lastInfo(pick); }
    d.lifts[key] = { id: pick, w: li ? li.w : null, r: li ? li.r : null };
  }

  const root = document.createElement('div');
  root.className = 'onb';
  root.innerHTML = `<div class="onb-top"><button class="iconbtn" id="ob-back" aria-label="Zurück"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
    <div class="onb-prog"><div id="ob-bar"></div></div><button class="onb-skip" id="ob-skip">Später</button></div>
    <div class="onb-body" id="ob-body"></div>
    <div class="onb-foot"><button class="btn primary block" id="ob-next">Weiter</button></div>`;
  document.body.appendChild(root);
  document.body.classList.add('onb-open');

  const steps = [welcome, name, goal, body, activity, training, strength, result];
  let i = 0;
  const go = (dir) => {
    const body = $('#ob-body', root);
    const M = window.Motion;
    const render = () => {
      body.scrollTop = 0;
      body.innerHTML = '';
      const st = steps[i];
      body.innerHTML = String(st.view(d));
      st.bind && st.bind(d, body, refreshNext);
      $('#ob-bar', root).style.width = `${(i / (steps.length - 1)) * 100}%`;
      $('#ob-back', root).style.visibility = i === 0 ? 'hidden' : 'visible';
      $('#ob-skip', root).style.visibility = i === 0 ? 'visible' : 'hidden';
      const nb = $('#ob-next', root);
      nb.textContent = st.cta || 'Weiter';
      nb.classList.toggle('metal', i === steps.length - 1 || i === 0);
      refreshNext();
      if (M) M.animate([...body.children], { opacity: [0, 1], x: [dir * 36, 0], filter: ['blur(6px)', 'blur(0px)'] }, { duration: 0.45, delay: M.stagger(0.05), ease: [0.16, 1, 0.3, 1] });
    };
    if (M && body.children.length) M.animate([...body.children], { opacity: 0, x: -dir * 30 }, { duration: 0.18 }).then(render);
    else render();
  };
  function refreshNext() {
    const ok = steps[i].valid ? steps[i].valid(d) : true;
    $('#ob-next', root).disabled = !ok;
  }
  $('#ob-next', root).onclick = () => {
    if (i === steps.length - 1) return finish();
    i++; go(1);
  };
  $('#ob-back', root).onclick = () => { if (i > 0) { i--; go(-1); } };
  $('#ob-skip', root).onclick = () => { state.settings.onboarded = true; save(); close(); };
  const close = () => {
    document.body.classList.remove('onb-open');
    if (window.Motion) window.Motion.animate(root, { opacity: 0 }, { duration: 0.35 }).then(() => root.remove());
    else root.remove();
    after && after();
  };

  function finish() {
    const r = calcNeeds(d);
    state.settings.name = d.name.trim();
    state.settings.sex = d.sex;
    state.profile = { ...state.profile, height: d.h, age: d.a, activity: d.act, goal: d.goal, days: d.days, exp: d.exp };
    if (d.w && d.w !== currentBW()) setBW(d.w);
    if (r) state.settings.foodGoals = { kcal: r.kcal, p: r.p, c: r.c, f: r.f, calc: true };
    // Startwerte als eigener Eintrag (zählt für Kraft-Balance und Vorbelegung, nicht als Training)
    const items = Object.values(d.lifts).filter((l) => l.w != null && l.r).map((l) => ({ exId: l.id, sets: [{ r: l.r, w: l.w, done: true, warm: false }] }));
    state.workouts = state.workouts.filter((w) => !w.baseline);
    if (items.length) {
      const now = Date.now() - 60000;
      state.workouts.unshift({ id: uid('w'), baseline: true, planId: null, name: 'Startwerte', start: now, end: now, bw: d.w || currentBW(), items });
      state.workouts.sort((x, y) => x.start - y.start);
    }
    if (d.plans) {
      const tpl = TEMPLATES[splitFor(d.days)];
      for (const [n, ids] of tpl) {
        if (state.plans.some((p) => p.name === n)) continue;
        state.plans.push({ id: uid('p'), name: n, items: ids.map((exId) => ({ id: uid('i'), exId, sets: 3 })) });
      }
    }
    state.settings.onboarded = true;
    save(true);
    celebrate(true);
    close();
  }
  go(1);
}

// ---------- Schritte ----------
const welcome = {
  cta: "Los geht's",
  view: () => html`<div class="onb-hero"><div class="onb-logo">REPS</div>
    <h1 class="onb-h">Lass uns REPS auf dich einstellen.</h1>
    <p class="onb-p">Ziel, Körper, Training und ein kurzer Kraft-Check. Dauert etwa zwei Minuten, und danach weiß REPS, wo du stehst.</p></div>`,
};

const name = {
  view: (d) => html`<h1 class="onb-h">Wie sollen wir dich nennen?</h1>
    <p class="onb-p">Nur für die Begrüßung in der App.</p>
    <input class="onb-big" id="ob-name" value="${d.name}" placeholder="Dein Name" autocomplete="given-name" autocapitalize="words">`,
  bind: (d, el) => { const i = $('#ob-name', el); i.oninput = () => { d.name = i.value; }; },
};

const goal = {
  view: (d) => html`<h1 class="onb-h">Was ist dein Ziel?</h1>
    <p class="onb-p">Danach richten sich deine Kalorien und dein Protein.</p>
    <div class="goal-grid onb-goals">${Object.entries(GOALS).map(([k, G]) => html`<button class="goal ${k === d.goal ? 'on' : ''}" data-v="${k}"><b>${G.name}</b><span>${G.note}</span></button>`)}</div>`,
  bind: (d, el) => $$('.goal', el).forEach((b) => b.onclick = () => { d.goal = b.dataset.v; $$('.goal', el).forEach((x) => x.classList.toggle('on', x === b)); }),
};

const body = {
  view: (d) => html`<h1 class="onb-h">Erzähl uns von dir.</h1>
    <p class="onb-p">Für deinen Kalorienbedarf und die Kraft im Verhältnis zum Körpergewicht.</p>
    <div class="seg" id="ob-sex"><button data-v="m" class="${d.sex === 'm' ? 'on' : ''}">Mann</button><button data-v="w" class="${d.sex === 'w' ? 'on' : ''}">Frau</button></div>
    <div class="onb-fields">
      <label><input class="onb-num d" id="ob-w" inputmode="decimal" placeholder="80" value="${d.w ? String(d.w).replace('.', ',') : ''}"><span>kg Gewicht</span></label>
      <label><input class="onb-num d" id="ob-h" inputmode="numeric" placeholder="180" value="${d.h ?? ''}"><span>cm Größe</span></label>
      <label><input class="onb-num d" id="ob-a" inputmode="numeric" placeholder="25" value="${d.a ?? ''}"><span>Jahre</span></label>
    </div>`,
  bind: (d, el, refresh) => {
    $$('#ob-sex button', el).forEach((b) => b.onclick = () => { d.sex = b.dataset.v; $$('#ob-sex button', el).forEach((x) => x.classList.toggle('on', x === b)); });
    const upd = () => { d.w = num($('#ob-w', el).value); d.h = num($('#ob-h', el).value); d.a = num($('#ob-a', el).value); refresh(); };
    $$('.onb-num', el).forEach((i) => { i.oninput = upd; });
  },
  valid: (d) => d.w >= 30 && d.w <= 300 && d.h >= 120 && d.h <= 240 && d.a >= 12 && d.a <= 100,
};

const activity = {
  view: (d) => html`<h1 class="onb-h">Wie sieht dein Alltag aus?</h1>
    <p class="onb-p">Training mitgerechnet.</p>
    <div class="group" id="ob-act">${ACT.map(([f, n, desc]) => html`<div class="li" data-v="${f}"><div class="meta"><div class="name">${n}</div><div class="sub">${desc}</div></div><div class="check ${f === d.act ? 'on' : ''}"></div></div>`)}</div>`,
  bind: (d, el) => $$('#ob-act .li', el).forEach((r) => r.onclick = () => { d.act = +r.dataset.v; $$('#ob-act .check', el).forEach((c) => c.classList.toggle('on', c.parentElement === r)); }),
};

const training = {
  view: (d) => html`<h1 class="onb-h">Wie trainierst du?</h1>
    <p class="onb-p">Tage pro Woche im Gym</p>
    <div class="days" id="ob-days">${[2, 3, 4, 5, 6].map((n) => html`<button class="${n === d.days ? 'on' : ''}" data-v="${n}">${n}</button>`)}</div>
    <p class="onb-p" style="margin-top:26px">Wie lange trainierst du schon?</p>
    <div class="group" id="ob-exp">${[['new', 'Unter einem Jahr', 'Noch am Lernen der Technik'], ['mid', 'Ein bis drei Jahre', 'Solide Basis, will gezielt stärker werden'], ['pro', 'Mehr als drei Jahre', 'Erfahren, Fortschritt wird kleinteiliger']].map(([k, n, s]) => html`
      <div class="li" data-v="${k}"><div class="meta"><div class="name">${n}</div><div class="sub">${s}</div></div><div class="check ${k === d.exp ? 'on' : ''}"></div></div>`)}</div>`,
  bind: (d, el) => {
    $$('#ob-days button', el).forEach((b) => b.onclick = () => { d.days = +b.dataset.v; $$('#ob-days button', el).forEach((x) => x.classList.toggle('on', x === b)); });
    $$('#ob-exp .li', el).forEach((r) => r.onclick = () => { d.exp = r.dataset.v; $$('#ob-exp .check', el).forEach((c) => c.classList.toggle('on', c.parentElement === r)); });
  },
};

// Kraft-Index für die Vorschau
function previewColors(d) {
  const idx = {};
  for (const [key, , , muscles] of LIFTS) {
    const l = d.lifts[key];
    if (!l || l.w == null || !l.r || !d.w) continue;
    const std = standardFor(getEx(l.id));
    if (!std) continue;
    idx[key] = { v: (e1rm(l.w, l.r) / (std * d.w)) * 100, muscles };
  }
  const vals = Object.values(idx).map((x) => x.v);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  const colors = {}, rel = {};
  for (const [key, o] of Object.entries(idx)) {
    rel[key] = avg ? o.v / avg : 1;
    for (const m of o.muscles) colors[m] = vals.length > 1 ? strengthColor(rel[key]) : 'ok';
  }
  return { colors, rel };
}

const strength = {
  view: (d) => html`<h1 class="onb-h">Was schaffst du ungefähr?</h1>
    <p class="onb-p">Ein typischer Arbeitssatz reicht, also Gewicht mal Wiederholungen. Was du nicht kennst, lässt du leer.</p>
    <div class="onb-preview" id="ob-prev"></div>
    <div class="lifts">${LIFTS.map(([key, label, vars]) => {
      const l = d.lifts[key];
      return html`<div class="lift" data-k="${key}">
        <div class="lift-h"><b>${label}<small class="ph" ${perHand(getEx(l.id)) ? '' : 'hidden'}>pro Hantel</small></b><div class="lift-vars">${vars.map(([id, short]) => html`<button class="${l.id === id ? 'on' : ''}" data-id="${id}">${short}</button>`)}</div></div>
        <div class="lift-in"><label><input class="d" data-f="w" inputmode="decimal" placeholder="kg" value="${l.w != null ? String(l.w).replace('.', ',') : ''}"><span>kg</span></label>
          <span class="x">×</span>
          <label><input class="d" data-f="r" inputmode="numeric" placeholder="Wdh." value="${l.r ?? ''}"><span>Wdh.</span></label>
          <i class="dot" data-dot="${key}"></i></div>
      </div>`;
    })}</div>`,
  bind: (d, el) => {
    const draw = () => {
      const { colors, rel } = previewColors(d);
      $('#ob-prev', el).innerHTML = bodySVG(colors) + `<div class="onb-legs">${legsSVG(colors)}</div>`;
      $$('[data-dot]', el).forEach((dot) => {
        const r = rel[dot.dataset.dot];
        const c = r == null ? '' : strengthColor(r);
        dot.className = 'dot' + (c ? ' c-' + c : '');
      });
    };
    $$('.lift', el).forEach((row) => {
      const k = row.dataset.k;
      $$('.lift-vars button', row).forEach((b) => b.onclick = () => {
        d.lifts[k].id = b.dataset.id;
        $$('.lift-vars button', row).forEach((x) => x.classList.toggle('on', x === b));
        row.querySelector('.lift-h .ph').hidden = !perHand(getEx(b.dataset.id));
        draw();
      });
      $$('input', row).forEach((inp) => { inp.oninput = () => { d.lifts[k][inp.dataset.f] = num(inp.value); draw(); }; });
    });
    draw();
  },
};

const result = {
  cta: 'REPS starten',
  view: (d) => {
    const r = calcNeeds(d);
    const G = GOALS[d.goal];
    const { colors } = previewColors(d);
    const hasLifts = Object.keys(colors).length > 0;
    return html`<h1 class="onb-h">${d.name.trim() ? `Passt, ${d.name.trim()}.` : 'Passt.'} Dein Start.</h1>
      ${r ? html`<div class="res-main" style="padding-top:6px"><span>${G.name}: du darfst essen</span><b class="d">${fmt(r.kcal, 0)}</b><em>kcal pro Tag</em></div>
      <div class="macro-row"><div><b class="d">${r.p}</b><span>g Protein</span></div><div><b class="d">${r.c}</b><span>g Kohlenhydrate</span></div><div><b class="d">${r.f}</b><span>g Fett</span></div></div>` : ''}
      ${hasLifts ? html`<div class="onb-preview small">${raw(bodySVG(colors))}</div><p class="onb-p center">So sieht deine Kraft-Balance zum Start aus. Mit jedem Training wird sie genauer.</p>` : ''}
      <label class="card row gap mt" style="cursor:pointer"><div class="check ${d.plans ? 'on' : ''}" id="ob-plans"></div>
        <div class="grow"><b>Startpläne anlegen</b><div class="muted small">${SPLIT_NAME[splitFor(d.days)]}, passend zu ${d.days} Tagen pro Woche</div></div></label>`;
  },
  bind: (d, el) => { const c = $('#ob-plans', el); c.parentElement.onclick = () => { d.plans = !d.plans; c.classList.toggle('on', d.plans); }; },
};
