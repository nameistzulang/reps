// Übungsbibliothek, Detailseite, Auswahl-Dialog, eigene Übungen
import { state, save, currentBW } from './store.js';
import { allExercises, getEx, exImg, MUSCLES, GROUPS, EQUIP, CATS, exCfg, sessionsFor, bestE1rm, perHand, reindex } from './data.js';
import { exerciseIndex, standardFor, LEVEL } from './strength.js';
import { $, $$, html, raw, esc, toast, sheet, confirmSheet, num, fmt, fmtDate, lineChart, uid, fileToDataURL, debounce } from './util.js';
import { go } from './app.js';
import { ANIM } from './exdata.js';

const SEARCH_ICON = '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
const BACK_ICON = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';

// 3D-Figur: Glühfarbe passend zur Akzentfarbe (immer auf dunkler Bühne)
const GLOW = { platin: '#e8eaf0', gold: '#e9bd5c', kupfer: '#e79c7c', jade: '#6fd1ac', amethyst: '#b99af0', rubin: '#ff7d91', prisma: '#d8ccff' };
export function figBlock(key) {
  return `<div class="fig3d" data-fig="${key}"><div class="fig-load">3D-Figur lädt …</div><div class="fig-hint">Ziehen zum Drehen</div></div>`;
}
export function bindFig(root) {
  const box = root.querySelector('.fig3d'); if (!box) return;
  import('./exfig.js').then(({ mountFigure }) => mountFigure(box, box.dataset.fig, GLOW[state.game?.accent] || GLOW.platin))
    .then(() => box.classList.add('ready'))
    .catch((err) => { console.warn(err); box.querySelector('.fig-load').textContent = '3D-Figur konnte nicht laden'; });
}

export function thumb(e, { big = false, anim = false } = {}) {
  const a = exImg(e, 0), b = e.img > 1 ? exImg(e, 1) : null;
  const t3 = ANIM[e.id] ? '<span class="t3d">3D</span>' : '';
  if (!a) return `<div class="thumb ${big ? 'big' : ''}"><span class="ph">${esc((e.n || '?').slice(0, 2).toUpperCase())}</span></div>`;
  if (anim && b) return `<div class="thumb anim-t ${big ? 'big' : ''}"><img src="${a}" loading="lazy" alt=""><img class="b" src="${b}" loading="lazy" alt="">${t3}</div>`;
  return `<div class="thumb ${big ? 'big' : ''}"><img src="${a}" loading="lazy" alt="">${t3}</div>`;
}
export function animBlock(e) {
  const a = exImg(e, 0), b = e.img > 1 ? exImg(e, 1) : null;
  if (!a) return '';
  return `<div class="anim"><img src="${a}" alt="">${b ? `<img class="b" src="${b}" alt="">` : ''}</div>`;
}
export const muscleLine = (e) => [...e.p.map((m) => MUSCLES[m] || m), EQUIP[e.eq]].filter(Boolean).join(', ');

// ---------- Filter / Suche ----------
const filt = { q: '', g: 'all', eq: 'all', strOnly: true };
function filtered(f = filt) {
  const q = f.q.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  const grp = GROUPS.find((g) => g[0] === f.g);
  return allExercises().filter((e) => {
    if (f.strOnly && !e.custom && !['str', 'oly', 'strong'].includes(e.c) && !q) return false;
    if (grp && !e.p.some((m) => grp[2].includes(m))) return false;
    if (f.eq !== 'all' && e.eq !== f.eq) return false;
    if (words.length) {
      const hay = (e.n + ' ' + (e.en || '') + ' ' + e.p.map((m) => MUSCLES[m]).join(' ') + ' ' + (EQUIP[e.eq] || '')).toLowerCase();
      return words.every((w) => hay.includes(w));
    }
    return true;
  });
}

function filterBar(f) {
  return html`
    <div class="search"><span>${raw(SEARCH_ICON)}</span><input class="inp" id="q" type="search" placeholder="Übung suchen (deutsch oder englisch)" value="${f.q}" autocomplete="off"></div>
    <div class="chips mt" id="gchips">
      <button class="chip ${f.g === 'all' ? 'on' : ''}" data-g="all">Alle</button>
      ${GROUPS.map(([k, l]) => html`<button class="chip ${f.g === k ? 'on' : ''}" data-g="${k}">${l}</button>`)}
    </div>
    <div class="chips" style="margin-top:6px" id="eqchips">
      <button class="chip ${f.eq === 'all' ? 'on' : ''}" data-eq="all">Alle Geräte</button>
      ${['db', 'bar', 'cable', 'machine', 'body', 'ez', 'kb', 'band'].map((k) => html`<button class="chip ${f.eq === k ? 'on' : ''}" data-eq="${k}">${EQUIP[k]}</button>`)}
    </div>`;
}
function bindFilter(root, f, refresh) {
  const q = $('#q', root);
  q.oninput = debounce(() => { f.q = q.value; refresh(); }, 160);
  $$('#gchips .chip', root).forEach((c) => c.onclick = () => { f.g = c.dataset.g; $$('#gchips .chip', root).forEach((x) => x.classList.toggle('on', x === c)); refresh(); });
  $$('#eqchips .chip', root).forEach((c) => c.onclick = () => { f.eq = c.dataset.eq; $$('#eqchips .chip', root).forEach((x) => x.classList.toggle('on', x === c)); refresh(); });
}

// Liste mit nachladen beim Scrollen
function renderList(container, items, itemHtml, onClick) {
  let shown = 0;
  const PAGE = 40;
  container.classList.toggle('group', items.length > 0);
  container.innerHTML = items.length ? '' : '<div class="empty">Keine Übung gefunden. Leg sie als eigene Übung an.</div>';
  const sentinel = document.createElement('div');
  const more = () => {
    const frag = document.createElement('div');
    frag.innerHTML = items.slice(shown, shown + PAGE).map(itemHtml).join('');
    shown += PAGE;
    while (frag.firstChild) container.insertBefore(frag.firstChild, sentinel);
    if (shown >= items.length) io.disconnect();
  };
  container.appendChild(sentinel);
  const io = new IntersectionObserver((ents) => { if (ents[0].isIntersecting) more(); }, { rootMargin: '600px' });
  more();
  if (shown < items.length) io.observe(sentinel);
  container.onclick = (ev) => { const it = ev.target.closest('[data-id]'); if (it) onClick(it.dataset.id, it); };
}

const exRow = (e) => html`<div class="li has-thumb" data-id="${e.id}">${raw(thumb(e))}
  <div class="meta"><div class="name">${e.n}</div><div class="sub">${muscleLine(e)}${e.custom ? ' · eigene' : ''}</div></div></div>`;

export function library(el) {
  el.innerHTML = html`
    <div class="top"><h1>Übungen</h1><button class="btn small" id="new-ex">Eigene Übung</button></div>
    <p class="page-sub" id="cnt"></p>
    ${filterBar(filt)}
    <div class="chips" style="margin-top:8px"><button class="chip ${filt.strOnly ? '' : 'on'}" id="stronly">Auch Dehnen und Cardio</button></div>
    <div id="list" class="mt"></div>`;
  const refresh = () => {
    const items = filtered();
    $('#cnt').textContent = `${items.length} Übungen mit Bildern`;
    renderList($('#list'), items, exRow, (id) => go('/ex/' + encodeURIComponent(id)));
  };
  bindFilter(el, filt, refresh);
  $('#stronly').onclick = (e) => { filt.strOnly = !filt.strOnly; e.target.classList.toggle('on', !filt.strOnly); refresh(); };
  $('#new-ex').onclick = () => editCustom(null, (id) => go('/ex/' + encodeURIComponent(id)));
  refresh();
}

// ---------- Detail ----------
export function detail(el, id) {
  const e = getEx(id);
  const cfg = exCfg(id);
  const sess = sessionsFor(id);
  const pts = sess.slice().reverse().map((s) => ({ x: s.date, y: bestE1rm(s, e) })).filter((p) => p.y > 0);
  const best = pts.reduce((m, p) => Math.max(m, p.y), 0);
  const idx = exerciseIndex(id, 3650);
  const std = standardFor(e);
  const bw = currentBW();
  el.innerHTML = html`
    <div class="top"><button class="iconbtn" onclick="history.back()">${raw(BACK_ICON)}</button><div class="grow"></div>
      ${e.custom ? html`<button class="btn ghost small" id="edit-ex">Bearbeiten</button>` : ''}</div>
    ${raw(ANIM[id] ? figBlock(ANIM[id]) : animBlock(e))}
    <h1 class="ex-title">${e.n}</h1>
    ${e.en && e.en !== e.n ? html`<div class="dim small">${e.en}</div>` : ''}
    <div class="row wrap gap-s" style="margin-top:10px">
      ${e.p.map((m) => html`<span class="badge acc">${MUSCLES[m]}</span>`)}
      ${e.s.map((m) => html`<span class="badge">${MUSCLES[m]}</span>`)}
      <span class="badge">${EQUIP[e.eq] || ''}</span>${e.c ? html`<span class="badge">${CATS[e.c] || ''}</span>` : ''}
    </div>

    <h2>Dein Stand</h2>
    <div class="stats">
      <div><b>${best ? fmt(best, 1) : '–'}</b><span>Maximum geschätzt${perHand(e) ? ', pro Hantel' : ''}</span></div>
      <div><b>${sess.length}</b><span>Einheiten</span></div>
      <div><b>${idx ? Math.round(idx.idx) : '–'}</b><span>Kraft-Index</span></div>
    </div>
    ${idx ? html`<p class="small muted" style="margin:10px 4px 0">${LEVEL(idx.idx)}. Index 100 entspricht etwa ${fmt(idx.std, 1)} kg Maximum bei deinem Körpergewicht von ${fmt(bw, 1)} kg.</p>`
      : std && !bw ? html`<p class="small muted" style="margin:10px 4px 0">Trag im Profil dein Körpergewicht ein, dann siehst du deinen Kraft-Index.</p>` : ''}
    ${pts.length > 1 ? html`<div class="card mt">${raw(lineChart(pts, { unit: 'Geschätztes Maximum in kg' }))}</div>` : ''}

    <h2>Einstellungen</h2>
    <div class="group" id="cfg">
      <div class="li"><div class="meta"><div class="name">Wiederholungen</div></div><div class="end">${cfg.rmin} bis ${cfg.rmax}</div></div>
      <div class="li"><div class="meta"><div class="name">Steigerung</div></div><div class="end">${fmt(cfg.inc, 2)} kg${perHand(e) ? ' pro Hantel' : ''}</div></div>
      <div class="li"><div class="meta"><div class="name">Pause</div></div><div class="end">${cfg.rest} s</div></div>
    </div>
    <p class="dim small" style="margin:0 4px">Sobald du in jedem Satz ${cfg.rmax} Wiederholungen schaffst, schlägt REPS mehr Gewicht vor.</p>

    ${sess.length ? html`<h2>Verlauf</h2><div class="group">${sess.slice(0, 12).map((s) => html`
      <div class="li" style="cursor:default"><div class="meta"><div class="name">${fmtDate(s.date)}</div><div class="sub">${s.wname || ''}</div>
        <div class="setchips">${s.sets.map((x) => html`<span class="setchip ${x.warm ? 'w' : ''}">${fmt(x.w, 2)} × ${x.r}</span>`)}</div></div>
        <div class="end small">${fmt(bestE1rm(s, e), 1)} kg</div></div>`)}</div>` : ''}

    ${e.in && e.in.length ? html`<h2>Ausführung</h2><div class="card small muted" style="line-height:1.55"><ol style="margin:0;padding-left:18px">${e.in.map((t) => html`<li style="margin-bottom:8px">${t}</li>`)}</ol>
      ${e.custom ? '' : html`<p class="dim tiny">Beschreibung aus der englischen Übungsdatenbank.</p>`}</div>` : ''}
    ${e.custom ? html`<button class="btn danger block mt" id="del-ex">Übung löschen</button>` : ''}`;

  $('#cfg').onclick = () => editCfg(id, () => detail(el, id));
  bindFig(el);
  if (e.custom) {
    $('#edit-ex').onclick = () => editCustom(e, () => detail(el, id));
    $('#del-ex').onclick = async () => {
      if (!(await confirmSheet('Übung löschen?', 'Dein Verlauf bleibt in den Trainings gespeichert.', 'Löschen', true))) return;
      state.customEx = state.customEx.filter((x) => x.id !== id);
      reindex(); save(); history.back();
    };
  }
}

export function editCfg(id, after) {
  const cfg = exCfg(id);
  const e = getEx(id);
  const s = sheet(html`<div class="pad"><h3>${e.n}</h3>
    <div class="row gap mt">
      <div class="field grow"><label>Wdh. min</label><input class="inp" id="c-min" inputmode="numeric" value="${cfg.rmin}"></div>
      <div class="field grow"><label>Wdh. max</label><input class="inp" id="c-max" inputmode="numeric" value="${cfg.rmax}"></div>
    </div>
    <div class="row gap">
      <div class="field grow"><label>Steigerung kg</label><input class="inp" id="c-inc" inputmode="decimal" value="${String(cfg.inc).replace('.', ',')}"></div>
      <div class="field grow"><label>Pause (s)</label><input class="inp" id="c-rest" inputmode="numeric" value="${cfg.rest}"></div>
    </div>
    <button class="btn primary block" id="c-ok">Speichern</button></div>`);
  $('#c-ok', s).onclick = () => {
    const rmin = num($('#c-min', s).value), rmax = num($('#c-max', s).value), inc = num($('#c-inc', s).value), rest = num($('#c-rest', s).value);
    if (!rmin || !rmax || rmin > rmax) { toast('Wiederholungsbereich prüfen'); return; }
    state.exSettings[id] = { ...(state.exSettings[id] || {}), rmin, rmax, inc: inc ?? cfg.inc, rest: rest ?? cfg.rest, incSet: true };
    save(); s.close(); after && after();
  };
}

// ---------- Eigene Übung ----------
export function editCustom(e, after) {
  const isNew = !e;
  const ex = e ? { ...e } : { id: uid('c_'), n: '', p: ['chest'], s: [], eq: 'machine', c: 'str', m: 'c', custom: 1, img: 0, in: [], photo: null };
  const s = sheet(html`<div class="pad">
    <h3>${isNew ? 'Eigene Übung' : 'Übung bearbeiten'}</h3>
    <div class="field mt"><label>Name</label><input class="inp" id="u-n" value="${ex.n}" placeholder="z. B. Brustpresse Gym80"></div>
    <div class="field"><label>Hauptmuskel</label><select class="inp" id="u-p">${Object.entries(MUSCLES).map(([k, v]) => html`<option value="${k}" ${ex.p[0] === k ? 'selected' : ''}>${v}</option>`)}</select></div>
    <div class="field"><label>Nebenmuskeln</label><div class="row wrap gap-s" id="u-s">${Object.entries(MUSCLES).map(([k, v]) => html`<button class="chip ${ex.s.includes(k) ? 'on' : ''}" data-m="${k}">${v}</button>`)}</div></div>
    <div class="row gap">
      <div class="field grow"><label>Gerät</label><select class="inp" id="u-eq">${Object.entries(EQUIP).map(([k, v]) => html`<option value="${k}" ${ex.eq === k ? 'selected' : ''}>${v}</option>`)}</select></div>
      <div class="field grow"><label>Typ</label><select class="inp" id="u-m"><option value="c" ${ex.m === 'c' ? 'selected' : ''}>Grundübung</option><option value="i" ${ex.m === 'i' ? 'selected' : ''}>Isolation</option></select></div>
    </div>
    <div class="field"><label>Foto (optional)</label>
      <div class="row gap"><div id="u-prev">${raw(ex.photo ? `<div class="thumb big"><img src="${ex.photo}"></div>` : '')}</div>
      <label class="btn ghost small" style="cursor:pointer">Foto wählen<input type="file" accept="image/*" id="u-ph" hidden></label></div></div>
    <div class="field"><label>Notiz zur Ausführung (optional)</label><textarea class="inp" id="u-in" rows="3">${(ex.in || []).join('\n')}</textarea></div>
    <button class="btn primary block" id="u-ok">Speichern</button></div>`);
  $$('#u-s .chip', s).forEach((c) => c.onclick = () => c.classList.toggle('on'));
  $('#u-ph', s).onchange = async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    ex.photo = await fileToDataURL(f, 420);
    $('#u-prev', s).innerHTML = `<div class="thumb big"><img src="${ex.photo}"></div>`;
  };
  $('#u-ok', s).onclick = () => {
    ex.n = $('#u-n', s).value.trim();
    if (!ex.n) { toast('Bitte Namen eingeben'); return; }
    ex.p = [$('#u-p', s).value];
    ex.s = $$('#u-s .chip.on', s).map((c) => c.dataset.m).filter((m) => m !== ex.p[0]);
    ex.eq = $('#u-eq', s).value; ex.m = $('#u-m', s).value;
    ex.in = $('#u-in', s).value.split('\n').map((t) => t.trim()).filter(Boolean);
    ex.img = ex.photo ? 1 : 0;
    const i = state.customEx.findIndex((x) => x.id === ex.id);
    if (i >= 0) state.customEx[i] = ex; else state.customEx.unshift(ex);
    reindex(); save(); s.close(); toast('Übung gespeichert');
    after && after(ex.id);
  };
}

// ---------- Auswahl-Dialog (für Pläne & Workouts) ----------
export function pickExercises(onDone, { multi = true, title = 'Übungen hinzufügen' } = {}) {
  const f = { q: '', g: 'all', eq: 'all', strOnly: true };
  const sel = [];
  const s = sheet(html`
    <div class="top"><button class="iconbtn" data-close>${raw('<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>')}</button>
      <div class="title-s">${title}</div><button class="btn primary small" id="pk-new">+ Eigene</button></div>
    ${filterBar(f)}
    <div id="pk-list" class="mt"></div>
    <div class="sheet-foot"><button class="btn primary block" id="pk-ok" ${multi ? '' : 'hidden'}>Hinzufügen</button></div>`, { full: true });
  const ok = $('#pk-ok', s);
  const upd = () => { ok.textContent = sel.length ? `${sel.length} hinzufügen` : 'Auswählen'; ok.disabled = !sel.length; ok.style.opacity = sel.length ? 1 : .5; };
  const row = (e) => html`<div class="li has-thumb" data-id="${e.id}">${raw(thumb(e))}
    <div class="meta"><div class="name">${e.n}</div><div class="sub">${muscleLine(e)}</div></div>
    ${multi ? raw(`<div class="check ${sel.includes(e.id) ? 'on' : ''}"></div>`) : ''}</div>`;
  const refresh = () => renderList($('#pk-list', s), filtered(f), row, (id, node) => {
    if (!multi) { s.close(); onDone([id]); return; }
    const i = sel.indexOf(id);
    if (i >= 0) sel.splice(i, 1); else sel.push(id);
    node.querySelector('.check').classList.toggle('on', i < 0);
    upd();
  });
  bindFilter(s, f, refresh);
  $('#pk-new', s).onclick = () => editCustom(null, (id) => { s.close(); onDone([...sel, id]); });
  ok.onclick = () => { if (!sel.length) return; s.close(); onDone(sel.slice()); };
  upd(); refresh();
}
