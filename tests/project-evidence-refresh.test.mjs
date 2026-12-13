import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const data=globalThis.testData ?? Object.fromEntries(['data/projects.json','data/provenance.json','map-data.js'].map(path=>[path,readFileSync(new URL('../'+path,import.meta.url),'utf8')]));
const {projects,sources,reviewedAt}=JSON.parse(data['data/projects.json']);
const provenance=JSON.parse(data['data/provenance.json']);
const {stageClaim,normalizeDataset:normalizer}=await import('data:text/javascript;base64,'+Buffer.from(data['map-data.js']).toString('base64'));
const get=slug=>projects.find(p=>p.slug===slug);
const evidence=(p,prop)=>p.claims.find(c=>c.property===prop);
test('project records have valid public stage, unique IDs and complete source references',()=>{
  const ids=new Set(sources.map(s=>s.sourceId));
  assert.equal(ids.size,sources.length);
  assert.equal(new Set(projects.map(p=>p.projectId)).size,projects.length);
  const legacyPlanTimelineIds=new Set(['source-agro-plan-2000399135','source-agro-plan-2005131198','source-agro-plan-6005063096','source-agro-plan-6005277528']);
  for(const p of projects){
    assert.equal(stageClaim(p).claimId,p.actualStageClaimId);
    assert.equal(new Set(p.claims.map(c=>c.claimId)).size,p.claims.length);
    for(const c of p.claims)for(const e of c.evidence)assert.ok(ids.has(e.sourceId),e.sourceId);
    for(const item of p.timeline) if(item.sourceId) assert.ok(ids.has(item.sourceId) || (item.track==='official' && legacyPlanTimelineIds.has(item.sourceId)),item.sourceId);
  }
  const normalized=normalizer('projects',{projects,sources,reviewedAt});
  assert.equal(normalized.rejected,0);
  assert.equal(normalized.records.length,projects.length);
  assert.equal(provenance.counts.projects,projects.length);
  assert.equal(provenance.reviewedAt,reviewedAt);
  assert.equal(reviewedAt,'2026-09-13'); // a targeted review is not a full-dataset refresh
});
test('observation dates, planned capacity and jurisdiction stay distinct',()=>{
  assert.equal(stageClaim(get('beit-haemek')).observedAt,'2026-04-20');
  assert.equal(stageClaim(get('beit-haemek')).freshness,'stale');
  const beit=evidence(get('beit-haemek'),'installation_capacity_storage');
  assert.equal(beit.value.storage.value,45);
  assert.equal(beit.value.storage.unit,'MWh');
  assert.equal(beit.observedPeriod,'2025-Q3');
  assert.equal(evidence(get('beit-haemek'),'historical_capacity_storage').value.storage.value,40);
  assert.equal(stageClaim(get('eilot')).value.code,'permits_procurement');
  assert.equal(stageClaim(get('moshav-yesha-field-crops')).observedPeriod,'2026-06');
  assert.equal(stageClaim(get('moshav-yesha-field-crops')).observedAt,null);
  assert.equal(stageClaim(get('southern-arava-research-station-pilot')).observedPeriod,'2026-08');
  const power=get('powergen-gesher-haziv-eilon');
  assert.equal(power.site.district,'Northern');
  assert.equal(power.site.centroid,null);
  assert.equal(stageClaim(power).value.code,'announced');
  assert.equal(stageClaim(get('nofar-shokeda')).value.code,'announced');
  assert.equal(stageClaim(get('beit-nir')).value.code,'planning');
  assert.equal(evidence(get('bar-ilan-research'),'installation_capacity_storage').value.capacity.value,60);
  assert.equal(evidence(get('kafr-qara-regace'),'installation_capacity_storage').value.capacity.value,12.6);
});
