import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('on phones an opened field fills the screen with Back, Show on map and a language switch', () => {
  for (const file of ['fields/index.html', 'fields/he/index.html']) {
    const html = read(file);
    assert.match(html, /@media \(max-width: 760px\)[\s\S]*#app\.detail-open #detail \{ position:fixed; inset:0;/, file);
    assert.match(html, /\.bar-btn, \.to-detail \{[^}]*min-height:44px; min-width:44px;/, file);
    assert.match(html, /<button id="back-to-detail" class="to-detail" type="button" hidden><\/button>/, file);
    assert.match(html, /backResults:'← Back to results'/); assert.match(html, /backResults:'→ חזרה לתוצאות'/);
    assert.match(html, /showOnMap:'Show on map'/); assert.match(html, /showOnMap:'הצגה במפה'/);
  }
  const html = read('fields/index.html');
  assert.match(html, /addEventListener\('popstate'/, 'browser Back closes the view');
  assert.match(html, /ev\.key === 'Escape' && panel/, 'Escape closes the view');
  assert.match(html, /if \(fly && d\.bbox && !isPhone\(\)\) fitParcel\(\);/, 'the map camera only moves on phones when asked');
  assert.match(html, /n\.inert = off/, 'the search, filters and map behind the view are inert');
  assert.match(html, /history\.replaceState\(history\.state \?\? null/, 'a language switch keeps the open view in history');
});
