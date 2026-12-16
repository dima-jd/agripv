import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { layerNames } from '../map-data.js';
import { layerDependencies } from '../site-copy.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('the map page starts the same evidence files map.js will ask for, before the map libraries', () => {
  const html = read('index.html');
  const script = html.match(/<script>(\/\* Start the evidence data now[\s\S]*?)<\/script>/)[1];
  assert.ok(html.indexOf(script) < html.indexOf('leaflet.js'), 'preload hint comes before the map libraries');
  for (const layer of [...layerNames, null, 'bogus']) {
    const links = [];
    vm.runInNewContext(script, { URLSearchParams, location:{ search: layer ? `?layer=${layer}` : '' },
      document:{ createElement:() => ({}), head:{ append:l => links.push(l) } } });
    const expected = ['provenance', ...layerDependencies(layer && layerNames.includes(layer) ? layer : 'projects')];
    assert.deepEqual(links.map(l => l.href), expected.map(f => `./data/${f}.json`), String(layer));
    for (const l of links) { assert.equal(l.rel, 'preload'); assert.equal(l.as, 'fetch'); assert.equal(l.crossOrigin, 'anonymous'); }
  }
});

test('Fields no longer blocks on the map engine: scripts are deferred and the map starts after search', () => {
  for (const file of ['fields/index.html', 'fields/he/index.html']) {
    const html = read(file);
    assert.match(html, /maplibre-gl\.js" defer><\/script>/, file); assert.match(html, /pmtiles\.js" defer><\/script>/, file);
    assert.match(html, /addEventListener\('DOMContentLoaded', initMap\); else initMap\(\);/, file);
  }
});
