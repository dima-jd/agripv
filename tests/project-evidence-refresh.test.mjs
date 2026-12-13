import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const data=globalThis.testData ?? Object.fromEntries(['data/projects.json','data/provenance.json','map-data.js'].map(path=>[path,readFileSync(new URL('../'+path,import.meta.url),'utf8')]));
const {projects,sources,reviewedAt}=JSON.parse(data['data/projects.json']);
const provenance=JSON.parse(data['data/provenance.json']);
const {stageClaim,normalizeDataset:normalizer}=await import('data:text/javascript;base64,'+Buffer.from(data['map-data.js']).toString('base64'));
const get=slug=>projects.find(p=>p.slug===slug);
const evidence=(p,prop)=>p.claims.find(c=>c.property===prop);
const savedStage=p=>p.claims.find(c=>c.claimId===p.actualStageClaimId);
test('project records have valid public stage, unique IDs and complete source references',()=>{
  const ids=new Set(sources.map(s=>s.sourceId));
  assert.equal(ids.size,sources.length);
  assert.equal(new Set(projects.map(p=>p.projectId)).size,projects.length);
  const legacyPlanTimelineIds=new Set(['source-agro-plan-2000399135','source-agro-plan-2005131198','source-agro-plan-6005063096','source-agro-plan-6005277528']);
  for(const p of projects){
    const selected=p.claims.find(c=>c.claimId===p.actualStageClaimId);
    assert.equal(selected.property,'actual_implementation_stage');
    if(p.publicationState==='published') assert.equal(stageClaim(p).claimId,p.actualStageClaimId);
    else {
      assert.equal(p.publicationState,'draft');
      assert.equal(p.reviewStatus,'pending_review');
      assert.equal(p.audit.reviewedAt,null);
      assert.equal(p.audit.approvedAt,null);
      assert.equal(p.audit.approvedByRole,null);
      assert.equal(stageClaim(p),undefined);
      for(const c of p.claims){
        assert.equal(c.editorialState,'draft');
        assert.equal(c.reviewStatus,'pending_review');
        assert.equal(c.reviewerRole,null);
        assert.equal(c.checkedAt,null);
        assert.equal(c.sourceCheckedAt,'2026-12-13');
      }
    }
    assert.equal(new Set(p.claims.map(c=>c.claimId)).size,p.claims.length);
    for(const c of p.claims)for(const e of c.evidence)assert.ok(ids.has(e.sourceId),e.sourceId);
    for(const item of p.timeline) if(item.sourceId) assert.ok(ids.has(item.sourceId) || (item.track==='official' && legacyPlanTimelineIds.has(item.sourceId)),item.sourceId);
  }
  const normalized=normalizer('projects',{projects,sources,reviewedAt});
  assert.equal(normalized.rejected,0);
  assert.equal(projects.length,20);
  assert.equal(normalized.records.length,9);
  assert.equal(provenance.counts.projects,9);
  assert.equal(provenance.counts.projectsPendingReview,11);
  assert.equal(projects.filter(p=>p.publicationState==='draft').length,11);
  assert.ok(normalized.records.every(r=>r.raw.publicationState==='published'));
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
  assert.equal(savedStage(power).value.code,'announced');
  assert.equal(savedStage(get('nofar-shokeda')).value.code,'announced');
  assert.equal(savedStage(get('beit-nir')).value.code,'planning');
  assert.equal(evidence(get('bar-ilan-research'),'installation_capacity_storage').value.capacity.value,60);
  assert.equal(evidence(get('kafr-qara-regace'),'installation_capacity_storage').value.capacity.value,12.6);
});

test('pending records retain the corrected evidence and the published January history',()=>{
  const masaryk=get('kfar-masaryk');
  assert.equal(savedStage(masaryk).observedPeriod,'2025-Q3');
  const filedQ3=sources.find(s=>s.sourceId==='source-doral-q3-2025-agro-cards');
  assert.equal(filedQ3.publicationDate,'2025-11-27');
  assert.match(filedQ3.url,/P1705962-00\.pdf#page=12$/);
  assert.ok(masaryk.claims.every(c=>c.evidence.length && c.evidence.every(e=>e.sourceId==='source-doral-q3-2025-agro-cards')));
  const gesher=get('gesher'), revadim=get('revadim');
  assert.match(savedStage(gesher).value.label,/Ready for connection, reported in 2025/);
  assert.match(savedStage(gesher).value.labelHe,/מוכן לחיבור.*2025/);
  assert.match(savedStage(revadim).value.labelHe,/הפעלה מסחרית דווחה.*2025/);
  assert.equal(evidence(gesher,'historical_capacity_storage').value.storage.value,16);
  assert.equal(evidence(gesher,'installation_capacity_storage').value.storage.value,18);
  assert.equal(evidence(gesher,'historical_capacity_storage').value.capacity.value,3.5);
  assert.equal(evidence(gesher,'installation_capacity_storage').value.capacity.value,3.5);
  const arava=get('southern-arava-research-station-pilot');
  assert.equal(arava.claims.find(c=>c.claimId==='claim-southern-arava-stage-2026-01-29').observedAt,'2026-01-29');
  assert.equal(stageClaim(arava).observedPeriod,'2026-08');
  assert.match(arava.dataGaps[0],/latest sourced field activity is August 2026/);
  assert.equal(get('bar-ilan-research').site.district,null);
  assert.equal(get('bar-ilan-research').site.locality,null);
  for (const slug of ['powergen-gesher-haziv-eilon','nofar-shokeda']) {
    const stage=savedStage(get(slug));
    assert.equal(stage.observedAt,'2026-11-11');
    assert.equal(stage.evidence[0].sourceId,'source-israel-cabinet-4532-2026');
    assert.equal(evidence(get(slug),'installation_capacity_storage'),undefined);
  }
});