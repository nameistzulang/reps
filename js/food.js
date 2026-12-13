// Ernährung: Tagesübersicht, Open-Food-Facts-Suche, Barcode-Scanner, eigene Lebensmittel, Ziele
import { state, save, currentBW } from './store.js';
import { $, $$, html, raw, esc, toast, sheet, confirmSheet, num, fmt, uid, todayKey, addDays, fmtDayKey, debounce } from './util.js';

const MEALS = [['b', 'Frühstück'], ['l', 'Mittagessen'], ['d', 'Abendessen'], ['s', 'Snacks']];
let day = todayKey();

const I = {
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  l: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  r: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
};

const entryVals = (e) => {
  const k = e.quick ? 1 : (e.g || 0) / 100;
  return { kcal: (e.per100.kcal || 0) * k, p: (e.per100.p || 0) * k, c: (e.per100.c || 0) * k, f: (e.per100.f || 0) * k };
};
const sumVals = (list) => list.reduce((a, e) => { const v = entryVals(e); a.kcal += v.kcal; a.p += v.p; a.c += v.c; a.f += v.f; return a; }, { kcal: 0, p: 0, c: 0, f: 0 });

export function render(el) {
  const log = state.food.log[day] || [];
  const tot = sumVals(log);
  const g = state.settings.foodGoals;
  const pct = Math.min(1, tot.kcal / (g.kcal || 1));
  const over = tot.kcal > g.kcal;
  const C = 2 * Math.PI * 52;
  el.innerHTML = html`
    <div class="top"><h1>Essen</h1><button class="iconbtn" id="goals" aria-label="Ziele">${raw(I.gear)}</button></div>
    <div class="day-nav">
      <button class="iconbtn plain" id="prev">${raw(I.l)}</button><b>${fmtDayKey(day)}</b><button class="iconbtn plain" id="next">${raw(I.r)}</button>
    </div>
    <div class="card">
      <div class="ring-wrap">
        <div class="ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--graphite)" stroke-width="10"/>
          <circle class="fg" cx="60" cy="60" r="52" fill="none" stroke="${raw(over ? 'var(--bad)' : '#ededef')}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct)}"/></svg>
          <div class="c"><b>${fmt(Math.abs(g.kcal - tot.kcal), 0)}</b><span>${over ? 'kcal drüber' : 'kcal übrig'}</span></div></div>
        <div class="macros">
          ${macroBar('Kalorien', tot.kcal, g.kcal, 'kcal', '#ededef')}
          ${macroBar('Protein', tot.p, g.p, 'g', 'var(--p)')}
          ${macroBar('Kohlenhydrate', tot.c, g.c, 'g', 'var(--c)')}
          ${macroBar('Fett', tot.f, g.f, 'g', 'var(--f)')}
        </div>
      </div>
    </div>
    ${MEALS.map(([k, name]) => {
      const items = log.filter((e) => e.meal === k);
      const t = sumVals(items);
      return html`<div class="meal"><div class="meal-h"><b>${name}</b><span class="kcal">${fmt(t.kcal, 0)} kcal</span><button class="addbtn" data-add="${k}" aria-label="${name} hinzufügen"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button></div>
        ${items.map((e) => html`<div class="food-row" data-e="${e.id}">${e.img ? raw(`<div class="food-img" style="background-image:url('${esc(e.img)}')"></div>`) : raw('<div class="food-img"></div>')}
          <div class="meta"><div class="name">${e.name}</div><div class="dim small">${e.quick ? 'Schnell-Eintrag' : fmt(e.g, 0) + ' g'}${e.brand ? ' · ' + e.brand : ''}</div></div>
          <div class="right"><div class="kc">${fmt(entryVals(e).kcal, 0)}</div><div class="dim tiny">${fmt(entryVals(e).p, 0)} g Protein</div></div></div>`)}
      </div>`;
    })}
    <p class="dim tiny center">Lebensmittel-Daten: Open Food Facts (ODbL)</p>`;
  $('#prev').onclick = () => { day = addDays(day, -1); render(el); };
  $('#next').onclick = () => { day = addDays(day, 1); render(el); };
  $('#goals').onclick = () => goalsSheet(() => render(el));
  $$('[data-add]').forEach((b) => b.onclick = () => addSheet(b.dataset.add, () => render(el)));
  $$('[data-e]').forEach((r) => r.onclick = () => {
    const e = (state.food.log[day] || []).find((x) => x.id === r.dataset.e);
    if (e) amountSheet(e, { edit: true, meal: e.meal, after: () => render(el) });
  });
}

function macroBar(label, v, goal, unit, color) {
  const p = Math.min(100, (v / (goal || 1)) * 100);
  return html`<div class="macro"><div class="l"><span>${label}</span><span class="muted">${fmt(v, 0)} / ${fmt(goal, 0)} ${unit}</span></div>
    <div class="bar-h"><div style="width:${p}%;background:${raw(v > goal * 1.05 && label === 'Kalorien' ? 'var(--bad)' : color)}"></div></div></div>`;
}

// ---------- Open Food Facts ----------
const cache = new Map();
const cleanBrand = (b) => (Array.isArray(b) ? b[0] : (b || '').split(',')[0] || '').replace(/^xx:/, '').replace(/(^|\s|-)\w/g, (m) => m.toUpperCase()).trim();
function normalize(p) {
  const n = p.nutriments || {};
  let kcal = n['energy-kcal_100g'];
  if (kcal == null && n.energy_100g != null) kcal = n.energy_100g / 4.184;
  if (kcal == null && n['energy-kj_100g'] != null) kcal = n['energy-kj_100g'] / 4.184;
  let serving = p.serving_quantity ? +p.serving_quantity : null;
  if (!serving && p.serving_size) { const m = String(p.serving_size).match(/([\d.,]+)\s*(g|ml)/i); if (m) serving = num(m[1]); }
  return {
    code: p.code, name: p.product_name_de || p.product_name || 'Unbenannt', brand: cleanBrand(p.brands),
    img: p.image_front_small_url || null, serving,
    per100: { kcal: round(kcal), p: round(n.proteins_100g), c: round(n.carbohydrates_100g), f: round(n.fat_100g) },
  };
}
const round = (v) => (v == null || isNaN(v) ? 0 : Math.round(+v * 10) / 10);
const FIELDS = 'code,product_name,product_name_de,brands,nutriments,image_front_small_url,serving_size,serving_quantity';

async function searchOFF(q) {
  const key = q.toLowerCase();
  if (cache.has(key)) return cache.get(key);
  let hits = [];
  try {
    const r = await fetch(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=de,en&page_size=30&fields=${FIELDS}`);
    if (!r.ok) throw new Error(r.status);
    hits = (await r.json()).hits || [];
  } catch {
    const r = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=30&fields=${FIELDS}`);
    if (!r.ok) throw new Error('Suche gerade nicht erreichbar');
    hits = (await r.json()).products || [];
  }
  const out = hits.map(normalize).filter((x) => x.per100.kcal || x.per100.p);
  cache.set(key, out);
  return out;
}
async function lookupBarcode(code) {
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${FIELDS}`);
  if (!r.ok && r.status !== 404) throw new Error('Datenbank nicht erreichbar');
  const j = await r.json();
  if (j.status !== 1 || !j.product) return null;
  return normalize({ ...j.product, code });
}

// ---------- Hinzufügen ----------
function addSheet(meal, after) {
  let tab = 'search';
  const s = sheet(html`
    <div class="top"><button class="iconbtn" data-close>${raw(I.x)}</button><div class="title-s">${MEALS.find((m) => m[0] === meal)[1]}</div><button class="btn small ghost" id="quick">Schnell</button></div>
    <div class="seg" id="ftabs"><button data-t="search" class="on">Suche</button><button data-t="scan">Scannen</button><button data-t="recent">Zuletzt</button><button data-t="own">Eigene</button></div>
    <div id="fbody" class="mt"></div>`, { full: true, onClose: () => stopScan() });
  const body = $('#fbody', s);
  const pick = (food) => amountSheet(food, { meal, after: () => { s.close(); after(); } });
  const show = () => {
    stopScan();
    $$('#ftabs button', s).forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
    if (tab === 'search') searchTab(body, pick);
    if (tab === 'scan') scanTab(body, pick);
    if (tab === 'recent') listTab(body, state.food.recent, pick, 'Hier landen Lebensmittel, die du schon mal eingetragen hast.');
    if (tab === 'own') ownTab(body, pick);
  };
  $$('#ftabs button', s).forEach((b) => b.onclick = () => { tab = b.dataset.t; show(); });
  $('#quick', s).onclick = () => quickSheet(meal, () => { s.close(); after(); });
  show();
}

const foodRow = (f, i) => html`<div class="food-row" data-i="${i}">
  ${f.img ? raw(`<div class="food-img" style="background-image:url('${esc(f.img)}')"></div>`) : raw('<div class="food-img"></div>')}
  <div class="meta"><div class="name">${f.name}</div><div class="dim small">${f.brand || ''}</div></div>
  <div class="right"><div class="kc">${fmt(f.per100.kcal, 0)}</div><div class="dim tiny">kcal je 100 g</div></div></div>`;

function listTab(body, list, pick, empty) {
  body.innerHTML = list.length ? `<div class="meal" style="padding:4px 0">${String(html`${list.map(foodRow)}`)}</div>` : `<div class="empty small">${esc(empty)}</div>`;
  $$('[data-i]', body).forEach((r) => r.onclick = () => pick(list[+r.dataset.i]));
}

function searchTab(body, pick) {
  body.innerHTML = `<div class="search"><span>${I.search}</span><input class="inp" id="fq" type="search" placeholder="z. B. Skyr, Haferflocken, Nutella" autocomplete="off" enterkeyhint="search"></div><div id="fres" class="mt"></div>`;
  const q = $('#fq', body), res = $('#fres', body);
  let last = '';
  const run = async () => {
    const v = q.value.trim();
    if (v.length < 3 || v === last) return;
    last = v;
    res.innerHTML = '<div class="empty small">Suche …</div>';
    try {
      const list = await searchOFF(v);
      if (q.value.trim() !== v) return;
      listTab(res, list, pick, 'Nichts gefunden. Probier einen anderen Begriff oder leg ein eigenes Lebensmittel an.');
    } catch (e) {
      res.innerHTML = `<div class="empty small">Keine Verbindung zur Datenbank. ${navigator.onLine ? 'Kurz warten und nochmal probieren.' : 'Du bist offline.'}</div>`;
      last = '';
    }
  };
  q.oninput = debounce(run, 700);
  q.onkeydown = (e) => { if (e.key === 'Enter') { q.blur(); run(); } };
  setTimeout(() => q.focus(), 300);
}

// Barcode-Scanner (ZXing)
let reader = null, stream = null;
function stopScan() {
  try { reader && reader.reset(); } catch { /* egal */ }
  reader = null;
  if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
}
function scanTab(body, pick) {
  body.innerHTML = `<div class="scanner"><video id="cam" playsinline muted autoplay></video><div class="frame"></div></div>
    <p class="muted small center" id="scan-msg">Barcode in den Rahmen halten …</p>
    <div class="row gap"><input class="inp grow" id="code" inputmode="numeric" placeholder="oder Barcode eintippen"><button class="btn primary" id="code-ok">OK</button></div>`;
  const msg = $('#scan-msg', body);
  let busy = false;
  const handle = async (code) => {
    if (busy) return; busy = true;
    stopScan();
    msg.textContent = `Gefunden: ${code} – lade …`;
    try {
      const f = await lookupBarcode(code);
      if (!f) { msg.textContent = 'Produkt nicht in der Datenbank. Leg es unter „Eigene“ an.'; busy = false; return; }
      pick(f);
    } catch { msg.textContent = 'Keine Verbindung zur Datenbank.'; busy = false; }
  };
  $('#code-ok', body).onclick = () => { const c = $('#code', body).value.replace(/\D/g, ''); if (c.length >= 6) handle(c); };
  if (!window.ZXing || !navigator.mediaDevices) { msg.textContent = 'Kamera nicht verfügbar – Barcode bitte eintippen.'; return; }
  try {
    const hints = new Map();
    const F = ZXing.BarcodeFormat;
    hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E, F.CODE_128]);
    reader = new ZXing.BrowserMultiFormatReader(hints, 300);
    const video = $('#cam', body);
    reader.decodeFromConstraints({ video: { facingMode: 'environment', width: { ideal: 1280 } } }, video, (result) => {
      if (result) handle(result.getText());
    }).then(() => { stream = video.srcObject; }).catch((e) => {
      msg.textContent = e && e.name === 'NotAllowedError' ? 'Kamera-Zugriff verweigert. In den iOS-Einstellungen erlauben oder Barcode eintippen.' : 'Kamera konnte nicht gestartet werden – Barcode eintippen.';
    });
  } catch { msg.textContent = 'Scanner konnte nicht starten – Barcode eintippen.'; }
}

function ownTab(body, pick) {
  const list = state.food.own;
  body.innerHTML = `<button class="btn primary block mb" id="own-new">+ Neues Lebensmittel</button><div id="own-list"></div>`;
  listTab($('#own-list', body), list, pick, 'Noch keine eigenen Lebensmittel – z. B. dein Shake oder ein Rezept.');
  $('#own-new', body).onclick = () => ownSheet(null, () => ownTab(body, pick));
}

function ownSheet(food, after) {
  const f = food || { id: uid('f'), name: '', brand: '', per100: { kcal: null, p: null, c: null, f: null }, serving: null, own: true };
  const s = sheet(html`<div class="pad"><h3>Eigenes Lebensmittel</h3>
    <div class="field mt"><label>Name</label><input class="inp" id="o-n" value="${f.name}" placeholder="z. B. Protein-Shake"></div>
    <p class="muted small">Nährwerte pro 100 g</p>
    <div class="row gap"><div class="field grow"><label>kcal</label><input class="inp" id="o-k" inputmode="decimal" value="${f.per100.kcal ?? ''}"></div>
      <div class="field grow"><label>Protein</label><input class="inp" id="o-p" inputmode="decimal" value="${f.per100.p ?? ''}"></div></div>
    <div class="row gap"><div class="field grow"><label>Kohlenh.</label><input class="inp" id="o-c" inputmode="decimal" value="${f.per100.c ?? ''}"></div>
      <div class="field grow"><label>Fett</label><input class="inp" id="o-f" inputmode="decimal" value="${f.per100.f ?? ''}"></div></div>
    <div class="field"><label>Portion in g (optional)</label><input class="inp" id="o-s" inputmode="decimal" value="${f.serving ?? ''}" placeholder="z. B. 30"></div>
    <button class="btn primary block" id="o-ok">Speichern</button></div>`);
  $('#o-ok', s).onclick = () => {
    f.name = $('#o-n', s).value.trim();
    if (!f.name) { toast('Name fehlt'); return; }
    f.per100 = { kcal: num($('#o-k', s).value) || 0, p: num($('#o-p', s).value) || 0, c: num($('#o-c', s).value) || 0, f: num($('#o-f', s).value) || 0 };
    f.serving = num($('#o-s', s).value);
    const i = state.food.own.findIndex((x) => x.id === f.id);
    if (i >= 0) state.food.own[i] = f; else state.food.own.unshift(f);
    save(); s.close(); after && after();
  };
}

function quickSheet(meal, after) {
  const s = sheet(html`<div class="pad"><h3>Schnell-Eintrag</h3>
    <div class="field mt"><label>Bezeichnung</label><input class="inp" id="q-n" placeholder="z. B. Döner"></div>
    <div class="row gap"><div class="field grow"><label>kcal</label><input class="inp" id="q-k" inputmode="decimal"></div>
      <div class="field grow"><label>Protein g</label><input class="inp" id="q-p" inputmode="decimal"></div></div>
    <div class="row gap"><div class="field grow"><label>Kohlenh. g</label><input class="inp" id="q-c" inputmode="decimal"></div>
      <div class="field grow"><label>Fett g</label><input class="inp" id="q-f" inputmode="decimal"></div></div>
    <button class="btn primary block" id="q-ok">Hinzufügen</button></div>`);
  $('#q-ok', s).onclick = () => {
    const kcal = num($('#q-k', s).value);
    if (!kcal) { toast('kcal eintragen'); return; }
    addEntry({ id: uid('e'), meal, quick: true, name: $('#q-n', s).value.trim() || 'Schnell-Eintrag', g: 1,
      per100: { kcal, p: num($('#q-p', s).value) || 0, c: num($('#q-c', s).value) || 0, f: num($('#q-f', s).value) || 0 } });
    s.close(); after();
  };
}

function addEntry(e) {
  (state.food.log[day] ||= []).push(e);
  save();
  toast(`${e.name} hinzugefügt`);
}

function amountSheet(food, { meal, edit = false, after }) {
  let m = meal;
  const def = edit ? food.g : (food.serving || 100);
  const quickBtns = [...new Set([food.serving, 50, 100, 150, 200, 250].filter(Boolean))].slice(0, 4);
  const s = sheet(html`<div class="pad">
    <div class="row gap">${food.img ? raw(`<div class="food-img" style="width:56px;height:56px;background-image:url('${esc(food.img)}')"></div>`) : ''}
      <div class="grow"><h3 style="margin:0">${food.name}</h3><div class="dim small">${food.brand || ''}</div></div></div>
    <div class="dim small mt">Pro 100 g: ${fmt(food.per100.kcal, 0)} kcal · ${fmt(food.per100.p, 1)} P · ${fmt(food.per100.c, 1)} K · ${fmt(food.per100.f, 1)} F</div>
    ${food.quick ? '' : html`<div class="field mt"><label>Menge (g)</label><input class="inp" id="a-g" inputmode="decimal" value="${def}" style="font-size:22px;font-weight:700"></div>
    <div class="qty-row">${quickBtns.map((v) => html`<button class="chip" data-q="${v}">${v === food.serving ? `Portion (${fmt(v, 0)} g)` : v + ' g'}</button>`)}</div>`}
    <div class="stat-row mt" id="a-prev"></div>
    <div class="field mt"><label>Mahlzeit</label><div class="seg" id="a-m">${MEALS.map(([k, n]) => html`<button data-m="${k}" class="${k === m ? 'on' : ''}">${{ b: 'Früh', l: 'Mittag', d: 'Abend', s: 'Snack' }[k]}</button>`)}</div></div>
    <div class="row gap">${edit ? html`<button class="btn ghost" id="a-del" style="color:var(--bad)">Löschen</button>` : ''}<button class="btn primary grow" id="a-ok">${edit ? 'Speichern' : 'Hinzufügen'}</button></div></div>`);
  const gIn = $('#a-g', s);
  const upd = () => {
    const g = food.quick ? 1 : num(gIn.value) || 0;
    const v = entryVals({ ...food, g });
    $('#a-prev', s).innerHTML = `<div class="stat"><b>${fmt(v.kcal, 0)}</b><span>kcal</span></div><div class="stat"><b>${fmt(v.p, 1)}</b><span>Protein g</span></div><div class="stat"><b>${fmt(v.c, 0)}/${fmt(v.f, 0)}</b><span>Kohlenh./Fett g</span></div>`;
  };
  if (gIn) gIn.oninput = upd;
  $$('[data-q]', s).forEach((b) => b.onclick = () => { gIn.value = b.dataset.q; upd(); });
  $$('#a-m button', s).forEach((b) => b.onclick = () => { m = b.dataset.m; $$('#a-m button', s).forEach((x) => x.classList.toggle('on', x === b)); });
  upd();
  $('#a-ok', s).onclick = () => {
    const g = food.quick ? 1 : num(gIn.value);
    if (!g) { toast('Menge eintragen'); return; }
    if (edit) { food.g = g; food.meal = m; save(); }
    else {
      addEntry({ id: uid('e'), meal: m, name: food.name, brand: food.brand, img: food.img, code: food.code, g, per100: food.per100 });
      // Zuletzt-Liste pflegen
      const key = food.code || food.id || food.name;
      state.food.recent = [{ ...food, id: food.id || key }, ...state.food.recent.filter((x) => (x.code || x.id || x.name) !== key)].slice(0, 40);
      save();
    }
    s.close(); after && after();
  };
  const del = $('#a-del', s);
  if (del) del.onclick = () => { state.food.log[day] = (state.food.log[day] || []).filter((x) => x.id !== food.id); save(); s.close(); after && after(); };
}

// ---------- Ziele ----------
function goalsSheet(after) {
  const g = state.settings.foodGoals;
  const pr = state.profile;
  const s = sheet(html`<div class="pad"><h3>Tagesziele</h3>
    <div class="row gap mt"><div class="field grow"><label>kcal</label><input class="inp" id="g-k" inputmode="numeric" value="${g.kcal}"></div>
      <div class="field grow"><label>Protein g</label><input class="inp" id="g-p" inputmode="numeric" value="${g.p}"></div></div>
    <div class="row gap"><div class="field grow"><label>Kohlenh. g</label><input class="inp" id="g-c" inputmode="numeric" value="${g.c}"></div>
      <div class="field grow"><label>Fett g</label><input class="inp" id="g-f" inputmode="numeric" value="${g.f}"></div></div>
    <button class="btn primary block" id="g-ok">Speichern</button>
    <h2>Rechner</h2>
    <div class="row gap"><div class="field grow"><label>Gewicht kg</label><input class="inp" id="r-w" inputmode="decimal" value="${currentBW() ?? ''}"></div>
      <div class="field grow"><label>Größe cm</label><input class="inp" id="r-h" inputmode="numeric" value="${pr.height ?? ''}"></div>
      <div class="field grow"><label>Alter</label><input class="inp" id="r-a" inputmode="numeric" value="${pr.age ?? ''}"></div></div>
    <div class="field"><label>Aktivität</label><select class="inp" id="r-act">
      <option value="1.375">Bürojob + 2–3× Training</option><option value="1.55" selected>Bürojob + 4–5× Training</option>
      <option value="1.725">Körperlich aktiv + viel Training</option></select></div>
    <div class="field"><label>Ziel</label><div class="seg" id="r-goal"><button data-v="-400">Diät</button><button data-v="0">Halten</button><button data-v="300" class="on">Aufbau</button></div></div>
    <button class="btn ghost block" id="r-calc">Ziele berechnen</button>
    <p class="dim tiny">Grundumsatz nach Mifflin-St Jeor × Aktivität. Protein 2 g/kg, Fett ~0,9 g/kg, Rest Kohlenhydrate. Nur ein Richtwert.</p></div>`);
  let goalAdj = 300;
  $$('#r-goal button', s).forEach((b) => b.onclick = () => { goalAdj = +b.dataset.v; $$('#r-goal button', s).forEach((x) => x.classList.toggle('on', x === b)); });
  $('#r-calc', s).onclick = () => {
    const w = num($('#r-w', s).value), h = num($('#r-h', s).value), a = num($('#r-a', s).value);
    if (!w || !h || !a) { toast('Gewicht, Größe und Alter eintragen'); return; }
    pr.height = h; pr.age = a;
    const bmr = 10 * w + 6.25 * h - 5 * a + (state.settings.sex === 'w' ? -161 : 5);
    const kcal = Math.round((bmr * +$('#r-act', s).value + goalAdj) / 10) * 10;
    const p = Math.round(w * 2), f = Math.round(w * 0.9);
    const c = Math.max(0, Math.round((kcal - p * 4 - f * 9) / 4));
    $('#g-k', s).value = kcal; $('#g-p', s).value = p; $('#g-c', s).value = c; $('#g-f', s).value = f;
    save();
    toast('Berechnet – mit „Speichern“ übernehmen');
  };
  $('#g-ok', s).onclick = () => {
    const v = (id) => num($(id, s).value);
    state.settings.foodGoals = { kcal: v('#g-k') || g.kcal, p: v('#g-p') || g.p, c: v('#g-c') || g.c, f: v('#g-f') || g.f };
    save(); s.close(); after();
  };
}
