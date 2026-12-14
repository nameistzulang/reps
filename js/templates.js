// Plan-Vorlagen: fertige Pläne zum Übernehmen. Übernehmen kopiert die Vorlage in deine Pläne,
// danach kannst du sie frei ändern. Wiederholungsbereiche werden nur gesetzt, wenn du für die Übung
// noch keine eigenen eingestellt hast.
import { state, save } from './store.js';
import { getEx, exCfg, lastInfo } from './data.js';
import { thumb } from './exlib.js';
import { $, $$, html, raw, toast, sheet, uid } from './util.js';

const x = (exId, sets, r, note = '', tmpl = null, int = null) => ({ exId, sets, r, note, tmpl, int });
const bw3 = (r) => [{ r, w: 0 }, { r, w: 0 }, { r, w: 0 }];
const plain = (name, ids) => ({ name, items: ids.map((id) => x(id, 3, null)) });

export const LIBRARY = [
  {
    id: 'fussball-beine', name: 'Fußball-Beine', badge: 'Neu', mins: 45,
    sub: 'Zwei kurze Leg Days: schwer und schnell',
    what: 'Zwei Tage mit je fünf Übungen. Tag A macht dich stark, Tag B macht dich schnell. Zusammen ergibt das Antritt, Sprungkraft und stabile Beine für die Winterpause.',
    how: [
      ['schwer', 'Gewicht so wählen, dass noch 1 bis 2 Wiederholungen gingen. Lange Pausen, 2 bis 3 Minuten.'],
      ['leicht', 'Etwa die Hälfte vom schweren Gewicht. Runter kontrolliert, hoch so schnell es geht. Aufhören, bevor es langsam wird.'],
      ['Körpergewicht', 'Kurzer Bodenkontakt, maximal hoch und schnell. Qualität vor Menge.'],
    ],
    why: [
      ['Kniebeuge', 'Die Basis für Sprint und Schuss: schwer für Maximalkraft, leicht und explosiv für Schnellkraft.'],
      ['Rumänisches Kreuzheben', 'Stärkt den Beinbeuger, wo sich Fußballer am häufigsten zerren.'],
      ['Bulgarische Split Squats', 'Fußball wird auf einem Bein gespielt. Stabil und schwer belastbar.'],
      ['Glute Bridge', 'Gesäß ist der Motor beim Sprinten. Schnell aufgebaut, Stange auf die Hüfte, los.'],
      ['Sprünge', 'Pogo- und Split-Sprünge trainieren Sprunggelenk und Antritt.'],
      ['Seitliche Ausfallschritte', 'Adduktoren und Leiste, wichtig für Richtungswechsel.'],
    ],
    tip: 'Tag A und Tag B je einmal pro Woche, mit mindestens zwei Tagen Abstand, zum Beispiel Montag und Donnerstag. Nicht direkt vor einem Spiel.',
    plans: [
      {
        name: 'Beine A: Maximalkraft',
        items: [
          x('Barbell_Squat', 4, [3, 5], 'schwer, 2–3 Min. Pause', null, 'schwer'),
          x('Romanian_Deadlift', 3, [5, 6], 'schwer, Rücken gerade', null, 'schwer'),
          x('Split_Squat_with_Dumbbells', 3, [6, 8], 'je Seite, schwer', null, 'schwer'),
          x('Barbell_Glute_Bridge', 3, [6, 8], 'schwer, oben 1 Sek. halten', null, 'schwer'),
          x('Standing_Dumbbell_Calf_Raise', 3, [8, 10], 'einbeinig, schwer', null, 'schwer'),
        ],
      },
      {
        name: 'Beine B: Schnellkraft',
        items: [
          x('Single-Leg_Hop_Progression', 3, [10, 12], 'je Bein, kurzer Bodenkontakt', bw3(10), 'Körpergewicht'),
          x('Split_Jump', 3, [5, 6], 'je Seite, maximal hoch', bw3(5), 'Körpergewicht'),
          { ...x('Speed_Squats', 5, [3, 3], 'leicht, explosiv hoch', null, 'leicht'), base: 'Barbell_Squat', pct: 0.5 },
          x('Barbell_Side_Split_Squat', 3, [6, 8], 'je Seite, leicht, schnell zurück', null, 'leicht'),
          x('Single_Leg_Glute_Bridge', 3, [8, 10], 'je Seite, explosiv hoch', bw3(8), 'Körpergewicht'),
        ],
      },
    ],
  },
  {
    id: 'ganzkoerper', name: 'Ganzkörper A und B', mins: 55, sub: 'Für 2 bis 3 Tage die Woche',
    what: 'Zwei Ganzkörper-Einheiten im Wechsel. Jeder Muskel wird zwei- bis dreimal pro Woche trainiert, ideal zum Einstieg oder bei wenig Zeit.',
    plans: [
      plain('Ganzkörper A', ['Barbell_Squat', 'Barbell_Bench_Press_-_Medium_Grip', 'Seated_Cable_Rows', 'Dumbbell_Shoulder_Press', 'Lying_Leg_Curls', 'Dumbbell_Bicep_Curl', 'Triceps_Pushdown_-_Rope_Attachment']),
      plain('Ganzkörper B', ['Leg_Press', 'Incline_Dumbbell_Press', 'Wide-Grip_Lat_Pulldown', 'Side_Lateral_Raise', 'Romanian_Deadlift', 'Hammer_Curls', 'Cable_Crunch']),
    ],
  },
  {
    id: 'ou', name: 'Oberkörper und Unterkörper', mins: 60, sub: 'Für 4 Tage die Woche',
    what: 'Oberkörper und Unterkörper im Wechsel, jeweils zweimal pro Woche. Guter Mix aus Volumen und Erholung.',
    plans: [
      plain('Oberkörper', ['Wide-Grip_Lat_Pulldown', 'Incline_Dumbbell_Press', 'Cable_Crossover', 'One-Arm_Dumbbell_Row', 'Side_Lateral_Raise', 'Reverse_Flyes', 'Triceps_Pushdown_-_Rope_Attachment', 'Dumbbell_Bicep_Curl']),
      plain('Unterkörper', ['Barbell_Squat', 'Leg_Press', 'Romanian_Deadlift', 'Lying_Leg_Curls', 'Leg_Extensions', 'Standing_Calf_Raises', 'Cable_Crunch']),
    ],
  },
  {
    id: 'ppl', name: 'Push, Pull, Beine', mins: 60, sub: 'Für 5 bis 6 Tage die Woche',
    what: 'Der Klassiker für Fortgeschrittene: Drücken, Ziehen, Beine. Zweimal durchlaufen ergibt sechs Tage.',
    plans: [
      plain('Push', ['Barbell_Bench_Press_-_Medium_Grip', 'Incline_Dumbbell_Press', 'Cable_Crossover', 'Dumbbell_Shoulder_Press', 'Side_Lateral_Raise', 'Triceps_Pushdown_-_Rope_Attachment']),
      plain('Pull', ['Wide-Grip_Lat_Pulldown', 'Seated_Cable_Rows', 'One-Arm_Dumbbell_Row', 'Face_Pull', 'Reverse_Flyes', 'Dumbbell_Bicep_Curl', 'Hammer_Curls']),
      plain('Beine', ['Barbell_Squat', 'Leg_Press', 'Romanian_Deadlift', 'Lying_Leg_Curls', 'Leg_Extensions', 'Standing_Calf_Raises']),
    ],
  },
];

const count = (t) => t.plans.reduce((a, p) => a + p.items.length, 0);
const repTxt = (it) => {
  const r = it.r || [exCfg(it.exId).rmin, exCfg(it.exId).rmax];
  return `${it.sets} × ${r[0] === r[1] ? r[0] : r[0] + '–' + r[1]}`;
};

// Vorlage in die eigenen Pläne kopieren
export function adopt(t) {
  const made = [];
  for (const p of t.plans) {
    // Leichte Variante: Startgewicht aus der schweren Übung ableiten (z. B. 50 % der Kniebeuge)
    const tmplOf = (it) => {
      if (it.tmpl) return it.tmpl;
      const li = it.base && lastInfo(it.base);
      if (!li || !li.w) return null;
      const w = Math.max(20, Math.round((li.w * it.pct) / 2.5) * 2.5);
      return Array.from({ length: it.sets }, () => ({ r: it.r[0], w }));
    };
    const plan = { id: uid('p'), name: p.name, tpl: t.id, items: p.items.map((it) => ({ id: uid('i'), exId: it.exId, sets: it.sets, note: it.note || '', tmpl: tmplOf(it) })) };
    for (const it of p.items) {
      if (it.r && !state.exSettings[it.exId]) state.exSettings[it.exId] = { rmin: it.r[0], rmax: it.r[1] };
    }
    state.plans.push(plan);
    made.push(plan);
  }
  save();
  return made;
}

export function newPlanSheet(go) {
  const s = sheet(html`<div class="pad"><h3>Neuer Plan</h3>
    <button class="li tpl-empty" id="tp-empty"><div class="tpl-ico">+</div><div class="meta"><div class="name">Leerer Plan</div><div class="sub">Übungen selbst zusammenstellen</div></div></button>
    <h2 style="margin-top:18px">Vorlagen</h2>
    <div class="tpl-list">${LIBRARY.map((t) => html`<button class="tpl" data-tpl="${t.id}">
      <div class="tpl-thumbs">${t.plans[0].items.slice(0, 3).map((it) => raw(thumb(getEx(it.exId))))}</div>
      <div class="meta"><div class="name">${t.name}${t.badge ? html` <span class="tpl-badge">${t.badge}</span>` : ''}</div>
        <div class="sub">${t.sub}</div><div class="sub">${t.plans.length > 1 ? `${t.plans.length} Pläne, ` : ''}${count(t)} Übungen, etwa ${t.mins} Minuten</div></div></button>`)}</div></div>`);
  $('#tp-empty', s).onclick = () => { s.close(); const p = { id: uid('p'), name: 'Neuer Plan', items: [] }; state.plans.push(p); save(); go('/plan/' + p.id); };
  $$('[data-tpl]', s).forEach((b) => b.onclick = () => { s.close(); templateSheet(LIBRARY.find((t) => t.id === b.dataset.tpl), go); });
}

export function templateSheet(t, go) {
  const have = state.plans.filter((p) => p.tpl === t.id);
  const s = sheet(html`<div class="pad tpl-detail">
    ${t.badge ? html`<span class="tpl-badge">${t.badge}</span>` : ''}
    <h3 style="font-size:26px;margin:6px 0 4px">${t.name}</h3>
    <div class="muted small">${t.sub}, etwa ${t.mins} Minuten</div>
    <p style="line-height:1.5">${t.what}</p>
    ${t.plans.map((p) => html`${t.plans.length > 1 ? html`<h2>${p.name}</h2>` : ''}
      <div class="group" style="background:var(--graphite)">${p.items.map((it, k) => {
        const e = getEx(it.exId);
        return html`<div class="li">${raw(thumb(e))}<div class="meta"><div class="name">${k + 1}. ${e.n.split(' – ')[0]}</div><div class="sub">${repTxt(it)} Wdh.${it.note ? ', ' + it.note : ''}</div></div>${it.int ? html`<span class="int int-${it.int === 'schwer' ? 'h' : it.int === 'leicht' ? 'l' : 'b'}">${it.int}</span>` : ''}</div>`;
      })}</div>`)}
    ${t.how ? html`<h2>Schwer oder leicht?</h2><div class="tpl-why">${t.how.map(([a, b]) => html`<div><span class="int int-${a === 'schwer' ? 'h' : a === 'leicht' ? 'l' : 'b'}" style="align-self:flex-start">${a}</span><span>${b}</span></div>`)}</div>` : ''}
    ${t.why ? html`<h2>Warum diese Übungen</h2><div class="tpl-why">${t.why.map(([a, b]) => html`<div><b>${a}</b><span>${b}</span></div>`)}</div>` : ''}
    ${t.tip ? html`<div class="tip up mt"><span>${t.tip}</span></div>` : ''}
    <button class="btn primary block mt" id="tp-add">${have.length ? 'Nochmal hinzufügen' : 'Plan übernehmen'}</button>
    ${have.length ? html`<button class="btn block" id="tp-open">Zu meinem Plan</button>` : ''}
  </div>`, { full: true });
  $('#tp-add', s).onclick = () => {
    const made = adopt(t);
    s.close();
    toast(made.length > 1 ? `${made.length} Pläne hinzugefügt` : `„${made[0].name}“ ist jetzt in deinen Plänen`);
    go(made.length > 1 ? '/train' : '/plan/' + made[0].id);
  };
  const op = $('#tp-open', s); if (op) op.onclick = () => { s.close(); go('/plan/' + have[0].id); };
}
