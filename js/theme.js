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
