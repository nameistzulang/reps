// Kleine Helfer für DOM, Formatierung und Datum
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

// Tagged Template: Werte werden escaped, außer sie sind mit raw() markiert oder Arrays von raw
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(s);
export function html(strings, ...vals) {
  let out = '';
  strings.forEach((s, i) => {
    out += s;
    if (i < vals.length) out += val(vals[i]);
  });
  return raw(out);
}
function val(v) {
  if (v == null || v === false) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(val).join('');
  return esc(v);
}

export const uid = (p = '') => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export const num = (v) => {
  if (v == null || v === '') return null;
  const n = parseFloat(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
export const fmt = (n, d = 1) => {
  if (n == null || !Number.isFinite(n)) return '–';
  const r = Math.round(n * 10 ** d) / 10 ** d;
  return r.toLocaleString('de-DE', { maximumFractionDigits: d });
};
export const fmtKg = (n) => (n == null ? '–' : fmt(n, 2) + ' kg');

export const todayKey = (d = new Date()) => {
  const z = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
export const keyToDate = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k, n) => { const d = keyToDate(k); d.setDate(d.getDate() + n); return todayKey(d); };

const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const MON = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
export const fmtDate = (ts, withWd = true) => {
  const d = new Date(ts);
  return `${withWd ? WD[d.getDay()] + ', ' : ''}${d.getDate()}. ${MON[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`;
};
export const fmtDayKey = (k) => {
  const t = todayKey();
  if (k === t) return 'Heute';
  if (k === addDays(t, -1)) return 'Gestern';
  if (k === addDays(t, 1)) return 'Morgen';
  return fmtDate(keyToDate(k));
};
export const fmtDur = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const z = (x) => String(x).padStart(2, '0');
  return h ? `${h}:${z(m)}:${z(sec)}` : `${z(m)}:${z(sec)}`;
};
export const fmtMin = (ms) => {
  const m = Math.round(ms / 60000);
  return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
};

// Wochenbeginn (Montag) als Timestamp
export const weekStart = (ts) => {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
};

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

let toastTimer;
export function toast(msg, ms = 2200) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

// Bottom-Sheet / Modal. content: html-Raw. Gibt Element zurück; onClose optional
export function sheet(content, { full = false, onClose } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'sheet-wrap';
  wrap.innerHTML = `<div class="sheet-bg"></div><div class="sheet ${full ? 'full' : ''}">${full ? '' : '<div class="grip"></div>'}${content}</div>`;
  document.body.appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('open'));
  const close = () => {
    wrap.classList.remove('open');
    setTimeout(() => wrap.remove(), 250);
    onClose && onClose();
  };
  wrap.close = close;
  wrap.querySelector('.sheet-bg').addEventListener('click', close);
  wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
  return wrap;
}

export function confirmSheet(title, text, okLabel = 'OK', danger = false) {
  return new Promise((resolve) => {
    let done = false;
    const s = sheet(`<div class="pad"><h3>${esc(title)}</h3>${text ? `<p class="muted">${esc(text)}</p>` : ''}
      <div class="row gap mt"><button class="btn ghost grow" data-no>Abbrechen</button>
      <button class="btn grow ${danger ? 'danger' : 'primary'}" data-ok>${esc(okLabel)}</button></div></div>`,
      { onClose: () => { if (!done) resolve(false); } });
    s.querySelector('[data-ok]').onclick = () => { done = true; resolve(true); s.close(); };
    s.querySelector('[data-no]').onclick = () => { done = true; resolve(false); s.close(); };
  });
}

// Kleines SVG-Liniendiagramm. pts: [{x: timestamp, y: number}]
export function lineChart(pts, { h = 150, unit = '', color = 'currentColor' } = {}) {
  if (!pts.length) return '<div class="empty small">Noch keine Daten</div>';
  const W = 340, H = h, pl = 34, pr = 10, pt = 12, pb = 22;
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  let x0 = Math.min(...xs), x1 = Math.max(...xs);
  if (x0 === x1) { x0 -= 864e5; x1 += 864e5; }
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  const padY = (y1 - y0) * 0.15 || Math.max(1, y1 * 0.05);
  y0 -= padY; y1 += padY;
  const X = (x) => pl + ((x - x0) / (x1 - x0)) * (W - pl - pr);
  const Y = (y) => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join('');
  const area = `${d}L${X(pts.at(-1).x).toFixed(1)},${H - pb}L${X(pts[0].x).toFixed(1)},${H - pb}Z`;
  const gid = 'g' + Math.random().toString(36).slice(2, 7);
  const ticks = [y0 + padY, (y0 + y1) / 2, y1 - padY];
  const d0 = new Date(x0), d1 = new Date(x1);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    ${ticks.map((t) => `<line x1="${pl}" x2="${W - pr}" y1="${Y(t)}" y2="${Y(t)}" class="grid"/><text x="${pl - 5}" y="${Y(t) + 3}" text-anchor="end" class="ax">${fmt(t, t < 10 ? 1 : 0)}</text>`).join('')}
    <path d="${area}" fill="url(#${gid})"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.length <= 40 ? pts.map((p) => `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="2.8" fill="${color}"/>`).join('') : ''}
    <text x="${pl}" y="${H - 6}" class="ax">${d0.getDate()}.${d0.getMonth() + 1}.</text>
    <text x="${W - pr}" y="${H - 6}" text-anchor="end" class="ax">${d1.getDate()}.${d1.getMonth() + 1}.</text>
  </svg>${unit ? `<div class="chart-unit">${esc(unit)}</div>` : ''}`;
}

export function barChart(items, { h = 130, color = 'currentColor' } = {}) {
  // items: [{label, v}]
  const W = 340, H = h, pb = 20, pt = 14;
  const max = Math.max(1, ...items.map((i) => i.v));
  const bw = (W - 10) / items.length;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
    ${items.map((it, i) => {
      const bh = (it.v / max) * (H - pb - pt);
      const x = 5 + i * bw + bw * 0.18, w = bw * 0.64, y = H - pb - bh;
      return `<rect x="${x}" y="${y}" width="${w}" height="${Math.max(bh, 1)}" rx="3" fill="${color}" opacity="${i === items.length - 1 ? 1 : 0.55}"/>
        ${it.v ? `<text x="${x + w / 2}" y="${y - 3}" text-anchor="middle" class="ax">${fmt(it.v, 0)}</text>` : ''}
        <text x="${x + w / 2}" y="${H - 5}" text-anchor="middle" class="ax">${esc(it.label)}</text>`;
    }).join('')}
  </svg>`;
}

// Bild verkleinern (für eigene Übungsfotos)
export function fileToDataURL(file, max = 420) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = reject;
    img.src = url;
  });
}

// Kurzer Signalton (Pausentimer)
let actx;
export function unlockAudio() {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch { /* egal */ }
}
export function beep(times = 2) {
  try {
    unlockAudio();
    if (!actx) return;
    for (let i = 0; i < times; i++) {
      const o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = 880; o.type = 'sine';
      const t = actx.currentTime + i * 0.28;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + 0.24);
    }
    navigator.vibrate && navigator.vibrate([200, 100, 200]);
  } catch { /* egal */ }
}
