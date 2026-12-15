// Fixes from the December 2026 accessibility, Hebrew-parity, share-preview and link checks (round 53).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { buildHebrewFields } from '../scripts/build-fields-he.mjs';
import { prose } from '../map-detail.js';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('the Hebrew Fields page is generated from the English one and serves Hebrew head tags without JavaScript', () => {
  const he = read('fields/he/index.html');
  assert.equal(he, buildHebrewFields(read('fields/index.html')), 'run node scripts/build-fields-he.mjs');
  assert.match(he, /<html lang="he" dir="rtl">/);
  assert.match(he, /<base href="\.\.\/">/);
  assert.match(he, /<link rel="canonical" href="https:\/\/agripv\.spfi\.co\.il\/fields\/he\/">/);
  assert.match(he, /<meta property="og:url" content="https:\/\/agripv\.spfi\.co\.il\/fields\/he\/">/);
  assert.match(he, /<meta property="og:locale" content="he_IL">/);
  assert.match(he, /<meta property="og:image" content="https:\/\/agripv\.spfi\.co\.il\/agripv-preview-he\.png">/);
  assert.match(he.match(/<title>([^<]*)<\/title>/)[1], /[א-ת]/);
  for (const prop of ['name="description"', 'property="og:title"', 'property="og:description"', 'property="og:image:alt"'])
    assert.match(he.match(new RegExp(`<meta ${prop} content="([^"]*)"`))[1], /[א-ת]/, prop);
  assert.ok(fs.existsSync(new URL('../agripv-preview-he.png', import.meta.url)));
  assert.match(read('fields/index.html'), /new URL\('parcels\.pmtiles', document\.baseURI/);
  assert.match(read('map.js'), /\.\/fields\/\$\{lang==='he'\?'he\/':''\}/);
});

test('Fields search results are labelled native buttons with a result count and focus on what opens', () => {
  const html = read('fields/index.html');
  assert.match(html, /<ul id="results" aria-labelledby="q-label" hidden><\/ul>/);
  assert.ok(!html.includes('role="listbox"') && !html.includes('role="option"'));
  assert.match(html, /<p id="search-status" class="sr-only" role="status" aria-live="polite"><\/p>/);
  assert.match(html, /<button type="button" class="result"/);
  assert.match(html, /ev\.key === 'ArrowDown'/);
  assert.match(html, /ev\.key === 'Enter' && searchItems\.length/);
  assert.match(html, /id=\\?"detail-h\\?" tabindex=\\?"-1\\?"/);
  assert.match(html, /function focusDetail/);
});

test('Hebrew project drawers use reviewed Hebrew for stage and capacity, keep every number, and mark English as English', () => {
  const { projects } = JSON.parse(read('data/projects.json'));
  const nums = s => (s.match(/\d+(?:[.,]\d+)*/g) || []).sort();
  let checked = 0;
  for (const p of projects) {
    assert.ok(p.summaryHe, p.projectId);
    assert.deepEqual(nums(p.summaryHe), nums(p.summary), p.projectId);
    for (const c of p.claims) {
      if (/stage|capacity/.test(c.property)) assert.ok(c.explanationHe, c.claimId);
      if (c.explanationHe) { assert.deepEqual(nums(c.explanationHe), nums(c.explanation), c.claimId); checked++; }
    }
  }
  assert.equal(checked, 32);
  assert.equal(prose('Doral says so.', '', 'he'), '<p lang="en" dir="ltr">Doral says so.</p>');
  assert.match(prose('x', 'טווח של 12–16 MW', 'he'), /<bdi dir="ltr">12–16 MW<\/bdi>/);
  assert.equal(prose('Plain', 'עברית', 'en'), '<p dir="auto">Plain</p>');
});

test('map zoom buttons follow the page language and the OpenMapTiles credit links directly', () => {
  const map = read('map.js');
  assert.match(map, /\['in','Zoom in','הגדלה'\],\['out','Zoom out','הקטנה'\]/);
  assert.match(map, /function renderChrome\(\)\{localizeMapControls\(\);/);
  assert.ok(!map.includes('www.openmaptiles.org'));
});
