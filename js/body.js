// Anatomische Körperkarte (vorne + hinten) als SVG.
// colors: { muscle: 'bad'|'warn'|'ok'|'strong'|'hl'|null }
const mx = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${+(200 - +x).toFixed(1)} ${y}`);

// Silhouette (linke Hälfte, wird gespiegelt) + Kopf/Hals
const SIL = [
  'M78 62 Q100 57 122 62 L140 67 Q151 72 151 86 L147 106 Q141 132 129 150 Q125 166 127 182 L129 197 Q100 208 71 197 L73 182 Q75 166 71 150 Q59 132 53 106 L49 86 Q49 72 60 67 Z',
  'M51 76 Q40 90 40 110 Q38 128 42 143 L57 143 Q61 124 61 104 Q61 90 59 80 Z',
  'M42 140 Q34 160 34 178 L36 197 L47 197 Q51 177 57 159 Q59 149 57 140 Z',
  'M72 192 Q65 220 67 250 Q69 268 73 281 Q69 302 71 332 Q73 354 77 372 L91 372 Q93 342 93 322 Q95 302 93 283 Q99 262 99 240 Q100 218 100 204 Z',
];
const SIL_C = '<ellipse cx="100" cy="28" rx="15.5" ry="19.5"/><path d="M90 42 L110 42 L112 64 L88 64 Z"/>';
const SIL_SYM = '<ellipse cx="40" cy="206" rx="7" ry="11"/><ellipse cx="84" cy="380" rx="10.5" ry="6"/>';

// [muskel, pfad, spiegeln]
const FRONT = [
  ['neck', 'M91 45 L109 45 L111 61 L89 61 Z', false],
  ['traps', 'M89 56 Q76 62 63 66 L79 69 Q87 65 92 62 Z', true],
  ['shoulders', 'M62 66 Q48 68 46 84 Q45 98 50 105 Q54 96 60 90 Q66 82 75 74 Q70 68 62 66 Z', true],
  ['chest', 'M98 72 Q86 68 75 74 Q64 84 62 97 Q66 109 80 111 Q92 111 98 105 Z', true],
  ['biceps', 'M50 101 Q44 111 44 125 Q46 137 52 141 Q58 133 58 119 Q58 105 55 99 Z', true],
  ['forearms', 'M44 143 Q38 157 38 175 Q40 189 44 195 Q50 181 54 163 Q56 151 54 143 Z', true],
  ['abs', 'M87 113 Q77 117 75 133 Q75 157 81 173 Q86 179 88 177 Z', true],
  ['abs', 'M89 113 L99 113 L99 127 L88 127 L88 114 Z', true],
  ['abs', 'M88 129 L99 129 L99 142 L88 142 Z', true],
  ['abs', 'M88 144 L99 144 L99 157 L88 157 Z', true],
  ['abs', 'M88 159 L99 159 L99 172 Q94 183 88 177 Z', true],
  ['quads', 'M74 197 Q66 223 68 249 Q72 267 82 271 Q92 269 96 251 Q98 227 96 207 Q86 205 74 197 Z', true],
  ['adductors', 'M97 206 Q92 221 94 237 L99 233 L100 207 Z', true],
  ['calves', 'M74 283 Q68 305 72 331 Q76 349 80 353 Q84 331 84 307 Q82 291 78 281 Z', true],
];
const BACK = [
  ['midback', 'M74 74 Q65 84 65 97 Q74 107 88 105 L92 89 Q86 78 74 74 Z', true],
  ['traps', 'M100 45 L108 51 Q120 59 135 66 Q118 72 110 82 L100 114 L90 82 Q82 72 65 66 Q80 59 92 51 Z', false],
  ['shoulders', 'M62 66 Q48 68 46 84 Q45 98 50 105 Q54 96 60 90 Q66 82 75 74 Q70 68 62 66 Z', true],
  ['lats', 'M66 101 Q62 119 68 139 Q76 157 92 165 L98 151 Q96 131 92 111 Q80 109 66 101 Z', true],
  ['lowerback', 'M93 140 Q90 160 92 183 L99 185 L99 136 Z', true],
  ['triceps', 'M50 97 Q42 109 42 125 Q44 139 50 143 Q58 135 58 119 Q58 105 56 97 Z', true],
  ['forearms', 'M44 143 Q38 157 38 175 Q40 189 44 195 Q50 181 54 163 Q56 151 54 143 Z', true],
  ['glutes', 'M99 187 Q84 183 74 193 Q70 211 80 223 Q92 229 99 221 Z', true],
  ['hamstrings', 'M74 227 Q70 249 74 267 L84 273 L92 271 Q98 251 97 229 Q88 233 74 227 Z', true],
  ['calves', 'M74 285 Q66 301 70 323 Q76 343 82 345 Q86 343 88 323 Q90 301 86 285 Q80 279 74 285 Z', true],
];
// Dekorlinien (nicht klickbar)
const LINES_F = 'M100 72 L100 106 M66 90 Q80 86 96 92 M84 210 Q80 240 84 266 M76 112 Q82 140 80 168';
const LINES_B = 'M100 114 L100 186 M70 112 Q80 132 90 150 M84 232 L86 268';

function silhouette() {
  return SIL.map((d) => `<path d="${d}"/><path d="${mx(d)}"/>`).join('') + SIL_C + SIL_SYM +
    SIL_SYM.replace(/cx="(\d+)"/g, (_, x) => `cx="${200 - x}"`);
}

function figure(list, colors, lines, id, mini) {
  let mus = '';
  for (const [m, d, sym] of list) {
    const c = colors[m];
    const cls = `mus ${c ? 'm-' + c : 'm-none'}`;
    mus += `<path d="${d}" data-m="${m}" class="${cls}"/>`;
    if (sym) mus += `<path d="${mx(d)}" data-m="${m}" class="${cls}"/>`;
  }
  const lmx = lines + ' ' + mx(lines).replace(/M100 /g, 'M100 ');
  return `<defs><clipPath id="clip-${id}">${silhouette()}</clipPath></defs>
    <g class="skin">${silhouette()}</g>
    <g>${mus}</g>
    ${mini ? '' : `<g class="lines"><path d="${lmx}"/></g>`}
    <rect x="0" y="0" width="200" height="400" fill="url(#shade)" clip-path="url(#clip-${id})" pointer-events="none"/>`;
}

const DEFS = `<defs>
  <radialGradient id="shade" cx="38%" cy="28%" r="80%">
    <stop offset="0" stop-color="#fff" stop-opacity=".10"/>
    <stop offset=".55" stop-color="#000" stop-opacity="0"/>
    <stop offset="1" stop-color="#000" stop-opacity=".45"/>
  </radialGradient></defs>`;

let n = 0;
export function bodySVG(colors = {}, opts = {}) {
  const k = ++n;
  if (opts.mini) {
    const back = opts.side === 'back';
    const box = opts.crop === 'legs' ? '52 176 96 214' : '34 40 132 150';
    return `<svg class="body-mini" viewBox="${box}">${DEFS}${figure(back ? BACK : FRONT, colors, '', 'm' + k, true)}</svg>`;
  }
  return `<svg class="body-map" viewBox="0 0 400 404" aria-label="Muskelkarte">${DEFS}
    <g>${figure(FRONT, colors, LINES_F, 'f' + k)}</g>
    <g transform="translate(200 0)">${figure(BACK, colors, LINES_B, 'b' + k)}</g>
    <text x="100" y="402" text-anchor="middle" class="ax lbl">VORNE</text>
    <text x="300" y="402" text-anchor="middle" class="ax lbl">HINTEN</text>
  </svg>`;
}
