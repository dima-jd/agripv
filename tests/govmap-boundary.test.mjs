import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {test} from 'node:test';
import {exportCSV,exportRecords,loadDataset,readState} from '../map-data.js';
import {govMapLink,nationalHTML} from '../potential-view.js';
import {checkSnapshot} from '../scripts/check-govmap-boundary.mjs';

import {assertPaidLineage} from '../scripts/check-paid-lineage.mjs';

const data=fileURLToPath(new URL('../data/',import.meta.url));
const read=name=>readFileSync(join(data,name),'utf8');
test('distribution boundary rejects accidentally restored raw layers and national aggregates',()=>{
  assert.deepEqual(checkSnapshot(data),[]);
  const dir=mkdtempSync(join(tmpdir(),'govmap-boundary-'));
  try{
    for(const f of ['potential.json','provenance.json'])writeFileSync(join(dir,f),read(f));
    writeFileSync(join(dir,'public.json'),'{}');
    const potential=JSON.parse(read('potential.json'));
    potential.summary.publicOfficialPotentialKw=42;
    writeFileSync(join(dir,'potential.json'),JSON.stringify(potential));
    const errors=checkSnapshot(dir);
    assert.ok(errors.some(s=>s.includes('Restricted mirror file: public.json')));
    assert.ok(errors.some(s=>s.includes('publicOfficialPotentialKw')));
  }finally{rmSync(dir,{recursive:true,force:true});}
});
test('old layer URLs cannot fetch mirrors; both languages link to the original map',async()=>{
  for(const layer of ['public','industrial']){
    assert.equal(readState('?layer='+layer).layer,'projects');
    await assert.rejects(loadDataset(layer,()=>assert.fail('fetch must not run')),/link-only/);
  }
  const {data:potential}=await loadDataset('potential',async()=>({ok:true,json:async()=>JSON.parse(read('potential.json'))}));
  for(const lang of ['en','he']){
    assert.match(govMapLink(lang),/https:\/\/www\.govmap\.gov\.il/);
    const html=nationalHTML(potential,lang);
    assert.match(html,/data-open-layer="candidates"/);
    assert.match(html,/https:\/\/www\.govmap\.gov\.il/);
    assert.doesNotMatch(html,/data-open-layer="(?:public|industrial)"|2,637,544|18,184/);
  }
});
test('GeoJSON and direct CSV assembly reject restricted and unrecognized input records',()=>{
  const keep={layer:'candidates',id:'allowed',name:'Allowed',raw:{sourceId:'source-moag-agricultural-parcels-2026'}};
  const blocked=[
    {layer:'public',id:'public-shape'},
    {layer:'industrial',id:'industrial-shape'},
    {layer:'candidates',id:'relabelled',raw:{sourceId:'source-govmap-industrial-rooftop-aggregate-2026'}},
    {layer:'candidates',id:'legacy-link',raw:{sourceUrl:'https://www.govmap.gov.il/sites/energy/index.html'}},
    {layer:'new-layer',id:'unknown'},
  ];
  assert.deepEqual(exportRecords([keep,...blocked]).features.map(f=>f.properties.id),['allowed']);
  const csv=exportCSV({features:[keep,...blocked].map(r=>({properties:{...r,sourceId:r.raw?.sourceId,sourceUrl:r.raw?.sourceUrl}}))});
  assert.match(csv,/allowed/);
  for(const r of blocked)assert.ok(!csv.includes(r.id),r.id);
});

test('all six paid outputs fail closed on unresolved or GovMap lineage, including derived values',()=>{
  const source={sourceId:'source-explicit-example',commercialUse:'cleared',authorizationRef:'fixture signed licence'};
  for(const use of ['paid_pilot','report','export','customer_screenshot','model_input','licensing_bundle']){
    const entry={artifact:'modelled output',use,sources:[source]};
    assert.equal(assertPaidLineage([entry]),true);
    assert.throws(()=>assertPaidLineage([{...entry,sources:[]}]),/lineage/);
    assert.throws(()=>assertPaidLineage([{...entry,sources:[{sourceId:'source-unknown'}]}]),/not cleared/);
    assert.throws(()=>assertPaidLineage([{...entry,sources:[source,{...source,sourceId:'source-govmap-public-space-solar-2026'}]}]),/restricted GovMap/);
    assert.throws(()=>assertPaidLineage([{...entry,sources:[{...source,url:'https://www.govmap.gov.il/sites/energy/index.html'}]}]),/restricted GovMap/);
  }
});
