// Map controls that unfold from small round buttons (Dima's mockups, 27 Dec 2026, reviewed with Sam).
// map.js still renders every control and binds every handler; this module only moves those
// elements into the new places after each render, so no feature or handler is rewritten:
// - top start: a round dataset button that opens the five dataset tabs and their legend,
//   then search and one Filters button that stay visible
// - top end: "Results · N", which opens the results list as a side panel (a bottom sheet on phones)
// - bottom start: a round tools button with Overlays, Downloads and About
// The old Layers/search and Overview docks and the header Panels menu are hidden.

import {layerColors} from './map-render.js';

const HINT_KEY = 'agripv.hint.v1';
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

const COPY = {
  data: ['Choose a dataset', 'בחירת מערך נתונים'],
  dataClose: ['Close datasets', 'סגירת מערכי הנתונים'],
  datasets: ['Datasets', 'מערכי נתונים'],
  results: ['Results', 'תוצאות'],
  closeResults: ['Close results', 'סגירת התוצאות'],
  tools: ['Map tools', 'כלי מפה'],
  toolsClose: ['Close map tools', 'סגירת כלי המפה'],
  overlays: ['Overlays', 'שכבות רקע'],
  downloads: ['Downloads', 'הורדות'],
  about: ['About', 'אודות'],
  filters: ['Filters', 'מסננים'],
  overlaysOn: ['{n} overlay on', '{n} שכבות רקע פעילות'],
  overlaysOnN: ['{n} overlays on', '{n} שכבות רקע פעילות'],
  downloadNote: ['Downloads the {n} records shown, with their sources and dates. Clear filters to download the whole layer.', 'מוריד את {n} הרשומות המוצגות, עם המקורות והתאריכים. נקו מסננים כדי להוריד את כל השכבה.'],
  hint: ['Choose a dataset, search a place or tap a project.', 'בחרו מערך נתונים, חפשו מקום או הקישו על פרויקט.'],
  hintRead: ['How to read this map', 'איך לקרוא את המפה'],
  hintClose: ['Close tip', 'סגירת הטיפ'],
  close: ['Close', 'סגירה'],
};
let lang = 'en', mapRef = null, built = false, userMoved = false, count = null, wasList = false;
const open = {data: false, tools: false, pop: '', results: null};
const t = (k, v = {}) => COPY[k][lang === 'he' ? 1 : 0].replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
const $ = id => document.getElementById(id);

const ICON = {
  layers: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3 2.5 8 12 13l9.5-5z"/><path d="m2.5 12 9.5 5 9.5-5"/><path d="m2.5 16 9.5 5 9.5-5"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>',
  search: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  filter: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 6h16"/><path d="M7 12h10"/><path d="M10 18h4"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 4v16M12 4v16M19 4v16"/><circle cx="5" cy="15" r="2.2"/><circle cx="12" cy="8" r="2.2"/><circle cx="19" cy="13" r="2.2"/></svg>',
  download: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3v11"/><path d="m7 9.5 5 5 5-5"/><path d="M4 15v5h16v-5"/></svg>',
  info: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.2v.1" stroke-width="2.6"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"/></svg>',
};

const narrow = () => matchMedia('(max-width: 899px)').matches;
const bars = layer => `<span class="mc-bars" aria-hidden="true">${layerColors(layer).map(c => `<i style="background:${c}"></i>`).join('')}</span>`;

function skeleton() {
  const tools = ['overlays', 'downloads', 'about'];
  return `<div class="mc-top">
  <div class="mc-data" id="mc-data">
    <button type="button" class="mc-round mc-data-btn" id="mc-data-btn" aria-expanded="false" aria-controls="mc-data-panel">${ICON.layers}</button>
    <button type="button" class="mc-active" id="mc-active" aria-expanded="false" aria-controls="mc-data-panel"><span class="mc-active-name" id="mc-active-name"></span><span id="mc-active-bars"></span>${ICON.chevron}</button>
    <div class="mc-data-panel" id="mc-data-panel" hidden>
      <div class="mc-tabs" id="mc-tabs" role="group"></div>
      <div class="mc-legend" id="mc-legend"></div>
    </div>
  </div>
  <div class="mc-find" id="mc-find">
    <div class="mc-search" id="mc-search">${ICON.search}</div>
    <div class="mc-filters" id="mc-filters"></div>
    <div class="mc-area" id="mc-area"></div>
    <div class="mc-status" id="mc-status"></div>
  </div>
</div>
<button type="button" class="mc-results-btn" id="mc-results-btn" aria-expanded="false" aria-controls="dock-results-body"><span id="mc-results-label"></span><b id="mc-count">…</b></button>
<div class="mc-overlay-legend" id="mc-overlay-legend" hidden></div>
<div class="mc-tools" id="mc-tools">
  <div class="mc-tools-grid">
    <div class="mc-tools-menu" id="mc-tools-menu" hidden>
      ${tools.map(k => `<div class="mc-tool mc-tool-${k}"><button type="button" class="mc-round" id="mc-btn-${k}" data-mc-pop="${k}" aria-expanded="false" aria-controls="mc-pop-${k}">${ICON[{overlays: 'layers', downloads: 'download', about: 'info'}[k]]}</button><span class="mc-tool-label" id="mc-label-${k}" aria-hidden="true"></span></div>`).join('')}
    </div>
    <button type="button" class="mc-round mc-tools-btn" id="mc-tools-btn" aria-expanded="false" aria-controls="mc-tools-menu">${ICON.sliders}<span class="mc-badge" id="mc-badge" hidden></span></button>
  </div>
  ${tools.map(k => `<section class="mc-pop" id="mc-pop-${k}" hidden aria-labelledby="mc-pop-title-${k}"><div class="mc-pop-head"><h2 class="micro" id="mc-pop-title-${k}"></h2><button type="button" class="mc-x" data-mc-close="${k}">${ICON.close}</button></div><div class="mc-pop-body" id="mc-pop-body-${k}"></div></section>`).join('')}
</div>
<div class="mc-hint" id="mc-hint" role="note" hidden><p id="mc-hint-text"></p><button type="button" class="mc-hint-read" id="mc-hint-read"></button><button type="button" class="mc-x" id="mc-hint-close">${ICON.close}</button></div>`;
}

function setOpen(btns, panel, on) {
  for (const b of btns) b?.setAttribute('aria-expanded', String(on));
  if (panel) panel.hidden = !on;
}

function apply() {
  const layout = document.querySelector('.map-layout');
  setOpen([$('mc-data-btn'), $('mc-active')], $('mc-data-panel'), open.data);
  $('mc-data').classList.toggle('is-open', open.data);
  $('mc-data-btn').setAttribute('aria-label', open.data ? t('dataClose') : t('data'));
  setOpen([$('mc-tools-btn')], $('mc-tools-menu'), open.tools);
  $('mc-tools').classList.toggle('is-open', open.tools);
  $('mc-tools-btn').setAttribute('aria-label', open.tools ? t('toolsClose') : t('tools'));
  for (const k of ['overlays', 'downloads', 'about']) {
    const on = open.tools && open.pop === k;
    setOpen([$('mc-btn-' + k)], $('mc-pop-' + k), on);
    $('mc-btn-' + k).classList.toggle('is-on', on);
  }
  const res = resultsOpen();
  layout.classList.toggle('mc-results-open', res);
  $('mc-results-btn').setAttribute('aria-expanded', String(res));
}

const resultsOpen = () => !!open.results;

function closeAll(except) {
  if (except !== 'data') open.data = false;
  if (except !== 'tools') { open.tools = false; open.pop = ''; }
}

function move(node, slot) { if (node && slot && node.parentElement !== slot) slot.append(node); }

function filterCount() {
  let n = 0;
  for (const id of ['district', 'stage', 'category']) if ($(id)?.value) n++;
  return n;
}

/** Called once from map.js, after initDashboard. */
export function initChrome(map, nextLang) {
  lang = nextLang; mapRef = map;
  const layout = document.querySelector('.map-layout');
  if (!layout || built) return;
  built = true;
  document.body.classList.add('mc-on');
  const box = document.createElement('div');
  box.className = 'mc'; box.id = 'mc';
  box.innerHTML = skeleton();
  layout.prepend(box);
  // The overview box keeps its id, so renderOverview still fills it; it becomes the legend under the tabs.
  move($('overview'), $('mc-legend'));
  // Results dock: a side panel with its own close button.
  const bar = document.querySelector('.dock-results .dock-bar');
  if (bar) {
    const x = document.createElement('button');
    x.type = 'button'; x.className = 'mc-x mc-results-close'; x.id = 'mc-results-close'; x.innerHTML = ICON.close;
    bar.append(x);
    x.onclick = () => { open.results = false; apply(); $('mc-results-btn').focus(); };
  }
  const toggleData = () => { open.data = !open.data; if (open.data) closeAll('data'); apply(); if (open.data) document.querySelector('#mc-tabs [aria-pressed="true"]')?.focus(); };
  $('mc-data-btn').onclick = toggleData;
  $('mc-active').onclick = toggleData;
  $('mc-tools-btn').onclick = () => { open.tools = !open.tools; if (!open.tools) open.pop = ''; else closeAll('tools'); apply(); };
  box.querySelectorAll('[data-mc-pop]').forEach(b => b.onclick = () => { open.pop = open.pop === b.dataset.mcPop ? '' : b.dataset.mcPop; apply(); if (open.pop) $('mc-pop-' + open.pop).querySelector('input,button:not(.mc-x),a,summary')?.focus(); });
  box.querySelectorAll('[data-mc-close]').forEach(b => b.onclick = () => { const k = b.dataset.mcClose; open.pop = ''; apply(); $('mc-btn-' + k).focus(); });
  $('mc-results-btn').onclick = () => { open.results = !resultsOpen(); if (open.results && narrow()) closeAll(); apply(); if (open.results) $('list')?.querySelector('button')?.focus(); };
  // Arrow keys move between the dataset tabs.
  $('mc-tabs').addEventListener('keydown', ev => {
    const list = [...$('mc-tabs').querySelectorAll('button')], i = list.indexOf(document.activeElement);
    if (i < 0) return;
    const rtl = document.documentElement.dir === 'rtl';
    const step = {ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, Home: -i, End: list.length - 1 - i}[ev.key];
    if (step === undefined) return;
    ev.preventDefault();
    const next = list[(i + step + list.length) % list.length];
    next.focus(); next.scrollIntoView?.({block: 'nearest', inline: 'nearest'});
  });
  // Escape closes the innermost open part and puts focus back on its button.
  document.addEventListener('keydown', ev => {
    if (ev.key !== 'Escape' || $('detail')?.open) return;
    if (open.pop) { const k = open.pop; open.pop = ''; apply(); $('mc-btn-' + k).focus(); return; }
    if (open.tools) { open.tools = false; apply(); $('mc-tools-btn').focus(); return; }
    if (open.data) { open.data = false; apply(); $('mc-data-btn').focus(); return; }
    const f = document.querySelector('#mc-filters details[open]');
    if (f) { f.open = false; f.querySelector('summary')?.focus(); return; }
    if (resultsOpen() && narrow()) { open.results = false; apply(); $('mc-results-btn').focus(); }
  });
  // A click on the map closes open menus, not the results list.
  map?.on('click', () => { if (open.data || open.tools) { closeAll(); apply(); } });
  // "Search this area" shows only after the reader moves the map themselves.
  const mark = () => { if (!userMoved) { userMoved = true; syncArea(); } };
  map?.on('dragend', mark);
  map?.getContainer?.().addEventListener('wheel', mark, {passive: true});
  map?.getContainer?.().addEventListener('dblclick', mark);
  document.querySelectorAll('.leaflet-control-zoom a').forEach(a => a.addEventListener('click', mark));
  matchMedia('(max-width: 899px)').addEventListener?.('change', apply);
  // First visit: one tip, closed for good with ×.
  let seen = false;
  try { seen = localStorage.getItem(HINT_KEY) === '1'; } catch {}
  if (!seen) $('mc-hint').hidden = false;
  const dismiss = () => { $('mc-hint').hidden = true; try { localStorage.setItem(HINT_KEY, '1'); } catch {} };
  $('mc-hint-close').onclick = dismiss;
  $('mc-hint-read').onclick = () => { dismiss(); $('method')?.click(); };
  box.addEventListener('click', ev => { if (!$('mc-hint').hidden && !ev.target.closest('#mc-hint') && ev.target.closest('button,summary,input')) dismiss(); });
  new MutationObserver(liftLegends).observe($('mc-pop-body-overlays'), {childList: true, subtree: true});
  $('mc-pop-body-overlays').addEventListener('change', () => setTimeout(liftLegends));
  apply();
}

// map.js redraws an overlay's checkbox (with its legend) when the overlay loads or is switched,
// so this runs again whenever the Overlays box changes.
function liftLegends() {
  const ob = $('mc-pop-body-overlays'), legend = $('mc-overlay-legend');
  if (!ob || !legend) return;
  ob.querySelectorAll('.constraint-toggle').forEach(tg => {
    const kind = tg.classList.contains('env-toggle') ? 'env' : 'constraints';
    const box = tg.querySelector('input[type=checkbox]'), lg = tg.querySelector('.constraint-legend');
    const old = legend.querySelector(`[data-kind="${kind}"]`);
    if (!box?.checked) { old?.remove(); return; }
    if (!lg) return;
    const card = document.createElement('div');
    card.className = 'mc-legend-card'; card.dataset.kind = kind;
    const label = tg.querySelector('label')?.textContent.trim().replace(/^(Show|הצגת)\s+/, '') || '';
    card.innerHTML = `<p class="micro">${e(label)}</p>`;
    card.append(lg);
    if (old) old.replaceWith(card); else legend.append(card);
  });
  legend.hidden = !legend.children.length;
  const on = ob.querySelectorAll('input[type=checkbox]:checked').length;
  const badge = $('mc-badge');
  if (badge) { badge.hidden = !on; badge.textContent = on ? String(on) : ''; }
  $('mc-tools-btn').title = on ? t(on === 1 ? 'overlaysOn' : 'overlaysOnN', {n: on}) : t('tools');
}

function syncArea() {
  const area = $('mc-area');
  if (!area) return;
  const sa = $('search-area'), ca = $('clear-area');
  if (sa) sa.hidden = !userMoved;
  area.hidden = !(ca || (sa && userMoved));
}

/** Called at the start of every renderChrome(): drop the last render's controls, so that
 *  map.js's getElementById finds the fresh ones it is about to bind. */
export function clearChrome() {
  if (!built) return;
  for (const id of ['mc-tabs', 'mc-filters', 'mc-area', 'mc-status', 'mc-pop-body-overlays', 'mc-pop-body-downloads', 'mc-pop-body-about']) $(id)?.replaceChildren();
  $('mc-search')?.querySelector('input')?.remove();
  document.querySelector('.dock-results .dock-bar #view-toggle')?.remove();
}

/** Called at the end of every renderChrome(): put the fresh controls into their places. */
export function arrangeChrome(nextLang, {layer, labels, list} = {}) {
  if (!built) return;
  lang = nextLang;
  // In list view (or with no map) the results list is the page, so it stays open.
  if (list) open.results = true;
  else if (wasList) open.results = false;
  wasList = !!list;
  const controls = $('controls');
  // Dataset tabs: the same buttons map.js bound, with each layer's colours under its name.
  const tabs = $('mc-tabs');
  tabs.replaceChildren();
  tabs.setAttribute('aria-label', t('datasets'));
  controls.querySelectorAll('.layer-groups .chip[data-layer]').forEach(b => {
    b.classList.add('mc-tab');
    b.insertAdjacentHTML('beforeend', bars(b.dataset.layer));
    tabs.append(b);
  });
  $('mc-active-name').textContent = labels?.[layer]?.[lang === 'he' ? 1 : 0] || layer || '';
  $('mc-active-bars').innerHTML = bars(layer);
  // Search, then one Filters button holding region, stage, coordinates and Clear filters.
  const search = $('mc-search');
  search.querySelector('input')?.remove();
  move($('map-query'), search);
  const filters = $('mc-filters');
  const wasOpen = !!filters.querySelector('details')?.open;
  filters.replaceChildren();
  const fp = controls.querySelector('details.filters-panel');
  if (fp) {
    fp.classList.add('mc-filter-box');
    const sum = fp.querySelector('summary');
    const n = filterCount();
    sum.innerHTML = `${ICON.filter}<span>${e(t('filters'))}</span>${n ? `<b class="mc-n">${n}</b>` : ''}`;
    const body = document.createElement('div');
    body.className = 'mc-filter-body';
    while (sum.nextSibling) body.append(sum.nextSibling);
    const clear = $('clear-filters'), coords = controls.querySelector('details.coordinate-search');
    if (coords) body.append(coords);
    if (clear) body.append(clear);
    fp.append(body);
    fp.open = wasOpen;
    filters.append(fp);
  }
  // Search this area and Remove area filter sit beside search.
  const area = $('mc-area');
  area.replaceChildren();
  move($('search-area'), area); move($('clear-area'), area);
  syncArea();
  // List or map: a labelled toggle in the results header.
  const bar = document.querySelector('.dock-results .dock-bar');
  const vt = $('view-toggle');
  if (bar && vt) { bar.querySelector('#view-toggle')?.remove(); vt.classList.add('mc-view'); bar.insertBefore(vt, $('mc-results-close')); }
  // Loading and error messages under the search row.
  move($('data-status'), $('mc-status'));
  // Overlays: both checkboxes; the legend of an overlay that is on floats on the map.
  const ob = $('mc-pop-body-overlays');
  ob.replaceChildren(); $('mc-overlay-legend').replaceChildren();
  controls.querySelectorAll('details.overlays .constraint-toggle').forEach(tg => ob.append(tg));
  liftLegends();
  // Downloads: GeoJSON and CSV, with what they contain.
  const db = $('mc-pop-body-downloads');
  db.replaceChildren();
  const dl = document.createElement('div'); dl.className = 'mc-dl';
  move($('download'), dl); move($('download-csv'), dl);
  db.append(dl);
  const note = document.createElement('p'); note.className = 'mc-note'; note.id = 'mc-dl-note';
  note.textContent = t('downloadNote', {n: count ?? '…'});
  db.append(note);
  // About: how to read the map, national potential, then this layer's sources and dates.
  const ab = $('mc-pop-body-about');
  ab.replaceChildren();
  const row = document.createElement('div'); row.className = 'mc-dl';
  move($('method'), row); move($('national-potential'), row);
  ab.append(row);
  const about = controls.querySelector('details.about');
  if (about) { about.querySelector('summary')?.remove(); const div = document.createElement('div'); div.className = 'mc-about'; while (about.firstChild) div.append(about.firstChild); ab.append(div); }
  // Labels and names in the page language.
  for (const k of ['overlays', 'downloads', 'about']) {
    $('mc-label-' + k).textContent = t(k);
    $('mc-btn-' + k).setAttribute('aria-label', t(k));
    $('mc-pop-title-' + k).textContent = t(k);
    $('mc-pop-' + k).querySelector('.mc-x').setAttribute('aria-label', t('close') + ' ' + t(k));
  }
  $('mc-results-label').textContent = t('results') + ' · ';
  $('mc-results-close')?.setAttribute('aria-label', t('closeResults'));
  $('mc-hint-text').textContent = t('hint');
  $('mc-hint-read').textContent = t('hintRead');
  $('mc-hint-close').setAttribute('aria-label', t('hintClose'));
  apply();
}

/** Called at the end of renderOverview(): the count on the Results button and in the downloads note. */
export function syncChrome(n) {
  if (!built) return;
  count = n;
  const c = $('mc-count');
  if (c) c.textContent = n ?? '…';
  const note = $('mc-dl-note');
  if (note) note.textContent = t('downloadNote', {n: n ?? '…'});
  const sum = document.querySelector('#mc-filters summary');
  if (sum) {
    const k = filterCount(), b = sum.querySelector('.mc-n');
    if (k && !b) sum.insertAdjacentHTML('beforeend', `<b class="mc-n">${k}</b>`);
    else if (b) { if (k) b.textContent = String(k); else b.remove(); }
  }
}

/** List view shows the results list in full; opening it from the map keeps the panel open. */
export function showResults() { if (!built) return; open.results = true; apply(); }
