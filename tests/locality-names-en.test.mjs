import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('English locality names come from the official CBS list, with credit, and match map labels only', () => {
  const n = JSON.parse(read('fields/locality-names-en.json')), loc = JSON.parse(read('fields/localities.json'));
  assert.match(n.credit, /Central Bureau of Statistics/); assert.match(n.sourceUrl, /^https:\/\/data\.gov\.il\//);
  const keys = new Set(loc.map(l => `${l.locality ?? ''}\t${l.authority ?? ''}`));
  const entries = Object.entries(n.names);
  assert.ok(entries.length > 1500 && entries.length < loc.length);
  for (const [k, v] of entries) { assert.ok(keys.has(k), k); assert.equal(typeof v, 'string'); assert.match(v, /^[A-Za-z]/); assert.doesNotMatch(v, /[֐-׿]/); }
  assert.equal(n.names['שפיים\tחוף השרון'], 'Shefayim');
  assert.ok(!('נווה אילן\tמטה יהודה' in n.names), 'ambiguous Neve Ilan stays in Hebrew');
});

test('the English Fields page shows matched names in English and leaves the rest marked as Hebrew', () => {
  const html = read('fields/index.html');
  assert.match(html, /const heSpan = s => `<span lang="he" dir="rtl">/);
  assert.match(html, /<dd>\$\{placeHtml\(d\.locality, d\.authority, true\)\}<\/dd>/);
  assert.match(html, /getJSON\('locality-names-en\.json'\)/);
  assert.match(html, /id="names-credit"/);
});
