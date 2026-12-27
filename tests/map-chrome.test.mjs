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
