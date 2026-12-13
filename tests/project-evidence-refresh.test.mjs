import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const data=globalThis.testData ?? Object.fromEntries(['data/projects.json','data/provenance.json','map-data.js'].map(path=>[path,readFileSync(new URL('../'+path,import.meta.url),'utf8')]));
const projectPayload=JSON.parse(data['data/projects.json']);
const {projects,sources,reviewedAt}=projectPayload;
const provenance=JSON.parse(data['data/provenance.json']);
const {stageClaim,normalizeDataset}=await import('data:text/javascript;base64,'+Buffer.from(data['map-data.js']).toString('base64'));
const get=slug=>projects.find(p=>p.slug===slug);
const evidence=(project,property)=>project.claims.find(claim=>claim.property===property);

test('the raw published payload and reader contain the same eighteen published projects',()=>{
  assert.equal(projects.length,18);
  assert.equal(provenance.counts.projects,projects.length);
  assert.ok(!Object.hasOwn(provenance.counts,'projectsPendingReview'));
  const normalized=normalizeDataset('projects',projectPayload);
  assert.equal(normalized.rejected,0);
  assert.deepEqual(normalized.records.map(row=>row.id),projects.map(p=>p.projectId));
  const ids=new Set(sources.map(source=>source.sourceId));
  assert.equal(ids.size,sources.length);
  assert.equal(new Set(projects.map(p=>p.projectId)).size,projects.length);
  const legacyPlanTimelineIds=new Set(['source-agro-plan-2000399135','source-agro-plan-2005131198','source-agro-plan-6005063096','source-agro-plan-6005277528']);
  for(const p of projects){
    assert.equal(p.publicationState,'published');
    assert.equal(stageClaim(p).claimId,p.actualStageClaimId);
    assert.equal(new Set(p.claims.map(c=>c.claimId)).size,p.claims.length);
    for(const c of p.claims){
      assert.equal(c.editorialState,'published');
      for(const e of c.evidence) assert.ok(ids.has(e.sourceId),e.sourceId);
    }
    for(const item of p.timeline) if(item.sourceId) assert.ok(ids.has(item.sourceId) || (item.track==='official' && legacyPlanTimelineIds.has(item.sourceId)),item.sourceId);
  }
});

test('the targeted review updates evidence, not the full-dataset review date',()=>{
  assert.equal(provenance.reviewedAt,reviewedAt);
  assert.equal(reviewedAt,'2026-09-13');
  assert.equal(stageClaim(get('beit-haemek')).observedAt,'2026-04-20');
  assert.equal(stageClaim(get('beit-haemek')).freshness,'stale');
  const beit=evidence(get('beit-haemek'),'installation_capacity_storage');
  assert.equal(beit.value.capacity.value,8);
  assert.equal(beit.value.capacity.unit,'MWp');
  assert.equal(beit.value.storage.value,45);
  assert.equal(beit.value.storage.unit,'MWh');
  assert.equal(beit.observedPeriod,'2025-Q3');
  assert.equal(evidence(get('beit-haemek'),'historical_capacity_storage').value.storage.value,40);
  const filedQ3=sources.find(source=>source.sourceId==='source-doral-q3-2025-agro-cards');
  assert.equal(filedQ3.publicationDate,'2025-11-27');
  assert.match(filedQ3.url,/P1705962-00\.pdf#page=12$/);
  assert.ok(beit.evidence.some(e=>e.sourceId===filedQ3.sourceId));
  assert.equal(stageClaim(get('eilot')).value.code,'permits_procurement');
  const yesha=stageClaim(get('moshav-yesha-field-crops'));
  assert.equal(yesha.observedPeriod,'2026-06');
  assert.equal(yesha.observedAt,null);
});

test('Southern Arava keeps its published January history and August evidence',()=>{
  const arava=get('southern-arava-research-station-pilot');
  assert.equal(arava.claims.find(c=>c.claimId==='claim-southern-arava-stage-2026-01-29').observedAt,'2026-01-29');
  assert.equal(stageClaim(arava).observedPeriod,'2026-08');
  assert.match(arava.dataGaps[0],/latest sourced field activity is August 2026/);
});

test('promoted records preserve historical stages, location limits and capacity scope',()=>{
  const expected={'revadim':'operational','alumim':'construction','hagoshrim':'construction','beit-nir':'planning','kfar-masaryk':'planning','bar-ilan-research':'research_pilot','kafr-qara-regace':'research_pilot','powergen-gesher-haziv-eilon':'announced','nofar-shokeda':'announced'};
  for(const [slug,stage] of Object.entries(expected)){
    const p=get(slug);
    assert.equal(stageClaim(p).value.code,stage);
    assert.ok(p.site.locality && p.site.district && p.site.centroidBasis);
    assert.equal(p.site.centroid,null);
    assert.equal(p.audit.approvedByRole,null);
  }
  for(const slug of ['gesher','yotvata-ardom-planning']) assert.equal(get(slug),undefined);
  for(const slug of ['beit-nir','kfar-masaryk','powergen-gesher-haziv-eilon','nofar-shokeda']) assert.equal(evidence(get(slug),'installation_capacity_storage'),undefined);
  assert.equal(evidence(get('kafr-qara-regace'),'installation_capacity_storage').value.capacity.value,12.6);
  assert.equal(evidence(get('bar-ilan-research'),'installation_capacity_storage').value.capacity.value,60);
});
