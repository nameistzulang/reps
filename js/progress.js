// Fortschritt: Körperkarte (Kraft-Balance / Volumen), Vergleiche, Charts, Fortschrittsfotos
import { state, save, currentBW, putPhoto, getPhoto, delPhoto } from './store.js';
import { getEx, MUSCLES, sessionsFor, bestE1rm } from './data.js';
import { muscleStrength, strengthColor, balancePairs, weeklySets, weeklyGroupSets, volumeColor, recommendFor, TIPS, STRENGTH_MUSCLES, LEVEL } from './strength.js';
import { bodySVG, legsSVG, MINI_BOX } from './body.js';
import { $, $$, html, raw, sheet, toast, fmt, fmtDate, lineChart, uid, todayKey, keyToDate, fileToDataURL, confirmSheet } from './util.js';
import { thumb } from './exlib.js';
import { askBodyweight, go } from './app.js';
import { ranksView, emblem } from './rewards.js';
import { game, rankOf, nextTarget } from './game.js';

let mode = 'ranks';
const COLORS = { bad: 'var(--bad)', warn: 'var(--warn)', ok: 'var(--ok)', strong: 'var(--strong)', hl: 'var(--ok)' };
export const BODY_GROUPS = [
  ['Brust', ['chest']], ['Schultern', ['shoulders']], ['Rücken', ['lats', 'midback', 'traps', 'lowerback']],
  ['Arme', ['biceps', 'triceps', 'forearms']], ['Bauch', ['abs']], ['Beine', ['quads', 'hamstrings', 'glutes', 'calves', 'adductors']],
];

function colorsFor(ms, vs) {
  const c = {};
  for (const m of Object.keys(MUSCLES)) {
    c[m] = mode === 'strength' ? (ms.muscles[m] ? strengthColor(ms.muscles[m].rel) : null) : volumeColor(vs[m] || 0);
  }
  return c;
}

export function render(el) {
  try { const pm = sessionStorage.getItem('reps-prog-mode'); if (pm) { mode = pm; sessionStorage.removeItem('reps-prog-mode'); } } catch { /* egal */ }
  const bw = currentBW();
  const ms = muscleStrength(mode === 'strength' ? 80 : 0); // Balance klappt auch ohne Körpergewicht
  const vs = weeklySets(4);
  const gs = weeklyGroupSets(BODY_GROUPS, 4);
  const colors = colorsFor(ms, vs);
  const hasStrength = Object.keys(ms.muscles).length > 0;
  const trained = [...new Set(state.workouts.flatMap((w) => w.items.map((it) => it.exId)))];

  // Gruppen-Leiste
  const groupInfo = BODY_GROUPS.map(([name, keys]) => {
    let val = null, col = null;
    if (mode === 'strength') {
      const v = keys.map((k) => ms.muscles[k]).filter(Boolean);
      if (v.length) { val = v.reduce((a, b) => a + b.rel, 0) / v.length; col = strengthColor(val); }
    } else {
      val = gs[name] || 0; col = volumeColor(val);
    }
    const mini = {}; keys.forEach((k) => { mini[k] = col || 'hl'; });
    return { name, keys, val, col, mini };
  });

  const lagging = mode === 'strength'
    ? Object.entries(ms.muscles).filter(([, o]) => o.rel < 0.92).sort((a, b) => a[1].rel - b[1].rel)
    : (state.workouts.length ? STRENGTH_MUSCLES.map((m) => [m, vs[m] || 0]).filter(([, v]) => v < 10).sort((a, b) => a[1] - b[1]) : []);
  const strong = mode === 'strength' ? Object.entries(ms.muscles).filter(([, o]) => o.rel > 1.12) : [];

  el.innerHTML = html`
    <h1>Fortschritt</h1>
    <p class="page-sub">${mode === 'ranks' ? 'Wie stark jeder Muskel ist, relativ zu deinem Körpergewicht' : mode === 'strength' ? 'Welche Muskeln im Vergleich hinterherhängen' : 'Arbeitssätze pro Woche, Schnitt der letzten 4 Wochen. Aufwärmsätze zählen nicht.'}</p>
    ${bw || mode === 'volume' ? '' : html`<div class="card"><b>Körpergewicht fehlt</b><p class="muted small">${mode === 'ranks' ? 'Für deine Ränge vergleicht REPS deine Gewichte mit deinem Körpergewicht.' : 'Die Balance klappt auch so. Für Ränge und Kraft-Index brauchst du dein Körpergewicht.'}</p><button class="btn primary small mt" id="bw-now">Gewicht eintragen</button></div>`}
    <div class="seg" id="mode">
      <button data-m="ranks" class="${mode === 'ranks' ? 'on' : ''}">Ränge</button>
      <button data-m="strength" class="${mode === 'strength' ? 'on' : ''}">Balance</button>
      <button data-m="volume" class="${mode === 'volume' ? 'on' : ''}">Volumen</button>
    </div>
    ${mode === 'ranks' ? html`<div class="mt">${ranksView(game())}</div>` : html`
    <div class="card mt body-card">
      ${raw(bodySVG(colors))}
      <div class="legs-wrap">${raw(legsSVG(colors))}
        <div class="legs-list"><div class="tiny" style="letter-spacing:.3em;color:var(--ash)">BEINE</div>${['quads', 'hamstrings', 'glutes', 'calves'].map((m) => {
          const c = colors[m];
          const v = mode === 'strength' ? (ms.muscles[m] ? Math.round(ms.muscles[m].rel * 100) + ' %' : '–') : fmt(vs[m] || 0, 0) + ' Sätze';
          return html`<div class="r" data-m="${m}"><i style="background:${raw(c ? COLORS[c] : 'var(--none)')}"></i><span>${MUSCLES[m]}</span><b>${v}</b></div>`;
        })}</div>
      </div>
      <div class="legend mt">${mode === 'strength'
        ? raw('<span><i style="background:var(--bad)"></i>hängt hinterher</span><span><i style="background:var(--warn)"></i>etwas schwächer</span><span><i style="background:var(--ok)"></i>ausgeglichen</span><span><i style="background:var(--strong)"></i>stark</span>')
        : raw('<span><i style="background:var(--bad)"></i>&lt;5 Sätze/Wo</span><span><i style="background:var(--warn)"></i>5–9</span><span><i style="background:var(--ok)"></i>10–20</span><span><i style="background:var(--strong)"></i>&gt;20</span>')}</div>
    </div>
    <div class="groups">${groupInfo.map((g, i) => html`<button class="group-tile ${g.col ? 'g-' + g.col : ''}" data-g="${i}">
      ${raw(g.name === 'Beine' ? legsSVG(g.mini).replace('class="legs-map"', 'class="legs-map legs-ico"') : bodySVG(g.mini, { box: MINI_BOX[g.name] }))}<span>${g.name}</span>
      <b>${g.val == null ? '–' : mode === 'strength' ? Math.round(g.val * 100) + '%' : fmt(g.val, 0)}</b></button>`)}</div>
    <p class="dim small center" style="margin:4px 10px 0">${mode === 'strength' ? '100 % ist dein Durchschnitt über alle Muskeln. Tipp auf einen Muskel für Details.' : 'Arbeitssätze pro Woche im Schnitt der letzten 4 Wochen. Nebenmuskeln zählen halb.'}</p>

    <h2>Was du tun kannst</h2>
    ${mode === 'strength' && !hasStrength ? html`<div class="card muted small">Sobald du ein paar Trainings mit Gewichten eingetragen hast${bw ? '' : ' und dein Körpergewicht drin ist'}, siehst du hier, welche Muskeln hinterherhängen.</div>` : ''}
    ${lagging.map(([m, o]) => html`<div class="insight" data-m="${m}"><span class="dot" style="background:${raw(COLORS[mode === 'strength' ? strengthColor(o.rel) : volumeColor(o)] || 'var(--none)')}"></span>
      <span><b>${MUSCLES[m]}</b> ${mode === 'strength' ? `hängt hinterher (${Math.round(o.rel * 100)} % vom Schnitt)` : `nur ${fmt(o, 1)} Sätze/Woche`}<br><span class="muted small">${TIPS[m] || ''}</span></span></div>`)}
    ${strong.map(([m, o]) => html`<div class="insight" data-m="${m}"><span class="dot" style="background:var(--strong)"></span><span><b>${MUSCLES[m]}</b> ist deine Stärke (${Math.round(o.rel * 100)} %). Halten – die anderen nachziehen.</span></div>`)}
    ${hasStrength && mode === 'strength' && !lagging.length ? html`<div class="insight"><span class="dot" style="background:var(--ok)"></span><span>Alles im grünen Bereich – deine Muskeln sind ausgeglichen. 👌</span></div>` : ''}

    ${mode === 'strength' && hasStrength ? html`<h2>Vergleiche</h2><div class="card">${balancePairs(ms).map(pairHtml)}</div>` : ''}
    `}

    <h2>Übungen</h2>
    <div class="card">
      ${trained.length ? html`<select class="inp" id="ex-sel">${trained.map((id) => html`<option value="${id}">${getEx(id).n}</option>`)}</select><div id="ex-chart" class="mt"></div>`
        : html`<div class="empty small">Noch keine Trainings.</div>`}
    </div>

    <h2>Fotos</h2>
    <div class="card">
      <div id="photos" class="photo-grid"></div>
      <div class="row gap mt"><label class="btn primary grow" style="cursor:pointer">+ Foto<input type="file" accept="image/*" id="ph-in" hidden></label>
        <button class="btn ghost grow" id="ph-cmp">Vergleichen</button></div>
      <p class="dim tiny">Fotos bleiben nur auf deinem iPhone. Tipp: gleiches Licht, gleiche Pose, morgens.</p>
    </div>`;

  $$('#mode button').forEach((b) => b.onclick = () => { mode = b.dataset.m; render(el); });
  const bwb = $('#bw-now'); if (bwb) bwb.onclick = () => askBodyweight(() => render(el));
  el.querySelector('.body-card')?.addEventListener('click', (ev) => { const p = ev.target.closest('[data-m]'); if (p) muscleSheet([p.dataset.m], MUSCLES[p.dataset.m], ms, vs); });
  $$('[data-rank]', el).forEach((t) => t.onclick = () => muscleSheet([t.dataset.rank], MUSCLES[t.dataset.rank], ms, vs));
  $$('.group-tile').forEach((t) => t.onclick = () => { const g = groupInfo[+t.dataset.g]; muscleSheet(g.keys, g.name, ms, vs); });
  $$('.insight[data-m]').forEach((t) => t.onclick = () => muscleSheet([t.dataset.m], MUSCLES[t.dataset.m], ms, vs));
  const sel = $('#ex-sel');
  if (sel) { const draw = () => exChart(sel.value); sel.onchange = draw; draw(); }
  renderPhotos(el);
  $('#ph-in').onchange = (ev) => addPhoto(ev.target.files[0], el);
  $('#ph-cmp').onclick = () => comparePhotos();
}

function pairHtml(p) {
  if (p.va == null || p.vb == null) {
    return html`<div class="pair"><div class="lbl"><b>${p.a}</b><b>${p.b}</b></div><div class="note">Zu wenig Daten – trainier beide Seiten mit Gewicht.</div></div>`;
  }
  const sum = p.va + p.vb, pa = (p.va / sum) * 100;
  const ratio = p.va / p.vb;
  const weak = ratio < 0.87 ? p.a : ratio > 1.15 ? p.b : null;
  return html`<div class="pair"><div class="lbl"><b>${p.a} ${Math.round(p.va)}</b><b>${Math.round(p.vb)} ${p.b}</b></div>
    <div class="track"><div style="width:${pa}%;background:${raw(weak === p.a ? 'var(--bad)' : 'var(--platinum)')}"></div><div style="width:2px;background:var(--onyx)"></div><div style="flex:1;background:${raw(weak === p.b ? 'var(--bad)' : 'var(--strong)')}"></div></div>
    <div class="note">${weak ? `${weak}: ${Math.round(Math.abs(1 - (weak === p.a ? ratio : 1 / ratio)) * 100)} % Rückstand – hier aufholen.` : 'Ausgeglichen ✓'}</div></div>`;
}

function muscleSheet(keys, title, ms, vs) {
  const rows = keys.map((m) => {
    const o = ms.muscles[m];
    const rk = o ? rankOf(o.score) : null, nt = o ? nextTarget(m, ms) : null;
    return html`<div class="card"><div class="row between"><b>${MUSCLES[m]}</b>
      <span class="small muted">${fmt(vs[m] || 0, 1)} Sätze/Wo</span></div>
      ${rk ? html`<div class="row gap mt">${raw(emblem(rk.t, rk.sub, 34))}<div class="grow"><b>${rk.label}</b><div class="muted small">${nt ? `${nt.tier.n} bei ${nt.name.split(' – ')[0]} ${nt.bwEx ? (nt.w ? '+' + fmt(nt.w, 1) + ' kg' : 'mit Körpergewicht') : fmt(nt.w, 1) + ' kg'}${nt.perHand ? ' je Hand' : ''} × ${nt.reps}` : 'Höchster Rang erreicht'}</div></div></div>` : ''}
      ${o ? html`<div class="row gap mt"><div class="grow bar-h"><div style="width:${Math.min(100, o.score / 1.6)}%;background:${raw(COLORS[strengthColor(o.rel)])}"></div></div><b>${Math.round(o.score)}</b></div>
        <div class="dim small">Kraft-Index ${Math.round(o.score)} (${LEVEL(o.score)}) · ${Math.round(o.rel * 100)} % vom Schnitt</div>
        ${o.list.map((x) => html`<div class="small mt row between"><span>${x.name}</span><span class="muted">${Math.round(x.idx)} · 1RM ~${fmt(x.e1rm, 1)} kg${x.old ? ' (alt)' : ''}</span></div>`)}`
        : STRENGTH_MUSCLES.includes(m) ? html`<div class="dim small mt">Noch keine Gewichte für diesen Muskel.</div>` : html`<div class="dim small mt">Fließt nur ins Volumen ein (keine Kraft-Richtwerte).</div>`}
      ${TIPS[m] ? html`<p class="small muted">${TIPS[m]}</p>` : ''}
      ${recommendFor(m, 3).length ? html`<div class="dim tiny">Passende Übungen:</div>${recommendFor(m, 3).map((e) => html`<div class="list-item" data-ex="${e.id}" style="background:var(--graphite);margin-top:6px">${raw(thumb(e))}<div class="meta"><div class="name small">${e.n}</div></div></div>`)}` : ''}
    </div>`;
  });
  const s = sheet(html`<div class="pad"><h3>${title}</h3><div class="mt">${rows}</div>
    <p class="dim tiny">Kraft-Index: geschätztes Maximalgewicht (1RM) im Verhältnis zu deinem Körpergewicht. 100 ≈ solides Fortgeschrittenen-Niveau.</p></div>`);
  $$('[data-ex]', s).forEach((n) => n.onclick = () => { s.close(); go('/ex/' + encodeURIComponent(n.dataset.ex)); });
}

function exChart(id) {
  const e = getEx(id);
  const pts = sessionsFor(id).reverse().map((s) => ({ x: s.date, y: bestE1rm(s, e) })).filter((p) => p.y);
  const box = $('#ex-chart');
  if (!box) return;
  box.innerHTML = lineChart(pts, { unit: 'geschätztes 1RM in kg' }) + (pts.length > 1
    ? `<p class="small muted">Seit Beginn: <b style="color:${pts.at(-1).y >= pts[0].y ? 'var(--platinum)' : 'var(--bad)'}">${pts.at(-1).y >= pts[0].y ? '+' : ''}${fmt(((pts.at(-1).y / pts[0].y) - 1) * 100, 1)} %</b></p>` : '');
}

// ---------- Fotos ----------
const POSES = { front: 'Vorne', side: 'Seite', back: 'Hinten' };
async function renderPhotos(el) {
  const box = $('#photos', el);
  const list = (state.photos || []).slice().sort((a, b) => b.d.localeCompare(a.d)).slice(0, 9);
  if (!list.length) { box.innerHTML = '<div class="empty small" style="grid-column:1/-1">Noch keine Fotos.</div>'; return; }
  box.innerHTML = list.map((p) => `<div class="ph" data-id="${p.id}"><img alt=""><span>${fmtDate(keyToDate(p.d).getTime(), false)} · ${POSES[p.pose] || ''}</span></div>`).join('');
  for (const p of list) {
    const d = await getPhoto(p.id);
    const img = box.querySelector(`[data-id="${p.id}"] img`);
    if (img && d) img.src = d;
  }
  $$('.ph', box).forEach((n) => n.onclick = () => photoSheet(n.dataset.id, el));
}

async function addPhoto(file, el) {
  if (!file) return;
  const data = await fileToDataURL(file, 1000);
  const s = sheet(html`<div class="pad"><h3>Foto speichern</h3><img src="${data}" style="width:100%;border-radius:14px;margin-top:8px">
    <div class="field mt"><label>Ansicht</label><div class="seg" id="pose">${Object.entries(POSES).map(([k, v], i) => html`<button data-p="${k}" class="${i === 0 ? 'on' : ''}">${v}</button>`)}</div></div>
    <div class="field"><label>Datum</label><input class="inp" type="date" id="pdate" value="${todayKey()}"></div>
    <button class="btn primary block" id="psave">Speichern</button></div>`);
  let pose = 'front';
  $$('#pose button', s).forEach((b) => b.onclick = () => { pose = b.dataset.p; $$('#pose button', s).forEach((x) => x.classList.toggle('on', x === b)); });
  $('#psave', s).onclick = async () => {
    const id = uid('ph');
    try { await putPhoto(id, data); } catch { toast('Speichern nicht möglich'); return; }
    state.photos.push({ id, d: $('#pdate', s).value || todayKey(), pose });
    save(); s.close(); toast('Foto gespeichert'); renderPhotos(el);
  };
}

async function photoSheet(id, el) {
  const p = state.photos.find((x) => x.id === id);
  const d = await getPhoto(id);
  const s = sheet(html`<div class="pad"><h3>${fmtDate(keyToDate(p.d).getTime())} · ${POSES[p.pose]}</h3>
    <img src="${d || ''}" style="width:100%;border-radius:14px;margin-top:8px">
    <button class="btn ghost block mt" id="pdel" style="color:var(--bad)">Foto löschen</button></div>`);
  $('#pdel', s).onclick = async () => {
    s.close();
    if (!(await confirmSheet('Foto löschen?', '', 'Löschen', true))) return;
    await delPhoto(id).catch(() => {});
    state.photos = state.photos.filter((x) => x.id !== id); save(); renderPhotos(el);
  };
}

async function comparePhotos() {
  const list = (state.photos || []).slice().sort((a, b) => a.d.localeCompare(b.d));
  if (list.length < 2) { toast('Mindestens 2 Fotos nötig'); return; }
  let pose = list.at(-1).pose;
  const s = sheet(html`<div class="pad"><h3>Vorher / Nachher</h3>
    <div class="seg mt" id="cpose">${Object.entries(POSES).map(([k, v]) => html`<button data-p="${k}" class="${k === pose ? 'on' : ''}">${v}</button>`)}</div>
    <div id="cmp" class="row gap mt" style="align-items:flex-start"></div></div>`);
  const draw = async () => {
    const l = list.filter((x) => x.pose === pose);
    const box = $('#cmp', s);
    if (l.length < 2) { box.innerHTML = '<div class="empty small grow">Für diese Ansicht gibt es noch keine 2 Fotos.</div>'; return; }
    const [a, b] = [l[0], l.at(-1)];
    const [da, db] = [await getPhoto(a.id), await getPhoto(b.id)];
    box.innerHTML = `<div class="grow"><img src="${da}" style="width:100%;border-radius:12px"><div class="small muted center">${fmtDate(keyToDate(a.d).getTime(), false)}</div></div>
      <div class="grow"><img src="${db}" style="width:100%;border-radius:12px"><div class="small muted center">${fmtDate(keyToDate(b.d).getTime(), false)}</div></div>`;
  };
  $$('#cpose button', s).forEach((b) => b.onclick = () => { pose = b.dataset.p; $$('#cpose button', s).forEach((x) => x.classList.toggle('on', x === b)); draw(); });
  draw();
}
