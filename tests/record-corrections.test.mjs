import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {correctionHref} from '../reader-pages.js';
import {readerConfig} from '../reader-config.js';
const text=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('corrections go to the published SPFI contact address',()=>{
  assert.equal(readerConfig.contactEmail,'dima.agripv@gmail.com');
});

test('a record correction opens a prefilled email naming the record link',()=>{
  const url='https://agripv.spfi.co.il/?lang=en&layer=projects&record=p1';
  const href=correctionHref({title:'Beit HaEmek',url,lang:'en'});
  assert.ok(href.startsWith('mailto:dima.agripv@gmail.com?subject='));
  const q=new URLSearchParams(href.split('?')[1]);
  assert.equal(q.get('subject'),'AgriPV correction: Beit HaEmek');
  assert.ok(q.get('body').startsWith('Record: '+url));
  const he=new URLSearchParams(correctionHref({title:'אילות',url,lang:'he'}).split('?')[1]);
  assert.equal(he.get('subject'),'תיקון AgriPV: אילות');
  assert.ok(he.get('body').includes('הפרט שיש לתקן'));
});

test('without a valid address the link falls back to the public corrections page',()=>{
  const saved=readerConfig.contactEmail;
  try{
    readerConfig.contactEmail='';
    assert.equal(correctionHref({lang:'he'}),'https://spfi.co.il/corrections.html?lang=he');
    readerConfig.contactEmail='not an address';
    assert.equal(correctionHref({fallback:'https://example.test/corrections.html'}),'https://example.test/corrections.html?lang=en');
  }finally{readerConfig.contactEmail=saved;}
});

test('every record panel offers a correction link in both languages',()=>{
  const map=text('map.js');
  assert.match(map,/import \{readerPages,correctionHref\} from '\.\.\/reader-pages\.js'/);
  assert.match(map,/class="report-correction" href="'\+e\(correctionHref\(/);
  assert.match(map,/t\('Report a correction','דיווח על תיקון'\)/);
});
