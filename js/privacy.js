// Privatsphäre: alles bleibt auf dem Gerät. Hier: verschlüsseltes Backup (AES-GCM, Schlüssel aus Passwort),
// App-Sperre mit PIN, Schnappschüsse vor Updates und Module zum Ein- und Ausschalten.
import { state, save, listSnapshots, restoreSnapshot } from './store.js';
import { $, $$, html, raw, toast, sheet, confirmSheet, fmtDate } from './util.js';

const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const ITER = 310000;

async function keyFrom(pass, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function encrypt(text, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFrom(pass, salt);
  // In Stücken kodieren, sonst sprengt String.fromCharCode bei großen Backups den Stack
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text)));
  let bin = ''; for (let i = 0; i < ct.length; i += 0x8000) bin += String.fromCharCode(...ct.subarray(i, i + 0x8000));
  return { app: 'REPS', enc: 'AES-GCM-256 / PBKDF2-SHA256', iter: ITER, salt: b64(salt), iv: b64(iv), data: btoa(bin) };
}
export async function decrypt(obj, pass) {
  const key = await keyFrom(pass, unb64(obj.salt));
  try {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(obj.iv) }, key, unb64(obj.data));
    return dec.decode(pt);
  } catch { throw new Error('Falsches Passwort'); }
}

export function askPassword(title, { confirm = false, hint = '' } = {}) {
  return new Promise((resolve) => {
    let done = false;
    const s = sheet(html`<div class="pad"><h3>${title}</h3>${hint ? html`<p class="muted small">${hint}</p>` : ''}
      <div class="field mt"><input class="inp" type="password" id="pw1" placeholder="Passwort" autocomplete="new-password"></div>
      ${confirm ? html`<div class="field"><input class="inp" type="password" id="pw2" placeholder="Passwort wiederholen" autocomplete="new-password"></div>` : ''}
      <button class="btn primary block" id="pw-ok">OK</button></div>`, { onClose: () => { if (!done) resolve(null); } });
    setTimeout(() => $('#pw1', s).focus(), 250);
    $('#pw-ok', s).onclick = () => {
      const a = $('#pw1', s).value;
      if (a.length < 6) { toast('Mindestens 6 Zeichen'); return; }
      if (confirm && a !== $('#pw2', s).value) { toast('Passwörter stimmen nicht überein'); return; }
      done = true; s.close(); resolve(a);
    };
  });
}

// ---------- App-Sperre ----------
async function hashPin(pin, salt) {
  const h = await crypto.subtle.digest('SHA-256', enc.encode(salt + ':' + pin));
  return b64(h);
}
export const lockOn = () => !!(state.settings.lock && state.settings.lock.hash);
let hiddenAt = 0;
export function initLock() {
  try { localStorage.setItem('reps-lock', lockOn() ? '1' : ''); } catch { /* privat */ }
  if (lockOn()) showLock();
  else document.documentElement.classList.remove('locked');
  document.addEventListener('visibilitychange', () => {
    if (!lockOn()) return;
    if (document.visibilityState === 'hidden') hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 60000) showLock();
  });
}
function pinPad(id) {
  return `<div class="pin-dots" id="${id}-dots"><i></i><i></i><i></i><i></i></div>
    <div class="pin-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map((k) => k === '' ? '<span></span>' : `<button data-k="${k}">${k}</button>`).join('')}</div>`;
}
function readPin(root, id, onDone) {
  let buf = '';
  const dots = $(`#${id}-dots`, root);
  const draw = () => $$('i', dots).forEach((d, i) => d.classList.toggle('on', i < buf.length));
  $$('.pin-pad button', root).forEach((b) => b.onclick = () => {
    const k = b.dataset.k;
    if (k === '⌫') buf = buf.slice(0, -1);
    else if (buf.length < 4) buf += k;
    draw();
    if (buf.length === 4) { const v = buf; setTimeout(() => { buf = ''; draw(); onDone(v, () => { dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake'); }); }, 120); }
  });
}
function showLock() {
  if ($('#lock')) return;
  document.documentElement.classList.add('locked');
  const o = document.createElement('div');
  o.id = 'lock';
  o.innerHTML = `<div class="lock-in"><div class="onb-logo" style="font-size:44px;margin:0 0 6px">REPS</div><div class="muted">PIN eingeben</div>${pinPad('lk')}
    <button class="lock-forgot" id="lk-forgot">PIN vergessen?</button></div>`;
  document.body.appendChild(o);
  let tries = 0;
  readPin(o, 'lk', async (pin, bad) => {
    const L = state.settings.lock;
    if ((await hashPin(pin, L.salt)) === L.hash) {
      o.classList.add('out'); document.documentElement.classList.remove('locked');
      setTimeout(() => o.remove(), 300);
    } else { tries++; bad(); if (tries >= 3) toast('Falsche PIN'); }
  });
  $('#lk-forgot', o).onclick = () => toast('Ohne PIN kommt niemand an die Daten, auch nicht REPS. Einziger Weg: App vom Home-Bildschirm löschen und ein Backup importieren.', 6000);
}
export function setPinSheet(after) {
  const s = sheet(html`<div class="pad center"><h3 id="pin-t">Neue PIN</h3><p class="muted small" id="pin-s">4 Ziffern. Fragt REPS beim Öffnen und nach einer Minute im Hintergrund.</p>${raw(pinPad('np'))}</div>`);
  let first = null;
  readPin(s, 'np', async (pin, bad) => {
    if (!first) { first = pin; $('#pin-t', s).textContent = 'PIN wiederholen'; return; }
    if (pin !== first) { first = null; bad(); $('#pin-t', s).textContent = 'Neue PIN'; toast('PINs waren unterschiedlich'); return; }
    const salt = b64(crypto.getRandomValues(new Uint8Array(12)));
    state.settings.lock = { salt, hash: await hashPin(pin, salt) };
    save(); try { localStorage.setItem('reps-lock', '1'); } catch { /* privat */ }
    s.close(); toast('App-Sperre an'); after && after();
  });
}
export function clearPin() { state.settings.lock = null; save(); try { localStorage.setItem('reps-lock', ''); } catch { /* privat */ } }

// ---------- Schnappschüsse ----------
export async function snapshotsSheet(after) {
  const list = await listSnapshots();
  const s = sheet(html`<div class="pad"><h3>Frühere Stände</h3><p class="muted small">Vor jedem größeren Update legt REPS automatisch eine Kopie deiner Daten auf dem iPhone ab.</p>
    ${list.length ? html`<div class="group" style="background:var(--graphite)">${list.map((x, i) => html`<div class="li" data-snap="${i}"><div class="meta"><div class="name">Stand vom ${fmtDate(x.at)}</div><div class="sub">${x.n} Trainings</div></div><span class="btn small">Zurückholen</span></div>`)}</div>`
      : html`<div class="empty small">Noch keine Schnappschüsse.</div>`}</div>`);
  $$('[data-snap]', s).forEach((r) => r.onclick = async () => {
    if (!(await confirmSheet('Diesen Stand zurückholen?', 'Deine aktuellen Daten werden durch den alten Stand ersetzt. Tipp: Exportier vorher ein Backup.', 'Zurückholen', true))) return;
    await restoreSnapshot(list[+r.dataset.snap]); s.close(); toast('Alter Stand ist zurück'); after && after();
  });
}

// ---------- Module ----------
export const MODS = [['train', 'Training', 'Pläne, Live-Training, Übungen, Fortschritt'], ['food', 'Ernährung', 'Kalorien, Barcode, Mahlzeiten-Ideen'], ['game', 'Level & Belohnungen', 'XP, Quests, Combo, Duelle, Feiern']];
export const mod = (k) => ((state.settings.mod || {})[k] !== false);
export function applyMods() {
  for (const [k] of MODS) document.body.classList.toggle('mod-no-' + k, !mod(k));
}
