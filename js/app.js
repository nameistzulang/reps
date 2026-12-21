import { state, load, save, exportBackup, importBackup, resetAll, currentBW, setBW } from './store.js';
import { loadExercises } from './data.js';
import { $, $$, html, raw, toast, sheet, confirmSheet, num, fmt, fmtDur, lineChart, keyToDate, unlockAudio } from './util.js';
import * as train from './train.js';
import { notifyOn, notifyCfg, ensureTopic, testNotify } from './notify.js';
const APP_BUILD = 28;
import * as exlib from './exlib.js';
import * as progress from './progress.js';
import * as food from './food.js';
import { calorieCalc } from './food.js';
import { needsOnboarding, startOnboarding } from './onboarding.js';
import { slideTo, blurIn, ticker } from './fx.js';
import { initTheme, setTheme, THEMES, initLsd, toggleLsd } from './theme.js';
import { initGame } from './game.js';
import { rewardsPage, maybeCelebrate } from './rewards.js';
import { friendsPage } from './friends.js';
import { encrypt, decrypt, askPassword, initLock, lockOn, setPinSheet, clearPin, snapshotsSheet, MODS, mod, applyMods } from './privacy.js';

const view = $('#view');
const CHEV = '<svg class="chev" viewBox="0 0 8 13"><path d="M1.5 1.5l5 5-5 5"/></svg>';
export { CHEV };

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
  [/^\/rewards$/, (el) => rewardsPage(el, go)],
  [/^\/friends$/, (el) => friendsPage(el, go)],
];

export function go(path) { location.hash = '#' + path; }

let lastPath = null;
const MOD_OF = { train: 'train', plan: 'train', workout: 'train', history: 'train', ex: 'train', progress: 'train', food: 'food', rewards: 'game', friends: 'game' };
function render() {
  let path = location.hash.slice(1) || (mod('train') ? '/train' : '/food');
  const mk = MOD_OF[path.split('/')[1]];
  if (mk && !mod(mk)) { path = mod('train') ? '/train' : mod('food') ? '/food' : '/more'; history.replaceState(null, '', '#' + path); }
  const same = lastPath === path;
  const scroll = same ? window.scrollY : 0;
  $$('.sheet-wrap').forEach((w) => (w.close ? w.close() : w.remove()));
  train.closeKeypad && train.closeKeypad();
  if (path !== '/workout') $('#rest-slot').innerHTML = '';
  lastPath = path;
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (!m) continue;
    document.body.classList.toggle('in-workout', path === '/workout');
    const tab = path.split('/')[1];
    setTab({ plan: 'train', workout: 'train', history: 'train', rewards: 'train', friends: 'train' }[tab] || tab);
    view.innerHTML = '';
    fn(view, ...m.slice(1).map(decodeURIComponent));
    updateActiveBar(path);
    window.scrollTo(0, scroll);
    if (!same) enter(view);
    if (path !== '/workout' && mod('game')) setTimeout(() => maybeCelebrate(go), 650);
    return;
  }
  go('/train');
}
export const rerender = render;

// Tab-Leiste: Platin-Kapsel gleitet zum aktiven Tab
function setTab(name) {
  const tabs = $$('#tabs a');
  const pill = $('#tabs .pill');
  tabs.forEach((a, i) => {
    const on = a.dataset.tab === name;
    a.classList.toggle('on', on);
    if (on && pill) slideTo(pill, a.offsetLeft - 6, a.offsetWidth);
  });
}
window.addEventListener('resize', () => { const on = $('#tabs a.on'); if (on) setTab(on.dataset.tab); });

// Seitenwechsel: einmal sanft einblenden, markierte Zahlen zählen hoch
function enter(root) {
  if (window.Motion) blurIn(root.children);
  else { root.classList.remove('view-enter'); void root.offsetWidth; root.classList.add('view-enter'); }
  $$('[data-count]', root).forEach(ticker);
}
export const countUp = ticker;

// Leiste "Training läuft"
let barTimer;
function updateActiveBar(path) {
  const bar = $('#active-bar');
  clearInterval(barTimer);
  if (!state.active || path === '/workout') { bar.hidden = true; return; }
  bar.hidden = false;
  const tick = () => { bar.innerHTML = `<span>${html`${state.active.name}`} läuft</span><span class="d">${fmtDur(Date.now() - state.active.start)}</span>`; };
  tick();
  barTimer = setInterval(tick, 1000);
  bar.onclick = () => go('/workout');
}

// ---------- Mehr ----------
function more(el) {
  const bw = currentBW();
  const s = state.settings;
  const restLabel = (v) => (v >= 120 ? (v % 60 ? Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0') : v / 60) + ' min' : v + ' s');
  el.innerHTML = html`
    <h1>Profil</h1>
    <p class="page-sub">Deine Werte, Einstellungen und Daten</p>

    <div class="card">
      <div class="row between">
        <div><div class="muted small">Körpergewicht</div><div class="d" style="font-size:34px;font-weight:700;margin-top:2px">${bw ? fmt(bw, 1) : '–'}<span class="muted" style="font-size:16px;font-weight:500"> kg</span></div></div>
        <button class="btn primary small" id="bw-add">Eintragen</button>
      </div>
      ${state.bodyweight.length > 1 ? html`<div class="mt">${raw(lineChart(state.bodyweight.slice(-60).map((b) => ({ x: keyToDate(b.d).getTime(), y: b.kg }))))}</div>` : ''}
    </div>
    <div class="group">
      <label class="li"><div class="meta"><div class="name">Größe</div></div><input class="inp" id="pf-h" inputmode="numeric" value="${state.profile.height ?? ''}" placeholder="cm" style="width:96px;text-align:right;background:transparent;padding:6px 0"></label>
      <label class="li"><div class="meta"><div class="name">Alter</div></div><input class="inp" id="pf-a" inputmode="numeric" value="${state.profile.age ?? ''}" placeholder="Jahre" style="width:96px;text-align:right;background:transparent;padding:6px 0"></label>
    </div>
    <div class="group"><div class="li" id="pf-calc"><div class="meta"><div class="name">Kalorienbedarf</div><div class="sub">${state.settings.foodGoals.calc ? state.settings.foodGoals.kcal + ' kcal am Tag für dein Ziel' : 'Aus Gewicht, Größe, Alltag und Ziel berechnen'}</div></div>${raw(CHEV)}</div></div>
    <p class="dim small" style="margin:0 4px">Dein Gewicht braucht die Kraft-Balance, Größe und Alter der Kalorienrechner.</p>

    <div class="group"><div class="li" id="pf-onb"><div class="meta"><div class="name">Einrichtung wiederholen</div><div class="sub">Ziel, Körperdaten und Kraft-Check neu eingeben</div></div>${raw(CHEV)}</div></div>

    <h2>Darstellung</h2>
    <div class="seg theme-seg" id="theme-seg">${THEMES.map(([v, l, ico]) => html`<button data-v="${v}" class="${(s.theme || 'dark') === v ? 'on' : ''}">${raw(ico)}${l}</button>`)}</div>
    <p class="dim small" style="margin:8px 4px 0" id="theme-hint">${s.lsd ? 'LSD-Modus läuft. 5× schnell auf Auto tippen zum Beenden.' : 'Auto folgt der Einstellung deines iPhones.'}</p>

    <h2>Training</h2>
    <div class="card">
      <div class="small muted mb">Pause zwischen Sätzen</div>
      <div class="seg" id="rest-seg">${[60, 90, 120, 150, 180].map((v) => html`<button data-v="${v}" class="${s.restSec === v ? 'on' : ''}">${restLabel(v)}</button>`)}</div>
      <div class="small muted mb mt">Richtwerte für die Kraft-Balance</div>
      <div class="seg" id="sex-seg"><button data-v="m" class="${s.sex === 'm' ? 'on' : ''}">Männlich</button><button data-v="w" class="${s.sex === 'w' ? 'on' : ''}">Weiblich</button></div>
    </div>
    <div class="group">
      <label class="li"><div class="meta"><div class="name">Mitteilung, wenn die Pause vorbei ist</div><div class="sub">Auch wenn du gerade in einer anderen App bist</div></div><input type="checkbox" class="switch" id="nt-sw" ${notifyOn() ? 'checked' : ''}></label>
    </div>
    ${notifyOn() ? html`<div class="card nt-card">
      <div class="nt-step"><b>1</b><span>Lade die kostenlose App <a href="https://apps.apple.com/app/id1625396347" target="_blank" rel="noopener">ntfy</a> aus dem App Store und erlaube Mitteilungen.</span></div>
      <div class="nt-step"><b>2</b><span>Tipp in ntfy auf das Plus und trag dieses Thema ein:</span></div>
      <div class="nt-topic"><code id="nt-t">${notifyCfg().topic}</code><button class="btn small" id="nt-copy">Kopieren</button></div>
      <div class="nt-step"><b>3</b><span>Teste es. Danach kommt die Mitteilung von allein, sobald eine Pause endet und REPS nicht offen ist.</span></div>
      <button class="btn block" id="nt-test">Test-Mitteilung senden</button>
      <p class="small nt-res" id="nt-res" role="status"></p>
      <p class="dim small" style="margin:10px 0 0">Ohne Ton: iPhone-Einstellungen, Mitteilungen, ntfy, Töne aus.</p>
    </div>` : ''}

    <h2>Module</h2>
    <div class="group">${MODS.map(([k, n, d]) => html`<label class="li"><div class="meta"><div class="name">${n}</div><div class="sub">${d}</div></div><input type="checkbox" class="switch" data-mod="${k}" ${mod(k) ? 'checked' : ''}></label>`)}</div>
    <p class="dim small" style="margin:0 4px">Nutz nur, was du brauchst. Ausgeschaltetes verschwindet, deine Daten bleiben.</p>

    <h2>Privatsphäre</h2>
    <div class="card privacy"><b>Deine Daten gehören dir.</b>
      <p class="muted small" style="margin:6px 0 0;line-height:1.5">Kein Konto, keine Cloud, kein Tracking. Alles liegt nur auf diesem iPhone. Ins Internet gehen nur Suchbegriffe und Barcodes an Open Food Facts${notifyOn() ? ' und für die Pause-Mitteilung die nächste Übung an ntfy.sh' : ''}. Freunde sehen nur, was in deinem Code steht.</p></div>
    <div class="group">
      <label class="li"><div class="meta"><div class="name">App-Sperre mit PIN</div><div class="sub">Schützt Fotos, Gewicht und Ernährung vor neugierigen Blicken</div></div><input type="checkbox" class="switch" id="pin-sw" ${lockOn() ? 'checked' : ''}></label>
    </div>

    <h2>Daten</h2>
    <div class="group">
      <div class="li" id="bk-exp"><div class="meta"><div class="name">Backup exportieren</div><div class="sub">Optional mit Passwort verschlüsselt, z. B. für iCloud Drive</div></div>${raw(CHEV)}</div>
      <label class="li"><div class="meta"><div class="name">Backup importieren</div><div class="sub">Ersetzt die Daten auf diesem iPhone</div></div>${raw(CHEV)}<input type="file" accept="application/json,.json" id="bk-imp" hidden></label>
      <div class="li" id="bk-snap"><div class="meta"><div class="name">Frühere Stände</div><div class="sub">Automatische Kopien vor Updates</div></div>${raw(CHEV)}</div>
    </div>
    <p class="dim small" style="margin:0 4px">${state.workouts.filter((w) => !w.baseline).length} Trainings, ${state.plans.length} Pläne und ${Object.keys(state.food.log).length} Tage Ernährung liegen nur auf diesem Gerät.</p>

    <h2>App</h2>
    <div class="card small muted" style="line-height:1.55">
      <div class="mb" style="color:var(--p)">Version ${APP_BUILD}</div>
      In Safari über Teilen und „Zum Home-Bildschirm“ installieren. Danach startet REPS im Vollbild und läuft auch offline im Gym.
      <div class="mt dim">Übungen und Bilder: free-exercise-db (Public Domain). Lebensmittel: Open Food Facts (ODbL). Kraft-Richtwerte sind Durchschnittswerte zur Orientierung.</div>
    </div>
    <button class="btn danger block" id="reset">Alle Daten löschen</button>`;

  $('#bw-add').onclick = () => askBodyweight(() => more(el));
  $('#pf-calc').onclick = () => calorieCalc(() => more(el));
  $('#pf-onb').onclick = () => startOnboarding(() => go('/train'));
  $('#pf-h').onchange = (e) => { state.profile.height = num(e.target.value); save(); };
  $('#pf-a').onchange = (e) => { state.profile.age = num(e.target.value); save(); };
  $('#nt-sw').onchange = (e) => {
    if (e.target.checked) ensureTopic();
    state.settings.ntfy = { ...notifyCfg(), on: e.target.checked }; save(); more(el);
  };
  if ($('#nt-copy')) $('#nt-copy').onclick = async () => { try { await navigator.clipboard.writeText(notifyCfg().topic); toast('Thema kopiert'); } catch { toast('Halte das Thema gedrückt zum Kopieren'); } };
  if ($('#nt-test')) $('#nt-test').onclick = async (ev) => {
    const btn = ev.currentTarget; btn.disabled = true; btn.textContent = 'Sende …';
    let r;
    try { r = (await testNotify()) || { ok: false, status: 0, msg: 'alte Version geladen' }; } catch (e) { r = { ok: false, status: 0, msg: String(e && e.message || e) }; }
    btn.disabled = false; btn.textContent = 'Test-Mitteilung senden';
    const why = r.ok ? 'Bei ntfy angekommen. Kommt kein Banner, prüf in ntfy das Thema und ob Mitteilungen erlaubt sind.'
      : r.status === 429 ? 'ntfy hat abgelehnt: Tageslimit für dein Netz erreicht. Probier es im WLAN noch mal.'
      : r.status === 0 ? `Keine Verbindung zu ntfy.sh (${r.msg}).`
      : `ntfy hat abgelehnt (${r.status}${r.msg ? ': ' + r.msg : ''}).`;
    $('#nt-res').textContent = why; $('#nt-res').className = 'small nt-res ' + (r.ok ? 'ok' : 'bad');
  };
  $$('#rest-seg button').forEach((b) => b.onclick = () => { s.restSec = +b.dataset.v; for (const id of Object.keys(state.exSettings)) state.exSettings[id].rest = s.restSec; save(); $$('#rest-seg button').forEach((x) => x.classList.toggle('on', x === b)); });
  let autoTaps = [];
  $$('#theme-seg button').forEach((b) => b.onclick = (ev) => {
    // Easter Egg: 5× schnell auf „Auto“ = LSD-Modus an/aus
    if (b.dataset.v === 'auto') {
      const now = Date.now();
      autoTaps = autoTaps.filter((x) => now - x < 2500); autoTaps.push(now);
      if (autoTaps.length >= 5) {
        autoTaps = [];
        s.lsd = toggleLsd(ev); state.game.lsdFound = true; save();
        toast(s.lsd ? 'LSD-Modus an 🌈' : 'Willkommen zurück in der Realität');
        $('#theme-hint').textContent = s.lsd ? 'LSD-Modus läuft. 5× schnell auf Auto tippen zum Beenden.' : 'Auto folgt der Einstellung deines iPhones.';
        return;
      }
    } else autoTaps = [];
    if (s.theme === b.dataset.v) return;
    s.theme = b.dataset.v; save();
    setTheme(s.theme, ev, () => $$('#theme-seg button').forEach((x) => x.classList.toggle('on', x === b)));
  });
  $$('#sex-seg button').forEach((b) => b.onclick = () => { s.sex = b.dataset.v; save(); $$('#sex-seg button').forEach((x) => x.classList.toggle('on', x === b)); });
  $('#bk-exp').onclick = () => {
    const sh = sheet(html`<div class="pad"><h3>Backup exportieren</h3><p class="muted small">Enthält alles: Trainings, Pläne, Ernährung, Gewicht und Fotos.</p>
      <button class="btn primary block mt" id="bx-enc">Mit Passwort verschlüsseln</button>
      <button class="btn block mt" id="bx-plain">Ohne Verschlüsselung</button>
      <p class="dim tiny mt">Verschlüsselt mit AES-256. Ohne Passwort kann niemand die Datei öffnen, auch wir nicht. Passwort gut merken.</p></div>`);
    const run = async (wrap) => { sh.close(); try { const r = await exportBackup(wrap); if (r === 'downloaded') toast('Backup heruntergeladen'); } catch (e) { toast('Export fehlgeschlagen', 3000); } };
    $('#bx-plain', sh).onclick = () => run(null);
    $('#bx-enc', sh).onclick = async () => {
      sh.close();
      const pw = await askPassword('Passwort für das Backup', { confirm: true, hint: 'Mindestens 6 Zeichen. Ohne dieses Passwort lässt sich das Backup nicht wiederherstellen.' });
      if (!pw) return;
      toast('Verschlüssle …');
      run(async (text) => JSON.stringify(await encrypt(text, pw)));
    };
  };
  $('#bk-snap').onclick = () => snapshotsSheet(() => { initGame(); initTheme(state.settings.theme); initLsd(state.settings.lsd); applyMods(); render(); });
  $$('[data-mod]').forEach((c) => c.onchange = () => {
    const m = { ...(state.settings.mod || {}) };
    m[c.dataset.mod] = c.checked;
    if (m.train === false && m.food === false) { c.checked = true; toast('Training oder Ernährung muss an bleiben'); return; }
    state.settings.mod = m; save(); applyMods(); setTab('more');
  });
  $('#pin-sw').onchange = (e) => {
    if (e.target.checked) { e.target.checked = false; setPinSheet(() => more(el)); }
    else { confirmSheet('App-Sperre ausschalten?', '', 'Ausschalten').then((ok) => { if (ok) { clearPin(); toast('App-Sperre aus'); } more(el); }); }
  };
  $('#bk-imp').onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (!(await confirmSheet('Backup importieren?', 'Die Daten auf diesem iPhone werden durch das Backup ersetzt.', 'Importieren'))) return;
    try { await importBackup(f, async (obj) => { const pw = await askPassword('Backup-Passwort', { hint: 'Dieses Backup ist verschlüsselt.' }); if (!pw) throw new Error('Abgebrochen'); return decrypt(obj, pw); }); await loadExercises(); initGame(); initTheme(state.settings.theme); initLsd(state.settings.lsd); toast('Backup importiert'); render(); } catch (err) { toast(err.message, 3500); }
  };
  $('#reset').onclick = async () => {
    if (!(await confirmSheet('Alle Daten löschen?', 'Trainings, Pläne, Ernährung und Gewicht werden gelöscht. Exportier vorher ein Backup.', 'Alles löschen', true))) return;
    await resetAll(); initGame(); initTheme(state.settings.theme); initLsd(state.settings.lsd); toast('Daten gelöscht'); go('/train');
  };
}

export function askBodyweight(after) {
  const s = sheet(html`<div class="pad">
    <h3>Körpergewicht</h3>
    <div class="field mt"><input class="inp d" id="bw-in" inputmode="decimal" placeholder="85,5" value="${currentBW() ? String(currentBW()).replace('.', ',') : ''}" style="font-size:28px;font-weight:650"></div>
    <button class="btn primary block" id="bw-ok">Speichern</button></div>`);
  const inp = $('#bw-in', s);
  setTimeout(() => inp.focus(), 250);
  $('#bw-ok', s).onclick = () => {
    const v = num(inp.value);
    if (!v || v < 30 || v > 300) { toast('Gewicht zwischen 30 und 300 kg eingeben'); return; }
    setBW(v); s.close(); toast('Gewicht gespeichert'); after && after();
  };
}

// ---------- Start ----------
async function start() {
  await load();
  initLock();
  initGame();
  applyMods();
  initTheme(state.settings.theme);
  initLsd(state.settings.lsd);
  await loadExercises();
  window.addEventListener('hashchange', render);
  document.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
  document.addEventListener('click', unlockAudio, { once: true });
  render();
  train.watchRest();
  const sp = $('#splash');
  if (sp) setTimeout(() => { sp.classList.add('out'); setTimeout(() => sp.remove(), 700); }, 1200);
  if (needsOnboarding()) setTimeout(() => startOnboarding(() => render()), 1250);
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    // Neue Version: einmal automatisch neu laden (nur wenn vorher schon eine Version lief)
    const had = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register('sw.js').then((reg) => {
      // Wenn du REPS wieder öffnest (ohne es ganz zu schließen): nach einer neuen Version schauen
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
    }).catch(() => {});
  }
}
window.REPS = { state, save };
start();
