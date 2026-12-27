// Dashboard shell for the map page: floating panels that can be moved,
// folded and reset, an overview panel with counts, and a quiet coordinate
// readout, in the site's light palette. map.js owns the data; this module
// only owns layout and the overview markup.

const KEY = 'agripv.layout.v1';
const NARROW = '(max-width: 899px)';
const narrow = () => matchMedia(NARROW).matches;
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const COPY = {
  layers: ['Layers / search', 'שכבות / חיפוש'],
  results: ['Results', 'תוצאות'],
  overview: ['Overview', 'סקירה'],
  move: ['Move panel: {p}. Drag, or use the arrow keys.', 'הזזת החלונית: {p}. גררו, או השתמשו במקשי החצים.'],
  fold: ['Fold {p}', 'קיפול {p}'],
  unfold: ['Open {p}', 'פתיחת {p}'],
  panels: ['Panels', 'חלוניות'],
  show: ['Show panels', 'הצגת חלוניות'],
  reset: ['Reset layout', 'איפוס הפריסה'],
  resetDone: ['Layout reset.', 'הפריסה אופסה.'],
  moved: ['{p} moved.', '{p} הוזזה.'],
  shown: ['records shown', 'רשומות מוצגות'],
  ofLayer: ['of {n} in this layer', 'מתוך {n} בשכבה'],
  inArea: ['Area filter on', 'סינון אזור פעיל'],
  hint: ['Drag a panel by its top bar. Positions are kept on this device.', 'אפשר לגרור חלונית בפס העליון שלה. המיקום נשמר במכשיר זה.'],
};
let lang = 'en';
const t = (k, vars = {}) => COPY[k][lang === 'he' ? 1 : 0].replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? '');
const panelName = id => t(id);

const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
const dirKey = () => (document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr');

let state = read(), stage, liveEl, top = 10, docClose = null, docBound = false, retired = false;

function docks() { return [...document.querySelectorAll('.dock')]; }

function clamp(dock, x, y) {
  const s = stage.getBoundingClientRect(), r = dock.getBoundingClientRect();
  const maxX = Math.max(0, s.width - Math.min(r.width, s.width)), maxY = Math.max(0, s.height - 44);
  return [Math.round(Math.min(Math.max(0, x), maxX)), Math.round(Math.min(Math.max(0, y), maxY))];
}

function place(dock, x, y) {
  [x, y] = clamp(dock, x, y);
  dock.style.left = x + 'px'; dock.style.top = y + 'px';
  dock.style.right = 'auto'; dock.style.bottom = 'auto';
  dock.dataset.moved = 'true';
  return [x, y];
}

function save(dock) {
  const id = dock.dataset.dock, d = dirKey();
  state[d] = state[d] || {};
  state[d][id] = { ...(state[d][id] || {}), x: parseInt(dock.style.left, 10), y: parseInt(dock.style.top, 10) };
  write(state);
}

function setFolded(dock, folded, persist = true) {
  dock.classList.toggle('is-folded', folded);
  const b = dock.querySelector('.dock-fold'), name = panelName(dock.dataset.dock);
  b.setAttribute('aria-expanded', String(!folded));
  b.setAttribute('aria-label', folded ? t('unfold', { p: name }) : t('fold', { p: name }));
  b.textContent = folded ? '+' : '–';
  if (persist) { state.folded = { ...(state.folded || {}), [dock.dataset.dock]: folded }; write(state); }
}

function setHidden(id, hidden, persist = true) {
  const dock = document.querySelector(`.dock[data-dock="${id}"]`);
  if (!dock) return;
  dock.hidden = hidden;
  const box = document.querySelector(`[data-show-dock="${id}"]`);
  if (box) box.checked = !hidden;
  if (persist) { state.hidden = { ...(state.hidden || {}), [id]: hidden }; write(state); }
}

function front(dock) { if (retired) return; dock.style.zIndex = String(++top + 500); }

function applySaved() {
  if (retired) return clearDocks();
  const saved = state[dirKey()] || {};
  for (const dock of docks()) {
    dock.removeAttribute('style'); delete dock.dataset.moved;
    const p = saved[dock.dataset.dock];
    if (!narrow() && p && Number.isFinite(p.x) && Number.isFinite(p.y)) place(dock, p.x, p.y);
    setFolded(dock, !!state.folded?.[dock.dataset.dock], false);
    setHidden(dock.dataset.dock, !!state.hidden?.[dock.dataset.dock], false);
  }
}

function announce(msg) { if (liveEl) { liveEl.textContent = ''; requestAnimationFrame(() => { liveEl.textContent = msg; }); } }

export function resetLayout() {
  state = {};
  write(state);
  applySaved();
  announce(t('resetDone'));
}

function bindDrag(dock) {
  const bar = dock.querySelector('.dock-bar'), grip = dock.querySelector('.dock-grip');
  dock.addEventListener('pointerdown', () => front(dock));
  bar.addEventListener('pointerdown', ev => {
    if (retired || narrow() || ev.button !== 0 || ev.target.closest('button:not(.dock-grip),a,input,select')) return;
    ev.preventDefault();
    const s = stage.getBoundingClientRect(), r = dock.getBoundingClientRect();
    const dx = ev.clientX - r.left, dy = ev.clientY - r.top;
    dock.classList.add('is-dragging');
    bar.setPointerCapture(ev.pointerId);
    const move = m => place(dock, m.clientX - s.left - dx, m.clientY - s.top - dy);
    const end = () => {
      dock.classList.remove('is-dragging');
      bar.removeEventListener('pointermove', move);
      bar.removeEventListener('pointerup', end);
      bar.removeEventListener('pointercancel', end);
      if (dock.dataset.moved) save(dock);
    };
    bar.addEventListener('pointermove', move);
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
  });
  grip.addEventListener('keydown', ev => {
    const step = ev.shiftKey ? 64 : 16, k = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[ev.key];
    if (!k || retired || narrow()) return;
    ev.preventDefault();
    const s = stage.getBoundingClientRect(), r = dock.getBoundingClientRect();
    place(dock, r.left - s.left + k[0], r.top - s.top + k[1]);
    save(dock); front(dock);
    announce(t('moved', { p: panelName(dock.dataset.dock) }));
  });
  dock.querySelector('.dock-fold').addEventListener('click', () => setFolded(dock, !dock.classList.contains('is-folded')));
}

/** Relabel panel chrome when the language changes (called from renderChrome). */
export function relabelDashboard(nextLang) {
  lang = nextLang;
  for (const dock of docks()) {
    const name = panelName(dock.dataset.dock);
    dock.querySelector('.dock-title').textContent = name;
    dock.querySelector('.dock-grip').setAttribute('aria-label', t('move', { p: name }));
    setFolded(dock, dock.classList.contains('is-folded'), false);
  }
  const menu = document.getElementById('panels-menu');
  if (menu) {
    menu.querySelector('.panels-heading').textContent = t('show');
    for (const box of menu.querySelectorAll('[data-show-dock]')) box.nextElementSibling.textContent = panelName(box.dataset.showDock);
    menu.querySelector('#reset-layout').textContent = t('reset');
    menu.querySelector('.panels-hint').textContent = t('hint');
  }
}

/** The panels button and its menu, rendered into the header by map.js. */
export function panelsMenuHTML(nextLang) {
  lang = nextLang;
  const ids = ['layers', 'results', 'overview'];
  return `<div class="panels-control"><button class="panels-toggle micro" aria-expanded="false" aria-controls="panels-menu">${e(t('panels'))}</button><div id="panels-menu" class="panels-menu" hidden><p class="panels-heading micro">${e(t('show'))}</p>${ids.map(id => `<label><input type="checkbox" data-show-dock="${id}" ${state.hidden?.[id] ? '' : 'checked'}><span>${e(panelName(id))}</span></label>`).join('')}<button id="reset-layout" class="micro">${e(t('reset'))}</button><p class="panels-hint">${e(t('hint'))}</p></div></div>`;
}

/** Wire the panels menu after map.js renders the header. */
export function bindPanelsMenu() {
  const toggle = document.querySelector('.panels-toggle'), menu = document.getElementById('panels-menu');
  if (!toggle || !menu) return;
  const close = () => { menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); };
  toggle.onclick = ev => { ev.stopPropagation(); const open = menu.hidden; menu.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); };
  menu.addEventListener('click', ev => ev.stopPropagation());
  menu.addEventListener('keydown', ev => { if (ev.key === 'Escape') { close(); toggle.focus(); } });
  docClose = close;
  if (!docBound) { docBound = true; document.addEventListener('click', () => docClose?.()); }
  menu.querySelectorAll('[data-show-dock]').forEach(box => { box.onchange = () => setHidden(box.dataset.showDock, !box.checked); });
  document.getElementById('reset-layout').onclick = () => { resetLayout(); };
}

/** Overview panel: count, a stacked bar and the colour key with counts. */
export function overviewHTML({ layer, lang: l, label, rows, total, items, legendTitle, areaFilter, stale }) {
  lang = l;
  const fmt = n => new Intl.NumberFormat(l === 'he' ? 'he-IL' : 'en-GB').format(n);
  const sum = items.reduce((a, b) => a + b.count, 0) || 1;
  const bar = items.length ? `<div class="ov-bar" aria-hidden="true">${items.filter(i => i.count).map(i => `<i style="background:${i.color};flex-grow:${i.count}"></i>`).join('')}</div>` : '';
  const keyRows = items.length ? `<ul class="ov-key">${items.map(i => `<li class="${i.count ? '' : 'is-zero'}"><span class="swatch" style="background:${i.color}" aria-hidden="true"></span><span class="ov-label">${e(i.label)}</span><span class="ov-count">${fmt(i.count)}</span></li>`).join('')}</ul>` : '';
  return `<div class="ov-head"><span class="micro ov-layer">${e(label)}</span>${areaFilter ? `<span class="micro ov-flag">${e(t('inArea'))}</span>` : ''}</div>`
    + `<p class="ov-big"><strong>${fmt(rows)}</strong><span class="micro">${e(t('shown'))}${total !== rows ? `<br>${e(t('ofLayer', { n: fmt(total) }))}` : ''}</span></p>`
    + bar
    + (legendTitle ? `<p class="legend-title micro">${e(legendTitle)}</p>` : '')
    + keyRows
    + (stale || '');
}

function coords(map) {
  const out = document.getElementById('coord-readout');
  if (!out || !map) return;
  const f = (v, p, n) => `${v >= 0 ? p : n} ${Math.abs(v).toFixed(4)}`;
  const draw = ll => { out.textContent = `${f(ll.lat, 'N', 'S')} · ${f(ll.lng, 'E', 'W')} · Z ${map.getZoom().toFixed(1)}`; };
  draw(map.getCenter());
  map.on('mousemove', ev => draw(ev.latlng));
  map.on('moveend zoomend mouseout', () => draw(map.getCenter()));
}

/** The round-button controls (map-chrome.js) own the layout now: drop saved positions, folds and
 *  hidden flags from the old floating docks and stop dragging them, so a returning reader's old
 *  layout can't leave the results list folded, hidden or stacked under other controls. */
function clearDocks() {
  for (const dock of docks()) {
    dock.removeAttribute('style'); delete dock.dataset.moved;
    dock.classList.remove('is-folded', 'is-dragging');
    dock.hidden = false;
    const b = dock.querySelector('.dock-fold');
    if (b) { b.setAttribute('aria-expanded', 'true'); b.textContent = '–'; }
  }
}
export function retireDocks() { retired = true; clearDocks(); }

/** Called once from map.js after the map is (or is not) created. */
export function initDashboard(map, nextLang) {
  lang = nextLang;
  stage = document.querySelector('.map-layout');
  liveEl = document.getElementById('layout-live');
  docks().forEach(bindDrag);
  applySaved();
  relabelDashboard(lang);
  coords(map);
  // Zoom sits on the side away from the results panel (bottom-start), so it follows the text direction.
  const zoomSide = () => map?.zoomControl?.setPosition(document.documentElement.dir === 'rtl' ? 'bottomleft' : 'bottomright');
  zoomSide();
  let wasNarrow = narrow();
  addEventListener('resize', () => {
    const now = narrow();
    if (now !== wasNarrow) { wasNarrow = now; applySaved(); return; }
    if (!now && !retired) for (const dock of docks()) if (dock.dataset.moved) place(dock, parseInt(dock.style.left, 10), parseInt(dock.style.top, 10));
  });
  // A direction change mirrors the default layout, so reload the saved one for it.
  new MutationObserver(() => { applySaved(); zoomSide(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
}
