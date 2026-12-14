// node --test design/explain.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VARIANTS, toLocal, layout, sectionOf, components } from './layout.js';
import { recommend } from './recommend.js';
import { clampSettings, yieldFor } from './settings.js';
import { explainSection, areas, emberType, irrigated, SOURCES, evidenceLadder } from './explain.js';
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

test('Israeli crop results appear only for crops with a checked source', async () => {
  const { CROP_EVIDENCE } = await import('./crop-evidence.js');
  let shown = 0;
  for (const f of data.features) {
    const has = Object.hasOwn(CROP_EVIDENCE, f.properties.crop);
    if (!has && f !== data.features[0]) continue;
    const { html } = render(f.properties, f.geometry, 'A', 'en');
    assert.equal(html.includes('ex-israel'), has, f.properties.candidateId);
    if (has) { shown++; assert.ok(html.includes(CROP_EVIDENCE[f.properties.crop].source.url)); }
    if (shown > 40) break;
  }
  for (const [crop, ev] of Object.entries(CROP_EVIDENCE)) {
    assert.ok(['pv', 'net'].includes(ev.kind), crop);
    assert.ok(ev.en && ev.he && ev.source.url.startsWith('https://'), crop);
  }
  const { html } = render({ ...data.features[0].properties, crop: 'חיטה לתחמיץ' }, data.features[0].geometry, 'A', 'he');
  assert.doesNotMatch(html, /ex-israel/, 'silage wheat gets no grain-wheat line');
});

test('evidence rows say nothing was measured on the field before any figure', () => {
  for (const lang of ['en', 'he']) {
    const html = evidenceLadder({ crop: 'תפוחי אדמה' }, lang);
    assert.match(html, lang === 'en' ? /Measured on this field<\/dt><dd>Nothing published/ : /נמדד בחלקה זו<\/dt><dd>לא פורסם דבר/);
    assert.match(html, lang === 'en' ? /No Israeli result for this crop on file/ : /אין בידינו תוצאה מישראל/);
    assert.match(html, lang === 'en' ? /Crop yield is not modelled/ : /יבול הגידול אינו מחושב/);
  }
  assert.match(evidenceLadder({ crop: 'חיטה לגרעינים' }, 'en'), /One solar-panel trial for this crop/);
  assert.match(evidenceLadder({ crop: 'אבוקדו' }, 'en'), /shade-net trial for this crop \(nets, not panels\)/);
});

test('land use shows the cultivated share and the share under panels with one denominator', () => {
  const p = data.features.find(f => f.properties.crop && /גד"ש|גידולי שדה/.test(f.properties.category || ''));
  const { html, F, L } = render(p.properties, p.geometry, 'A', 'en');
  const A = areas(F, 'A', L);
  assert.ok(!html.includes('Field kept in farming'));
  assert.ok(!/Keeps farming about/.test(html));
  assert.match(html, new RegExp(`Field still cultivated, including under the panels</span>.*?<b>${Math.round(A.an / F.fieldArea * 100)}%</b>`, 's'));
  assert.match(html, /Both bars are shares of the whole field/);
});
