// Map controls that unfold from small round buttons (Dima's mockups, 27 Dec 2026, reviewed with Sam).
// map.js still renders every control and binds every handler; this module only moves those
// elements into the new places after each render, so no feature or handler is rewritten:
// - top start: a round dataset button that opens the five dataset tabs and their legend,
//   then search and one Filters button that stay visible
// - top end: "Results · N", which opens the results list as a side panel (a bottom sheet on phones)
// - bottom start: a round tools button with Overlays, Downloads and About
// The old Layers/search and Overview docks and the header Panels menu are hidden.

import {layerColors} from './map-render.js';
import {retireDocks} from './dashboard.js';

const HINT_KEY = 'agripv.hint.v1';
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

const COPY = {
  data: ['Choose a dataset', 'בחירת מערך נתונים'],
  dataClose: ['Close datasets', 'סגירת מערכי הנתונים'],
  datasets: ['Map datasets', 'שכבות מידע במפה'],
  tabsNext: ['More datasets', 'לשכבות נוספות'],
  tabsPrev: ['Previous datasets', 'לשכבות הקודמות'],
  searchShort: ['Search the map', 'חיפוש במפה'],
  searchLabel: ['Find a place, project, crop or source ID', 'חיפוש מקום, פרויקט, גידול או מזהה מקור'],
  restored: ['Results restored', 'התוצאות שוחזרו'],
  results: ['Results', 'תוצאות'],
  closeResults: ['Close results', 'סגירת התוצאות'],
  tools: ['Map tools', 'כלי מפה'],
  toolsClose: ['Close map tools', 'סגירת כלי המפה'],
  overlays: ['Overlays', 'שכבות רקע'],
  downloads: ['Downloads', 'הורדות'],
  about: ['About', 'אודות'],
  filters: ['Filters', 'מסננים'],
  filtersN: ['Filters, {n} on', 'מסננים, {n} פעילים'],
  closeFilters: ['Close filters', 'סגירת המסננים'],
  ofTotal: ['{n} of {t}', '{n} מתוך {t}'],
  toolsN: ['Map tools, {n} overlays on', 'כלי מפה, {n} שכבות רקע פעילות'],
  toolsN1: ['Map tools, 1 overlay on', 'כלי מפה, שכבת רקע אחת פעילה'],
  toolsFailed: ['Map tools. An overlay could not load', 'כלי מפה. שכבת רקע לא נטענה'],
  overlayFailedTitle: ['An overlay could not load', 'שכבת רקע לא נטענה'],
  dataNamed: ['Choose a dataset. Showing: {name}', 'בחירת מערך נתונים. מוצג: {name}'],
  overlaysOn: ['{n} overlay on', '{n} שכבות רקע פעילות'],
  overlaysOnN: ['{n} overlays on', '{n} שכבות רקע פעילות'],
  downloadNote: ['Downloads the {n} {layer} records that match your current filters, with their sources and dates, including records without a usable map shape. Clear filters to download the whole layer.', 'מוריד את {n} הרשומות של {layer} שתואמות את המסננים הנוכחיים, עם המקורות והתאריכים, כולל רשומות ללא צורה שמישה במפה. נקו מסננים כדי להוריד את כל השכבה.'],
  hint: ['Choose a dataset, search a place or tap a project.', 'בחרו מערך נתונים, חפשו מקום או הקישו על פרויקט.'],
  hintRead: ['How to read this map', 'איך לקרוא את המפה'],
  hintClose: ['Close tip', 'סגירת הטיפ'],
  close: ['Close', 'סגירה'],
  back: ['Back to results', 'חזרה לתוצאות'],
  backShort: ['Back to results', 'לתוצאות'],
  backMap: ['Back to map', 'חזרה למפה'],
  backMapShort: ['Back to map', 'למפה'],
  viewMap: ['View map', 'הצגת המפה'],
  noMatch: ['Record no longer matches the filters.', 'הרשומה כבר אינה תואמת את המסננים.'],
  dateLoading: ['Date loading…', 'טוען תאריך…'],
  dateError: ['Date unavailable', 'התאריך אינו זמין'],
  dateMissing: ['Date not reported', 'תאריך לא פורסם'],
  olderChecks: ['Older checks', 'בדיקות ישנות'],
  dateHelp: ['How these dates work', 'איך התאריכים עובדים'],
};
let overlaysShown = 0, overlaysFailed = 0, fresh = null, card = {origin: '', pending: '', panel: false, closeAll: false, deep: false};
let lang = 'en', mapRef = null, built = false, userMoved = false, count = null, total = null, wasList = false, lastLayer = '', layerName = '', lastUser = 0, saved = null, overlayFocus = '';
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
    <p class="mc-date" id="mc-date" hidden></p>
    <div class="mc-data-panel" id="mc-data-panel" hidden>
      <div class="mc-tabs-wrap" id="mc-tabs-wrap"><button type="button" class="mc-tabs-step mc-tabs-prev" id="mc-tabs-prev" hidden>${ICON.chevron}</button><div class="mc-tabs" id="mc-tabs" role="group"></div><button type="button" class="mc-tabs-step mc-tabs-next" id="mc-tabs-next" hidden>${ICON.chevron}</button></div>
      <div class="mc-legend" id="mc-legend"><p class="mc-date mc-date-legend" id="mc-date-legend" hidden></p></div>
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
  // Closed, the named pill is the one tab stop; open, the round button closes the tabs.
  $('mc-data-btn').tabIndex = open.data ? 0 : -1;
  $('mc-active').setAttribute('aria-label', t('dataNamed', {name: layerName}));
  setOpen([$('mc-tools-btn')], $('mc-tools-menu'), open.tools);
  $('mc-tools').classList.toggle('is-open', open.tools);
  // One place sets the tools button's name, so it always matches its badge (QA 2, item 19).
  $('mc-tools-btn').setAttribute('aria-label', open.tools ? t('toolsClose') : overlaysFailed ? t('toolsFailed') : overlaysShown ? t(overlaysShown === 1 ? 'toolsN1' : 'toolsN', {n: overlaysShown}) : t('tools'));
  for (const k of ['overlays', 'downloads', 'about']) {
    const on = open.tools && open.pop === k;
    setOpen([$('mc-btn-' + k)], $('mc-pop-' + k), on);
    $('mc-btn-' + k).classList.toggle('is-on', on);
  }
  const res = resultsOpen();
  layout.classList.toggle('mc-results-open', res);
  layout.classList.toggle('mc-card-open', !!$('detail')?.open && card.panel);
  if (narrow()) document.querySelector('.dock-results')?.toggleAttribute('inert', (!res && !wasList) || !!$('detail')?.open);
  else document.querySelector('.dock-results')?.removeAttribute('inert');
  $('mc-results-btn').setAttribute('aria-expanded', String(res));
}

const resultsOpen = () => !!open.results;

function closeAll(except) {
  if (except !== 'data') open.data = false;
  if (except !== 'tools') { open.tools = false; open.pop = ''; }
  if (except !== 'filters') { const f = document.querySelector('#mc-filters details[open]'); if (f) f.open = false; }
}

function move(node, slot) { if (node && slot && node.parentElement !== slot) slot.append(node); }

function filterCount() {
  let n = 0;
  for (const id of ['district', 'stage', 'category']) if ($(id)?.value) n++;
  if ($('clear-area')) n++;
  return n;
}

/** Called once from map.js, after initDashboard. */
export function initChrome(map, nextLang) {
  lang = nextLang; mapRef = map;
  const layout = document.querySelector('.map-layout');
  if (!layout || built) return;
  built = true;
  document.body.classList.add('mc-on');
  retireDocks();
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
  const toggleData = () => {
    open.data = !open.data; if (open.data) closeAll('data'); apply();
    if (open.data) { const a = document.querySelector('#mc-tabs [aria-pressed="true"]'); a?.scrollIntoView?.({block: 'nearest', inline: 'nearest'}); a?.focus(); fadeTabs(); }
    else $('mc-active').focus();
  };
  $('mc-data-btn').onclick = toggleData;
  // Skip to results opens the list first, then moves focus there.
  document.querySelector('a.skip')?.addEventListener('click', ev => {
    ev.preventDefault();
    open.results = true; if (narrow()) closeAll(); apply();
    const h = $('results-heading');
    if (h) { h.tabIndex = -1; h.focus(); } else $('list')?.querySelector('button')?.focus();
  });
  // Opening Filters closes the other menus (and, on phones, the results sheet).
  $('mc-filters').addEventListener('toggle', ev => {
    if (!ev.target.open) return;
    closeAll('filters'); if (narrow()) open.results = false; apply();
  }, true);
  $('mc-filters').addEventListener('click', ev => {
    const x = ev.target.closest('.mc-filter-close');
    if (!x) return;
    const d = x.closest('details'); d.open = false; d.querySelector('summary')?.focus();
  });
  // A record opened from the list sits over the sheet on phones; the sheet waits behind it.
  const detail = $('detail');
  if (detail) new MutationObserver(() => { const on = detail.open && narrow(); document.querySelector('.dock-results')?.toggleAttribute('inert', on || (!resultsOpen() && narrow() && !wasList)); }).observe(detail, {attributes: true, attributeFilter: ['open']});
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
    // One Escape closes one thing: a record card handles its own Escape first.
    if (ev.key !== 'Escape' || ev.defaultPrevented || $('detail')?.open) return;
    if (open.pop) { const k = open.pop; open.pop = ''; apply(); $('mc-btn-' + k).focus(); return; }
    if (open.tools) { open.tools = false; apply(); $('mc-tools-btn').focus(); return; }
    if (open.data) { open.data = false; apply(); $('mc-data-btn').focus(); return; }
    const f = document.querySelector('#mc-filters details[open]');
    if (f) { f.open = false; f.querySelector('summary')?.focus(); return; }
    if (resultsOpen() && !wasList) { open.results = false; apply(); $('mc-results-btn').focus(); return; }
    if (!$('mc-hint').hidden) dismiss();
  });
  // A click on the map closes open menus, not the results list.
  map?.on('click', () => { if (open.data || open.tools || document.querySelector('#mc-filters details[open]')) { closeAll(); apply(); } });
  // "Search this area" shows only after the reader moves the map themselves.
  // A move counts when it follows the reader's own pointer, wheel, touch or key on the map
  // (zoom buttons included), so the map fitting itself to results doesn't show it.
  // The reader's gesture counts for one move only, so the map fitting itself afterwards doesn't show it (QA 2, item 09).
  const mark = () => { lastUser = 0; if (!userMoved) { userMoved = true; syncArea(); } };
  const touch = () => { lastUser = Date.now(); };
  const el = map?.getContainer?.();
  for (const k of ['pointerdown', 'wheel', 'touchstart', 'keydown']) el?.addEventListener(k, touch, {passive: true, capture: true});
  map?.on('dragend', mark);
  map?.on('moveend', () => { if (Date.now() - lastUser < 1500) mark(); });
  document.addEventListener('click', ev => { if (ev.target.closest?.('#search-area,#clear-area')) { userMoved = false; lastUser = 0; } }, true);
  matchMedia('(max-width: 899px)').addEventListener?.('change', () => { apply(); placeStatus(); fadeTabs(); });
  addEventListener('resize', fadeTabs, {passive: true});
  // First visit: one tip, closed for good with ×.
  let seen = false;
  try { seen = localStorage.getItem(HINT_KEY) === '1'; } catch {}
  if (!seen) $('mc-hint').hidden = false;
  $('mc-hint-close').onclick = dismiss;
  $('mc-hint-read').onclick = () => { dismiss(); $('method')?.click(); };
  box.addEventListener('click', ev => { if (!$('mc-hint').hidden && !ev.target.closest('#mc-hint') && ev.target.closest('button,summary,input')) dismiss(); });
  initCardNav();
  // Switching dataset closes an open record, so no card from another dataset stays on screen (round 166).
  $('mc-tabs').addEventListener('click', ev => { const b = ev.target.closest('[data-layer]'); if (b && b.getAttribute('aria-pressed') !== 'true' && $('detail')?.open) $('detail').close(); }, true);
  box.addEventListener('click', ev => { if (ev.target.closest('[data-mc-date-help]')) $('method')?.click(); });
  new MutationObserver(liftLegends).observe($('mc-pop-body-overlays'), {childList: true, subtree: true});
  $('mc-pop-body-overlays').addEventListener('change', ev => { overlayFocus = ev.target.id || ''; setTimeout(liftLegends); });
  // Tabs: the fade shows only where there are more tabs to scroll to.
  $('mc-tabs').addEventListener('scroll', fadeTabs, {passive: true});
  $('mc-tabs-prev').onclick = () => stepTabs(-1);
  $('mc-tabs-next').onclick = () => stepTabs(1);
  if (window.ResizeObserver) new ResizeObserver(fadeTabs).observe($('mc-tabs'));
  document.fonts?.ready?.then(fadeTabs);
  matchMedia('(max-width: 899px)').addEventListener?.('change', labelSearch);
  apply();
}

// map.js redraws an overlay's checkbox (with its legend) when the overlay loads or is switched,
// so this runs again whenever the Overlays box changes.
function liftLegends() {
  const ob = $('mc-pop-body-overlays'), legend = $('mc-overlay-legend');
  if (!ob || !legend) return;
  ob.querySelectorAll('.constraint-toggle').forEach(tg => {
    const kind = tg.classList.contains('env-toggle') ? 'env' : 'constraints';
    const box = tg.querySelector('input[type=checkbox]'), lg = tg.querySelector(':scope > .constraint-legend');
    const old = legend.querySelector(`[data-kind="${kind}"]`);
    if (!box?.checked) { old?.remove(); tg.querySelector('.mc-legend-inpop')?.remove(); return; }
    const label = tg.querySelector('label')?.textContent.trim().replace(/^(Show|הצגת)\s+/, '') || '';
    // Loading or failed: the map card says so, with Retry, and shows no key (QA 2, item 11).
    const state = tg.querySelector('.overlay-state');
    if (state) {
      if (old?.dataset.state === state.textContent) return;
      const card = document.createElement('div');
      card.className = 'mc-legend-card' + (tg.classList.contains('is-failed') ? ' is-failed' : '');
      card.dataset.kind = kind; card.dataset.state = state.textContent;
      card.innerHTML = `<p class="micro">${e(label)}</p>`;
      const copy = state.cloneNode(true); copy.removeAttribute('role'); card.append(copy);
      if (old) old.replaceWith(card); else legend.append(card);
      tg.querySelector('.mc-legend-inpop')?.remove();
      return;
    }
    if (!lg) { if (old?.dataset.state) old.remove(); return; }
    const card = document.createElement('div');
    card.className = 'mc-legend-card'; card.dataset.kind = kind;
    card.innerHTML = `<p class="micro">${e(label)}</p>`;
    card.append(lg);
    if (old) old.replaceWith(card); else legend.append(card);
    // On phones the Overlays box covers the map, so the same key also shows inside it.
    tg.querySelector('.mc-legend-inpop')?.remove();
    const copy = card.cloneNode(true);
    copy.className = 'mc-legend-inpop'; copy.removeAttribute('data-kind'); copy.querySelector('p')?.remove();
    tg.querySelector('label')?.after(copy);
  });
  if (overlayFocus && (document.activeElement === document.body || !document.activeElement)) $(overlayFocus)?.focus();
  legend.hidden = !legend.children.length;
  // The badge counts overlays that are drawn on the map; a failed one shows "!" instead.
  const checked = [...ob.querySelectorAll('.constraint-toggle')].filter(tg => tg.querySelector('input[type=checkbox]')?.checked);
  overlaysFailed = checked.filter(tg => tg.classList.contains('is-failed')).length;
  overlaysShown = checked.filter(tg => !tg.classList.contains('is-failed') && !tg.classList.contains('is-loading')).length;
  const badge = $('mc-badge');
  if (badge) { badge.hidden = !overlaysShown && !overlaysFailed; badge.textContent = overlaysFailed ? '!' : overlaysShown ? String(overlaysShown) : ''; badge.classList.toggle('is-failed', !!overlaysFailed); }
  $('mc-tools-btn').title = overlaysFailed ? t('overlayFailedTitle') : overlaysShown ? t(overlaysShown === 1 ? 'overlaysOn' : 'overlaysOnN', {n: overlaysShown}) : t('tools');
  apply();
}

function fadeTabs() {
  const el = $('mc-tabs');
  if (!el) return;
  // Measured from the first and last tab against the strip, so it works the same way in
  // English and Hebrew whatever sign the browser gives scrollLeft (round 171).
  const tabs = el.querySelectorAll('.mc-tab'), r = el.getBoundingClientRect(), rtl = document.documentElement.dir === 'rtl';
  let start = false, end = false;
  if (tabs.length && r.width) {
    const a = tabs[0].getBoundingClientRect(), z = tabs[tabs.length - 1].getBoundingClientRect();
    start = rtl ? a.right > r.right + 2 : a.left < r.left - 2;
    end = rtl ? z.left < r.left - 2 : z.right > r.right + 2;
  }
  el.classList.toggle('more-start', start); el.classList.toggle('more-end', end);
  if ($('mc-tabs-prev')) $('mc-tabs-prev').hidden = !start;
  if ($('mc-tabs-next')) $('mc-tabs-next').hidden = !end;
}

function stepTabs(dir) {
  const el = $('mc-tabs'), rtl = document.documentElement.dir === 'rtl';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollBy({left: dir * (rtl ? -1 : 1) * Math.max(80, el.clientWidth * .7), behavior: reduce ? 'auto' : 'smooth'});
}

function dismiss() { const h = $('mc-hint'); if (!h || h.hidden) return; h.hidden = true; try { localStorage.setItem(HINT_KEY, '1'); } catch {} }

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
  // Keep what the reader had going: focus, an open Filters box, coordinates typed so far.
  const a = document.activeElement, mc = $('mc');
  let focus = '';
  if (a && a !== document.body) {
    if (a.dataset?.lang && a.closest('#map-header')) focus = `#map-header [data-lang="${a.dataset.lang}"]`;
    else if (mc?.contains(a) || document.querySelector('.dock-results')?.contains(a)) focus = a.dataset?.layer ? `[data-layer="${a.dataset.layer}"]` : a.id ? '#' + a.id : a.closest('#mc-filters summary') ? '#mc-filters summary' : '';
  }
  saved = {
    focus,
    filters: !!document.querySelector('#mc-filters details[open]'),
    coords: !!document.querySelector('#mc-filters details.coordinate-search[open]'),
    lat: $('latitude')?.value || '', lng: $('longitude')?.value || '',
    tabsX: $('mc-tabs')?.scrollLeft || 0,
  };
  $('mc')?.querySelector('h1')?.remove();
  for (const id of ['mc-tabs', 'mc-filters', 'mc-area', 'mc-status', 'mc-pop-body-overlays', 'mc-pop-body-downloads', 'mc-pop-body-about']) $(id)?.replaceChildren();
  $('mc-search')?.querySelector('input')?.remove();
  document.querySelector('.dock-results .dock-bar #view-toggle')?.remove();
}

/** Called at the end of every renderChrome(): put the fresh controls into their places. */
export function arrangeChrome(nextLang, {layer, labels, list} = {}) {
  if (!built) return;
  lang = nextLang;
  // In list view (or with no map) the results list is the page, so it stays open.
  const backToMap = wasList && !list;
  if (list) open.results = true;
  else if (wasList) open.results = false;
  wasList = !!list;
  if (layer !== lastLayer) { if (lastLayer) userMoved = false; lastLayer = layer; }
  layerName = labels?.[layer]?.[lang === 'he' ? 1 : 0] || layer || '';
  const controls = $('controls');
  // The page heading stays readable: the old dock that held it is hidden.
  const h1 = controls.querySelector('h1');
  if (h1) $('mc').prepend(h1);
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
  const wasOpen = !!saved?.filters;
  filters.replaceChildren();
  const fp = controls.querySelector('details.filters-panel');
  if (fp) {
    fp.classList.add('mc-filter-box');
    const sum = fp.querySelector('summary');
    const n = filterCount();
    sum.innerHTML = `${ICON.filter}<span>${e(t('filters'))}</span>${n ? `<b class="mc-n" aria-hidden="true">${n}</b>` : ''}`;
    sum.setAttribute('aria-label', n ? t('filtersN', {n}) : t('filters'));
    const body = document.createElement('div');
    body.className = 'mc-filter-body';
    body.innerHTML = `<button type="button" class="mc-x mc-filter-close" aria-label="${e(t('closeFilters'))}">${ICON.close}</button>`;
    while (sum.nextSibling) body.append(sum.nextSibling);
    const clear = $('clear-filters'), coords = controls.querySelector('details.coordinate-search');
    if (coords) { body.append(coords); if (saved?.coords) coords.open = true; const la = coords.querySelector('#latitude'), lo = coords.querySelector('#longitude'); if (saved?.lat && la) la.value = saved.lat; if (saved?.lng && lo) lo.value = saved.lng; }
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
  note.textContent = t('downloadNote', {n: count ?? '…', layer: layerName});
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
  renderDate();
  labelBack();
  labelSearch();
  $('mc-tabs-prev').setAttribute('aria-label', t('tabsPrev'));
  $('mc-tabs-next').setAttribute('aria-label', t('tabsNext'));
  apply();
  $('mc-tabs').scrollLeft = saved?.tabsX || 0;
  fadeTabs();
  // Focus goes back to the control the reader used (the new copy of it), not to the page.
  // When that control is gone or hidden, it goes to the one that took its place (QA 2, item 08).
  const lost = () => !document.activeElement || document.activeElement === document.body;
  if (saved?.focus && lost()) {
    const swap = {'#view-toggle': backToMap ? '#mc-results-btn' : '', '#search-area': '#clear-area', '#clear-area': userMoved ? '#search-area' : '#mc-filters summary'}[saved.focus];
    for (const sel of [swap, saved.focus, '#mc-filters summary']) {
      if (!sel || !lost()) continue;
      let el = null;
      try { el = document.querySelector('#mc ' + sel) || document.querySelector(sel); } catch {}
      if (el && el.getClientRects().length && !el.closest('[hidden],[inert]')) el.focus();
    }
  }
  saved = null;
  placeStatus();
}

// On phones the map notice (tiles unavailable, Retry) sits in the top column, so it never covers
// the tools or the Results button; elsewhere it stays on the map (QA 2, item 12).
function placeStatus() {
  const st = $('map-status'), top = document.querySelector('#mc .mc-top'), area = document.querySelector('.map-area');
  if (!st || !top || !area) return;
  const failed = document.querySelector('.map-layout')?.classList.contains('map-failed');
  if (narrow() && !failed) { if (st.parentElement !== top) top.append(st); }
  else if (st.parentElement !== area) area.append(st);
}

// The dataset's own date, from the same freshness data as the desktop header (round 166),
// under the dataset name on phones, and as one line at the top of the open legend.
function renderDate() {
  const html = !fresh || fresh === 'loading' ? e(t('dateLoading')) : fresh === 'error' ? e(t('dateError')) : fresh === 'missing' ? e(t('dateMissing'))
    : `${e(cap(fresh.kind))} <time datetime="${e(fresh.iso)}"><bdi>${e(fresh.date)}</bdi></time>${fresh.stale ? ` · <span class="mc-date-stale">${e(t('olderChecks'))}</span>` : ''}`;
  const help = fresh && typeof fresh === 'object' ? ` <button type="button" class="mc-date-help" data-mc-date-help aria-label="${e(t('dateHelp'))}${fresh.title ? ': ' + e(fresh.title) : ''}">${ICON.info}</button>` : '';
  for (const id of ['mc-date', 'mc-date-legend']) { const el = $(id); if (el) { el.innerHTML = html + help; el.hidden = false; el.classList.toggle('is-stale', !!fresh?.stale); } }
}
const cap = s => lang === 'he' ? String(s || '') : String(s || '').replace(/^./, c => c.toUpperCase());

/** Called at the end of renderOverview(): the count on the Results button and in the downloads note. */
export function syncChrome(n, of = null, f) {
  if (!built) return;
  count = n; total = of;
  if (f !== undefined) { fresh = f; renderDate(); }
  // "14 of 19" whenever a search, filter or area narrows the layer.
  const c = $('mc-count');
  if (c) c.textContent = n == null ? '…' : of ? t('ofTotal', {n, t: of}) : n;
  const note = $('mc-dl-note');
  if (note) note.textContent = t('downloadNote', {n: n ?? '…', layer: layerName});
  const sum = document.querySelector('#mc-filters summary');
  if (sum) {
    const k = filterCount(), b = sum.querySelector('.mc-n');
    if (k && !b) sum.insertAdjacentHTML('beforeend', `<b class="mc-n" aria-hidden="true">${k}</b>`);
    else if (b) { if (k) b.textContent = String(k); else b.remove(); }
    sum.setAttribute('aria-label', k ? t('filtersN', {n: k}) : t('filters'));
  }
}

/** List view shows the results list in full; opening it from the map keeps the panel open. */
export function showResults() { if (!built) return; open.results = true; apply(); }

// One panel: a record opened while the results are showing takes the results' place (round 166).
// The button at the card's top names where the reader came from (round 182): a result row gives
// Back to results, a dot or shape on the map gives Back to map, and a record link opened from
// outside gives View map, since there is nothing to go back to. map.js says which with cardFrom().
/** map.js calls this just before it opens a card from a result row ('results') or the map ('map'). */
export function cardFrom(origin) { card.pending = origin; }

function initCardNav() {
  const d = $('detail');
  if (!d) return;
  card.deep = new URLSearchParams(location.search).has('record');
  const nav = document.createElement('div');
  nav.className = 'mc-card-nav'; nav.id = 'mc-card-nav'; nav.hidden = true;
  nav.innerHTML = `<button type="button" class="mc-back" id="mc-back">${ICON.chevron}<span class="mc-back-long"></span><span class="mc-back-short" aria-hidden="true"></span></button>`;
  d.prepend(nav);
  labelBack();
  $('mc-back').onclick = () => card.origin === 'results' ? backToResults() : backToMap();
  // The card's own close (×) closes the whole panel; Escape and Back only close the card.
  d.addEventListener('click', ev => { if (ev.target.closest('[data-fc-close],#close-detail')) card.closeAll = true; }, true);
  new MutationObserver(() => {
    if (d.open) {
      // The first origin holds for the whole card session, even if another record opens in it.
      if (!d.dataset.mcSeen) {
        d.dataset.mcSeen = '1';
        card.panel = resultsOpen() || wasList;
        card.origin = card.pending || (card.deep ? 'deep' : card.panel ? 'results' : 'map');
        card.closeAll = false; card.deep = false;
        labelBack();
      }
      nav.hidden = !card.origin;
    } else { delete d.dataset.mcSeen; nav.hidden = true; }
    card.pending = '';
    apply();
  }).observe(d, {attributes: true, attributeFilter: ['open']});
  // Runs after map.js's own close handler has put focus back, so × can move it to Results.
  d.addEventListener('close', () => {
    const fromResults = card.origin === 'results' && !wasList, all = card.closeAll && fromResults;
    card.origin = ''; card.panel = false; card.closeAll = false;
    if (all) { open.results = false; apply(); $('mc-results-btn')?.focus(); return; }
    apply();
    if (fromResults && resultsOpen()) { const live = $('result-live'); if (live) live.textContent = t('restored'); }
  });
}

function labelBack() {
  const b = $('mc-back');
  if (!b) return;
  const [long, short] = {map: ['backMap', 'backMapShort'], deep: ['viewMap', 'viewMap']}[card.origin] || ['back', 'backShort'];
  b.querySelector('.mc-back-long').textContent = t(long);
  b.querySelector('.mc-back-short').textContent = t(short);
  b.setAttribute('aria-label', t(long));
  b.dataset.origin = card.origin || 'results';
}

// Back to map and View map close the card and leave the panels as they were: no results list is
// opened. Focus goes back to the shape the reader used, or to the map if that is gone.
function backToMap() {
  $('detail')?.close();
  requestAnimationFrame(() => {
    const a = document.activeElement;
    if (a && a !== document.body && document.contains(a)) return;
    $('map')?.focus({preventScroll: true});
  });
}

function backToResults() {
  const d = $('detail'), id = new URLSearchParams(location.search).get('record') || '';
  d?.close();
  open.results = true; apply();
  // map.js puts focus back on the row the card was opened from; if that row was redrawn or
  // filtered out, find it again by its record id, or say why it is gone.
  requestAnimationFrame(() => {
    const a = document.activeElement;
    if (a && a !== document.body && $('dock-results-body')?.contains(a)) return;
    const row = id && [...document.querySelectorAll('#list .result[data-id]')].find(r => r.dataset.id === id);
    if (row) { row.focus(); return; }
    const h = $('results-heading');
    if (h) { h.tabIndex = -1; h.focus(); }
    if (id) { const live = $('result-live'); if (live) live.textContent = t('noMatch'); }
  });
}

// Phones get a short search hint; the full one stays on desktop, and the spoken label is the
// same at every width. Only the hint changes, so a typed query is never touched (round 171).
let longHint = '';
function labelSearch() {
  const q = $('map-query');
  if (!q) return;
  if (!q.dataset.mcLong) q.dataset.mcLong = q.getAttribute('placeholder') || '';
  longHint = q.dataset.mcLong;
  q.placeholder = narrow() ? t('searchShort') : longHint;
  q.setAttribute('aria-label', t('searchLabel'));
  q.setAttribute('dir', 'auto');
  const lab = document.querySelector('label[for="map-query"]');
  if (lab) lab.textContent = t('searchLabel');
}
