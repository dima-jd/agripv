// Israeli results for a crop, shown under "What the panels can do for the crop" on the concept page.
// Only crops where a checked Israeli source backs the line (checked 14 Dec 2026). Keyed by the
// Ministry of Agriculture crop name as published in data/candidates.json. One trial each: not a forecast
// for any field. kind: 'pv' (solar panels over or beside the crop) or 'net' (shade nets, not panels).

export const CROP_EVIDENCE = {
  'חיטה לגרעינים': {
    kind: 'pv',
    en: 'Bar-Ilan University, 2025–26: wheat grown in containers between the rows of a single-axis tracker gave 2.96 to 6.04 t/ha depending on the row. The authors compare it with a typical 5.5 t/ha for irrigated wheat in central Israel, not with an open plot alongside.',
    he: 'אוניברסיטת בר-אילן, 2025–26: חיטה שגודלה במכלים בין שורות של עוקב חד-צירי נתנה 2.96 עד 6.04 טון להקטר, לפי השורה. החוקרים משווים לתנובה טיפוסית של 5.5 טון להקטר לחיטה מושקית במרכז הארץ, ולא לחלקה גלויה לצידה.',
    source: { url: 'https://www.mdpi.com/2073-4395/16/16/1530', en: 'Ben Naim and Cohen, Agronomy 16(16) 1530, 2026, s. 3.4', he: 'בן נעים וכהן, Agronomy 16(16) 1530, ‏2026, סעיף 3.4' },
  },
  'אבוקדו': {
    kind: 'net',
    en: 'MIGAL and the Weizmann Institute, 2024–26: mature Hass trees under 60% shade nets in winter. In a winter without frost the yield did not differ significantly (34.6 kg per tree under net, 40.1 kg uncovered). After the February 2025 frost, netted trees gave 16 kg per tree against 0.4 kg.',
    he: 'מיגל ומכון ויצמן, 2024–26: עצי האס בוגרים תחת רשתות הצללה של 60% בחורף. בחורף ללא קרה היבול לא היה שונה באופן מובהק (34.6 ק״ג לעץ ברשת, 40.1 ק״ג בגלוי). אחרי הקרה של פברואר 2025 נתנו העצים ברשת 16 ק״ג לעץ לעומת 0.4 ק״ג.',
    source: { url: 'https://www.mdpi.com/2073-4395/16/17/1622', en: 'Lahack et al., Agronomy 16(17) 1622, 2026', he: 'להק ואחרים, Agronomy 16(17) 1622, ‏2026' },
  },
  'עינבי יין שלחין ובעל': {
    kind: 'pv',
    en: 'Ramat Negev, 2024 season: first report from a movable agrivoltaic installation over a vineyard. Leaves stayed cooler than the air, soil dried more slowly after irrigation, and red varieties kept ripening while sugar build-up in the open vines slowed or stopped. Yield was not measured that season.',
    he: 'רמת נגב, עונת 2024: דיווח ראשון ממתקן אגרו-וולטאי מתכוונן מעל כרם. העלווה נשארה קרירה מהאוויר, הקרקע התייבשה לאט יותר אחרי השקיה, והזנים האדומים המשיכו להבשיל כשצבירת הסוכר בגפנים הגלויות הואטה או נעצרה. היבול לא נמדד בעונה זו.',
    source: { url: 'https://fliphtml5.com/mwkkt/zmwv/%D7%A2%D7%9C%D7%95%D7%9F_%D7%94%D7%A0%D7%95%D7%98%D7%A2_%7C_%D7%99%D7%A0%D7%95%D7%90%D7%A8_2025/35/', en: 'Hanotea bulletin, January 2025, pp. 34–36', he: 'עלון הנוטע, ינואר 2025, עמ׳ 34–36' },
  },
  'תפוח': {
    kind: 'net',
    en: 'Kibbutz Baram, five seasons (reported 2009): coloured shade nets over apples. Golden Delicious under a 30% pearl net gave about 20 t/ha a year more than uncovered trees; black and grey nets did worst.',
    he: 'קיבוץ ברעם, חמש עונות (דווח ב-2009): רשתות הצללה צבעוניות מעל תפוחים. גולדן דלישס תחת רשת פנינה של 30% נתן כ-20 טון להקטר בשנה יותר מעצים גלויים; הרשתות השחורות והאפורות נתנו את התוצאות החלשות ביותר.',
    source: { url: 'https://israelagri.com/colored-shade-nets-for-improved-apple-quality-and-yield/', en: 'Israel Agriculture, “Colored shade nets for improved apple quality and yield” (Volcani Center and Northern R&D)', he: 'Israel Agriculture, ‏“Colored shade nets for improved apple quality and yield” (מכון וולקני ומו״פ צפון)' },
  },
};

export const cropEvidence = crop => (crop && Object.hasOwn(CROP_EVIDENCE, crop)) ? CROP_EVIDENCE[crop] : null;
