// Concept design page: three agrivoltaic variants for one candidate field.
// URL: design/?id=agripv-parcel-<ID>&v=A|B|C&lang=en|he. Concept for research, not for construction.
import { VARIANTS, MODULE, SETBACK, PAD, COVER_MAX, toLocal, layout, sectionOf, heightCheck, components } from './layout.js';
import { planSVG, sectionSVG } from './draw.js';
import { recommend, fitLabel } from './recommend.js';
import { controls, clampSettings, yieldFor, PARAM } from './settings.js';
import { explainParts, evidenceLadder } from './explain.js';
import { variantScene, cropKind } from './illustrate.js';
import { rankLabel, setShortlist, readinessLabel } from '../shortlist.js';
import { localityEn } from '../locality-en.js';
const SHADE = { tolerant: ['Tolerates moderate shade', 'עמיד לצל מתון'], moderate: ['Some yield loss under shade', 'אובדן יבול מסוים בצל'], sensitive: ['Shade-sensitive', 'רגיש לצל'], unknown: ['Not enough evidence', 'אין די ראיות'] };
const CITE = { laub2022: 'Laub et al. 2022, Agron. Sustain. Dev.', schweiger2023: 'Schweiger et al. 2023, Plants People Planet', pataczek2023: 'Pataczek et al. 2023, Physiol. Plant.', fraunhofer2017: 'Fraunhofer ISE 2017, Heggelbach trial' };

const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const params = new URLSearchParams(location.search);
let lang = params.get('lang') === 'he' ? 'he' : 'en';
const KEYS = Object.keys(VARIANTS).sort();
let variantKey = KEYS.includes(params.get('v')) ? params.get('v') : null;
// custom settings for the open variant, from the URL (t, h, ax, p); cleared when switching variant
let custom = Object.fromEntries(Object.entries(PARAM).map(([k, q]) => [k, params.get(q)]).filter(([, x]) => x !== null && x !== '' && Number.isFinite(Number(x))).map(([k, x]) => [k, Number(x)]));
const id = params.get('id') || '';
// drawing view and page mode, kept in the URL so a saved or shared link opens the same way
let view = ['plan', 'section', 'iso'].includes(params.get('view')) ? params.get('view') : 'plan';
let mode = params.get('mode') === 'compare' ? 'compare' : 'work';
// saved concepts: kept on this device only, each with the day it was saved
const SAVE_KEY = 'agripv-saved-concepts';
const savedList = () => { try { const x = JSON.parse(localStorage.getItem(SAVE_KEY) || '[]'); return Array.isArray(x) ? x : []; } catch { return []; } };
const fmtSaved = at => { const d = new Date(at); return isNaN(d) ? '' : d.toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
function saveConcept({ id, v, custom }) {
  const u = new URL(location.href); u.searchParams.set('saved', new Date().toISOString().slice(0, 10));
  const item = { id, v, custom, at: new Date().toISOString(), url: u.pathname + u.search };
  try { localStorage.setItem(SAVE_KEY, JSON.stringify([item, ...savedList()].slice(0, 30))); } catch { /* storage full or blocked: nothing saved */ }
}
const t = (en, he) => lang === 'he' ? he : en;
const m = () => t(' m', ' מ׳');
const fmtCtl = (c, x) => c.unit === '%' ? num(x * 100) + '%' : num(x, c.step < 1 ? 1 : 0) + (c.unit === '°' ? '°' : m());
const num = (v, d = 0) => Number(v).toLocaleString(lang === 'he' ? 'he-IL' : 'en-GB', { maximumFractionDigits: d, minimumFractionDigits: d });
const LANES = { BANDS: { lt1km: ['under 1 km', 'פחות מ-1 ק״מ'], '1to3km': ['1–3 km', '1–3 ק״מ'], '3to10km': ['3–10 km', '3–10 ק״מ'], gt10km: ['over 10 km', 'מעל 10 ק״מ'], lt5km: ['under 5 km', 'פחות מ-5 ק״מ'], '5to15km': ['5–15 km', '5–15 ק״מ'], gt15km: ['over 15 km', 'מעל 15 ק״מ'] } };

let field = null, local = null;

async function load() {
  const r = await fetch('../data/candidates.json');
  if (!r.ok) throw new Error('data');
  const d = await r.json();
  setShortlist(d);
  field = d.features.find(f => f.properties.candidateId === id);
  if (field) local = toLocal(field.geometry);
}

const isFieldCrop = p => /גד"ש|גידולי שדה/.test(p.category || '');

function sync() {
  const u = new URL(location.href);
  u.searchParams.set('lang', lang); if (variantKey) u.searchParams.set('v', variantKey);
  if (view !== 'plan') u.searchParams.set('view', view); else u.searchParams.delete('view');
  if (mode === 'compare') u.searchParams.set('mode', mode); else u.searchParams.delete('mode');
  for (const q of Object.values(PARAM)) u.searchParams.delete(q);
  for (const [k, x] of Object.entries(custom)) if (PARAM[k]) u.searchParams.set(PARAM[k], x);
  history.replaceState(null, '', u.href);
}

function render() {
  document.documentElement.lang = lang; document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
  const back = document.getElementById('back-map');
  back.href = `../?lang=${lang}&layer=candidates${id ? '&record=' + encodeURIComponent(id) : ''}`;
  back.textContent = t('← Back to map', '→ חזרה למפה');
  document.getElementById('brand').href = `../?lang=${lang}`;
  const lt = document.getElementById('lang-toggle'); lt.textContent = lang === 'he' ? 'EN' : 'HE'; lt.setAttribute('aria-label', lang === 'he' ? 'English' : 'עברית'); lt.onclick = () => { lang = lang === 'he' ? 'en' : 'he'; sync(); render(); };
  const main = document.getElementById('design-main');
  if (!field) {
    document.title = t('Concept designs — AgriPV Israel', 'תכנוני קונספט — AgriPV ישראל');
    main.innerHTML = `<h1>${t('Field not found', 'החלקה לא נמצאה')}</h1><p>${t('Concept designs exist for the 500 published candidate fields. Open a candidate field on the map and choose “Explore 5 concepts”.', 'תכנוני קונספט קיימים ל-500 החלקות המועמדות שפורסמו. פתחו חלקה מועמדת במפה ובחרו "בחינת 5 קונספטים".')}</p>`;
    return;
  }
  const p = field.properties, fieldCrop = isFieldCrop(p), rec = recommend(p.category, p.cropShade);
  variantKey ??= rec.primary;
  const v = clampSettings({ ...VARIANTS[variantKey], ...custom }, fieldCrop);
  const L = layout(local, v);
  const F = L.figures, sec = sectionOf(v), hc = heightCheck(v, fieldCrop), comp = components(F, v);
  const yieldK = yieldFor(v, p.designYield);
  const mwh = yieldK ? F.kWp * yieldK / 1000 : null;
  const crop = lang === 'he' ? p.crop : (p.cropNameEn || p.crop);
  const place = lang === 'he' ? (p.locality || '') : (localityEn[p.locality] || p.locality || '');
  document.title = `${t('Concept workspace', 'סביבת עבודה לקונספט')} · ${crop}${place ? ', ' + place : ''} — ${t('AgriPV Israel', 'AgriPV ישראל')}`;

  const all = KEYS.map(k => { const Lk = layout(local, VARIANTS[k]), sk = sectionOf(VARIANTS[k]), yk = yieldFor(VARIANTS[k], p.designYield), hk = heightCheck(VARIANTS[k], fieldCrop); return { k, L: Lk, s: sk, h: hk, mwh: yk ? Lk.figures.kWp * yk / 1000 : null }; });
  const i = lang === 'he' ? 1 : 0;
  // five illustrated selectors, each drawn from that variant's own heights and pitch
  const kind = cropKind(p.category, p.cropShade?.group);
  const picks = all.map(a => { const V = VARIANTS[a.k], cur = a.k === variantKey, pitch = cur ? L.pitch : a.L.pitch; return `<button type="button" role="tab" class="v-pick${cur ? ' active' : ''}" aria-selected="${cur}" data-v="${a.k}"><span class="v-art">${variantScene(cur ? v : V, cur ? sec : a.s, pitch, { kind, thumb: true, width: 180, t, rtl: lang === 'he' })}</span><span class="v-key">${a.k}</span><span class="v-name">${e(V.name[i])}</span><span class="v-fit fit-${rec.fits[a.k].fit}">${e(fitLabel(rec.fits[a.k].fit, lang))}${a.k === rec.primary ? ' · ' + t('first to consider', 'ראשון לבחינה') : ''}</span></button>`; }).join('');
  // a figure carries what kind of number it is: an estimate from this page, a measured value, or unknown
  const KIND = { est: t('Estimate', 'הערכה'), meas: t('Measured', 'נמדד'), unk: t('Unknown', 'לא ידוע') };
  const fig = (label, value, note, k = 'est') => `<div class="fact fact-${k}"><dt>${e(label)} <span class="kind kind-${k}">${e(KIND[k])}</span></dt><dd>${value}${note ? `<span>${e(note)}</span>` : ''}</dd></div>`;
  const facts = [
    fig(t('Crop yield under panels', 'יבול מתחת לפאנלים'), t('Not modelled', 'לא מחושב'), t('and not measured on this field', 'וגם לא נמדד בחלקה זו'), 'unk'),
    fig(t('Capacity', 'הספק'), `${num(F.kWp / 1000, 1)} MWp`, `${num(F.modules)} ${t('modules', 'פאנלים')} · ~${MODULE.wp} Wp`),
    fig(t('Expected output', 'תפוקה צפויה'), mwh ? `${num(mwh / 1000, 1)} GWh/${t('yr', 'שנה')}` : t('unknown', 'לא ידוע'), yieldK ? `${num(yieldK)} kWh/kWp · PVGIS` : null),
    fig(t('Panel cover', 'כיסוי פאנלים'), `${num(F.cover * 100, 1)}%`, (v.key === 'E' ? t('of the cultivated area (greenhouse PV: no 30% cap)', 'מהשטח המעובד (חממה: ללא מגבלת 30%)') : t(`of the cultivated area (limit ${COVER_MAX * 100}%)`, `מהשטח המעובד (מגבלה ${COVER_MAX * 100}%)`))),
    v.key === 'D' ? fig(t('Trackers', 'עוקבים'), `${num(F.trackers)}`, `${num(F.rowCount)} ${t('rows', 'שורות')} × ${num(L.pitch, 1)}${m()} · ${num(v.along)}${m()} ${t('apart', 'ביניהם')}`) : v.key === 'E' ? fig(t('Greenhouse', 'חממה'), `${num(F.greenhouseArea / 1000, 1)} ${t('dunam', 'דונם')}`, `${num(F.rowCount)} ${t('spans of', 'מפתחים של')} ${num(v.span, 1)}${m()}`) : fig(t('Rows and pitch', 'שורות ומרווח'), `${num(F.rowCount)} × ${num(L.pitch, 1)}${m()}`, `${num(F.rowLength / 1000, 2)} km ${t('of rows', 'שורות')}`),
    fig(t('Heights', 'גבהים'), `${num(sec.lowerEdge, 1)}–${num(sec.top, 1)}${m()}`, v.key === 'D' ? `${t('hub', 'ציר')} ${num(sec.axis, 1)}${m()} · ${t('two-axis', 'דו-צירי')}` : v.key === 'E' ? `${t('gutter to ridge', 'ממרזב עד רכס')} · ${t('PV on', 'פאנלים על')} ${num(v.roofCover * 100)}% ${t('of the roof', 'מהגג')}` : v.key === 'B' ? `${t('axis', 'ציר')} ${num(sec.axis, 1)}${m()} · ±${v.maxRotation}°` : v.key === 'A' ? `${t('tilt', 'הטיה')} ${v.tilt}°` : t('vertical', 'אנכי')),
    fig(t('Field not under panels', 'שטח שאינו מתחת לפאנלים'), `${num((1 - F.underPanels / F.fieldArea) * 100, 0)}%`, t('of the whole field; the crop is also grown under the panels', 'מכל החלקה; הגידול מעובד גם מתחת לפאנלים')),
  ].join('');

  const bars = (title, unit, get, fmt, note) => { const vals = all.map(a => get(a)), max = Math.max(...vals.filter(Number.isFinite), 0) || 1;
    return `<figure class="cmp-chart"><figcaption>${e(title)}</figcaption><ul class="cmp-bars">${all.map((a, j) => { const x = vals[j], ok = Number.isFinite(x); return `<li class="${a.k === variantKey ? 'cur' : ''}"><span class="cmp-k">${a.k}</span><span class="cmp-track">${ok ? `<i style="width:${(x / max * 100).toFixed(1)}%"></i>` : '<i class="unk"></i>'}</span><b>${ok ? fmt(x) + unit : t('unknown', 'לא ידוע')}</b></li>`; }).join('')}</ul>${note ? `<p class="d-note">${e(note)}</p>` : ''}</figure>`; };
  const ranges = (title) => { const top = Math.max(...all.map(a => a.s.top), 7);
    return `<figure class="cmp-chart"><figcaption>${e(title)}</figcaption><ul class="cmp-bars cmp-range">${all.map(a => `<li class="${a.k === variantKey ? 'cur' : ''}"><span class="cmp-k">${a.k}</span><span class="cmp-track"><i style="margin-inline-start:${(a.s.lowerEdge / top * 100).toFixed(1)}%;width:${((a.s.top - a.s.lowerEdge) / top * 100).toFixed(1)}%"></i><em class="ref" style="inset-inline-start:${(2.1 / top * 100).toFixed(1)}%" aria-hidden="true"></em></span><b>${num(a.s.lowerEdge, 1)}–${num(a.s.top, 1)}${m()}</b></li>`).join('')}</ul><p class="d-note">${t('Lowest panel edge to top, from the ground. The line marks the 2.1 m reference height for machinery under the panels.', 'מהקצה התחתון של הפאנלים עד הגובה העליון, מעל הקרקע. הקו מסמן את גובה הייחוס של 2.1 מ׳ למיכון מתחת לפאנלים.')}</p></figure>`; };
  const ruleRow = a => { const ok = a.h.ok; return `<li class="${a.k === variantKey ? 'cur' : ''}"><span class="cmp-k">${a.k}</span><span class="rule-${ok ? 'ok' : 'no'}">${ok ? t('Within the height rule', 'בתוך כלל הגובה') : t('Outside the height rule', 'מחוץ לכלל הגובה')}</span><span class="d-note">${e(a.h.rule === 'greenhouse' ? t('PV chapter, s. 5.1.5', 'פרק הפוטו-וולטאי, סעיף 5.1.5') : 'TAMA 1/24 ' + a.h.note)}</span>${a.k !== 'E' ? `<span class="rule-${a.L.figures.cover <= COVER_MAX + 1e-9 ? 'ok' : 'no'}">${t('Cover', 'כיסוי')} ${num(a.L.figures.cover * 100, 1)}% / ${COVER_MAX * 100}%</span>` : ''}</li>`; };
  const compareHTML = `<div class="cmp-head"><h2>${t('Compare the five concepts', 'השוואת חמשת הקונספטים')}</h2><p class="d-note">${t('Default settings for every concept on this field. All figures are estimates from this page; nothing here was measured on the field.', 'הגדרות ברירת מחדל לכל קונספט בחלקה זו. כל הנתונים הם הערכות מעמוד זה; דבר לא נמדד בחלקה.')}</p></div>
    <section class="ws-sec" aria-labelledby="c-layout"><h3 id="c-layout">${t('Layout', 'פריסה')}</h3><div class="cmp-grid">${bars(t('Panel cover of the cultivated area', 'כיסוי פאנלים מהשטח המעובד'), '%', a => a.L.figures.cover * 100, x => num(x, 1), t('Limit 30% for agrivoltaics; greenhouse PV (E) has no such cap.', 'מגבלה של 30% לאגרו-וולטאיקה; לחממה (E) אין מגבלה כזו.'))}${bars(t('Field not under panels', 'שטח שאינו מתחת לפאנלים'), '%', a => (1 - a.L.figures.underPanels / a.L.figures.fieldArea) * 100, x => num(x, 0))}${ranges(t('Heights', 'גבהים'))}</div></section>
    <section class="ws-sec" aria-labelledby="c-farm"><h3 id="c-farm">${t('Farm & water', 'חקלאות ומים')}</h3><ul class="cmp-fit">${all.map(a => `<li class="${a.k === variantKey ? 'cur' : ''}"><span class="cmp-k">${a.k}</span><span class="fit fit-${rec.fits[a.k].fit}">${e(fitLabel(rec.fits[a.k].fit, lang))}</span><span>${e(rec.fits[a.k].why[i])}</span><span class="kind kind-${a.s.lowerEdge >= 2.1 ? 'est' : 'unk'}">${a.k === 'E' ? t('Work inside the greenhouse', 'עבודה בתוך החממה') : a.s.lowerEdge >= 2.1 ? t('Machinery under the panels', 'מיכון מתחת לפאנלים') : t('Machinery between rows', 'מיכון בין השורות')}</span></li>`).join('')}</ul><p class="d-note">${t('Crop fit is a screening judgement from the field record and published shade studies. Yield under panels is unknown for every concept.', 'ההתאמה לגידול היא הערכת סינון לפי רשומת החלקה ומחקרי צל שפורסמו. היבול מתחת לפאנלים אינו ידוע בכל הקונספטים.')}</p></section>
    <section class="ws-sec" aria-labelledby="c-energy"><h3 id="c-energy">${t('Energy', 'אנרגיה')}</h3><div class="cmp-grid">${bars(t('Capacity', 'הספק'), ' MWp', a => a.L.figures.kWp / 1000, x => num(x, 1))}${bars(t('Expected output per year', 'תפוקה שנתית צפויה'), ' GWh', a => a.mwh ? a.mwh / 1000 : NaN, x => num(x, 1), t('PVGIS estimate for this area. B is an upper estimate (ideal tracker).', 'הערכת PVGIS לאזור. B היא הערכה עליונה (עוקב אידיאלי).'))}</div></section>
    <section class="ws-sec" aria-labelledby="c-rules"><h3 id="c-rules">${t('Rules & evidence', 'כללים וראיות')}</h3><ul class="cmp-rules">${all.map(ruleRow).join('')}</ul><div class="ex-card"><h4>${t('What is measured, what is estimated', 'מה נמדד ומה מוערך')}</h4>${evidenceLadder(p, lang, { noRef: true })}</div></section>`;

  const ruleText = hc.rule === 'greenhouse' ? t('Greenhouse PV is permitted under the PV chapter of TAMA 1 (s. 5.1.5, PV on or under a greenhouse roof), not the agrivoltaic chapter; the greenhouse itself needs its own permit.', 'פאנלים בחממה מותרים לפי פרק המתקנים הפוטו-וולטאיים בתמ״א 1 (סעיף 5.1.5, על גג החממה או מתחתיו), לא לפי פרק האגרו-וולטאיקה; החממה עצמה דורשת היתר משלה.') : hc.rule === 'vertical' ? t('Vertical systems are exempt from the minimum-height rules (TAMA 1/24 s. 3.6.1.3).', 'מתקנים אנכיים פטורים מכללי הגובה המינימלי (תמ״א 1/24 סעיף 3.6.1.3).')
    : hc.rule === 'field' ? t(`Field crops: the lowest panel edge must be at least 1.5 m (TAMA 1/24 s. 3.6.1.2). Here: ${num(hc.value, 1)} m.`, `גידולי שדה: קצה הפאנל התחתון בגובה 1.5 מ׳ לפחות (תמ״א 1/24 סעיף 3.6.1.2). כאן: ${num(hc.value, 1)} מ׳.`)
      : t(`Orchards and other crops: the mounting axis must be at least 4.5 m (TAMA 1/24 s. 3.6.1.1). Here: ${num(hc.value, 1)} m.`, `מטעים וגידולים אחרים: ציר המתקן בגובה 4.5 מ׳ לפחות (תמ״א 1/24 סעיף 3.6.1.1). כאן: ${num(hc.value, 1)} מ׳.`);

  const g = p.gridProximity;
  const conn = comp.acKw <= 300 ? t('likely low voltage', 'ככל הנראה מתח נמוך') : comp.acKw <= 15000 ? t('likely medium voltage (distribution, 22/33 kV)', 'ככל הנראה מתח גבוה (חלוקה, 22/33 ק״ו)') : t('likely high voltage (transmission)', 'ככל הנראה מתח עליון (הולכה)');
  const structure = { A: t('Steel portal frames carrying two-module-high tables; posts about every 6.8 m along each row', 'מסגרות פלדה הנושאות שולחנות בגובה שני פאנלים; עמודים כל כ-6.8 מ׳ לאורך כל שורה'), B: t('Single-axis trackers with a slew drive per row; posts about every 7 m', 'עוקבים חד-ציריים עם מנוע סיבוב לכל שורה; עמודים כל כ-7 מ׳'), C: t('Vertical frames holding two landscape modules; posts about every 4.8 m', 'מסגרות אנכיות הנושאות שני פאנלים לרוחב; עמודים כל כ-4.8 מ׳'), D: t('One pole per tracker with a two-axis drive; 12 modules per table', 'עמוד אחד לכל עוקב עם הנעה דו-צירית; 12 פאנלים לשולחן'), E: t('Greenhouse frame (9.6 m spans, 4.5 m gutter); modules fixed on the south-facing roof slopes', 'שלד חממה (מפתחים של 9.6 מ׳, מרזב בגובה 4.5 מ׳); פאנלים קבועים על שיפועי הגג הדרומיים') }[variantKey];

  const VIEWS = [['plan', t('Plan', 'מבט על')], ['section', t('Cross-section', 'חתך')], ['iso', t('Isometric', 'איזומטרי')]];
  const stage = view === 'section' ? `<figure class="drawing section"><figcaption>${t('Cross-section, to scale', 'חתך, בקנה מידה')}</figcaption>${sectionSVG(v, L, t)}<p class="d-note">${e(ruleText)}</p></figure>`
    : view === 'iso' ? `<figure class="drawing iso"><figcaption>${t('Isometric view, schematic', 'מבט איזומטרי, סכמטי')}</figcaption>${variantScene(v, sec, L.pitch, { kind, labels: true, t, rtl: lang === 'he', width: 660 })}<p class="d-note">${t('Drawn to this concept’s heights and row pitch. An illustration, not a photo or a design for construction.', 'משורטט לפי הגבהים ומרווח השורות של הקונספט. איור, לא תצלום ולא תכנון לביצוע.')}</p></figure>`
    : `<figure class="drawing plan"><figcaption>${t('Plan view on the field', 'מבט על החלקה')}</figcaption>${planSVG(local, L, t)}
        <ul class="d-legend"><li><span class="sw row"></span>${t('Panel rows', 'שורות פאנלים')}</li><li><span class="sw plot"></span>${t('Control plot (no panels)', 'חלקת ביקורת (ללא פאנלים)')}</li><li><span class="sw pad"></span>${t('Equipment pad', 'משטח ציוד')}</li>${v.key === 'E' ? `<li><span class="sw span"></span>${t('Greenhouse spans', 'מפתחי החממה')}</li>` : ''}<li><span class="sw edge"></span>${t(`${SETBACK} m access strip inside the boundary`, `רצועת גישה של ${SETBACK} מ׳ לאורך הגבול`)}</li></ul></figure>`;
  const X = explainParts({ v, L, F, sec, comp, p, rec, lang, t, num, mwh });
  const saved = savedList().filter(x => x.id === id);
  const SECTIONS = [['layout', t('Layout', 'פריסה')], ['farm', t('Farm & water', 'חקלאות ומים')], ['energy', t('Energy', 'אנרגיה')], ['rules', t('Rules & evidence', 'כללים וראיות')]];
  const workHTML = `
  <section class="ws" aria-labelledby="v-title">
    <div class="ws-stage">
      <div class="ws-views" role="tablist" aria-label="${t('Drawing', 'שרטוט')}">${VIEWS.map(([k, l]) => `<button type="button" role="tab" data-view="${k}" aria-selected="${view === k}" class="${view === k ? 'active' : ''}">${e(l)}</button>`).join('')}</div>
      ${stage}
    </div>
    <aside class="ws-side">
      <h2 id="v-title"><span class="v-key">${variantKey}</span> ${e(v.name[i])}</h2>
      <p class="v-desc">${e(v.describe[i])}</p>
      <div class="cropfit fit-box-${rec.fits[variantKey].fit}"><p><strong>${t('Crop fit', 'התאמה לגידול')}: ${e(fitLabel(rec.fits[variantKey].fit, lang))}</strong> — ${e(rec.fits[variantKey].why[lang === 'he' ? 1 : 0])}</p><p class="d-note">${e(crop)}: ${e((SHADE[p.cropShade?.class] || SHADE.unknown)[lang === 'he' ? 1 : 0])}${p.cropShade?.sources?.length ? ` (${e(p.cropShade.sources.map(s => CITE[s] || s).join('; '))})` : ''}. ${t('Indicative: evidence is mostly from temperate climates and shade-cloth trials, not a yield prediction for this field.', 'אינדיקטיבי: הראיות הן בעיקר מאקלים ממוזג ומניסויי רשתות הצללה, ואינן תחזית יבול לחלקה זו.')}</p></div>
      <details class="settings" open><summary>${t('Adjust this concept', 'התאמת הקונספט')} <span class="d-note">${v.key === 'E' ? t('within plan limits', 'בגבולות התוכנית') : t('within TAMA 1/24 limits', 'בגבולות תמ״א 1/24')}</span></summary>
      <div class="ctl-grid">${controls(v, fieldCrop).map(c => `<label class="ctl"><span>${e(c.label[lang === 'he' ? 1 : 0])}: <output id="out-${c.key}">${fmtCtl(c, c.value)}</output></span><input type="range" data-key="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${c.value}" aria-describedby="lim-${c.key}"><small id="lim-${c.key}">${fmtCtl(c, c.min)}–${fmtCtl(c, c.max)}</small></label>`).join('')}</div>
      <p class="d-note">${t('Limits follow the plan: panel cover up to 30% of the cultivated area, minimum heights by crop type, and a maximum height of 7 m (8 m for trackers). Output for other tilts is interpolated from PVGIS runs at 10–35°.', 'הגבולות לפי התוכנית: כיסוי פאנלים עד 30% מהשטח המעובד, גבהים מינימליים לפי סוג הגידול וגובה מרבי של 7 מ׳ (8 מ׳ לעוקבים). התפוקה בזוויות אחרות מחושבת באינטרפולציה מהרצות PVGIS ב-10–35°.')}</p>
      ${Object.keys(custom).length ? `<button type="button" id="reset-settings" class="linkbtn">${t('Reset to defaults', 'איפוס לברירת המחדל')}</button>` : ''}</details>
      <dl class="glance">${facts}</dl>
      <div class="save"><button type="button" id="save-concept" class="btn-primary">${t('Save a dated concept', 'שמירת קונספט עם תאריך')}</button><button type="button" id="print" class="btn-quiet">${t('Print', 'הדפסה')}</button>
        ${saved.length ? `<ul class="saved-list" aria-label="${t('Saved on this device', 'נשמר במכשיר זה')}">${saved.map(x => `<li><a href="${e(x.url)}">${x.v}. ${e(VARIANTS[x.v]?.name[i] || '')}</a> <span class="d-note">${e(fmtSaved(x.at))}</span></li>`).join('')}</ul>` : ''}
        <p class="d-note" id="save-note" role="status">${t('Saved on this device with today’s date and the link to these settings. Nothing is sent anywhere.', 'נשמר במכשיר זה עם תאריך היום והקישור להגדרות האלה. דבר אינו נשלח.')}</p></div>
    </aside>
  </section>
  <nav class="ws-nav" aria-label="${t('Sections', 'חלקים')}">${SECTIONS.map(([k, l]) => `<a href="#s-${k}">${e(l)}</a>`).join('')}</nav>
  <section class="ws-sec" id="s-layout" aria-labelledby="h-layout"><h2 id="h-layout">${t('Layout', 'פריסה')}</h2>
    ${X.onField}
    <div class="cols"><section><h3>${t('Components (generic)', 'רכיבים (כללי)')}</h3><ul class="kvlist">
        <li><strong>${num(F.modules)}</strong> ${t(`bifacial modules, ~${MODULE.wp} Wp class, ${MODULE.long} × ${MODULE.short} m`, `פאנלים דו-פניים, בסדר גודל של ${MODULE.wp} וואט, ${MODULE.long} × ${MODULE.short} מ׳`)}</li>
        <li><strong>${num(F.posts)}</strong> ${t('posts', 'עמודים')} · ${e(structure)}</li>
        <li><strong>${num(comp.inverters)}</strong> ${t(`string inverters, ~100 kW class (about ${num(comp.acKw / 1000, 1)} MW AC at a DC/AC ratio of 1.2)`, `ממירי מחרוזות בסדר גודל של 100 קילוואט (כ-${num(comp.acKw / 1000, 1)} מגה-וואט AC ביחס DC/AC של 1.2)`)}</li>
        ${comp.mv ? `<li><strong>${num(comp.stations)}</strong> ${t(`medium-voltage transformer stations (about ${num(comp.transformerMva, 1)} MVA in total)`, `תחנות שנאים במתח גבוה (כ-${num(comp.transformerMva, 1)} MVA בסך הכל)`)}</li>` : ''}
        <li>${t('DC and AC cabling, monitoring and the equipment pad; no perimeter fence (TAMA 1/24 s. 3.1.3 allows fencing only around operational structures)', 'כבלי DC ו-AC, ניטור ומשטח ציוד; ללא גדר היקפית (תמ״א 1/24 סעיף 3.1.3 מתיר גידור רק סביב מבנים תפעוליים)')}</li>
      </ul></section>${X.module}</div>
  </section>
  <section class="ws-sec" id="s-farm" aria-labelledby="h-farm"><h2 id="h-farm">${t('Farm & water', 'חקלאות ומים')}</h2>
    ${X.landUse}${X.benefits}${X.wef}
  </section>
  <section class="ws-sec" id="s-energy" aria-labelledby="h-energy"><h2 id="h-energy">${t('Energy', 'אנרגיה')}</h2>
    ${X.power}<div class="cols"><section><h3>${t('Grid connection (indicative)', 'חיבור לרשת (אינדיקטיבי)')}</h3><ul class="kvlist">
        <li>${t('System size', 'גודל המערכת')}: <strong>${num(comp.acKw / 1000, 1)} MW AC</strong> · ${e(conn)}</li>
        <li>${t('Mapped HV line (≥110 kV)', 'קו מתח עליון ממופה (≥110 ק״ו)')}: <strong>${g ? e(LANES.BANDS[g.hvLineBand]?.[lang === 'he' ? 1 : 0]) : t('unknown', 'לא ידוע')}</strong> · ${t('substation', 'תחנת משנה')}: <strong>${g ? e(LANES.BANDS[g.substationBand]?.[lang === 'he' ? 1 : 0]) : t('unknown', 'לא ידוע')}</strong></li>
      </ul><p class="d-note">${t('Distances to mapped infrastructure only (OpenStreetMap). This says nothing about available capacity and is not a connection offer, reservation or approval; the voltage level and point of connection are set by the network operator.', 'מרחקים לתשתית ממופה בלבד (OpenStreetMap). אין בכך מידע על קיבולת פנויה, ואין זו הצעת חיבור, שריון או אישור; מתח החיבור ונקודת החיבור נקבעים על ידי מפעיל הרשת.')}</p></section></div>
  </section>
  <section class="ws-sec" id="s-rules" aria-labelledby="h-rules"><h2 id="h-rules">${t('Rules & evidence', 'כללים וראיות')}</h2>
    <div class="ex-card"><h3>${t('Planning rule for this concept', 'כלל התכנון לקונספט זה')}</h3><p class="rule-${hc.ok ? 'ok' : 'no'}">${hc.ok ? t('Within the rule as set here', 'בתוך הכלל כפי שהוגדר כאן') : t('Outside the rule as set here', 'מחוץ לכלל כפי שהוגדר כאן')}</p><p>${e(ruleText)}</p></div>
    <div class="ex-card"><h3>${t('What is measured, what is estimated', 'מה נמדד ומה מוערך')}</h3>${evidenceLadder(p, lang)}</div>
    <details class="assumptions"><summary>${t('Assumptions and limits', 'הנחות ומגבלות')}</summary><ul>
      <li>${t('Layout: rows clipped to the field outline with a', 'פריסה: שורות בתוך גבול החלקה, עם')} ${SETBACK} ${t('m access strip; a control plot of 2% of the cultivated area (at least 1 dunam, TAMA 1/24 s. 3.2.5) and a', 'מ׳ רצועת גישה; חלקת ביקורת של 2% מהשטח המעובד (לפחות דונם, תמ״א 1/24 סעיף 3.2.5) ו')} ${PAD.w} × ${PAD.d} ${t('m equipment pad are kept free of panels.', 'מ׳ משטח ציוד ללא פאנלים.')}</li>
      <li>${t('Panel cover is the panels’ horizontal projection (trackers at their flattest) over the cultivated area, which excludes the access strip, the control plot and the pad.', 'כיסוי הפאנלים הוא ההיטל האופקי של הפאנלים (עוקבים במצבם המאוזן ביותר) ביחס לשטח המעובד, ללא רצועת הגישה, חלקת הביקורת ומשטח הציוד.')}</li>
      <li>${t('Output: PVGIS-SARAH3 for this ~5 km area, 14% system loss. This layout-specific estimate can differ from the optimum fixed-tilt reference on the field record. B is PVGIS’s ideal tracker (no rotation limit or row shading), an upper estimate. C combines east- and west-facing vertical yield with a bifacial gain of 0.75. Row-to-row shading is not modelled.', 'תפוקה: PVGIS-SARAH3 לאזור של כ-5 ק״מ, 14% הפסדי מערכת. האומדן מתייחס לפריסה שנבחרה ולכן עשוי להיות שונה מנתון הייחוס בהטיה קבועה מיטבית ברשומת החלקה. חלופה B היא עוקב אידיאלי של PVGIS (ללא מגבלת סיבוב והצללה בין שורות), הערכה עליונה. חלופה C משלבת תפוקה אנכית מזרחית ומערבית עם רווח דו-פני של 0.75. הצללה בין שורות אינה ממודלת.')}</li>
      <li>${t('Crop fit is from the Ministry record (field crops vs orchards), not from shade-tolerance data. Terrain, soil, drainage, land rights, permits and grid capacity are not assessed.', 'ההתאמה לגידול לפי רשומת משרד החקלאות (גידולי שדה מול מטעים), לא לפי נתוני עמידות לצל. טופוגרפיה, קרקע, ניקוז, זכויות בקרקע, היתרים וקיבולת רשת לא נבדקו.')}</li>
    </ul></details>
    ${X.sources}
  </section>`;

  main.innerHTML = `
  <p class="concept-flag" role="note"><strong>${t('Concept for research, not for construction.', 'קונספט למחקר, לא לביצוע.')}</strong> ${t('Generic layout from the field outline and the national AgriPV plan’s rules. A real design needs a licensed engineer, a site survey, the landowner and the network operator.', 'פריסה כללית לפי גבול החלקה וכללי התוכנית הארצית לאגרו-וולטאיקה. תכנון אמיתי דורש מהנדס מוסמך, סקר אתר, את בעל הקרקע ואת מפעיל הרשת.')}</p>
  <div class="ws-top"><div><h1>${t('Concept workspace', 'סביבת עבודה לקונספט')}</h1>
  <p class="design-sub">${t('Screening only · not a planned project', 'סינון בלבד · לא פרויקט מתוכנן')} · ${e(crop)} · ${num(p.areaDunam, 1)} ${t('dunam in the register', 'דונם ברישום')} · ${e(place)} · ${e(readinessLabel(p.screeningScore, lang))}</p></div>
  <div class="ws-mode" role="group" aria-label="${t('Mode', 'מצב')}"><button type="button" data-mode="work" aria-pressed="${mode === 'work'}">${t('One concept', 'קונספט אחד')}</button><button type="button" data-mode="compare" aria-pressed="${mode === 'compare'}">${t('Compare all 5', 'השוואת כל ה-5')}</button></div></div>
  <div class="v-picks" role="tablist" aria-label="${t('Design variant', 'חלופת תכנון')}">${picks}</div>
  ${mode === 'compare' ? compareHTML : workHTML}
  <p class="credits">${t('Field outline: Israel Ministry of Agriculture and Food Security. Rules: Israel Planning Administration (מינהל התכנון), TAMA 1/24; for binding information use Mavat. Data and calculations based on PVGIS – © European Union, Joint Research Centre. Grid distances © OpenStreetMap contributors (ODbL). Preliminary research by SPFI, an independent research initiative, not affiliated with or endorsed by any of these bodies.', 'גבול החלקה: משרד החקלאות וביטחון המזון. כללים: מינהל התכנון, תמ״א 1/24; למידע מחייב יש לפנות למבא״ת. הנתונים והחישובים מבוססים על PVGIS – © האיחוד האירופי, המרכז המשותף למחקר. מרחקי רשת © OpenStreetMap contributors (ODbL). מחקר ראשוני של SPFI, יוזמת מחקר עצמאית שאינה קשורה לגופים אלה ואינה מאושרת על ידם.')}</p>`;
  main.querySelectorAll('.ctl input').forEach(inp => {
    const c = controls(v, fieldCrop).find(x => x.key === inp.dataset.key), out = main.querySelector('#out-' + inp.dataset.key);
    inp.oninput = () => { out.textContent = fmtCtl(c, Number(inp.value)); };
    inp.onchange = () => { custom = { ...custom, [inp.dataset.key]: Number(inp.value) }; sync(); render(); main.querySelector(`.ctl input[data-key="${inp.dataset.key}"]`)?.focus(); };
  });
  main.querySelector('#reset-settings')?.addEventListener('click', () => { custom = {}; sync(); render(); });
  main.querySelectorAll('.v-pick').forEach(b => b.onclick = () => { custom = {}; variantKey = b.dataset.v; sync(); render(); main.querySelector('.v-pick.active')?.focus(); });
  main.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { view = b.dataset.view; sync(); render(); main.querySelector(`[data-view="${view}"]`)?.focus(); });
  main.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; sync(); render(); main.querySelector(`[data-mode="${mode}"]`)?.focus(); });
  main.querySelector('#print')?.addEventListener('click', () => window.print());
  main.querySelector('#save-concept')?.addEventListener('click', () => { saveConcept({ id, v: variantKey, custom, lang }); render(); const n = main.querySelector('#save-note'); if (n) n.textContent = t('Saved with today’s date on this device.', 'נשמר במכשיר זה עם תאריך היום.'); });
}

try { await load(); } catch { document.getElementById('design-main').innerHTML = '<p>Data could not be loaded. / לא ניתן לטעון את הנתונים.</p>'; }
sync(); render();
