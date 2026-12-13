// Darstellung: Dunkel, Hell oder wie das iPhone (auto).
// Die Wahl liegt zusätzlich im localStorage, damit index.html sie vor dem ersten Bild setzen kann.
const KEY = 'reps-theme';
const BG = { dark: '#000000', light: '#f1f1f3' };
const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
let pref = 'dark';

export const THEMES = [
  ['dark', 'Dunkel', '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>'],
  ['light', 'Hell', '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/></svg>'],
  ['auto', 'Auto', '<svg viewBox="0 0 24 24"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/></svg>'],
];

export function resolve(p = pref) {
  if (p === 'auto') return mq && mq.matches ? 'light' : 'dark';
  return p === 'light' ? 'light' : 'dark';
}
export const current = () => document.documentElement.dataset.theme || 'dark';

function paint() {
  const t = resolve();
  const root = document.documentElement;
  root.dataset.theme = t;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', BG[t]);
}

export function initTheme(p) {
  pref = p || 'dark';
  try { localStorage.setItem(KEY, pref); } catch { /* privat */ }
  paint();
}

// Umschalten mit kreisförmiger Enthüllung vom Fingertipp aus (View Transitions, sonst sofort)
export function setTheme(p, ev, extra) {
  const before = current();
  const apply = () => { initTheme(p); extra && extra(); };
  const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (resolve(p) === before || !document.startViewTransition || calm) { apply(); return; }
  const x = ev && ev.clientX != null ? ev.clientX : innerWidth / 2;
  const y = ev && ev.clientY != null ? ev.clientY : innerHeight / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const t = document.startViewTransition(apply);
  t.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 700, easing: 'cubic-bezier(.2, .8, .2, 1)', pseudoElement: '::view-transition-new(root)' },
    );
  }).catch(() => {});
}

// iPhone-Einstellung kann sich ändern, während die App offen ist oder im Hintergrund lag
if (mq) {
  const re = () => { if (pref === 'auto') paint(); };
  if (mq.addEventListener) mq.addEventListener('change', re); else if (mq.addListener) mq.addListener(re);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) re(); });
}

// ---------- LSD-Modus (Easter Egg: 5× schnell auf „Auto“) ----------
const LKEY = 'reps-lsd';
const RAINBOW = ['#ff006e', '#fb5607', '#ffbe0b', '#06d6a0', '#3a86ff', '#8338ec'];
let lsdOn = false;
const calmNow = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const lsdActive = () => lsdOn;

export function initLsd(on) {
  lsdOn = !!on;
  try { localStorage.setItem(LKEY, lsdOn ? '1' : ''); } catch { /* privat */ }
  document.documentElement.classList.toggle('lsd', lsdOn);
  let bg = document.getElementById('lsd-bg');
  if (lsdOn && !bg) {
    bg = document.createElement('div'); bg.id = 'lsd-bg'; bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML = `<i></i><i></i><i></i><svg width="0" height="0" style="position:absolute"><filter id="lsd-wave" x="-5%" y="-20%" width="110%" height="140%">
      <feTurbulence type="turbulence" baseFrequency="0.012 0.05" numOctaves="2" seed="4"><animate attributeName="baseFrequency" dur="7s" values="0.012 0.05;0.02 0.08;0.012 0.05" repeatCount="indefinite"/></feTurbulence>
      <feDisplacementMap in="SourceGraphic" scale="7"/></filter></svg>`;
    document.body.prepend(bg);
  }
  if (!lsdOn && bg) bg.remove();
}

function burst(ev) {
  if (!window.confetti || calmNow()) return;
  const x = ev && ev.clientX != null ? ev.clientX / innerWidth : 0.5;
  const y = ev && ev.clientY != null ? ev.clientY / innerHeight : 0.5;
  const base = { colors: RAINBOW, zIndex: 300, disableForReducedMotion: true, scalar: 1.15, shapes: ['star', 'circle'], ticks: 280 };
  window.confetti({ ...base, particleCount: 170, spread: 360, startVelocity: 40, origin: { x, y } });
  setTimeout(() => window.confetti({ ...base, particleCount: 80, angle: 60, spread: 70, origin: { x: 0, y: 0.75 } }), 250);
  setTimeout(() => window.confetti({ ...base, particleCount: 80, angle: 120, spread: 70, origin: { x: 1, y: 0.75 } }), 420);
}

// Schaltet um und gibt den neuen Zustand zurück
export function toggleLsd(ev) {
  const root = document.documentElement;
  const view = document.getElementById('view');
  if (!lsdOn) {
    initLsd(true);
    if (!calmNow()) { root.classList.add('lsd-in'); setTimeout(() => root.classList.remove('lsd-in'), 1400); }
    burst(ev);
    return true;
  }
  if (calmNow()) { initLsd(false); return false; }
  root.classList.add('lsd-out');
  setTimeout(() => {
    initLsd(false); root.classList.remove('lsd-out');
    if (view) { view.classList.remove('view-enter'); void view.offsetWidth; view.classList.add('view-enter'); }
  }, 650);
  return false;
}

// Regenbogen-Ringe bei jedem Tipp
document.addEventListener('pointerdown', (e) => {
  if (!lsdOn || calmNow()) return;
  const r = document.createElement('div'); r.className = 'lsd-ripple';
  r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
  document.body.appendChild(r); setTimeout(() => r.remove(), 800);
}, { passive: true });
