// Bewegung: Federn und Zahlen-Ticker über Motion (motion.dev), Konfetti über canvas-confetti.
// Alles fällt still auf CSS zurück, wenn die Bibliotheken fehlen oder „Bewegung reduzieren“ an ist.
const M = () => window.Motion;
const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = [0.16, 1, 0.3, 1];

export function springPop(el, from = 0.55) {
  if (!el || !M() || calm()) return;
  M().animate(el, { scale: [from, 1] }, { type: 'spring', stiffness: 560, damping: 15 });
}

export function bump(el) {
  if (!el || !M() || calm()) return;
  M().animate(el, { scale: [1, 1.018, 1] }, { duration: 0.45, ease: EASE });
}

export function slideTo(el, x, width) {
  if (!el) return;
  if (!M() || calm()) { el.style.transform = `translateX(${x}px)`; el.style.width = width + 'px'; return; }
  M().animate(el, { x, width }, { type: 'spring', stiffness: 380, damping: 32 });
}

// Einblenden mit leichter Unschärfe, gestaffelt – nur für das, was beim Seitenwechsel sichtbar ist
export function blurIn(els) {
  const list = [...els].filter((e) => e.getBoundingClientRect().top < window.innerHeight);
  if (!list.length || !M() || calm()) return;
  M().animate(list, { opacity: [0, 1], y: [14, 0], filter: ['blur(6px)', 'blur(0px)'] },
    { delay: M().stagger(0.045), duration: 0.55, ease: EASE });
}

export function ticker(el) {
  const to = +el.dataset.count, dec = +(el.dataset.dec || 0);
  const out = (v) => { el.textContent = v.toLocaleString('de-DE', { minimumFractionDigits: dec, maximumFractionDigits: dec }); };
  if (!to) return;
  if (!M() || calm()) { out(to); return; }
  out(0);
  M().animate(0, to, { duration: 1.2, ease: EASE, onUpdate: out });
}

export function celebrate(big = false) {
  if (!window.confetti || calm()) return;
  const colors = document.documentElement.classList.contains('lsd')
    ? ['#ff006e', '#fb5607', '#ffbe0b', '#06d6a0', '#3a86ff', '#8338ec']
    : document.documentElement.dataset.theme === 'light'
    ? ['#0d0d0f', '#2e2e33', '#5c5d63', '#8e8e95', '#c4c4ca']
    : ['#ffffff', '#e8e8eb', '#b9b9bf', '#8a8a90', '#5c5c62'];
  const base = { colors, ticks: 260, gravity: 0.9, scalar: 0.95, disableForReducedMotion: true, zIndex: 300 };
  window.confetti({ ...base, particleCount: big ? 140 : 70, spread: big ? 95 : 70, startVelocity: big ? 46 : 36, origin: { x: 0.5, y: 0.28 } });
  if (big) {
    setTimeout(() => window.confetti({ ...base, particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.6 } }), 220);
    setTimeout(() => window.confetti({ ...base, particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.6 } }), 380);
  }
}
