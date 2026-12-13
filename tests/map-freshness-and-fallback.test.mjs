import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const files = globalThis.testFiles ?? Object.fromEntries(['map-data.js','map.js','fields/index.html'].map(path => [path, readFileSync(new URL('../'+path, import.meta.url), 'utf8')]));
const source = files['map-data.js'];
const { projectClaimFreshness, evidenceFreshness } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

test('use the inclusive claim deadline for projects without changing construction-watch rules', () => {
  const now = new Date('2026-12-13T17:00:00Z');
  const observedAt = '2026-08-31';
  assert.equal(projectClaimFreshness({ observedAt, freshness:'current', staleAfter:'2026-12-13' }, now), 'current');
  assert.equal(projectClaimFreshness({ observedAt, freshness:'current', staleAfter:'2026-12-12' }, now), 'stale');
  assert.equal(projectClaimFreshness({ freshness:'stale', staleAfter:'2027-02-15' }, now), 'stale');
  assert.equal(projectClaimFreshness({ freshness:'time_bounded' }, now), 'time_bounded');
  assert.equal(projectClaimFreshness({ freshness:'unknown', staleAfter:'2027-01-01' }, now), 'unknown');
  assert.equal(projectClaimFreshness({ observedAt }, now), 'unknown');
  assert.equal(evidenceFreshness(observedAt, now).key, 'stale');
});

test('main entry falls back to raster after a failed MapLibre Layer constructor', () => {
  const begin = files['map.js'].indexOf('function tileError()');
  const end = files['map.js'].indexOf('if(!map){trackEvent', begin);
  assert.ok(begin > 0 && end > begin);
  const layers = new Set();
  const container = { removed:false, style:{}, remove(){ this.removed=true; } };
  const leafletMap = {
    fitBounds(){ return this; }, setMaxBounds(){}, invalidateSize(){},
    createPane(){return container;}, hasLayer(l){return layers.has(l);},
    removeLayer(l){l.onRemove(); layers.delete(l);},
    attributionControl:{setPrefix(){throw Error('unexpected vector prefix');}}
  };
  const vector = { on(){return this;}, addTo(){layers.add(this); throw Error('WebGL disabled');},
    onRemove(){throw Error('failed MapLibre was never initialized');}, getMaplibreMap(){return null;} };
  const raster = { on(){return this;}, addTo(){layers.add(this);return this;} };
  const L = {map:()=>leafletMap, maplibreGL:()=>vector, tileLayer:()=>raster};
  const context = {L, window:{L,maplibregl:{}}, ISRAEL:[], initial:{}, requestAnimationFrame:cb=>cb(), trackEvent(){}, mapParams(){}, map:null, tiles:null};
  vm.runInNewContext(files['map.js'].slice(begin,end), context);
  assert.equal(context.map, leafletMap);
  assert.equal(context.tiles, raster);
  assert.deepEqual([...layers], [raster]);
  assert.equal(container.removed, true);
});

test('fields entry renders labels, locality results and parcel details with WebGL disabled', async () => {
  const js = files['fields/index.html'].match(/<script>\n([\s\S]+)<\/script>/)[1];
  const elements = new Map();
  const fake = () => ({hidden:false, innerHTML:'', value:'', textContent:'', classList:{add(){}}, dataset:{}, listeners:{},
    addEventListener(k,v){this.listeners[k]=v;}, querySelector(){return fake();},
    replaceChildren(...x){this.children=x;}, querySelectorAll(){return []; }
  });
  const element = id => { if(!elements.has(id))elements.set(id,fake());return elements.get(id); };
  const title = element('title'); title.dataset.t = 'title';
  const loc = {locality:'Sample farm',authority:'Sample region',eligible:2,parcels:4};
  let labelAtConstructor;
  const context = vm.createContext({
    document:{getElementById:element, querySelectorAll:()=>[title], documentElement:{}, createElement:fake},
    location:{search:'',href:'https://example.test/fields/'}, URL,URLSearchParams,
    pmtiles:{Protocol:class {}},maplibregl:{ addProtocol(){}, Map:class {constructor(){labelAtConstructor=title.textContent;throw Error('WebGL disabled');}}},
    fetch: async path => {
      if(path==='localities.json')return {ok:true,json:async()=>[loc]};
      if(path==='meta.json')return {ok:false,status:404};
      return {ok:true,json: async()=>({123:{id:123,areaDunam:7,reasons:[],status:'covered'}})};
    }
  });
  vm.runInContext(js, context);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(labelAtConstructor,'Every farm field in Israel');
  assert.equal(element('map').hidden,true);
  assert.equal(element('filters').hidden,true);
  assert.match(element('map-status').textContent,/still search/);
  element('q').value='Sample';
  element('q').listeners.input();
  assert.match(element('results').innerHTML,/Sample farm/);
  vm.runInContext('showLocality(localities[0]);',context);
  assert.match(element('detail').children[1].textContent,/2 candidate parcels out of 4/);
  await vm.runInContext('showParcel(123,true);',context);
  assert.match(element('detail').innerHTML,/>123<\/dd>/);
});
