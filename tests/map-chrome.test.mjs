import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const map = readFileSync(new URL('../map.js', import.meta.url), 'utf8');
const chrome = readFileSync(new URL('../map-chrome.js', import.meta.url), 'utf8');

test('round-button controls are wired into the map page', () => {
  assert.match(html, /href="\.\/map-chrome\.css"/);
  assert.match(map, /initDashboard\(map,lang\);initChrome\(map,lang\);/);
  assert.match(map, /function renderChrome\(\)\{localizeMapControls\(\);clearChrome\(\);/);
  assert.match(map, /arrangeChrome\(lang,\{layer,labels,list:view==='list'\|\|!map\}\);renderOverview\(\);/);
});

test('every control the old docks held still has a place', () => {
  for (const id of ['map-query', 'clear-filters', 'view-toggle', 'search-area', 'clear-area', 'download', 'download-csv', 'method', 'national-potential', 'data-status', 'overview'])
    assert.ok(chrome.includes(`'${id}'`), id);
  for (const sel of ['details.filters-panel', 'details.coordinate-search', 'details.overlays .constraint-toggle', 'details.about', '.layer-groups .chip[data-layer]'])
    assert.ok(chrome.includes(sel), sel);
});

test('icon-only buttons get names in both languages', () => {
  for (const k of ['data', 'tools', 'overlays', 'downloads', 'about', 'closeResults', 'hintClose']) assert.match(chrome, new RegExp(`${k}: \\['[^']+', '[^']+'\\]`), k);
  assert.doesNotMatch(chrome + map, /Planing/);
});

test('returning readers: old dock layout is retired, so a saved fold cannot blank the results', () => {
  const dash = readFileSync(new URL('../dashboard.js', import.meta.url), 'utf8');
  assert.match(dash, /export function retireDocks\(\) \{ retired = true; clearDocks\(\); \}/);
  assert.match(dash, /function applySaved\(\) \{\n  if \(retired\) return clearDocks\(\);/);
  assert.match(dash, /classList\.remove\('is-folded', 'is-dragging'\)/);
  assert.match(chrome, /retireDocks\(\);/);
});

test('Filters keeps a spoken name at every width, and one Escape closes one layer', () => {
  assert.match(chrome, /sum\.setAttribute\('aria-label', n \? t\('filtersN', \{n\}\) : t\('filters'\)\)/);
  const css = readFileSync(new URL('../map-chrome.css', import.meta.url), 'utf8');
  assert.doesNotMatch(css, /summary span\{display:none\}/);
  assert.match(chrome, /ev\.defaultPrevented/);
});

test('QA 2 launch fixes: closed card, map notice, failed overlay, kept coordinates', () => {
  const css = readFileSync(new URL('../map-chrome.css', import.meta.url), 'utf8');
  const card = readFileSync(new URL('../field-card.css', import.meta.url), 'utf8');
  const mapjs = readFileSync(new URL('../map.js', import.meta.url), 'utf8');
  // A closed record card neither shows nor takes clicks.
  assert.match(card, /dialog#detail:not\(\[open\]\)\{display:none!important\}/);
  // On phones the map notice moves into the top column, away from the tools.
  assert.match(chrome, /function placeStatus\(\)/);
  assert.doesNotMatch(css, /#map-status\{top:auto;bottom:70px\}/);
  // An overlay that is loading or failed says so and shows no key or count.
  assert.match(mapjs, /overlayState\.env=showEnv\?'failed':''/);
  assert.match(mapjs, /data-overlay-retry/);
  assert.match(chrome, /overlaysShown = checked\.filter/);
  // Typed coordinates are found inside their box before it is back in the page.
  assert.match(chrome, /coords\.querySelector\('#latitude'\)/);
  // The phone tabs fade only where more tabs are.
  assert.doesNotMatch(css, /\.mc-data\.is-open \.mc-tabs\{[^}]*mask-image/);
});

test('QA 3: list view and no-map fallback fit the screen and keep the tools above the results', () => {
  const css = readFileSync(new URL('../map-chrome.css', import.meta.url), 'utf8');
  assert.match(css, /\.dash\.mc-on \.map-layout\.list-view \.mc,\.dash\.mc-on \.map-layout\.map-failed \.mc\{position:relative;z-index:1160;min-width:0;max-width:100%\}/);
  const mapjs = readFileSync(new URL('../map.js', import.meta.url), 'utf8');
  assert.match(mapjs, /if\(!map\)\{const i=box\.querySelector\('input\[type=checkbox\]'\);if\(i\)\{i\.disabled=true;/);
});

test('QA 4: desktop list and no-map popups open downwards, so About stays on screen', () => {
  const css = readFileSync(new URL('../map-chrome.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(min-width:900px\)\{\.dash\.mc-on \.list-view \.mc-pop,\.dash\.mc-on \.map-failed \.mc-pop\{top:0;bottom:auto;/);
});

test('Round 166: one results/record panel with Back, and the dataset date on phones', () => {
  const css = readFileSync(new URL('../map-chrome.css', import.meta.url), 'utf8');
  const mapjs = readFileSync(new URL('../map.js', import.meta.url), 'utf8');
  assert.match(chrome, /function backToResults\(\)/);
  assert.match(chrome, /back: \['Back to results', 'חזרה לתוצאות'\]/);
  assert.match(css, /\.dash\.mc-on \.mc-card-open \.dock-results\{visibility:hidden\}/);
  // The phone date comes from the same freshness data as the desktop header, never from today.
  assert.match(mapjs, /syncChrome\(num\(rows\.length\),total!==rows\.length\?num\(total\):null,freshFor\(layer\)/);
  assert.match(chrome, /<time datetime="\$\{e\(fresh\.iso\)\}">/);
  assert.doesNotMatch(chrome, /new Date\(\)/);
});

test('Round 171: card history entry, phone search hint, tab step buttons', () => {
  const mapjs = readFileSync(new URL('../map.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../map-chrome.css', import.meta.url), 'utf8');
  // Closing a card the reader opened goes back to its own tagged entry instead of pushing a new one.
  assert.match(mapjs, /history\.replaceState\(\{agripvCard:id,parent\}/);
  assert.match(mapjs, /if\(tag&&stateURL\(location\.href,curState\(\)\)===tag\.parent\)history\.back\(\);else syncURL\(false\);/);
  assert.doesNotMatch(mapjs, /if\(record\)\{record='';syncURL\(true\);\}/);
  // Browser Back or Forward that only changes the record opens or closes the card without redrawing the list.
  assert.match(mapjs, /record=s\.record\|\|'';if\(record\)select\(record,false\);else if\(dialog\.open\)dialog\.close\(\);return;/);
  assert.match(chrome, /searchShort: \['Search the map', 'חיפוש במפה'\]/);
  assert.match(chrome, /tabsNext: \['More datasets', 'לשכבות נוספות'\]/);
  assert.match(css, /\.mc \.mc-tabs-step\{[^}]*width:44px;height:44px/);
  assert.doesNotMatch(css, /\.mc-tabs\.more-end\{/);
});

test('Round 182: the card names where the reader came from', () => {
  const mapjs = readFileSync(new URL('../map.js', import.meta.url), 'utf8');
  assert.match(chrome, /backMap: \['Back to map', 'חזרה למפה'\]/);
  assert.match(chrome, /viewMap: \['View map', 'הצגת המפה'\]/);
  // map.js says the origin at the click, for rows and for shapes on the map; nothing is guessed from panel state.
  assert.match(mapjs, /b\.onclick=\(\)=>\{cardFrom\('results'\);select\(b\.dataset\.id\);\}/);
  assert.match(mapjs, /drawRecords\(map,rows,id=>\{cardFrom\('map'\);select\(id\);\},lang,cwOf\)/);
  assert.match(chrome, /card\.origin === 'results' \? backToResults\(\) : backToMap\(\)/);
  // Back to map opens no results list; only a card from the results closes them with ×.
  const toMap = chrome.slice(chrome.indexOf('function backToMap()'), chrome.indexOf('function backToResults()'));
  assert.doesNotMatch(toMap, /open\.results = true/);
  assert.match(chrome, /all = card\.closeAll && fromResults/);
  assert.doesNotMatch(chrome, /card\.back\b/);
});

test('Round 178: Hebrew map metadata from the first byte, short Hebrew plan titles', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const head = html.slice(0, html.indexOf('<script type="module"'));
  assert.match(head, /get\('lang'\)!=='he'\)return;[^<]*h\.lang='he';h\.dir='rtl';document\.title=T/);
  assert.match(head, /מידע תכנוני אינו אישור להקמה/);
  const build = readFileSync(new URL('../scripts/build-plan-pages.mjs', import.meta.url), 'utf8');
  assert.match(build, /const fit=c=>c\.find\(x=>x\.length<=60\)/);
  const page = readFileSync(new URL('../plans/202-0396283/he/index.html', import.meta.url), 'utf8');
  assert.match(page, /<title>מעלה גלבע 202-0396283: מאושרת \| AgriPV<\/title>/);
});

test('Rounds 183 and 184: Hebrew landing page and planning-record structured data', () => {
  const he = readFileSync(new URL('../he/index.html', import.meta.url), 'utf8');
  assert.match(he, /^<!doctype html>\n<html lang="he" dir="rtl">/);
  assert.match(he, /<link rel="canonical" href="https:\/\/agripv\.spfi\.co\.il\/he\/">/);
  assert.doesNotMatch(he, /<script(?! type="application\/ld\+json")/); // no map library, no scripts
  assert.match(he, /href="https:\/\/agripv\.spfi\.co\.il\/\?lang=he">פתיחת המפה/);
  const plans = JSON.parse(readFileSync(new URL('../data/plans.json', import.meta.url), 'utf8'));
  assert.match(he, new RegExp(`<b><bdi>${plans.features.length}</bdi></b><span>רשומות תכנון`));
  const ld = s => [...s.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  const site = ld(readFileSync(new URL('../plans/201-0961607/index.html', import.meta.url), 'utf8'))[0]['@graph'];
  assert.ok(site.some(n => n['@type'] === 'CreativeWork' && n.identifier === '201-0961607' && n.about));
  assert.ok(site.some(n => n['@type'] === 'Place' && n.geo));
  const nat = ld(readFileSync(new URL('../plans/p99005249620/index.html', import.meta.url), 'utf8'))[0]['@graph'];
  assert.ok(!nat.some(n => n['@type'] === 'Place' && n.geo), 'national framework has no point');
  assert.ok(nat.some(n => n.spatialCoverage?.name === 'Israel'));
  const map = ld(readFileSync(new URL('../index.html', import.meta.url), 'utf8'));
  assert.equal(map[0]['@type'], 'WebApplication');
});

test('Rounds 193 and 194: contrast fixes and map libraries served from the site', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /unpkg\.com/);
  for (const f of ['vendor/leaflet-1.9.4/leaflet.js', 'vendor/maplibre-gl-4.7.1/maplibre-gl.js', 'vendor/maplibre-gl-leaflet-0.1.3/leaflet-maplibre-gl.js'])
    assert.match(html, new RegExp(f.replace(/[.]/g, '\\.')));
  const css = readFileSync(new URL('../map-chrome.css', import.meta.url), 'utf8');
  assert.match(css, /\.dash \.map-select,\.dash \.mc-filter-body select,\.dash \.coordinate-search input\{border:1px solid #72847b\}/);
  const page = readFileSync(new URL('../plans/202-0396283/index.html', import.meta.url), 'utf8');
  assert.match(page, /\.fig \.badge\{display:inline-block;color:#fff/);
  assert.match(page, /<a class="skip" href="#main">/);
  const mapjs = readFileSync(new URL('../map.js', import.meta.url), 'utf8');
  assert.match(mapjs, /<input id="latitude" dir="ltr"/);
});
