// Fixes from the December 2026 user-journey and SEO checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('Every Farm Field has an English and a Hebrew URL, linked both ways in the page and the sitemap', () => {
  const EN = 'https://agripv.spfi.co.il/fields/', HE = 'https://agripv.spfi.co.il/fields/he/';
  for (const file of ['fields/index.html', 'fields/he/index.html']) {
    const head = read(file);
    for (const [lang, href] of [['en', EN], ['he', HE], ['x-default', EN]])
      assert.ok(head.includes(`<link rel="alternate" hreflang="${lang}" href="${href}">`), file + ' ' + lang);
  }
  assert.match(read('fields/index.html'), /function syncHead\(\)/);
  const sitemap = read('sitemap.xml');
  assert.ok(!sitemap.includes('fields/?lang=he'));
  for (const loc of [EN, HE]) {
    const entry = sitemap.match(new RegExp(`<url><loc>${loc.replace(/[?.]/g, '\\$&')}</loc>(.*?)</url>`));
    assert.ok(entry, loc);
    assert.ok(entry[1].includes(`hreflang="en" href="${EN}"`) && entry[1].includes(`hreflang="he" href="${HE}"`), loc);
  }
});

test('map header links go straight to the current SPFI locale routes', () => {
  const map = read('map.js');
  assert.match(map, /const spfiHref=\(page=''\)=>location\.hostname==='agripv\.spfi\.co\.il'\?`https:\/\/spfi\.co\.il\/\$\{lang\}\/\$\{page\?page\+'\/':''\}`/);
  assert.ok(!/siteRoot\(\)\}(search|\$\{p\.slug\}|\$\{id\})\.html\?lang=/.test(map));
  assert.ok(!map.includes("'https://spfi.co.il/':'../'}?lang=${lang}"));
});

test('the map offers the all-fields lookup in every layer and localizes its description', () => {
  const map = read('map.js');
  assert.match(map, /Look up any farm field by locality or parcel ID/);
  assert.match(map, /meta\[name=description\]/);
});
