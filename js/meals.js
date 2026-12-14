// Mahlzeiten-Ideen: proteinreiche Gerichte mit ungefähren Nährwerten pro Portion.
// Werte sind gerundete Richtwerte aus üblichen Supermarkt-Produkten ("ca."), keine Laborwerte.
import { state, save } from './store.js';
import { $, $$, html, raw, toast, sheet, fmt, uid, todayKey } from './util.js';

// t: b Frühstück, l Mittag, d Abend, s Snack · mp: Meal-Prep geeignet · eco: günstig · veg: vegetarisch
export const MEALS_DB = [
  { id: 'oats', n: 'Protein-Overnight-Oats', t: ['b'], min: 5, eco: 1, veg: 1, kcal: 480, p: 36, c: 64, f: 7,
    ing: ['60 g Haferflocken', '200 g Skyr', '150 ml Milch (1,5 %)', '100 g Beeren (TK geht)', '1 TL Honig'],
    st: ['Alles in ein Glas, umrühren.', 'Über Nacht in den Kühlschrank.', 'Morgens Beeren drauf, fertig.'] },
  { id: 'wrap-egg', n: 'Rührei-Wrap', t: ['b', 'l'], min: 10, veg: 1, kcal: 510, p: 36, c: 34, f: 25,
    ing: ['3 Eier', '1 Vollkorn-Wrap', '30 g Käse light', 'Handvoll Spinat', '1 Tomate'],
    st: ['Eier mit Spinat in der Pfanne stocken lassen.', 'Wrap kurz in der Pfanne erwärmen.', 'Rührei, Käse und Tomate einrollen.'] },
  { id: 'quark-bowl', n: 'Quark-Bowl mit Banane', t: ['b', 's'], min: 3, eco: 1, veg: 1, kcal: 410, p: 34, c: 53, f: 6,
    ing: ['250 g Magerquark', '1 Banane', '30 g Granola', 'etwas Milch zum Cremigrühren', 'Zimt'],
    st: ['Quark mit einem Schuss Milch glatt rühren.', 'Banane schneiden, mit Granola und Zimt drauf.'] },
  { id: 'pancakes', n: 'Protein-Pancakes', t: ['b'], min: 15, veg: 1, kcal: 510, p: 56, c: 44, f: 11,
    ing: ['50 g Haferflocken (gemahlen)', '1 Ei', '150 g Magerquark', '30 g Whey (Vanille)', '80 g Beeren'],
    st: ['Alles außer Beeren zu einem Teig mixen.', 'Bei mittlerer Hitze kleine Pancakes ausbacken.', 'Mit Beeren servieren.'] },
  { id: 'skyr-muesli', n: 'Skyr mit Müsli', t: ['b', 's'], min: 2, eco: 1, veg: 1, kcal: 340, p: 37, c: 37, f: 4,
    ing: ['300 g Skyr', '40 g Müsli', 'Zimt'], st: ['Skyr in eine Schüssel, Müsli und Zimt drüber.'] },
  { id: 'omelette', n: 'Omelett mit Hüttenkäse', t: ['b', 'd'], min: 10, veg: 1, kcal: 460, p: 39, c: 26, f: 22,
    ing: ['3 Eier', '100 g Hüttenkäse', 'Spinat und Tomate', '1 Scheibe Vollkornbrot'],
    st: ['Eier verquirlen, in die Pfanne.', 'Spinat, Tomate und Hüttenkäse drauf, zuklappen.', 'Mit Brot essen.'] },
  { id: 'chicken-rice', n: 'Hähnchen-Reis-Bowl', t: ['l', 'd'], min: 25, mp: 1, eco: 1, kcal: 630, p: 53, c: 69, f: 14,
    ing: ['180 g Hähnchenbrust', '80 g Reis (roh)', '150 g Brokkoli', '1 EL Öl', 'Sojasauce, Knoblauch, Paprikapulver'],
    st: ['Reis kochen, Brokkoli die letzten 5 Minuten mitdämpfen.', 'Hähnchen in Würfeln mit Öl und Gewürzen scharf anbraten.', 'In Boxen verteilen, Sojasauce drüber.'] },
  { id: 'chili', n: 'Chili con Carne', t: ['l', 'd'], min: 35, mp: 1, eco: 1, kcal: 575, p: 40, c: 82, f: 8,
    ing: ['125 g Rinderhack (5 % Fett)', '60 g Kidneybohnen', '50 g Mais', '100 g passierte Tomaten', '70 g Reis (roh)', 'Zwiebel, Paprika, Chili, Kreuzkümmel'],
    st: ['Hack mit Zwiebel krümelig anbraten.', 'Paprika, Gewürze, Tomaten, Bohnen und Mais dazu, 20 Minuten köcheln.', 'Mit Reis servieren.'] },
  { id: 'salmon', n: 'Lachs mit Ofenkartoffeln', t: ['d'], min: 35, kcal: 610, p: 45, c: 56, f: 21,
    ing: ['150 g Lachsfilet', '300 g Kartoffeln', '150 g grüne Bohnen', '50 g Kräuterquark', 'Zitrone, Salz, Pfeffer'],
    st: ['Kartoffeln vierteln, 25 Minuten bei 200 °C backen.', 'Lachs die letzten 12 Minuten mit aufs Blech.', 'Bohnen kochen, mit Kräuterquark servieren.'] },
  { id: 'turkey-pasta', n: 'Putengeschnetzeltes mit Nudeln', t: ['l', 'd'], min: 25, kcal: 680, p: 62, c: 63, f: 20,
    ing: ['180 g Putenbrust', '90 g Vollkornnudeln (roh)', '100 ml Kochsahne (15 %)', '150 g Champignons', 'Zwiebel, Paprikapulver'],
    st: ['Nudeln kochen.', 'Pute in Streifen anbraten, Pilze und Zwiebel dazu.', 'Mit Sahne ablöschen, kurz einkochen, mit Nudeln mischen.'] },
  { id: 'tuna-pasta', n: 'Thunfisch-Pasta', t: ['l', 'd'], min: 15, eco: 1, kcal: 650, p: 47, c: 82, f: 13,
    ing: ['100 g Nudeln (roh)', '1 Dose Thunfisch im eigenen Saft', '200 g passierte Tomaten', '1 EL Olivenöl', 'Knoblauch, Kapern, Oregano'],
    st: ['Nudeln kochen.', 'Knoblauch in Öl anschwitzen, Tomaten dazu, 5 Minuten köcheln.', 'Thunfisch und Kapern unterheben, mit den Nudeln mischen.'] },
  { id: 'chicken-wrap', n: 'Hähnchen-Wraps', t: ['l', 'd'], min: 15, kcal: 580, p: 50, c: 64, f: 11,
    ing: ['2 Vollkorn-Wraps', '150 g Hähnchenbrust', 'Salat, Tomate, Gurke', '50 g Joghurt-Knoblauch-Sauce'],
    st: ['Hähnchen in Streifen anbraten und würzen.', 'Wraps mit Salat, Gemüse, Hähnchen und Sauce füllen.'] },
  { id: 'lentil-bolo', n: 'Linsen-Bolognese', t: ['l', 'd'], min: 25, mp: 1, eco: 1, veg: 1, kcal: 680, p: 40, c: 103, f: 9,
    ing: ['70 g rote Linsen', '80 g Vollkornspaghetti', '200 g passierte Tomaten', '20 g Parmesan', 'Karotte, Zwiebel, Knoblauch'],
    st: ['Gemüse fein würfeln und anbraten.', 'Linsen und Tomaten dazu, mit etwas Wasser 15 Minuten köcheln.', 'Mit Spaghetti und Parmesan servieren.'] },
  { id: 'burrito-bowl', n: 'Burrito-Bowl', t: ['l', 'd'], min: 25, mp: 1, kcal: 590, p: 46, c: 77, f: 9,
    ing: ['150 g Rinderhack (5 % Fett)', '70 g Reis (roh)', '80 g schwarze Bohnen', '50 g Mais', 'Salsa, Limette', '30 g Kräuterquark'],
    st: ['Reis kochen.', 'Hack mit Taco-Gewürz anbraten, Bohnen und Mais kurz mitwärmen.', 'Alles in eine Schüssel, Salsa und Quark drauf.'] },
  { id: 'oven-chicken', n: 'Ofen-Hähnchen mit Süßkartoffel', t: ['d'], min: 35, mp: 1, kcal: 550, p: 52, c: 55, f: 13,
    ing: ['200 g Hähnchenbrust', '250 g Süßkartoffel', '100 g Paprika', '1 EL Olivenöl', 'Paprikapulver, Knoblauch'],
    st: ['Süßkartoffel und Paprika würfeln, mit Öl und Gewürzen aufs Blech.', 'Hähnchen dazu, 25 Minuten bei 200 °C.', 'Aufteilen und genießen.'] },
  { id: 'tofu-curry', n: 'Tofu-Gemüse-Curry', t: ['l', 'd'], min: 25, mp: 1, veg: 1, kcal: 650, p: 37, c: 70, f: 23,
    ing: ['200 g Tofu natur', '70 g Basmati (roh)', '100 ml Kokosmilch light', '200 g Gemüse (Paprika, Zucchini)', '1 TL Currypaste'],
    st: ['Reis kochen.', 'Tofu in Würfeln knusprig anbraten.', 'Gemüse, Currypaste und Kokosmilch dazu, 10 Minuten köcheln.'] },
  { id: 'doener-bowl', n: 'Döner-Bowl', t: ['l', 'd'], min: 20, mp: 1, kcal: 535, p: 61, c: 56, f: 5,
    ing: ['180 g Hähnchenbrust in Streifen', '70 g Bulgur (roh)', 'Krautsalat, Tomate, Gurke', '80 g Skyr mit Knoblauch', 'Döner-Gewürz, Chiliflocken'],
    st: ['Bulgur mit heißem Wasser quellen lassen.', 'Hähnchen mit Döner-Gewürz scharf anbraten.', 'Mit Salat und Knoblauch-Skyr in eine Schüssel.'] },
  { id: 'shake', n: 'Bananen-Protein-Shake', t: ['s', 'b'], min: 2, eco: 1, veg: 1, kcal: 360, p: 35, c: 41, f: 6,
    ing: ['30 g Whey', '300 ml Milch (1,5 %)', '1 Banane'], st: ['Alles in den Mixer, 20 Sekunden.'] },
  { id: 'quark-berries', n: 'Magerquark mit Beeren', t: ['s'], min: 2, eco: 1, veg: 1, kcal: 210, p: 31, c: 18, f: 1,
    ing: ['250 g Magerquark', '100 g Beeren', 'Süße nach Wahl'], st: ['Quark glatt rühren, Beeren drauf.'] },
  { id: 'cottage-rice', n: 'Hüttenkäse auf Reiswaffeln', t: ['s'], min: 3, veg: 1, kcal: 320, p: 27, c: 31, f: 10,
    ing: ['4 Reiswaffeln', '200 g Hüttenkäse', 'Tomate, Schnittlauch, Pfeffer'], st: ['Hüttenkäse auf die Waffeln, Tomate und Schnittlauch drauf.'] },
  { id: 'choco-skyr', n: 'Schoko-Skyr-Pudding', t: ['s'], min: 3, veg: 1, kcal: 250, p: 41, c: 12, f: 3,
    ing: ['250 g Skyr', '10 g Kakao (entölt)', '15 g Whey Schoko'], st: ['Alles glatt rühren. Schmeckt kalt am besten.'] },
  { id: 'tuna-bread', n: 'Thunfisch-Brot', t: ['s', 'l'], min: 5, eco: 1, kcal: 400, p: 43, c: 42, f: 6,
    ing: ['2 Scheiben Vollkornbrot', '1 Dose Thunfisch im eigenen Saft', '30 g Frischkäse light', 'Gurke, Pfeffer'],
    st: ['Thunfisch mit Frischkäse mischen.', 'Aufs Brot, Gurke drauf.'] },
  { id: 'egg-box', n: 'Eier und Edamame', t: ['s'], min: 10, veg: 1, kcal: 275, p: 24, c: 10, f: 16,
    ing: ['2 Eier', '100 g Edamame (TK)', 'Salz, Chiliflocken'], st: ['Eier 9 Minuten kochen.', 'Edamame 4 Minuten kochen, salzen.'] },
  { id: 'jerky', n: 'Beef Jerky und Apfel', t: ['s'], min: 0, kcal: 200, p: 20, c: 24, f: 2,
    ing: ['40 g Beef Jerky', '1 Apfel'], st: ['Einpacken, mitnehmen. Perfekt für die Tasche.'] },
];

const T_NAME = { b: 'Frühstück', l: 'Mittag', d: 'Abend', s: 'Snack' };
export const FILTERS = [['fit', 'Passt noch rein'], ['b', 'Frühstück'], ['ld', 'Mittag & Abend'], ['s', 'Snack'], ['mp', 'Meal-Prep'], ['eco', 'Günstig'], ['veg', 'Vegetarisch']];

// Was passt noch in den Tag? Sortiert nach Protein pro Kalorie
export function ideas(filter, left) {
  let list = MEALS_DB.slice();
  if (filter === 'b' || filter === 's') list = list.filter((m) => m.t.includes(filter));
  else if (filter === 'ld') list = list.filter((m) => m.t.includes('l') || m.t.includes('d'));
  else if (filter === 'mp' || filter === 'eco' || filter === 'veg') list = list.filter((m) => m[filter]);
  const fits = (m) => m.kcal <= left.kcal + 60;
  list = list.map((m) => ({ ...m, fits: fits(m) }));
  if (filter === 'fit') {
    const ok = list.filter((m) => m.fits);
    list = ok.length ? ok : list.sort((a, b) => a.kcal - b.kcal).slice(0, 4);
    // Wenig Protein offen? Dann eher kleine Sachen
    list.sort((a, b) => (b.p / b.kcal) * Math.min(1, left.p / Math.max(b.p, 1) + 0.6) - (a.p / a.kcal) * Math.min(1, left.p / Math.max(a.p, 1) + 0.6));
  } else list.sort((a, b) => b.p / b.kcal - a.p / a.kcal);
  return list;
}

export function ideaCard(m) {
  return html`<button class="idea" data-idea="${m.id}">
    <div class="ip">${m.p}<small>g Protein</small></div>
    <div class="in">${m.n}</div>
    <div class="im">ca. ${m.kcal} kcal, ${m.min ? m.min + ' min' : 'ohne Kochen'}</div>
    <span class="fit ${m.fits ? '' : 'no'}">${m.fits ? 'passt rein' : 'zu viel für heute'}</span></button>`;
}

const mealNow = () => { const h = new Date().getHours(); return h < 11 ? 'b' : h < 15 ? 'l' : h < 18 ? 's' : 'd'; };

export function recipeSheet(m, day, after) {
  let meal = m.t.includes(mealNow()) ? mealNow() : m.t[0];
  const s = sheet(html`<div class="pad">
    <div class="tiny muted">${m.t.map((x) => T_NAME[x]).join(', ')}${m.mp ? ', Meal-Prep' : ''}${m.eco ? ', günstig' : ''}${m.veg ? ', vegetarisch' : ''}</div>
    <h3 style="font-size:24px;margin-top:4px">${m.n}</h3>
    <div class="rec-macros"><div><b>${m.kcal}</b><span>kcal</span></div><div><b>${m.p} g</b><span>Protein</span></div><div><b>${m.c} g</b><span>Kohlenh.</span></div><div><b>${m.f} g</b><span>Fett</span></div></div>
    <div class="dim tiny" style="margin:-6px 0 14px">Ungefähre Werte pro Portion. Hängt von deinen Produkten ab.</div>
    <b>Zutaten</b><ul class="rec-list">${m.ing.map((x) => html`<li>${x}</li>`)}</ul>
    <b>So geht's${m.min ? ` (${m.min} min)` : ''}</b><ol class="rec-list steps">${m.st.map((x) => html`<li>${x}</li>`)}</ol>
    ${m.mp ? html`<div class="tip up" style="margin:0 0 14px"><span>Meal-Prep: Zutaten mal 4 nehmen, in 4 Boxen teilen. Hält 3 bis 4 Tage im Kühlschrank.</span></div>` : ''}
    <div class="seg" id="r-meal">${['b', 'l', 'd', 's'].map((x) => html`<button data-v="${x}" class="${x === meal ? 'on' : ''}">${T_NAME[x]}</button>`)}</div>
    <button class="btn primary block mt" id="r-add">Eintragen</button>
  </div>`);
  $$('#r-meal button', s).forEach((b) => b.onclick = () => { meal = b.dataset.v; $$('#r-meal button', s).forEach((x) => x.classList.toggle('on', x === b)); });
  $('#r-add', s).onclick = () => {
    (state.food.log[day] ||= []).push({ id: uid('e'), meal, quick: true, g: 1, name: m.n, brand: 'REPS-Idee', per100: { kcal: m.kcal, p: m.p, c: m.c, f: m.f } });
    save(); s.close(); toast(`${m.n} eingetragen`); after && after();
  };
}

export function allIdeasSheet(left, day, after) {
  let f = 'fit';
  const s = sheet(html`<div class="pad"><h3>Mahlzeiten-Ideen</h3><p class="muted small" style="margin-top:0">Proteinreich, alltagstauglich, mit Supermarkt-Zutaten. Noch offen heute: ca. ${fmt(Math.max(0, left.kcal), 0)} kcal und ${fmt(Math.max(0, left.p), 0)} g Protein.</p>
    <div class="idea-chips" id="ai-f" style="margin-left:-20px;margin-right:-20px">${FILTERS.map(([k, n]) => html`<button class="chip ${k === f ? 'on' : ''}" data-f="${k}">${n}</button>`)}</div>
    <div class="group" id="ai-l" style="background:var(--graphite)"></div></div>`, { full: false });
  const draw = () => {
    $('#ai-l', s).innerHTML = String(html`${ideas(f, left).map((m) => html`<div class="li" data-idea="${m.id}"><div class="meta"><div class="name">${m.n}</div><div class="sub">ca. ${m.p} g Protein, ${m.kcal} kcal${m.fits ? '' : ', zu viel für heute'}</div></div><div class="d" style="font-weight:800">${m.p} g</div></div>`)}`);
    $$('[data-idea]', s).forEach((r) => r.onclick = () => { s.close(); recipeSheet(MEALS_DB.find((x) => x.id === r.dataset.idea), day, after); });
  };
  $$('#ai-f .chip', s).forEach((c) => c.onclick = () => { f = c.dataset.f; $$('#ai-f .chip', s).forEach((x) => x.classList.toggle('on', x === c)); draw(); });
  draw();
}
