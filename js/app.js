import { state, load, save, exportBackup, importBackup, resetAll, currentBW, setBW } from './store.js';
import { loadExercises } from './data.js';
import { $, $$, html, raw, toast, sheet, confirmSheet, num, fmt, fmtDur, lineChart, keyToDate, unlockAudio } from './util.js';
import * as train from './train.js';
import * as exlib from './exlib.js';
import * as progress from './progress.js';
import * as food from './food.js';

const view = $('#view');

const routes = [
  [/^\/train$/, train.home],
  [/^\/plan\/(.+)$/, train.planEdit],
  [/^\/workout$/, train.workout],
  [/^\/history$/, train.historyList],
  [/^\/history\/(.+)$/, train.historyDetail],
  [/^\/ex$/, exlib.library],
  [/^\/ex\/(.+)$/, exlib.detail],
  [/^\/progress$/, progress.render],
  [/^\/food$/, food.render],
  [/^\/more$/, more],
];

export function go(path) { location.hash = '#' + path; }

let lastPath = null;
function render() {
  const path = location.hash.slice(1) || '/train';
  const scroll = lastPath === path ? window.scrollY : 0;
  $$('.sheet-wrap').forEach((w) => (w.close ? w.close() : w.remove()));
  lastPath = path;
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (m) {
      document.body.classList.toggle('in-workout', path === '/workout');
      const tab = path.split('/')[1];
      const tabName = { plan: 'train', workout: 'train', history: 'train' }[tab] || tab;
      $$('#tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === tabName));
      view.innerHTML = '';
      fn(view, ...m.slice(1).map(decodeURIComponent));
      updateActiveBar(path);
      window.scrollTo(0, scroll);
      if (path !== '/workout' && !scroll) enhance(view);
      return;
    }
  }
  go('/train');
}
export const rerender = render;

// Animationen: Karten gleiten beim Scrollen rein, Zahlen zählen hoch
let io;
function enhance(root) {
  root.classList.remove('view-enter'); void root.offsetWidth; root.classList.add('view-enter');
  if (!('IntersectionObserver' in window)) return;
  io && io.disconnect();
  io = new IntersectionObserver((ents) => {
    let k = 0;
    for (const e of ents) {
      if (!e.isIntersecting) continue;
      const t = e.target;
      t.style.transitionDelay = Math.min(k++ * 45, 300) + 'ms';
      t.classList.add('in');
      io.unobserve(t);
      if (t.dataset.count) countUp(t);
    }
  }, { rootMargin: '0px 0px -30px 0px' });
  $$('.card, .stat, .list-item, .meal, .insight, .group-tile, .pair', root).forEach((n) => { n.classList.add('reveal'); io.observe(n); });
  $$('.stat b', root).forEach((b) => {
    const v = b.textContent.trim();
    if (/^\d{1,6}$/.test(v) && +v > 0) { b.dataset.count = v; b.textContent = '0'; io.observe(b); }
  });
}
function countUp(el) {
  const target = +el.dataset.count, t0 = performance.now(), dur = 700;
  const step = (t) => {
    const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * e).toLocaleString('de-DE');
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Leiste "Training läuft" auf allen anderen Seiten
let barTimer;
function updateActiveBar(path) {
  const bar = $('#active-bar');
  clearInterval(barTimer);
  if (!state.active || path === '/workout') { bar.hidden = true; return; }
  bar.hidden = false;
  const tick = () => { bar.innerHTML = `<span>▶ ${html`${state.active.name}`}</span><span>${fmtDur(Date.now() - state.active.start)}</span>`; };
  tick();
  barTimer = setInterval(tick, 1000);
  bar.onclick = () => go('/workout');
}

// ---------- Mehr ----------
function more(el) {
  const bw = currentBW();
  const s = state.settings;
  el.innerHTML = html`
    <div class="top"><h1>Mehr</h1></div>
    <h2>Profil</h2>
    <div class="card">
      <div class="row between">
        <div><div class="muted small">Aktuell</div><div style="font-size:26px;font-weight:750">${bw ? fmt(bw, 1) + ' kg' : '–'}</div></div>
        <button class="btn primary small" id="bw-add">Eintragen</button>
      </div>
      <div class="mt">${raw(lineChart(state.bodyweight.slice(-60).map((b) => ({ x: keyToDate(b.d).getTime(), y: b.kg })), { unit: 'kg' }))}</div>
      <p class="dim small">Wird für die Kraft-Balance gebraucht (Kraft im Verhältnis zum Körpergewicht).</p>
      <div class="row gap mt">
        <div class="field grow"><label>Größe (cm)</label><input class="inp" id="pf-h" inputmode="numeric" value="${state.profile.height ?? ''}" placeholder="z. B. 180"></div>
        <div class="field grow"><label>Alter</label><input class="inp" id="pf-a" inputmode="numeric" value="${state.profile.age ?? ''}" placeholder="z. B. 22"></div>
      </div>
      ${bw && state.profile.height ? html`<p class="dim small" style="margin-top:-4px">BMI ${fmt(bw / (state.profile.height / 100) ** 2, 1)} – bei viel Muskelmasse nur bedingt aussagekräftig.</p>` : ''}
    </div>

    <h2>Einstellungen</h2>
    <div class="card">
      <div class="field"><label>Standard-Pause zwischen Sätzen</label>
        <div class="seg" id="rest-seg">${[60, 90, 120, 180].map((v) => html`<button data-v="${v}" class="${s.restSec === v ? 'on' : ''}">${v >= 120 ? v / 60 + ' min' : v + ' s'}</button>`)}</div>
      </div>
      <div class="field"><label>Richtwerte für Kraft-Balance</label>
        <div class="seg" id="sex-seg"><button data-v="m" class="${s.sex === 'm' ? 'on' : ''}">Männlich</button><button data-v="w" class="${s.sex === 'w' ? 'on' : ''}">Weiblich</button></div>
      </div>
    </div>

    <h2>Daten & Backup</h2>
    <div class="card">
      <p class="muted small" style="margin-top:0">Alle Daten liegen nur auf deinem iPhone. Mach ab und zu ein Backup (z. B. in iCloud Drive speichern).</p>
      <div class="row gap mt">
        <button class="btn primary grow" id="bk-exp">Backup exportieren</button>
        <label class="btn ghost grow" style="cursor:pointer">Importieren<input type="file" accept="application/json,.json" id="bk-imp" hidden></label>
      </div>
      <p class="dim small">${state.workouts.length} Trainings · ${state.plans.length} Pläne · ${Object.keys(state.food.log).length} Tage Essen</p>
    </div>

    <h2>App installieren</h2>
    <div class="card small muted">
      Safari öffnen → Teilen-Symbol <b>⎋</b> → <b>„Zum Home-Bildschirm“</b>. Danach startet REPS wie eine normale App im Vollbild und funktioniert auch offline im Gym.
    </div>

    <h2>Über</h2>
    <div class="card small muted">
      <b style="color:var(--tx)">REPS</b> – dein Gym-Tracker.<br>
      Übungen & Bilder: <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noopener">free-exercise-db</a> (Public Domain).<br>
      Lebensmittel-Daten: <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> (ODbL).<br>
      Kraft-Richtwerte sind grobe Durchschnittswerte, keine exakte Wissenschaft.
      <div class="mt"><button class="btn ghost small" id="reset" style="color:var(--bad)">Alle Daten löschen</button></div>
    </div>`;

  $('#bw-add').onclick = () => askBodyweight(() => more(el));
  $('#pf-h').onchange = (e) => { state.profile.height = num(e.target.value); save(); more(el); };
  $('#pf-a').onchange = (e) => { state.profile.age = num(e.target.value); save(); };
  $$('#rest-seg button').forEach((b) => b.onclick = () => { s.restSec = +b.dataset.v; save(); more(el); });
  $$('#sex-seg button').forEach((b) => b.onclick = () => { s.sex = b.dataset.v; save(); more(el); });
  $('#bk-exp').onclick = async () => { const r = await exportBackup(); if (r === 'downloaded') toast('Backup heruntergeladen'); };
  $('#bk-imp').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (!(await confirmSheet('Backup importieren?', 'Deine aktuellen Daten werden durch das Backup ersetzt.', 'Importieren'))) return;
    try { await importBackup(f); await loadExercises(); toast('Backup importiert'); render(); } catch (err) { toast('Fehler: ' + err.message, 3500); }
  };
  $('#reset').onclick = async () => {
    if (!(await confirmSheet('Wirklich alles löschen?', 'Trainings, Pläne, Essen und Gewicht werden gelöscht. Mach vorher ein Backup.', 'Alles löschen', true))) return;
    await resetAll(); toast('Daten gelöscht'); go('/train');
  };
}

export function askBodyweight(after) {
  const s = sheet(html`<div class="pad">
    <h3>Körpergewicht</h3>
    <div class="field mt"><input class="inp" id="bw-in" inputmode="decimal" placeholder="z. B. 85,5" value="${currentBW() ? String(currentBW()).replace('.', ',') : ''}"></div>
    <button class="btn primary block" id="bw-ok">Speichern</button></div>`);
  const inp = $('#bw-in', s);
  setTimeout(() => inp.focus(), 250);
  $('#bw-ok', s).onclick = () => {
    const v = num(inp.value);
    if (!v || v < 30 || v > 300) { toast('Bitte gültiges Gewicht eingeben'); return; }
    setBW(v); s.close(); toast('Gewicht gespeichert'); after && after();
  };
}

// ---------- Start ----------
async function start() {
  await load();
  await loadExercises();
  window.addEventListener('hashchange', render);
  document.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
  document.addEventListener('click', unlockAudio, { once: true });
  render();
  const sp = $('#splash');
  if (sp) setTimeout(() => { sp.classList.add('out'); setTimeout(() => sp.remove(), 600); }, 1100);
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw && nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) toast('Update geladen – App neu öffnen für die neue Version', 4000);
        });
      });
    }).catch(() => {});
  }
}
window.REPS = { state, save };
start();
