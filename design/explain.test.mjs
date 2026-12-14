// node --test design/explain.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VARIANTS, toLocal, layout, sectionOf, components } from './layout.js';
import { recommend } from './recommend.js';
import { clampSettings, yieldFor } from './settings.js';
import { explainSection, areas, emberType, irrigated, SOURCES } from './explain.js';
import { cropKind } from './illustrate.js';

const data = JSON.parse(fs.readFileSync(new URL('../data/candidates.json', import.meta.url)));

function render(p, geometry, key, lang) {
  const t = (en, he) => lang === 'he' ? he : en;
  const num = (x, dd = 0) => Number(x).toLocaleString(lang === 'he' ? 'he-IL' : 'en-GB', { maximumFractionDigits: dd, minimumFractionDigits: dd });
  const rec = recommend(p.category, p.cropShade);
  const fieldCrop = /גד"ש|גידולי שדה/.test(p.category || '');
  const v = clampSettings({ ...VARIANTS[key] }, fieldCrop), L = layout(toLocal(geometry), v), F = L.figures;
  const yk = yieldFor(v, p.designYield), mwh = yk ? F.kWp * yk / 1000 : null;
  return { html: explainSection({ v, L, F, sec: sectionOf(v), comp: components(F, v), p, rec, lang, t, num, mwh }), F, L };
}

// a spread of fields: every 25th record plus the first rain-fed and the first orchard
const sample = data.features.filter((_, i) => i % 25 === 0);
for (const pick of [f => f.properties.waterType === 'בעל', f => f.properties.category === 'מטעים']) {
  const f = data.features.find(pick); if (f && !sample.includes(f)) sample.push(f);
}

test('every concept renders in English and Hebrew with no missing values', () => {
  for (const f of sample) for (const k of Object.keys(VARIANTS)) for (const lang of ['en', 'he']) {
    const { html } = render(f.properties, f.geometry, k, lang);
    assert.ok(html.startsWith('<section class="explain"'), 'section wrapper');
    assert.doesNotMatch(html, /NaN|undefined|Infinity|\[object /, `${f.properties.candidateId} ${k} ${lang}`);
    assert.equal((html.match(/<svg/g) || []).length, (html.match(/<\/svg>/g) || []).length, 'svg tags balanced');
    assert.ok(html.includes(SOURCES.ember.url) && html.includes(SOURCES.mite.url), 'sources linked');
  }
});

test('the water card appears only for irrigated fields', () => {
  for (const f of sample) {
    const { html } = render(f.properties, f.geometry, 'A', 'en');
    assert.equal(html.includes('ex-wef'), irrigated(f.properties.waterType), f.properties.candidateId);
  }
});

test('cultivated and uncultivated areas add up to the field', () => {
  for (const f of sample.slice(0, 6)) for (const k of Object.keys(VARIANTS)) {
    const { F, L } = render(f.properties, f.geometry, k, 'en');
    const { an, ai } = areas(F, k, L);
    assert.ok(an >= 0 && ai >= 0);
    assert.ok(Math.abs(an + ai - F.fieldArea) < 1e-6 || ai === F.fieldArea);
  }
});

test('Ember categories and crop drawings', () => {
  assert.equal(emberType('A'), 'overhead'); assert.equal(emberType('B'), 'overhead'); assert.equal(emberType('D'), 'overhead');
  assert.equal(emberType('C'), 'interspaced'); assert.equal(emberType('E'), null);
  assert.equal(cropKind('מטעים', 'fruits'), 'tree');
  assert.equal(cropKind('גד"ש', 'cereals'), 'grain');
  assert.equal(irrigated('בעל'), false); assert.equal(irrigated('קולחין'), true);
});

test('field text is escaped', () => {
  const f = sample[0];
  const p = { ...f.properties, crop: '<b>x</b>', cropNameEn: '<img src=x>' };
  const { html } = render(p, f.geometry, 'A', 'en');
  assert.doesNotMatch(html, /<img src=x>|<b>x<\/b>/);
});
