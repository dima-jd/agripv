// Builds fields/he/index.html, the Hebrew Fields page, from fields/index.html.
// The two pages share one script; only the static head and <html lang/dir> differ, so that
// crawlers and share previews see Hebrew at /fields/he/ without running JavaScript.
// Run `node scripts/build-fields-he.mjs` after editing fields/index.html; a test checks they match.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HE = {
  title: 'כל החלקות החקלאיות בישראל — AgriPV ישראל',
  desc: 'כל החלקות החקלאיות ברישום משרד החקלאות, עם סטטוס הסינון של SPFI, הסיבות והדירוג. מחקר ראשוני, לא בדיקת היתכנות.',
  // Round 220: no undated parcel count in the share text.
  ogDesc: 'עיינו בחלקות החקלאיות, בתוצאות הסינון, בסיבות ובדירוג. בדיקה ראשונית של SPFI על בסיס נתוני משרד החקלאות, לא אישור להקמת מתקן.',
  url: 'https://agripv.spfi.co.il/fields/he/',
  imageAlt: 'AgriPV ישראל, חקלאות וסולאר: מפת ראיות פתוחה',
};

export function buildHebrewFields(src) {
  const swaps = [
    ['<html lang="en" dir="ltr">', '<html lang="he" dir="rtl">'],
    ['<meta charset="utf-8">', '<meta charset="utf-8">\n<!-- Generated from fields/index.html by scripts/build-fields-he.mjs; edit that file, not this one. -->\n<base href="../">'],
    [/<title>[^<]*<\/title>/, `<title>${HE.title}</title>`],
    [/<meta name="description" content="[^"]*">/, `<meta name="description" content="${HE.desc}">`],
    ['<link rel="canonical" href="https://agripv.spfi.co.il/fields/">', `<link rel="canonical" href="${HE.url}">`],
    [/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${HE.title}">`],
    [/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${HE.ogDesc}">`],
    ['<meta property="og:url" content="https://agripv.spfi.co.il/fields/">', `<meta property="og:url" content="${HE.url}">`],
    ['<meta property="og:locale" content="en_US"><meta property="og:locale:alternate" content="he_IL">', '<meta property="og:locale" content="he_IL"><meta property="og:locale:alternate" content="en_US">'],
    ['<meta property="og:image" content="https://agripv.spfi.co.il/agripv-preview.png">', '<meta property="og:image" content="https://agripv.spfi.co.il/agripv-preview-he.png">'],
    [/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${HE.imageAlt}">`],
    [/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${HE.title}">`],
    [/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${HE.ogDesc}">`],
    ['<meta name="twitter:image" content="https://agripv.spfi.co.il/agripv-preview.png">', '<meta name="twitter:image" content="https://agripv.spfi.co.il/agripv-preview-he.png">'],
    [/<meta name="twitter:image:alt" content="[^"]*">/, `<meta name="twitter:image:alt" content="${HE.imageAlt}">`],
  ];
  let out = src;
  for (const [from, to] of swaps) {
    const hit = typeof from === 'string' ? out.includes(from) : from.test(out);
    if (!hit) throw new Error(`fields/index.html no longer contains ${from}`);
    out = out.replace(from, to);
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL('../', import.meta.url);
  const out = buildHebrewFields(readFileSync(new URL('fields/index.html', root), 'utf8'));
  mkdirSync(new URL('fields/he/', root), { recursive: true });
  writeFileSync(new URL('fields/he/index.html', root), out);
  console.log('wrote fields/he/index.html');
}
