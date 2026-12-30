import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {loadDataset,filterRecords,setLocalityNames} from '../map-data.js';
import {localityEn} from '../locality-en.js';
import {buildHebrewMap} from '../scripts/build-map-he.mjs';

const text=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const fetcher=async url=>({ok:true,json:async()=>JSON.parse(text(url.replace('./','')))});
const q={layer:'plans',district:'',stage:'',category:''};

test('Round 218: English plan search finds Nir Oz by its English name, Hebrew still works',async()=>{
  setLocalityNames(localityEn);
  const {records}=await loadDataset('plans',fetcher);
  for(const query of ['Nir Oz','nir oz','ניר עוז','651-1434299','threshold Keramim']){
    assert.ok(filterRecords(records,{...q,lang:'en',query}).length>=1,query);
  }
  const nir=filterRecords(records,{...q,lang:'en',query:'Nir Oz'}).find(r=>r.planNumber==='651-1434299'||r.id?.includes('1434299'));
  assert.ok(nir,'Nir Oz plan');assert.match(nir.nameEn,/Nir Oz/);assert.equal(nir.stageEn,'passed the threshold check');
});

test('Round 219: the plan index has a search box that only filters the static list',()=>{
  for(const p of ['plans/index.html','plans/he/index.html']){
    const html=text(p);
    assert.match(html,/<div class="find" id="find" hidden>/,p);
    assert.match(html,/<li data-find="[^"]*651-1434299[^"]*"><a href="https:\/\/agripv\.spfi\.co\.il\/plans\//,p);
    assert.equal((html.match(/<li data-find=/g)||[]).length,131,p);
  }
  assert.match(text('plans/index.html'),/<a href="[^"]*"><bdi>[^<]*<\/bdi><\/a>/);
});

test('Round 220: Hebrew map address has a Hebrew static head and stays in step with index.html',()=>{
  const he=text('he/map/index.html');
  assert.equal(he,buildHebrewMap(text('index.html')));
  assert.match(he,/<html lang="he" dir="rtl">/);
  assert.match(he,/<base href="\/">/);
  assert.match(he,/<link rel="canonical" href="https:\/\/agripv\.spfi\.co\.il\/he\/map\/">/);
  assert.match(he,/og:locale" content="he_IL"/);
  assert.match(he,/twitter:image" content="https:\/\/agripv\.spfi\.co\.il\/agripv-preview-he\.png"/);
  assert.ok(!/<title>[A-Za-z ]+<\/title>/.test(he));
  assert.match(text('sitemap.xml'),/<loc>https:\/\/agripv\.spfi\.co\.il\/he\/map\/<\/loc>/);
});

test('Round 220: share tags on plan pages, the plan index and the fields pages',()=>{
  for(const p of ['plans/index.html','plans/he/index.html','plans/p99005249620/index.html','plans/p99005249620/he/index.html','he/index.html','fields/index.html','fields/he/index.html','index.html']){
    const html=text(p);
    for(const tag of ['og:image:width" content="1200','og:image:height" content="630','og:image:alt','twitter:title','twitter:description','twitter:image"','twitter:image:alt'])assert.ok(html.includes(tag),p+' '+tag);
  }
  assert.match(text('plans/index.html'),/og:type" content="website"/);
  assert.match(text('plans/p99005249620/index.html'),/name="description" content="National planning framework record[^"]*not a single agrivoltaic site plan/);
  assert.ok(!/og:description" content="[^"]*200,257/.test(text('fields/index.html')));
  assert.ok(!/og:description" content="[^"]*200,257/.test(text('fields/he/index.html')));
});
