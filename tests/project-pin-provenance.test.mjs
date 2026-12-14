import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { districtKeys, districtLabels, normalizeDataset } from '../map-data.js';
import { detailHTML } from '../map-detail.js';
const read = (name) => JSON.parse(readFileSync(new URL(`../data/${name}.json`,import.meta.url)));
const registry = read('projects'), { records } = normalizeDataset('projects',registry);
const sources = new Map(registry.sources.map(s=>[s.sourceId,s]));
const expected = {
  revadim:'parcel',alumim:'parcel','beit-nir':'parcel','kfar-masaryk':'parcel',hagoshrim:'parcel',
  'bar-ilan-research':'approximate','kafr-qara-regace':'locality','nofar-shokeda':'locality',
  'powergen-gesher-haziv-eilon':null,eyal:null
};
const bySlug = slug=>records.find(r=>r.id==='project-'+slug);
const withinRing = ([x,y],ring)=>ring.slice(1).reduce((inside,[bx,by],i)=>{
 const [ax,ay]=ring[i];
 return (ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax ? !inside:inside;
},false);
const withinGeometry = (p,g) => (g.type==='MultiPolygon'?g.coordinates:[g.coordinates])
 .some(([outer,...holes])=>withinRing(p,outer)&&!holes.some(hole=>withinRing(p,hole)));

test('promoted records carry a public point source, precision, and explicit display basis',()=>{
 for (const [slug,precision] of Object.entries(expected)) {
  const r=bySlug(slug), s=r.raw.site, source=sources.get(s.centroidSourceId);
  assert.equal(s.centroidPrecision,precision,slug);
  assert.equal(r.geometryValid,Boolean(precision),slug);
  assert.equal(source?.visibility,'public',slug);
  assert.match(source?.url,/^https:\/\//,slug);
  assert.ok(s.centroidBasis&&s.centroidBasisHe,slug);
  const en=detailHTML(r,registry,'en'),he=detailHTML(r,registry,'he');
  assert.match(en,/Map location/);assert.match(he,/מיקום במפה/);
  assert.ok(en.includes(source.title),slug);
  if (precision) {
   assert.equal(r.geometry.type,'Point');
   const [lon,lat]=r.geometry.coordinates;
   assert.ok(lon>34&&lon<36&&lat>29&&lat<34,slug);
  } else {
   assert.equal(s.centroid,null);assert.match(en,/List only/);
  }
 }
});
test('plan-derived representative points are inside the exact matching published geometries',()=>{
 const files={plans:read('plans'),pvplans:read('pvplans')};
 for(const slug of ['alumim','beit-nir','kfar-masaryk','hagoshrim']){
  const s=bySlug(slug).raw.site, ref=s.centroidGeometryRef;
  const f=files[ref.layer].features.find(x=>String(x.properties['AGRO_csv_מספר_תכנית_ראשי'])===ref.officialPlanId&&x.properties['AGRO_csv_מספר_תכנית']===ref.planNumber);
  assert.ok(f,slug);
  assert.ok(withinGeometry(s.centroid,f.geometry),slug);
 }
});
test('Golan Heights is a distinct map region, not a label for all northern sites',()=>{
 for(const name of ['Golan Heights','רמת הגולן'])assert.deepEqual(districtKeys(name),['golan']);
 assert.equal(districtLabels.golan[0],'Golan Heights');
 assert.deepEqual(bySlug('hagoshrim').districtKeys,['north']);
 assert.deepEqual(bySlug('kfar-masaryk').districtKeys,['north']);
});
