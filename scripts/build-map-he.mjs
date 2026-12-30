// Builds he/map/index.html, the Hebrew map address, from index.html (Sam's round 220).
// The root map serves ?lang=he from the same file, so crawlers and share previews saw an English head.
// This copy has a Hebrew static head; the page itself is the same map, loaded from the site root.
// Run `node scripts/build-map-he.mjs` after editing index.html; a test checks they match.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const URL_HE = 'https://agripv.spfi.co.il/he/map/';
const HE = {
  title: 'AGRIPV — מפת ראיות לאגרו־וולטאיקה בישראל',
  desc: 'מפת האגרו־וולטאי בישראל: תוכניות, פרויקטים וחלקות מועמדות, עם מקורות ותאריכים. מידע תכנוני אינו אישור להקמה.',
  image: 'https://agripv.spfi.co.il/agripv-preview-he.png',
  imageAlt: 'AgriPV ישראל: חקלאות וסולאר, מפת ראיות פתוחה',
};
// Without a lang in the address the map would open in English, so add it before map.js reads it.
const LANG = `<script>(()=>{const p=new URLSearchParams(location.search);if(!p.has('lang')){p.set('lang','he');history.replaceState(null,'',location.pathname+'?'+p+location.hash);}})();</script>`;
// With <base href="/"> a bare #list link would leave the page, so the skip link moves focus itself.
const SKIP = `<a class="skip" href="#list" onclick="event.preventDefault();const l=document.getElementById('list');if(l){l.setAttribute('tabindex','-1');l.focus();}">דילוג לתוצאות / Skip to results</a>`;

export function buildHebrewMap(src) {
  const swaps = [
    ['<html lang="en">', '<html lang="he" dir="rtl">'],
    ['<meta charset="utf-8">', `<meta charset="utf-8"><!-- Generated from index.html by scripts/build-map-he.mjs; edit that file, not this one. --><base href="/">${LANG}`],
    [/<title>[^<]*<\/title>/, `<title>${HE.title}</title>`],
    [/<meta name="description" content="[^"]*">/, `<meta name="description" content="${HE.desc}">`],
    ['<link rel="canonical" href="https://agripv.spfi.co.il/">', `<link rel="canonical" href="${URL_HE}">`],
    [/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${HE.title}">`],
    [/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${HE.desc}">`],
    ['<meta property="og:url" content="https://agripv.spfi.co.il/">', `<meta property="og:url" content="${URL_HE}">`],
    ['<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="he_IL">'],
    ['<meta property="og:image" content="https://agripv.spfi.co.il/agripv-preview.png">', `<meta property="og:image" content="${HE.image}">`],
    [/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${HE.imageAlt}">`],
    [/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${HE.title}">`],
    [/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${HE.desc}">`],
    ['<meta name="twitter:image" content="https://agripv.spfi.co.il/agripv-preview.png">', `<meta name="twitter:image" content="${HE.image}">`],
    [/<meta name="twitter:image:alt" content="[^"]*">/, `<meta name="twitter:image:alt" content="${HE.imageAlt}">`],
    ['<a class="skip" href="#list">Skip to results / דילוג לתוצאות</a>', SKIP],
  ];
  let out = src;
  for (const [from, to] of swaps) {
    const hit = typeof from === 'string' ? out.includes(from) : from.test(out);
    if (!hit) throw new Error(`index.html no longer contains ${from}`);
    out = out.replace(from, to);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL('../', import.meta.url);
  const out = buildHebrewMap(readFileSync(new URL('index.html', root), 'utf8'));
  mkdirSync(new URL('he/map/', root), { recursive: true });
  writeFileSync(new URL('he/map/index.html', root), out);
  console.log('wrote he/map/index.html');
}
