// Freunde & Duelle – Wettkampf ohne Cloud.
// Jeder hat einen Vergleichs-Code (QR oder Text). Er enthält nur Name, Level, Ränge und Wochenwerte –
// kein Körpergewicht, keine Gewichte, keine Fotos, keine Ernährung im Detail. Freunde liegen nur lokal.
import { state, save } from './store.js';
import { MUSCLES } from './data.js';
import { $, $$, html, raw, toast, sheet, confirmSheet, weekStart } from './util.js';
import { game, fresh, stepLabel, titleFor, TIERS } from './game.js';
import { emblem, ICO } from './rewards.js';

const ORDER = ['chest', 'shoulders', 'lats', 'midback', 'traps', 'lowerback', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves'];
const PREFIX = 'REPS1.';
const HEX = '0123456789abcdef';
const DAY = 864e5;

// FNV-1a, nur gegen Tippfehler/abgeschnittene Codes
const sum = (str) => { let h = 0x811c9dc5; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36).slice(-4); };
const b64e = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export function myCode() {
  const G = fresh();
  const ws = weekStart(Date.now()), wk = G.wk[ws] || {};
  const steps = ORDER.map((m) => (G.ranks[m] ? HEX[Math.min(15, G.ranks[m].step)] : '-')).join('');
  const arr = [state.game.uid, (state.settings.name || 'Ich').slice(0, 20), G.L, G.xp, G.streak, ws, wk.sessions || 0, wk.ghosts || 0, wk.prs || 0, Math.round(wk.xp || 0), steps, Date.now()];
  const j = JSON.stringify(arr);
  return PREFIX + b64e(j) + '.' + sum(j);
}

export function decode(text) {
  const m = String(text || '').match(/REPS1\.([A-Za-z0-9_-]+)\.([a-z0-9]{1,4})/);
  if (!m) throw new Error('Kein REPS-Code gefunden');
  let j;
  try { j = b64d(m[1]); } catch { throw new Error('Code ist beschädigt'); }
  if (sum(j) !== m[2]) throw new Error('Code ist unvollständig. Bitte komplett kopieren.');
  const a = JSON.parse(j);
  const steps = {};
  ORDER.forEach((mu, i) => { const c = a[10][i]; if (c && c !== '-') steps[mu] = HEX.indexOf(c); });
  return { uid: a[0], name: a[1], L: a[2], xp: a[3], streak: a[4], ws: a[5], sessions: a[6], ghosts: a[7], prs: a[8], xpWeek: a[9], steps, at: a[11] };
}

function me() {
  const G = game();
  const ws = weekStart(Date.now()), wk = G.wk[ws] || {};
  const steps = {}; for (const m of ORDER) if (G.ranks[m]) steps[m] = G.ranks[m].step;
  return { uid: state.game.uid, name: state.settings.name || 'Du', me: true, L: G.L, xp: G.xp, streak: G.streak, ws, sessions: wk.sessions || 0, ghosts: wk.ghosts || 0, prs: wk.prs || 0, xpWeek: Math.round(wk.xp || 0), steps, at: Date.now() };
}

export function addFriend(text) {
  const f = decode(text);
  if (f.uid === state.game.uid) throw new Error('Das ist dein eigener Code');
  state.friends ||= [];
  const i = state.friends.findIndex((x) => x.uid === f.uid);
  if (i >= 0) {
    if (state.friends[i].at > f.at) throw new Error(`Du hast schon einen neueren Stand von ${f.name}`);
    state.friends[i] = f;
  } else state.friends.push(f);
  save();
  return { f, updated: i >= 0 };
}

const ago = (ts) => {
  const d = Math.floor((Date.now() - ts) / DAY);
  return d <= 0 ? 'Stand heute' : d === 1 ? 'Stand gestern' : `Stand vor ${d} Tagen`;
};
const curWeek = (p) => p.ws === weekStart(Date.now());
const weekXp = (p) => (curWeek(p) ? p.xpWeek : 0);

// Duell: Muskel für Muskel, fair relativ zum Körpergewicht
function duel(a, b) {
  let wa = 0, wb = 0;
  const rows = ORDER.filter((m) => a.steps[m] != null || b.steps[m] != null).map((m) => {
    const x = a.steps[m], y = b.steps[m];
    const win = x == null ? 'b' : y == null ? 'a' : x > y ? 'a' : y > x ? 'b' : '=';
    if (win === 'a') wa++; else if (win === 'b') wb++;
    return { m, x, y, win };
  });
  return { rows, wa, wb };
}

export function duelCard() {
  const fr = state.friends || [];
  if (!fr.length) return html`<div class="group"><div class="li" id="fr-open">${raw(`<div class="fr-ico">${ICO.duel}</div>`)}<div class="meta"><div class="name">Freunde herausfordern</div><div class="sub">Fairer Vergleich eurer Ränge, ohne Cloud</div></div>${raw('<svg class="chev" viewBox="0 0 8 13"><path d="M1.5 1.5l5 5-5 5"/></svg>')}</div></div>`;
  const all = [me(), ...fr].sort((x, y) => weekXp(y) - weekXp(x) || y.xp - x.xp);
  const pos = all.findIndex((p) => p.me) + 1;
  return html`<h2>Wochen-Duell <button class="act" id="fr-open">Alle</button></h2>
    <div class="group board">${all.slice(0, 4).map((p, i) => html`<div class="li ${p.me ? 'me' : ''}" ${p.me ? '' : raw(`data-fr="${p.uid}"`)}><div class="pos">${i + 1}</div>
      <div class="meta"><div class="name">${p.me ? 'Du' : p.name}</div><div class="sub">Level ${p.L}, ${curWeek(p) ? `${p.sessions} ${p.sessions === 1 ? 'Training' : 'Trainings'}` : 'noch kein Stand diese Woche'}</div></div>
      <div class="pts">${weekXp(p).toLocaleString('de-DE')}<small> XP</small></div></div>`)}</div>
    ${pos > 4 ? html`<p class="dim small" style="margin:0 6px">Du bist auf Platz ${pos} von ${all.length}.</p>` : ''}`;
}

// ---------- Seite ----------
let tab = 'week';
export function friendsPage(el, go) {
  const fr = state.friends || [];
  const all = [me(), ...fr];
  const sorted = tab === 'week' ? all.sort((x, y) => weekXp(y) - weekXp(x) || y.xp - x.xp)
    : tab === 'rank' ? all.sort((x, y) => avgStep(y) - avgStep(x)) : all.sort((x, y) => y.xp - x.xp);
  el.innerHTML = html`<div class="top"><button class="iconbtn" id="fr-back" aria-label="Zurück">${raw(ICO.back)}</button><div class="title-s">Freunde</div><div style="width:44px"></div></div>
    <h1>Duelle</h1>
    <p class="page-sub">Ihr tauscht einen Code, mehr nicht. Kein Konto, keine Cloud. Ränge sind relativ zum Körpergewicht, also gewinnt der Stärkere, nicht der Schwerere.</p>
    <div class="seg" id="fr-tab"><button data-t="week" class="${tab === 'week' ? 'on' : ''}">Diese Woche</button><button data-t="rank" class="${tab === 'rank' ? 'on' : ''}">Kraft</button><button data-t="xp" class="${tab === 'xp' ? 'on' : ''}">Gesamt</button></div>
    <div class="group board mt">${sorted.map((p, i) => {
      const v = tab === 'week' ? weekXp(p).toLocaleString('de-DE') + ' XP' : tab === 'rank' ? (avgStep(p) == null ? '–' : stepLabel(Math.floor(avgStep(p)))) : 'Lv ' + p.L;
      return html`<div class="li ${p.me ? 'me' : ''}" ${p.me ? '' : raw(`data-fr="${p.uid}"`)}><div class="pos">${i + 1}</div>
        <div class="meta"><div class="name">${p.me ? 'Du' : p.name}</div><div class="sub">${p.me ? `Level ${p.L}, ${titleFor(p.L)}` : `Level ${p.L}, ${ago(p.at)}`}</div></div>
        <div class="pts">${v}</div></div>`;
    })}</div>
    ${fr.length ? '' : html`<div class="card muted small">Noch keine Freunde. Zeig deinen QR-Code im Gym oder schick deinen Code per WhatsApp. Dein Freund fügt ihn in REPS ein, und umgekehrt.</div>`}
    <h2>Dein Code</h2>
    <div class="card qr-card">
      <div class="qr" id="qr"></div>
      <div class="muted small center" style="margin-top:12px">Teilt nur Name, Level, Ränge und Wochenwerte. Kein Gewicht, keine Fotos, kein Essen.</div>
      ${state.settings.name ? '' : html`<div class="field mt"><input class="inp" id="fr-name" placeholder="Dein Name für Freunde" maxlength="20"></div>`}
      <div class="row gap mt"><button class="btn primary grow" id="fr-share">${raw(ICO.share)} Senden</button><button class="btn grow" id="fr-copy">Kopieren</button></div>
    </div>
    <h2>Freund hinzufügen</h2>
    <div class="row gap"><button class="btn grow" id="fr-scan">QR scannen</button><button class="btn grow" id="fr-paste">Code einfügen</button></div>
    <p class="dim small" style="margin:10px 6px 0">Codes sind Momentaufnahmen. Für einen neuen Stand schickt ihr euch einfach wieder den Code, er ersetzt den alten.</p>`;
  $('#fr-back').onclick = () => (history.length > 1 ? history.back() : go('/train'));
  $$('#fr-tab button').forEach((b) => b.onclick = () => { tab = b.dataset.t; friendsPage(el, go); });
  const nm = $('#fr-name'); if (nm) nm.onchange = () => { state.settings.name = nm.value.trim(); save(); drawQR(); };
  const drawQR = () => {
    const box = $('#qr'); if (!box) return;
    const code = myCode();
    box.dataset.code = code;
    try { const svg = new window.ZXing.BrowserQRCodeSvgWriter().write(code, 230, 230); box.innerHTML = ''; box.appendChild(svg); }
    catch { box.innerHTML = `<div class="small" style="word-break:break-all;color:#000">${code}</div>`; }
  };
  drawQR();
  $('#fr-share').onclick = async () => {
    if (!state.settings.name) { toast('Trag erst deinen Namen ein'); $('#fr-name')?.focus(); return; }
    const code = myCode();
    const text = `Duell in REPS? Ich bin Level ${game().L}. Füg meinen Code ein (Freunde → Code einfügen):\n${code}`;
    if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    copy(code);
  };
  $('#fr-copy').onclick = () => copy(myCode());
  $('#fr-paste').onclick = () => pasteSheet(() => friendsPage(el, go));
  $('#fr-scan').onclick = () => scanSheet(() => friendsPage(el, go));
  $$('[data-fr]', el).forEach((r) => r.onclick = () => duelSheet(r.dataset.fr, () => friendsPage(el, go)));
}
const avgStep = (p) => { const v = Object.values(p.steps || {}); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

async function copy(code) {
  try { await navigator.clipboard.writeText(code); toast('Code kopiert'); }
  catch { toast('Kopieren ging nicht, nutz „Code senden“'); }
}

function pasteSheet(after) {
  const s = sheet(html`<div class="pad"><h3>Code einfügen</h3><p class="muted small">Füg die ganze Nachricht ein, REPS findet den Code darin.</p>
    <textarea class="inp" id="fr-in" rows="4" placeholder="REPS1.…" style="width:100%;resize:none"></textarea>
    <button class="btn primary block mt" id="fr-ok">Hinzufügen</button></div>`);
  setTimeout(async () => {
    const ta = $('#fr-in', s); ta.focus();
    try { const t = await navigator.clipboard.readText(); if (t && t.includes('REPS1.')) ta.value = t; } catch { /* keine Berechtigung */ }
  }, 250);
  $('#fr-ok', s).onclick = () => {
    try { const r = addFriend($('#fr-in', s).value); s.close(); toast(r.updated ? `${r.f.name} aktualisiert` : `${r.f.name} hinzugefügt`); after(); duelSheet(r.f.uid, after); }
    catch (e) { toast(e.message, 3000); }
  };
}

let qrReader = null;
function scanSheet(after) {
  const stop = () => { try { qrReader && qrReader.reset(); } catch { /* egal */ } qrReader = null; };
  const s = sheet(html`<div class="pad"><h3>QR-Code scannen</h3><div class="scanner"><video id="qr-cam" playsinline muted autoplay></video><div class="frame sq"></div></div>
    <p class="muted small center" id="qr-msg">QR-Code deines Freundes in den Rahmen halten</p></div>`, { onClose: stop });
  const msg = $('#qr-msg', s);
  if (!window.ZXing || !navigator.mediaDevices) { msg.textContent = 'Kamera nicht verfügbar. Nutz „Code einfügen“.'; return; }
  let done = false;
  try {
    qrReader = new window.ZXing.BrowserQRCodeReader(300);
    qrReader.decodeFromConstraints({ video: { facingMode: 'environment' } }, $('#qr-cam', s), (res) => {
      if (!res || done) return;
      try { const r = addFriend(res.getText()); done = true; stop(); s.close(); toast(r.updated ? `${r.f.name} aktualisiert` : `${r.f.name} hinzugefügt`); after(); duelSheet(r.f.uid, after); }
      catch (e) { msg.textContent = e.message; }
    }).catch((e) => { msg.textContent = e && e.name === 'NotAllowedError' ? 'Kamera-Zugriff verweigert. In den iOS-Einstellungen erlauben.' : 'Kamera konnte nicht starten.'; });
  } catch { msg.textContent = 'Scanner konnte nicht starten.'; }
}

function duelSheet(uid, after) {
  const f = (state.friends || []).find((x) => x.uid === uid);
  if (!f) return;
  const a = me();
  const d = duel(a, f);
  const lead = d.wa > d.wb ? 'Du führst' : d.wb > d.wa ? `${f.name} führt` : 'Unentschieden';
  const wk = curWeek(f);
  const cmp = (l, x, y) => html`<div class="cmp"><b class="${x > y ? 'w' : ''}">${x.toLocaleString('de-DE')}</b><span>${l}</span><b class="${y > x ? 'w' : ''}">${y.toLocaleString('de-DE')}</b></div>`;
  const s = sheet(html`<div class="pad duel-sheet">
    <div class="vs-head"><div><b>Du</b><span>Level ${a.L}</span></div><div class="score"><b class="${d.wa >= d.wb ? 'w' : ''}">${d.wa}</b><i>:</i><b class="${d.wb >= d.wa ? 'w' : ''}">${d.wb}</b></div><div><b>${f.name}</b><span>Level ${f.L}</span></div></div>
    <p class="center muted small" style="margin:4px 0 14px">${lead} im Kraft-Duell, Muskel für Muskel. ${ago(f.at)}.</p>
    <div class="duel-rows">${d.rows.map((r) => html`<div class="dr ${r.win === 'a' ? 'wa' : r.win === 'b' ? 'wb' : ''}">
      <div class="side">${r.x == null ? raw('<span class="none">–</span>') : raw(emblem(Math.min(5, Math.floor(r.x / 3)), r.x >= 15 ? 0 : r.x % 3, 30))}</div>
      <div class="mid"><b>${MUSCLES[r.m]}</b><span>${r.x == null ? '–' : stepLabel(r.x)} gegen ${r.y == null ? '–' : stepLabel(r.y)}</span></div>
      <div class="side">${r.y == null ? raw('<span class="none">–</span>') : raw(emblem(Math.min(5, Math.floor(r.y / 3)), r.y >= 15 ? 0 : r.y % 3, 30))}</div></div>`)}</div>
    <h3 class="mt">Diese Woche</h3>
    ${wk ? html`<div class="cmps">${cmp('XP', a.xpWeek, f.xpWeek)}${cmp('Trainings', a.sessions, f.sessions)}${cmp('Ghost geschlagen', a.ghosts, f.ghosts)}${cmp('Rekorde', a.prs, f.prs)}${cmp('Wochen Rhythmus', a.streak, f.streak)}</div>`
      : html`<p class="muted small">Von ${f.name} gibt's noch keinen Stand aus dieser Woche. Lass dir den Code neu schicken.</p>`}
    <button class="btn danger block mt" id="fr-del">${f.name} entfernen</button></div>`);
  $('#fr-del', s).onclick = async () => {
    if (!(await confirmSheet(`${f.name} entfernen?`, 'Nur auf deinem iPhone. Du kannst den Code jederzeit wieder einfügen.', 'Entfernen', true))) return;
    state.friends = state.friends.filter((x) => x.uid !== uid); save(); s.close(); after();
  };
}
