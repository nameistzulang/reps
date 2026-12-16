// Pause-Mitteilung über ntfy.sh: kommt auch, wenn REPS im Hintergrund ist
// Der Termin wird gleich beim Abhaken geplant (da läuft die App sicher) und
// wieder gelöscht, wenn REPS beim Ende der Pause offen ist. So kommt nichts doppelt.
import { state, save } from './store.js';

const HOST = 'https://ntfy.sh/';
const BUFFER = 3; // Sekunden: Zeit für die offene App, die Mitteilung vorher zu löschen

export const notifyCfg = () => state.settings.ntfy || {};
export const notifyOn = () => !!(notifyCfg().on && notifyCfg().topic);

export function ensureTopic() {
  const n = { ...notifyCfg() };
  if (!n.topic) {
    const a = new Uint8Array(14);
    crypto.getRandomValues(a);
    n.topic = 'reps-' + Array.from(a, (b) => (b % 36).toString(36)).join('');
  }
  state.settings.ntfy = n;
  save();
  return n.topic;
}

// Einfache Anfragen (Text als Body, Rest als Parameter): ntfy erlaubt CORS, also ist die Antwort lesbar
async function send(path, params, body) {
  const q = params ? '?' + new URLSearchParams(params) : '';
  try {
    const r = await fetch(HOST + path + q, { method: body == null ? 'GET' : 'POST', body: body ?? undefined });
    if (r.ok) return { ok: true, status: r.status };
    let msg = '';
    try { msg = (await r.json()).error || ''; } catch { /* kein JSON */ }
    return { ok: false, status: r.status, msg };
  } catch (e) {
    return { ok: false, status: 0, msg: String(e && e.message || e) };
  }
}

const seq = () => 'pause-' + (state.active ? state.active.id : 'x');

export function scheduleRest(endMs, text) {
  if (!notifyOn()) return;
  const at = Math.ceil(endMs / 1000) + BUFFER;
  if (at * 1000 - Date.now() < 11000) { cancelRest(); return; } // ntfy plant erst ab 10 s
  send(`${notifyCfg().topic}/${seq()}`, { at: String(at), title: 'Pause vorbei' }, text || 'Weiter geht\'s mit dem nächsten Satz.');
}

export function cancelRest() {
  if (!notifyOn()) return;
  send(`${notifyCfg().topic}/${seq()}/delete`);
}

export async function testNotify() {
  const t = notifyCfg().topic;
  if (!t) return { ok: false, status: 0, msg: 'Kein Thema' };
  return send(t, { title: 'REPS' }, 'So sieht deine Pause-Mitteilung aus.');
}
