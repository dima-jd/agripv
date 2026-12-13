import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import vm from 'node:vm';
import {candidateRegionLabel,cropLabel,formatDunam,layerDependencies,localityLabel,roleLabel} from '../site-copy.js';
import {filterRecords} from '../map-data.js';
import {evidenceExtra} from '../potential-view.js';
const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const results='Galilee–Golan';
test('candidate regions keep the published Ministry grouping and accept old links',()=>{
  const q={layer:'candidates',query:'',stage:'',category:''};
  const a={layer:'candidates',district:'צפון מרחב גליל גולן',districtKeys:['north']};
  const b={layer:'candidates',district:'צפון מרחב עמקים',districtKeys:['north']};
  assert.deepEqual(filterRecords([a,b],{...q,district:a.district}),[a]);
  assert.deepEqual(filterRecords([a,b],{...q,district:'north'}),[a,b]);
  assert.equal(candidateRegionLabel(a.district,'en'),results);
  assert.equal(candidateRegionLabel('שפלה והר','en'),'Lowlands and Highlands');
});
test('source-preserving bilingual crop, role, locality and area display',()=>{
  assert.equal(cropLabel({crop:'פפריקה לתעשייה'},'en'),'Paprika for processing');
  assert.equal(cropLabel({crop:'פפריקה לתעשייה'},'he'),'פפריקה לתעשייה');
  assert.equal(cropLabel({crop:'יבול מקומי'},'en'),'יבול מקומי');
  const placeholder={layer:'candidates',locality:'עיר/כפר ב-42'};
  assert.equal(localityLabel(placeholder,'en'),'Locality not named in source');
  assert.equal(placeholder.locality,'עיר/כפר ב-42');
  assert.equal(localityLabel({layer:'projects',locality:'Eilot'},'he'),'אילות');
  assert.equal(roleLabel('energy_developer','he'),'יזם בתחום האנרגיה');
  assert.equal(formatDunam(176.11,'en'),'176.1');
  assert.equal(formatDunam(247,'en'),'247.0');
});
test('outcome sources are readable and escaped instead of linking to raw JSON',()=>{
  const p={projectId:'p',observations:[{label:'Harvest',displayValue:'12',method:'Direct',sourceIds:['s','s'],claimBoundary:'For this trial only'}],dataGaps:['<unknown>']};
  const r={id:'p',layer:'projects'}, registry={sources:[{sourceId:'s',url:'https://example.test/report',title:'Issuer & report'}]};
  const result=evidenceExtra(r,{projects:[p]},null,'en',registry);
  assert.match(result,/<details/);
  assert.match(result,/https:\/\/example\.test\/report/);
  assert.match(result,/Issuer &amp; report/);
  assert.match(result,/&lt;unknown&gt;/);
  assert.doesNotMatch(result,/outcomes\.json/);
});
test('heavy evidence layers are loaded only when relevant',()=>{
  assert.deepEqual(layerDependencies('projects'),['projects','outcomes']);
  assert.deepEqual(layerDependencies('plans'),['plans','spatial']);
  assert.deepEqual(layerDependencies('candidates'),['candidates']);
  assert.deepEqual(layerDependencies('public'),[]);
  assert.deepEqual(layerDependencies('industrial'),[]);
  assert.match(text('map.js'),/\['provenance',\.\.\.layerDependencies\(layer\)\]/);
});
test('the mobile menu handler opens no more than one menu',()=>{
  const line=text('map.js').split('\n').find(x=>x.trim().startsWith("document.querySelectorAll('[data-menu]').forEach"));
  const mk=menu=>({dataset:{menu},expanded:'false',getAttribute(){return this.expanded;},setAttribute(k,v){assert.equal(k,'aria-expanded');this.expanded=v;}});
  const buttons=[mk('main'),mk('other')];const classes={};
  vm.runInNewContext(line,{document:{querySelectorAll:()=>buttons,getElementById:id=>({classList:{toggle(k,v){classes[id]=v;}}})}});
  buttons[0].onclick();buttons[1].onclick();
  assert.deepEqual(buttons.map(b=>b.expanded),['false','true']);
  assert.deepEqual(classes,{main:false,other:true});
  buttons[1].onclick();
  assert.deepEqual(buttons.map(b=>b.expanded),['false','false']);
  assert.match(text('map.css'),/\.map-failed #map,\.map-failed \.map-note\{display:none\}/);
});
test('search entry points and the share image refer to the public site',()=>{
  const html=text('index.html');
  assert.match(html,/hreflang="he" href="https:\/\/agripv\.spfi\.co\.il\/\?lang=he"/);
  assert.match(html,/og:image" content="https:\/\/agripv\.spfi\.co\.il\/agripv-preview\.png"/);
  assert.match(text('robots.txt'),/https:\/\/agripv\.spfi\.co\.il\/sitemap\.xml/);
  assert.match(text('404.html'),/href="\/fields\/"/);
  const png=readFileSync(new URL('../agripv-preview.png',import.meta.url));
  assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);
});

test('open source links support narrow Beer Milka, Gan Hashomron and Arava claims',()=>{
 const j=JSON.parse(text('data/projects.json'));
 const get=id=>j.sources.find(s=>s.sourceId===id);
 const c=(slug,property)=>j.projects.find(p=>p.slug===slug).claims.find(c=>c.property===property);
 const beer='source-beer-milka-environmental-planning-annex', gan='source-gan-hashomron-plan-regulations-pdf';
 assert.match(get(beer).url,/gov\.il\/BlobFolder\//);
 assert.ok(c('beer-milka','project_organization_roles').evidence.some(e=>e.sourceId===beer));
 assert.ok(c('gan-hashomron','planned_capacity').evidence.some(e=>e.sourceId===gan&&e.relationship==='qualifies'));
 assert.ok(c('gan-hashomron','actual_implementation_stage').evidence.some(e=>e.sourceId==='source-gan-hashomron-company-2025'));
 assert.equal(get('source-walla-southern-arava-launch-2026').url,'https://www.walla.co.il/sheva/south-business/3812651');
 assert.doesNotMatch(JSON.stringify(c('southern-arava-research-station-pilot','actual_implementation_stage').evidence),/source-kkl-southern-arava-station-current/);
});
