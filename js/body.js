// Körperkarte: illustrierter Körper (vorne/hinten) mit farbigen Muskel-Overlays.
// colors: { muscle: 'bad'|'warn'|'ok'|'strong'|'hl'|null }
const W = 954, H = 800;
const CF = 486, CB = 1460; // Spiegelachsen *2 (vorne x≈243, hinten x≈730)

const P = (pts) => 'M' + pts.map((p) => p.join(' ')).join(' L') + ' Z';
const mir = (pts, c) => pts.map(([x, y]) => [c - x, y]);

// [muskel, punkte, spiegelachse|null]
const FRONT = [
  ['traps', [[205, 236], [168, 256], [122, 272], [162, 283], [214, 262]], CF],
  ['shoulders', [[122, 272], [80, 282], [50, 310], [40, 350], [44, 396], [62, 390], [86, 360], [110, 330], [134, 300], [150, 284]], CF],
  ['chest', [[243, 290], [202, 280], [152, 287], [120, 305], [106, 340], [110, 378], [132, 402], [176, 410], [216, 400], [243, 388]], CF],
  ['biceps', [[62, 392], [45, 410], [40, 452], [46, 500], [60, 530], [88, 522], [104, 484], [108, 434], [100, 404], [86, 384]], CF],
  ['forearms', [[42, 540], [29, 580], [24, 640], [30, 700], [46, 730], [66, 720], [86, 662], [96, 602], [90, 548], [66, 532]], CF],
  ['abs', [[207, 406], [279, 406], [289, 470], [287, 560], [275, 600], [243, 626], [211, 600], [199, 560], [197, 470]], null],
  ['abs', [[196, 420], [166, 416], [151, 452], [153, 520], [166, 590], [198, 612], [204, 560], [197, 480]], CF],
];
const BACK = [
  ['midback', [[640, 310], [604, 350], [598, 392], [622, 422], [668, 426], [696, 382], [702, 342], [682, 312]], CB],
  ['traps', [[730, 192], [770, 222], [850, 280], [800, 302], [766, 352], [746, 440], [730, 470], [714, 440], [694, 352], [660, 302], [610, 280], [690, 222]], null],
  ['shoulders', [[610, 280], [566, 290], [536, 320], [528, 370], [540, 412], [570, 386], [600, 352], [640, 312]], CB],
  ['lats', [[600, 396], [590, 442], [604, 500], [640, 560], [690, 600], [716, 590], [712, 520], [700, 462], [670, 426], [622, 422]], CB],
  ['lowerback', [[700, 502], [760, 502], [775, 562], [770, 622], [730, 642], [690, 622], [685, 562]], null],
  ['triceps', [[536, 402], [522, 442], [520, 500], [530, 542], [556, 546], [576, 500], [580, 442], [570, 398]], CB],
  ['forearms', [[520, 552], [508, 602], [505, 662], [515, 720], [535, 732], [556, 700], [570, 640], [572, 582], [558, 550]], CB],
];

function overlay(list, colors) {
  let tint = '', glow = '';
  for (const [m, pts, axis] of list) {
    const shapes = [pts]; if (axis) shapes.push(mir(pts, axis));
    const c = colors[m];
    for (const s of shapes) {
      const d = P(s);
      tint += `<path d="${d}" data-m="${m}" class="ov ${c ? 'm-' + c : 'm-none'}"/>`;
      if (c && c !== 'hl') glow += `<path d="${d}" class="gl g-${c}"/>`;
      if (c === 'strong') tint += `<path d="${d}" class="ov-lift"/>`;
    }
  }
  return { tint, glow };
}

let n = 0;
// opts.box: 'x y w h' – Ausschnitt für die Gruppen-Kacheln
export function bodySVG(colors = {}, opts = {}) {
  const id = 'bm' + (++n);
  const f = overlay(FRONT, colors), b = overlay(BACK, colors);
  const box = opts.box || `0 0 ${W} ${H}`;
  return `<svg class="${opts.box ? 'body-mini' : 'body-map'}" viewBox="${box}" preserveAspectRatio="xMidYMid slice">
    <defs><filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter></defs>
    <image href="img/body.jpg" x="0" y="0" width="${W}" height="${H}"/>
    <g class="glows" filter="url(#${id})">${f.glow}${b.glow}</g>
    <g class="tints">${f.tint}${b.tint}</g>
    ${opts.box ? '' : `<text x="243" y="790" text-anchor="middle" class="lbl">FRONT</text><text x="730" y="790" text-anchor="middle" class="lbl">BACK</text>`}
  </svg>`;
}

// Kachel-Ausschnitte (x y w h im Bild)
export const MINI_BOX = {
  Brust: '95 250 296 190', Schultern: '20 230 446 220', Rücken: '560 200 340 450',
  Arme: '0 360 486 380', Bauch: '140 390 206 250',
};

// Beine: stilisierte Beine (vorne + hinten), da sie im Bild von der Hose verdeckt sind
const LEGS_F = [
  ['quads', 'M30 6 Q18 40 21 82 Q26 104 40 108 Q54 106 58 82 Q60 44 56 12 Q44 10 30 6 Z'],
  ['adductors', 'M58 14 Q52 40 55 66 L62 60 L63 16 Z'],
  ['calves', 'M26 124 Q18 152 23 186 Q28 208 35 212 Q41 186 41 154 Q39 134 33 122 Z'],
];
const LEGS_B = [
  ['glutes', 'M63 0 Q40 -4 28 12 Q24 34 38 44 Q54 50 63 40 Z'],
  ['hamstrings', 'M28 48 Q22 76 27 102 L40 110 L52 106 Q60 80 59 52 Q46 56 28 48 Z'],
  ['calves', 'M26 124 Q16 146 21 174 Q28 198 37 200 Q43 196 45 172 Q47 146 41 124 Q34 118 26 124 Z'],
];
const mx = (d, c) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${c - x} ${y}`);
export function legsSVG(colors = {}) {
  const part = (list, dx) => list.map(([m, d]) => {
    const cl = `leg ${colors[m] ? 'm-' + colors[m] : 'm-none'}`;
    return `<path d="${d}" transform="translate(${dx} 0)" data-m="${m}" class="${cl}"/><path d="${mx(d, 126)}" transform="translate(${dx} 0)" data-m="${m}" class="${cl}"/>`;
  }).join('');
  return `<svg class="legs-map" viewBox="-4 -6 300 222">${part(LEGS_F, 0)}${part(LEGS_B, 166)}</svg>`;
}
