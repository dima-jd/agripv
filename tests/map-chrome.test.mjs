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
