import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('round 203: the plan index keeps site-plan records apart from the national framework, from the data', () => {
  const plans = JSON.parse(read('data/plans.json')).features;
  const national = plans.filter(f => String(f.properties['AGRO_csv_מחוזות'] || '').split(',').filter(x => x.trim()).length > 1);
  const n = plans.length, site = n - national.length;
  const approved = plans.filter(f => f.properties['AGRO_csv_סטטוס_ראשי'] === 'מאושרת').length;
  const en = read('plans/index.html'), he = read('plans/he/index.html');
  assert.match(en, /<h1>AgriPV planning records in Israel<\/h1>/);
  assert.match(he, /<h1>רשומות תכנון אגרו־וולטאי בישראל<\/h1>/);
  assert.ok(en.includes(`${n} planning records: ${site} site-plan records and one national framework.`));
  assert.ok(he.includes(`<bdi>${n}</bdi> רשומות תכנון: <bdi>${site}</bdi> רשומות של תוכניות לאתרים ומסגרת ארצית אחת.`));
  assert.ok(en.includes(`${approved} classified as approved`));
  assert.match(en, /An approved planning record is not proof of a building permit, grid connection or an operating project\./);
  assert.match(en, /National framework \(not a site\)/); assert.match(he, /מסגרת ארצית \(לא אתר\)/);
  assert.match(en, /Checked \d+ [A-Z][a-z]{2} 20\d\d\./); assert.match(he, /נבדק ב־\d+ ב/);
});

test('round 203: the field map says what is loading, recovers from a failed load and keeps credits below the map', () => {
  for (const file of ['fields/index.html', 'fields/he/index.html']) {
    const html = read(file);
    assert.match(html, /<div id="map-pill" class="map-pill" role="status" aria-live="polite" hidden><\/div>/, file);
    assert.match(html, /<div id="credits" class="credits"><\/div>/, file);
    assert.match(html, /attributionControl:false/, file);
  }
  const html = read('fields/index.html');
  for (const s of ["loading:'Loading map…'", "parcels:'Loading field boundaries…'", "baseFail:'Base map unavailable. Field search is still available.'", "retryParcels:'Retry field boundaries'", "toggle:'Map sources and credits'",
    "loading:'המפה נטענת…'", "baseFail:'מפת הרקע אינה זמינה. חיפוש החלקות עדיין זמין.'", "toggle:'מקורות וקרדיטים למפה'", "none:'אין חלקות תואמות בתצוגה הנוכחית.'"]) assert.ok(html.includes(s), s);
  assert.match(html, /map\.on\('style\.load'/, 'field layers come back after a retry');
  assert.match(html, /PLAIN_STYLE/, 'without a base map the fields still draw');
  assert.match(html, /if \(!map\.isSourceLoaded\?\.\('parcels'\) \|\| !map\.areTilesLoaded\?\.\(\)\)/, 'no false zero while loading');
  const credits = html.slice(html.indexOf('function renderCredits'), html.indexOf('function creditsStart'));
  for (const u of ['openstreetmap.org/copyright', 'openmaptiles.org', 'openfreemap.org', 'moag.maps.arcgis.com', 'mavat.iplan.gov.il']) assert.ok(credits.includes(u), 'credited: ' + u);
});
