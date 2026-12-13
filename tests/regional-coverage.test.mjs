import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {coverageHTML,regionalCoverage} from '../coverage-view.js';

const data=n=>JSON.parse(readFileSync(new URL(`../data/${n}.json`,import.meta.url)));
const input={candidates:data('candidates'),plans:data('plans'),projects:data('projects'),geography:data('coverage-districts')};

test('published fixtures reconcile to three different denominators and a non-overlapping Golan inset',()=>{
  const {totals,rows,latestBuiltObservation}=regionalCoverage(input);
  assert.equal(totals.screened,new Set(input.candidates.features.map(f=>f.properties.sourceParcelId)).size);
  assert.equal(totals.approved+totals.inProcess,new Set(input.plans.features.map(f=>f.properties['AGRO_csv_מספר_תכנית'])).size);
  const golanPlans=input.plans.features.filter(f=>f.properties['AGRO_csv_מספר_תכנית'].startsWith('219-'));
  assert.equal(rows.golan.approved+rows.golan.inProcess,new Set(golanPlans.map(f=>f.properties['AGRO_csv_מספר_תכנית'])).size);
  assert.equal(totals.built,1);
  assert.equal(rows.north.built,1);
  assert.equal(latestBuiltObservation,'2026-07-27');
  assert.ok(rows.central.screened>0);
  assert.ok(rows.unknown.screened>0);
});

test('duplicate and conflicting plan records do not double count or assert a status',()=>{
  const {features}=input.plans;
  const single={properties:{...features[0].properties}};
  const other={properties:{...single.properties,'AGRO_csv_סטטוס_ראשי':'בתהליך'}};
  assert.equal(regionalCoverage({plans:{features:[single,single]}}).totals.approved,1);
  const conflict=regionalCoverage({plans:{features:[single,other]}});
  assert.equal(conflict.totals.approved+conflict.totals.inProcess,0);
  assert.equal(conflict.otherPlanStatus,1);
});

test('missing sources and comparable MWp are not represented as zero; English and Hebrew render',()=>{
  assert.match(coverageHTML({},'en'),/Not available/);
  assert.doesNotMatch(coverageHTML({},'en'),/<td>0<\/td>/);
  const html=coverageHTML(input,'en');
  assert.match(html,/Regional Evidence Coverage.*\n/);
  assert.match(html,/Golan Heights/);
  assert.match(html,/<td>Not available<\/td>/);
  assert.match(html,/screening universe/);
  assert.doesNotMatch(html,/Potential Gap/);
  assert.match(coverageHTML(input,'he'),/כיסוי ראיות לפי אזור/);
  assert.match(coverageHTML(input,'he'),/רמת הגולן/);
});
