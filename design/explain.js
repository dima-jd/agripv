// "How this concept works": an illustrated section under each concept design, built from the field's own
// record and the variant's computed layout. Pure string output: no DOM, testable in Node.
// Explanations for research, not for construction. Every figure below is either computed for this field
// (layout.js, PVGIS yield) or quoted with its source.
import { VARIANTS, MODULE, COVER_MAX, sectionOf } from './layout.js';
import { variantScene, moduleExploded, waterScene, cropKind } from './illustrate.js';
import { cropEvidence } from './crop-evidence.js';

const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const SOURCES = {
  ember: { url: 'https://ember-energy.org/latest-insights/empowering-farmers-in-central-europe-the-case-for-agri-pv/', en: 'Ember, “Empowering farmers in Central Europe: the case for agri-PV”, 29 August 2024', he: 'Ember, ‏“Empowering farmers in Central Europe: the case for agri-PV”, ‏29 באוגוסט 2024' },
  mite: { url: 'https://prod-energia.regione.fvg.it/export/sites/energia/documents/linee_guida_impianti_agrivoltaici.pdf', en: 'Italian Ministry of Ecological Transition (MiTE), Linee guida in materia di impianti agrivoltaici, June 2022, s. 2.5', he: 'משרד המעבר האקולוגי של איטליה (MiTE), הנחיות למתקנים אגרו-וולטאיים, יוני 2022, סעיף 2.5' },
};

const WATER = {
  'קולחין': ['treated wastewater', 'קולחין'], 'שפירים': ['fresh water', 'מים שפירים'], 'שפד"ן': ['reclaimed water from the Shafdan plant', 'מי שפד״ן'],
  'מליחים': ['brackish water', 'מים מליחים'], 'מעורב': ['mixed water sources', 'מקורות מים מעורבים'],
};
export const irrigated = waterType => Object.hasOwn(WATER, waterType || '');

/** What is known about this crop on this field, in three labelled rows: measured here, measured elsewhere, modelled.
 *  Nothing has been measured on a candidate field, so the first row always says so before any figure. */
export function evidenceLadder(p, lang, opts = {}) {
  const he = lang === 'he', t = (a, b) => he ? b : a, ev = cropEvidence(p?.crop);
  const rows = [
    [t('Measured on this field', 'נמדד בחלקה זו'), t('Nothing published. Yield under any of these layouts is unknown.', 'לא פורסם דבר. היבול תחת כל אחת מהפריסות אינו ידוע.')],
    [t('Measured elsewhere in Israel', 'נמדד במקום אחר בישראל'), ev ? (ev.kind === 'net' ? t(opts.noRef ? 'One shade-net trial for this crop (nets, not panels).' : 'One shade-net trial for this crop (nets, not panels); see “Israeli results for this crop” under Farm & water.', opts.noRef ? 'ניסוי רשתות הצללה אחד לגידול זה (רשתות, לא פאנלים).' : 'ניסוי רשתות הצללה אחד לגידול זה (רשתות, לא פאנלים); ראו ״תוצאות מישראל לגידול זה״ בחלק חקלאות ומים.') : t(opts.noRef ? 'One solar-panel trial for this crop.' : 'One solar-panel trial for this crop; see “Israeli results for this crop” under Farm & water.', opts.noRef ? 'ניסוי פאנלים סולאריים אחד לגידול זה.' : 'ניסוי פאנלים סולאריים אחד לגידול זה; ראו ״תוצאות מישראל לגידול זה״ בחלק חקלאות ומים.')) : t('No Israeli result for this crop on file.', 'אין בידינו תוצאה מישראל לגידול זה.')],
    [t('Measured abroad', 'נמדד בחו״ל'), t('The crop-fit rating uses published shade studies, mostly from Europe and shade-cloth trials.', 'דירוג ההתאמה לגידול מבוסס על מחקרי צל שפורסמו, בעיקר מאירופה ומניסויי רשתות הצללה.')],
    [t('Modelled on this page', 'מחושב בעמוד זה'), t('Layout, panel cover and electricity output. Crop yield is not modelled.', 'פריסה, כיסוי פאנלים ותפוקת חשמל. יבול הגידול אינו מחושב.')],
  ];
  return `<dl class="ev-ladder">${rows.map(([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`;
}

/** Ember's category for a variant: overhead (A, B, D), interspaced (C), or none (E greenhouse). */
export const emberType = key => key === 'C' ? 'interspaced' : key === 'E' ? null : 'overhead';

/** Areas for the An / Ai figure, in m². Ai: access strip, equipment pad and, for vertical rows, the strip under each row. */
export function areas(F, key, L) {
  const strips = key === 'C' ? F.underPanels : 0;
  const ai = F.roadArea + (L?.pad?.area ?? 0) + strips;
  return { an: Math.max(0, F.fieldArea - ai), ai: Math.min(F.fieldArea, ai) };
}

const ICON = {
  climate: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="18" cy="18" r="7" class="ic-sun"/><g class="ic-line"><path d="M18 4v4M18 28v4M4 18h4M28 18h4M8 8l3 3M25 25l3 3M8 28l3-3M25 11l3-3"/><rect x="33" y="10" width="6" height="22" rx="3"/><circle cx="36" cy="36" r="5"/></g><path class="ic-fill" d="M36 22v13"/></svg>',
  water: '<svg viewBox="0 0 48 48" aria-hidden="true"><path class="ic-drop" d="M24 6C18 15 13 21 13 28a11 11 0 0 0 22 0c0-7-5-13-11-22z"/><path class="ic-line" d="M19 29a5 5 0 0 0 5 5"/></svg>',
  hail: '<svg viewBox="0 0 48 48" aria-hidden="true"><path class="ic-panel" d="M6 20l30-8 6 6-30 8z"/><g class="ic-line"><path d="M14 30v12M34 22v16"/></g><g class="ic-hail"><circle cx="12" cy="6" r="2"/><circle cx="22" cy="4" r="2"/><circle cx="32" cy="3" r="2"/><circle cx="40" cy="8" r="2"/></g></svg>',
  wind: '<svg viewBox="0 0 48 48" aria-hidden="true"><g class="ic-line"><path d="M4 16h22a5 5 0 1 0-5-5M4 24h30a5 5 0 1 1-5 5M4 32h14"/></g><path class="ic-panel" d="M38 8h5v34h-5z"/></svg>',
  pests: '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="27" rx="8" ry="11" class="ic-bug"/><g class="ic-line"><path d="M24 16v22M16 22l-8-4M16 30l-8 2M32 22l8-4M32 30l8 2M20 14l-4-6M28 14l4-6"/></g></svg>',
  power: '<svg viewBox="0 0 48 48" aria-hidden="true"><path class="ic-bolt" d="M27 4L11 27h11l-3 17 18-25H26z"/></svg>',
};

const FLOW = {
  module: '<svg viewBox="0 0 64 48" aria-hidden="true"><path class="ic-panel" d="M6 40l12-32h40L46 40z"/><path class="ic-cellline" d="M12 24h40M9 32h40M28 8l-8 32M44 8l-8 32"/></svg>',
  inverter: '<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="14" y="6" width="36" height="36" rx="4" class="ic-box"/><path class="ic-line" d="M22 20h6M24 17v6M36 22c2-4 4-4 6 0s4 4 6 0"/><path class="ic-line" d="M22 34h20"/></svg>',
  transformer: '<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="10" y="16" width="44" height="26" rx="2" class="ic-box"/><g class="ic-line"><path d="M16 22v14M22 22v14M28 22v14M36 22v14M42 22v14M48 22v14"/><path d="M20 16V8M32 16V6M44 16V8"/></g><g class="ic-ins"><circle cx="20" cy="8" r="3"/><circle cx="32" cy="6" r="3"/><circle cx="44" cy="8" r="3"/></g></svg>',
  meter: '<svg viewBox="0 0 64 48" aria-hidden="true"><rect x="16" y="6" width="32" height="36" rx="4" class="ic-box"/><rect x="21" y="12" width="22" height="10" rx="2" class="ic-screen"/><path class="ic-line" d="M25 17h14M32 30a4 4 0 1 0 0.1 0"/></svg>',
  grid: '<svg viewBox="0 0 64 48" aria-hidden="true"><g class="ic-line"><path d="M20 44L28 6h8l8 38M24 26h16M22 34h20M14 12h36M18 18h28"/><path d="M50 12c4 6 8 8 12 8M50 18c4 4 8 5 12 5"/></g></svg>',
};

/**
 * Builds the section. ctx: { v, L, F, sec, comp, p, rec, lang, t, num, mwh, yieldK }
 */
export function explainParts(ctx) {
  const { v, L, F, sec, comp, p, rec, lang, t, num, mwh } = ctx;
  const he = lang === 'he', rtl = he, k = v.key, i = he ? 1 : 0;
  const m = t(' m', ' מ׳'), dun = a => `${num(a / 1000, 1)} ${t('dunam', 'דונם')}`;
  const kind = cropKind(p.category, p.cropShade?.group);
  const crop = he ? p.crop : (p.cropNameEn || p.crop);
  const src = (key, label) => `<a href="${SOURCES[key].url}" rel="noopener" target="_blank">${e(label ?? SOURCES[key][he ? 'he' : 'en'])}</a>`;

  // 1. system type: all five variants as small drawings, this one marked
  const keys = Object.keys(VARIANTS).sort();
  const thumbs = keys.map(key => {
    const V = VARIANTS[key], s = key === k ? sec : sectionOf(V);
    const pitch = key === k ? L.pitch : V.greenhouse ? V.span : (V.pitch ?? Math.ceil(s.depth / COVER_MAX * 10) / 10);
    const svg = variantScene(V, s, pitch, { kind, thumb: true, width: 220, t, rtl });
    return `<li class="sys${key === k ? ' cur' : ''}"><span class="sys-key">${key}</span>${svg}<span class="sys-name">${e(V.name[i])}</span><span class="fit fit-${rec.fits[key].fit}">${e({ good: t('Suits', 'מתאים'), possible: t('Possible', 'אפשרי'), poor: t('Not recommended', 'לא מומלץ') }[rec.fits[key].fit])}${key === rec.primary ? ' · ' + t('first to consider', 'ראשון לבחינה') : ''}</span></li>`;
  }).join('');
  const why = rec.fits[k].why[i];

  // 2. the concept on this field: heights against the 2.1 m reference, An / Ai
  const A = areas(F, k, L);
  const hv = k === 'B' || k === 'D' ? sec.axis : sec.lowerEdge;
  const above = sec.lowerEdge >= 2.1;
  const heightLine = k === 'C'
    ? t(`The panels stand upright from ${num(sec.lowerEdge, 1)} m to ${num(sec.top, 1)} m. That is below the 2.1 m reference, so machinery works in the lanes between rows ${num(L.pitch, 1)} m apart, not under them.`, `הפאנלים עומדים זקופים מגובה ${num(sec.lowerEdge, 1)} מ׳ עד ${num(sec.top, 1)} מ׳. זה מתחת לגובה הייחוס של 2.1 מ׳, ולכן המיכון עובד במעברים שבין השורות, במרווח של ${num(L.pitch, 1)} מ׳, ולא מתחתן.`)
    : k === 'E'
      ? t(`The greenhouse gutter is ${num(v.gutter, 1)} m high and the ridge ${num(v.ridge, 1)} m. Work happens inside, under a roof that is partly covered with modules.`, `גובה המרזב בחממה ${num(v.gutter, 1)} מ׳ וגובה הרכס ${num(v.ridge, 1)} מ׳. העבודה נעשית בפנים, מתחת לגג שחלקו מכוסה בפאנלים.`)
      : above
        ? t(`The lowest panel edge is ${num(sec.lowerEdge, 1)} m above the ground${k === 'B' || k === 'D' ? ` (axis ${num(hv, 1)} m)` : ''}. That is above the 2.1 m reference, so farm machinery can work under the panels.`, `הקצה התחתון של הפאנלים בגובה ${num(sec.lowerEdge, 1)} מ׳ מעל הקרקע${k === 'B' || k === 'D' ? ` (ציר ${num(hv, 1)} מ׳)` : ''}. זה מעל גובה הייחוס של 2.1 מ׳, ולכן מיכון חקלאי יכול לעבוד מתחת לפאנלים.`)
        : t(`At full tilt the lowest panel edge comes down to ${num(sec.lowerEdge, 1)} m (axis ${num(hv, 1)} m). That is below the 2.1 m reference, so machinery passes when the panels are turned flat or works between the poles.`, `בהטיה מלאה הקצה התחתון יורד ל-${num(sec.lowerEdge, 1)} מ׳ (ציר ${num(hv, 1)} מ׳). זה מתחת לגובה הייחוס של 2.1 מ׳, ולכן המיכון עובר כשהפאנלים מאוזנים או עובד בין העמודים.`);
  const aiText = k === 'C'
    ? t('access strip, equipment pad and a strip about 0.3 m wide under each vertical row', 'רצועת הגישה, משטח הציוד ורצועה ברוחב כ-0.3 מ׳ מתחת לכל שורה אנכית')
    : t('access strip and equipment pad; the posts take only a few square metres', 'רצועת הגישה ומשטח הציוד; העמודים תופסים מטרים רבועים ספורים בלבד');
  const scene = variantScene(v, sec, L.pitch, { kind, labels: true, t, rtl, width: 660 });

  // 3. land use, with Ember's figures for the matching type
  const farmed = A.an / F.fieldArea * 100, shaded = F.underPanels / F.fieldArea * 100;
  const et = emberType(k);
  const ember = et === 'overhead'
    ? `<div class="eq"><span class="eq-solar"><b>63%</b>${t('of a solar farm’s electricity on the same area', 'מהחשמל של חווה סולארית באותו שטח')}</span><span class="eq-op">+</span><span class="eq-crop"><b>${t('crops', 'גידולים')}</b>${t('kept on the same land', 'נשארים באותה קרקע')}</span><span class="eq-op">=</span><span class="eq-total"><b>${t('up to 178%', 'עד 178%')}</b>${t('land-use efficiency', 'יעילות שימוש בקרקע')}</span></div><p class="d-note">${t('Ember’s estimate for overhead agri-PV in Central Europe: 170–180% for berries, fruits and fruity vegetables. 100% means the land used for one purpose only.', 'ההערכה של Ember לאגרו-וולטאיקה עילית במרכז אירופה: 170–180% לפירות יער, פירות וירקות פרי. 100% פירושו קרקע המשמשת למטרה אחת בלבד.')}</p>`
    : et === 'interspaced'
      ? `<div class="eq"><span class="eq-solar"><b>25%</b>${t('of a solar farm’s electricity on the same area', 'מהחשמל של חווה סולארית באותו שטח')}</span><span class="eq-op">+</span><span class="eq-crop"><b>${t('crops', 'גידולים')}</b>${t('in the lanes between rows', 'במעברים בין השורות')}</span><span class="eq-op">=</span><span class="eq-total"><b>110–130%</b>${t('land-use efficiency', 'יעילות שימוש בקרקע')}</span></div><p class="d-note">${t('Ember’s estimate for interspaced (vertical) agri-PV in Central Europe, for root vegetables, cereals and forages; maize, the least shade-tolerant crop, reaches 104%. 100% means the land used for one purpose only.', 'ההערכה של Ember לאגרו-וולטאיקה בין שורות (אנכית) במרכז אירופה, לירקות שורש, דגנים וגידולי מספוא; תירס, הגידול הפחות עמיד לצל, מגיע ל-104%. 100% פירושו קרקע המשמשת למטרה אחת בלבד.')}</p>`
      : `<p class="d-note">${t('Ember’s land-use figures cover overhead and vertical agri-PV, not greenhouses, so none is shown for this concept.', 'נתוני השימוש בקרקע של Ember מתייחסים לאגרו-וולטאיקה עילית ואנכית ולא לחממות, ולכן לא מוצג נתון לקונספט זה.')}</p>`;
  const landUse = `<div class="lu-bars">
      <div class="lu-row"><span>${t('Field still cultivated, including under the panels', 'שטח שעדיין מעובד, כולל מתחת לפאנלים')}</span><span class="lu-bar"><i class="lu-crop" style="width:${farmed.toFixed(1)}%"></i></span><b>${num(farmed, 0)}%</b></div>
      <div class="lu-row"><span>${t('Field under the panels (horizontal projection)', 'שטח החלקה מתחת לפאנלים (היטל אופקי)')}</span><span class="lu-bar"><i class="lu-pv" style="width:${shaded.toFixed(1)}%"></i></span><b>${num(shaded, 0)}%</b></div>
      <div class="lu-row"><span>${t('Electricity from this field', 'חשמל מחלקה זו')}</span><span class="lu-val">${mwh ? `${num(mwh / 1000, 1)} GWh/${t('yr', 'שנה')}` : t('unknown', 'לא ידוע')} · ${num(F.kWp / 1000, 1)} MWp</span></div></div>
    <p class="d-note">${t(`Both bars are shares of the whole field (${dun(F.fieldArea)} as drawn). The ground under the panels is still cultivated, so the two overlap. Panel cover above is a share of the cultivated area, which also leaves out the control plot.`, `שני הפסים הם חלק מכל החלקה (${dun(F.fieldArea)} לפי הגבול המשורטט). השטח מתחת לפאנלים עדיין מעובד, ולכן השניים חופפים. כיסוי הפאנלים למעלה הוא חלק מהשטח המעובד, שאינו כולל גם את חלקת הביקורת.`)} ${t('Computed for this field’s outline. A field-level land-use efficiency would need crop yields under this layout, which are not known.', 'מחושב לפי גבול החלקה. יעילות שימוש בקרקע ברמת החלקה דורשת יבולים תחת פריסה זו, והם אינם ידועים.')}</p>
    <h4>${t('What published trials suggest', 'מה עולה מניסויים שפורסמו')}</h4>${ember}`;

  // 5. power path
  const conn = comp.acKw <= 300 ? t('low voltage', 'מתח נמוך') : comp.acKw <= 15000 ? t('medium voltage, 22/33 kV', 'מתח גבוה, 22/33 ק״ו') : t('high voltage', 'מתח עליון');
  const step = (icon, title, line) => `<li class="flow-step">${FLOW[icon]}<b>${e(title)}</b><span>${line}</span></li>`;
  const arrow = '<li class="flow-arrow" aria-hidden="true"><svg viewBox="0 0 24 12"><path d="M0 6h20M15 1l6 5-6 5"/></svg></li>';
  const flow = [
    step('module', t('Bifacial modules', 'פאנלים דו-פניים'), `${num(F.modules)} × ~${MODULE.wp} Wp · ${num(F.kWp / 1000, 1)} MWp DC`),
    step('inverter', t('String inverters', 'ממירי מחרוזות'), `${num(comp.inverters)} × ~100 kW · ${num(comp.acKw / 1000, 1)} MW AC`),
    comp.mv ? step('transformer', t('Transformer', 'שנאי'), `${num(comp.stations)} × ${t('station', 'תחנה')} · ~${num(comp.transformerMva, 1)} MVA`) : null,
    step('meter', t('Revenue meter', 'מונה'), t('measures what is sold', 'מודד את החשמל הנמכר')),
    step('grid', t('Grid', 'רשת החשמל'), e(conn)),
  ].filter(Boolean).join(arrow);

  // 6. benefits, marked for this variant
  const B = {
    climate: { A: 1, B: 1, D: 1, E: 1, C: 0.5 }, water: { A: 1, B: 1, D: 1, E: 1, C: 0.5 },
    hail: { A: 1, E: 1, B: 0.5, D: 0.5, C: 0 }, wind: { C: 1, E: 1, A: 0, B: 0, D: 0 }, pests: {}, power: { A: 1, B: 1, C: 1, D: 1, E: 1 },
  };
  const ben = [
    ['climate', t('Microclimate', 'מיקרו-אקלים'), t('Shade lowers heat stress on the crop and the soil.', 'הצל מפחית עקת חום בגידול ובקרקע.'), 'ember'],
    ['water', t('Water', 'מים'), t('Less evaporation, so irrigation water goes further, which matters most in dry years.', 'פחות התאדות, ולכן מי ההשקיה מספיקים ליותר, בעיקר בשנים יבשות.'), 'ember'],
    ['hail', t('Hail and heavy rain', 'ברד וגשם חזק'), t('Panels overhead shield the crop from hail and hard rain.', 'פאנלים מעל הגידול מגינים עליו מברד ומגשם חזק.'), 'ember'],
    ['wind', t('Wind', 'רוח'), t('Vertical rows and greenhouse walls act as windbreaks.', 'שורות אנכיות וקירות חממה משמשים שוברי רוח.'), 'mite'],
    ['pests', t('Pests and disease', 'מזיקים ומחלות'), t('Trial results go both ways, so no effect is assumed here. Greenhouses use insect screens.', 'תוצאות הניסויים סותרות, ולכן לא מונחת כאן השפעה. בחממות משתמשים ברשתות נגד חרקים.'), null],
    ['power', t('Clean electricity', 'חשמל נקי'), mwh ? t(`About ${num(mwh / 1000, 1)} GWh a year from this concept.`, `כ-${num(mwh / 1000, 1)} GWh בשנה מקונספט זה.`) : t('Output for this field is unknown.', 'התפוקה לחלקה זו אינה ידועה.'), null],
  ].map(([key, title, text, s]) => {
    const lvl = B[key][k] ?? null, state = lvl === 1 ? 'yes' : lvl === 0.5 ? 'part' : lvl === 0 ? 'no' : 'na';
    const badge = { yes: t('Applies', 'רלוונטי'), part: t('Partly', 'חלקית'), no: t('Little effect', 'השפעה מעטה'), na: t('Not assumed', 'לא מונח') }[state];
    return `<li class="ben ben-${state}">${ICON[key]}<div><b>${e(title)}</b> <span class="ben-badge">${e(badge)}</span><p>${e(text)}${s ? ` <span class="src-tag">${e(s === 'ember' ? 'Ember' : 'MiTE')}</span>` : ''}</p></div></li>`;
  }).join('');

  // 7. water, energy and food: only for irrigated fields
  const w = WATER[p.waterType];
  const ev = cropEvidence(p.crop);
  const israel = ev ? `<div class="ex-israel"><h4>${t('Israeli results for this crop', 'תוצאות מישראל לגידול זה')}</h4>
    <p><span class="ex-kind">${ev.kind === 'net' ? t('Shade nets, not panels', 'רשתות הצללה, לא פאנלים') : t('Solar panels', 'פאנלים סולאריים')}</span> ${e(ev[he ? 'he' : 'en'])}</p>
    <p class="d-note">${t('One trial, not a forecast for this field.', 'ניסוי אחד, לא תחזית לחלקה זו.')} <a href="${ev.source.url}" rel="noopener" target="_blank">${e(ev.source[he ? 'he' : 'en'])}</a></p></div>` : '';
  const wef = w ? `<section class="ex-card ex-wef"><h3>${t('Water, energy and food on this farm', 'מים, אנרגיה ומזון בחווה')}</h3>
      <div class="wef-grid">${waterScene(t, kind, rtl)}<div>
      <p>${t(`The Ministry record lists this field as irrigated with ${w[0]}. A share of the panels’ output could run the irrigation pumps, and water storage lets pumping follow the sun.`, `ברשומת משרד החקלאות החלקה מושקית ב${w[1]}. חלק מתפוקת הפאנלים יכול להפעיל את משאבות ההשקיה, ואגירת מים מאפשרת לשאוב בשעות השמש.`)}</p>
      <ul class="kvlist"><li>${t('Pumps and storage are not part of this concept’s figures.', 'משאבות ואגירה אינן חלק מנתוני הקונספט.')}</li><li>${t('Using the power on the farm needs a different connection design (behind the meter) from the grid sale shown above, agreed with the network operator.', 'שימוש בחשמל בחווה דורש תכנון חיבור אחר (מאחורי המונה) מהמכירה לרשת שמוצגת למעלה, בתיאום עם מפעיל הרשת.')}</li></ul></div></div></section>` : '';

  return {
    intro: `<p class="v-desc">${t(`Illustrated guide to concept ${k} on this ${e(crop)} field, ${dun(F.fieldArea)} as drawn from its outline. Drawings are schematic and drawn to this concept’s heights and row pitch.`, `מדריך מאויר לקונספט ${k} בחלקת ${e(crop)}, ${dun(F.fieldArea)} לפי הגבול המשורטט. האיורים סכמטיים ומשורטטים לפי הגבהים ומרווח השורות של הקונספט.`)}</p>
`,
    system: `<section class="ex-card"><h3>${t('System type', 'סוג המערכת')}</h3>
    <ul class="sys-list">${thumbs}</ul>
    <p><strong>${k}. ${e(v.name[i])}:</strong> ${e(why)}</p></section>`,
    onField: `<section class="ex-card"><h3>${t('The concept on this field', 'הקונספט בחלקה')}</h3>
    <div class="ex-scene">${scene}</div>
    <dl class="ex-key">
      <div><dt>A<sub>n</sub></dt><dd><b>${dun(A.an)}</b> ${t('cultivated', 'מעובד')} (${num(A.an / F.fieldArea * 100, 0)}%) · ${t('crop rows, including under the panels and the control plot', 'שורות הגידול, כולל מתחת לפאנלים וחלקת הביקורת')}</dd></div>
      <div><dt>A<sub>i</sub></dt><dd><b>${dun(A.ai)}</b> ${t('not cultivated', 'לא מעובד')} (${num(A.ai / F.fieldArea * 100, 0)}%) · ${e(aiText)}</dd></div>
      <div><dt>h</dt><dd>${e(heightLine)}</dd></div>
    </dl>
    <p class="d-note">${t('2.1 m is the reference height for crop machinery under the modules in', '2.1 מ׳ הוא גובה הייחוס למיכון חקלאי מתחת לפאנלים לפי')} ${src('mite')}. ${t('Israel’s binding rule (TAMA 1/24) is under Rules & evidence.', 'הכלל המחייב בישראל (תמ״א 1/24) מופיע בחלק כללים וראיות.')}</p></section>`,
    landUse: `<section class="ex-card"><h3>${t('Farming and power on the same land', 'חקלאות וחשמל באותה קרקע')}</h3>${landUse}</section>`,
    module: `<section class="ex-card"><h3>${t('Inside a module', 'מבנה הפאנל')}</h3>
    <div class="ex-scene">${moduleExploded(t, rtl)}</div>
    <p class="d-note">${t(`Generic bifacial glass–glass module of the ~${MODULE.wp} Wp class assumed in this concept, ${MODULE.long} × ${MODULE.short} m. Layers and materials vary by manufacturer; single-sided modules use a polymer backsheet instead of rear glass.`, `פאנל דו-פני כללי זכוכית–זכוכית בסדר גודל של ${MODULE.wp} וואט, כפי שהונח בקונספט, ${MODULE.long} × ${MODULE.short} מ׳. השכבות והחומרים משתנים לפי יצרן; בפאנלים חד-פניים יש יריעה אחורית פולימרית במקום זכוכית אחורית.`)}</p></section>`,
    power: `<section class="ex-card"><h3>${t('From panel to grid', 'מהפאנל לרשת')}</h3>
    <ol class="flow">${flow}</ol>
    <div class="cols money"><section><h4>${t('Landowner or farmer', 'בעל הקרקע או החקלאי')}</h4><p>${t(`Can keep cultivating about ${num(farmed, 0)}% of the field, including under the panels, with yield there unknown. Can earn a land lease from the project, or invest and share in the electricity income.`, `יכול להמשיך לעבד כ-${num(farmed, 0)}% מהחלקה, כולל מתחת לפאנלים, כשהיבול שם אינו ידוע. יכול לקבל דמי חכירה מהפרויקט, או להשקיע ולהשתתף בהכנסות מהחשמל.`)}</p></section>
    <section><h4>${t('Project owner', 'בעל הפרויקט')}</h4><p>${t('Sells the metered electricity to the grid. Tariffs, lease terms and connection costs are set case by case and are not estimated here.', 'מוכר לרשת את החשמל הנמדד במונה. תעריפים, תנאי חכירה ועלויות חיבור נקבעים בכל מקרה לגופו ואינם מוערכים כאן.')}</p></section></div></section>`,
    benefits: `<section class="ex-card"><h3>${t('What the panels can do for the crop', 'מה הפאנלים יכולים לתרום לגידול')}</h3>
    <ul class="ben-list">${ben}</ul>
    <p class="d-note">${t('Marked for this concept. Effects depend on the crop, the climate and the layout; most evidence comes from Europe, not from Israel.', 'מסומן לקונספט זה. ההשפעות תלויות בגידול, באקלים ובפריסה; רוב הראיות מאירופה ולא מישראל.')}</p>${israel}</section>`,
    wef,
    sources: `<p class="ex-sources">${t('Sources', 'מקורות')}: ${src('ember')}; ${src('mite')}. ${t('Field figures: this page’s layout and PVGIS output. Illustrations: SPFI.', 'נתוני החלקה: הפריסה בעמוד זה ותפוקת PVGIS. איורים: SPFI.')}</p>`,
  };
}

export function explainSection(ctx) {
  const { t } = ctx, P = explainParts(ctx);
  return `<section class="explain" aria-labelledby="ex-title">
  <h2 id="ex-title">${t('How this concept works', 'איך הקונספט עובד')}</h2>
  ${P.intro}
  ${P.system}

  ${P.onField}

  ${P.landUse}

  ${P.module}

  ${P.power}

  ${P.benefits}

  ${P.wef}

  ${P.sources}
</section>`;
}
