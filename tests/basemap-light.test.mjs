import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { lightStyle, wantsLightBasemap, LIGHT_STYLE_SOURCE } from '../basemap-light.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const positron = JSON.parse(read('tests/fixtures/positron-sample.json'));

test('round 202: the light basemap drops the sprite, shields and airport icon but keeps every source and label', () => {
  const s = lightStyle(positron), ids = s.layers.map(l => l.id);
  assert.equal(s.sprite, undefined);
  assert.deepEqual(s.sources, positron.sources, 'tiles, sources and their attribution are the provider\'s');
  assert.equal(s.glyphs, positron.glyphs);
  for (const id of ['highway-shield-non-us', 'highway-shield-us-interstate', 'road_shield_us', 'airport']) assert.ok(!ids.includes(id), id);
  assert.equal(ids.length, positron.layers.length - 4);
  assert.deepEqual(ids, positron.layers.map(l => l.id).filter(id => ids.includes(id)), 'layer order kept');
  const sym = s.layers.filter(l => l.type === 'symbol');
  for (const l of sym) {
    assert.deepEqual(l.layout['text-font'], ['Noto Sans Regular'], l.id);
    assert.ok(!Object.keys(l.layout).some(k => k.startsWith('icon-')), l.id);
    assert.deepEqual(l.layout['text-field'], positron.layers.find(o => o.id === l.id).layout['text-field'], 'label text expression unchanged: ' + l.id);
  }
  const by = Object.fromEntries(s.layers.map(l => [l.id, l]));
  assert.equal(by.label_town.minzoom, 8); assert.equal(by.label_village.minzoom, 10); assert.equal(by.label_other.minzoom, 10); assert.equal(by.water_name_point_label.minzoom, 10);
  assert.equal(by.label_city_capital.minzoom, 3, 'capitals keep their zoom');
  assert.equal(by.label_country_1.paint['text-color'], '#4A5A55');
  assert.equal(by.background.paint['background-color'], '#F4F4EF'); assert.equal(by.water.paint['fill-color'], '#E4EAEB');
  assert.deepEqual(by.boundary_disputed, positron.layers.find(l => l.id === 'boundary_disputed'), 'boundaries untouched');
  assert.equal(positron.sprite, 'https://tiles.openfreemap.org/sprites/ofm_f384/ofm', 'the input is not changed');
});

test('round 202: the light basemap is opt-in with ?basemap=light, and the map keeps Positron by default', () => {
  assert.equal(wantsLightBasemap('?basemap=light&lang=he'), true);
  assert.equal(wantsLightBasemap('?lang=he'), false);
  assert.equal(LIGHT_STYLE_SOURCE, 'https://tiles.openfreemap.org/styles/positron');
  const js = read('map.js');
  assert.match(js, /style:light\?\{version:8,sources:\{\},layers:\[\]\}:'https:\/\/tiles\.openfreemap\.org\/styles\/positron'/);
  assert.match(js, /setStyle\(LIGHT_STYLE_SOURCE,\{diff:false,transformStyle:\(_,next\)=>lightStyle\(next\)\}\)/);
});
