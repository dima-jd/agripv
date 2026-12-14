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
  'מנגו': {
    kind: 'net',
    en: 'MIGAL and Northern R&D, Moshav Yardena, 2025 season: shade nets from April to harvest over David and Keitt mangoes. Every net gave more fruit per tree than uncovered trees; the best was the 30% net, 57.8 kg per tree for David against 46.5 kg. One season, and the report does not say whether the yield differences were statistically significant.',
    he: 'מיגל ומו״פ צפון, מושב ירדנה, עונת 2025: רשתות הצללה מאפריל ועד הקטיף מעל מנגו מזני דוד וקיט. כל הרשתות נתנו יותר פרי לעץ מהעצים הגלויים; הטובה ביותר הייתה רשת 30%, עם 57.8 ק״ג לעץ בזן דוד לעומת 46.5 ק״ג. עונה אחת, והדוח אינו מציין אם הפערים ביבול מובהקים סטטיסטית.',
    source: { url: 'https://zemachtech.co.il/wp-content/uploads/2026/03/%D7%9C%D7%9E%D7%92%D7%93%D7%9C%D7%99%D7%9D_%D7%A1%D7%95%D7%A4%D7%99-%D7%94%D7%A6%D7%A2%D7%95%D7%AA-%D7%9E%D7%97%D7%A7%D7%A8-%D7%9C%D7%A9%D7%95%D7%9C%D7%97%D7%9F-%D7%94%D7%9E%D7%A0%D7%92%D7%95-%D7%9C-2026_%D7%A0%D7%91%D7%95%D7%AA.pdf#page=31', en: 'Galpaz, mango growers’ research proposals 2026, pp. 31–32', he: 'גלפז, הצעות מחקר לשולחן המנגו 2026, עמ׳ 31–32' },
  },
  'רימון': {
    kind: 'net',
    en: 'Southern Arava R&D and the Volcani Center, 2012: 40% and 24% shade nets over four pomegranate varieties from fruit set. The 40% net almost stopped sunburn and the 24% net about halved it. Fruit weight and aril size did not change significantly; Emek fruit under nets had more aril browning.',
    he: 'מו״פ ערבה דרומית ומכון וולקני, 2012: רשתות הצללה של 40% ו-24% מעל ארבעה זני רימון מחנטה. רשת 40% כמעט מנעה צריבת שמש ורשת 24% הורידה אותה בכמחצית. משקל הפרי וגודל הגרגרים לא השתנו באופן מובהק; בזן עמק ברשת היו יותר השחמות גרגרים.',
    source: { url: 'https://aravard.org.il/wp-content/uploads/2013/10/pom-net-2012.pdf#page=15', en: 'Southern Arava R&D, pomegranate shade-net report, 2012', he: 'מו״פ ערבה דרומית, דוח רשתות הצללה ברימון, 2012' },
  },
  'אשכולית לבנה': {
    kind: 'net',
    en: 'Southern Israel, three summers (published 2005): reflective 30% and 60% shade screens over a commercial grapefruit grove. Shading did not significantly reduce fruit yield, and total yield and fruit size were little affected.',
    he: 'דרום הארץ, שלושה קיצים (פורסם ב-2005): מסכי הצללה מחזירי אור של 30% ו-60% מעל מטע אשכוליות מסחרי. ההצללה לא הורידה את יבול הפרי באופן מובהק, והיבול הכולל וגודל הפרי כמעט לא השתנו.',
    source: { url: 'https://doi.org/10.1016/j.scienta.2005.06.004', en: 'Cohen et al., Scientia Horticulturae 107, 2005', he: 'כהן ואחרים, Scientia Horticulturae 107, ‏2005' },
  },
  'עינבי מאכל שלחין ובעל': {
    kind: 'pv',
    en: 'Ma’ale Gilboa, 2024 harvest: table grapes under fixed solar panels against open rows. Vines under panels gave 5.3 kg each (panels along the rows) and 3.9 kg (across the rows), against 7.5 and 7.1 kg in the open rows, but the authors found no statistically significant difference because the field varied so much. One preliminary harvest.',
    he: 'מעלה גלבוע, בציר 2024: ענבי מאכל תחת פאנלים סולאריים קבועים לעומת שורות גלויות. גפנים תחת פאנלים נתנו 5.3 ק״ג לגפן (פאנלים לאורך השורות) ו-3.9 ק״ג (לרוחב השורות), לעומת 7.5 ו-7.1 ק״ג בשורות הגלויות, אך החוקרים לא מצאו הבדל מובהק סטטיסטית בגלל השונות הגדולה בשדה. בציר ראשוני אחד.',
    source: { url: 'https://magazine.isees.org.il/wp-content/uploads/2025/07/EE-Summer2025-p15-17.pdf', en: 'Bar-Yosef et al., Ecology & Environment, summer 2025, Table 2', he: 'בר-יוסף ואחרים, אקולוגיה וסביבה, קיץ 2025, טבלה 2' },
  },
  'אור': {
    kind: 'net',
    en: 'Volcani Center, 2007–2012: Orri mandarin trees under four coloured shade nets (13% to 25% shade) against uncovered trees. Over six years the netted trees carried 521 to 610 fruit each against 433 uncovered, and the authors report that yield followed fruit number.',
    he: 'מכון וולקני, 2007–2012: עצי מנדרינה אורי תחת ארבע רשתות הצללה צבעוניות (13% עד 25% הצללה) לעומת עצים גלויים. במשך שש שנים נשאו העצים ברשת 521 עד 610 פירות לעץ לעומת 433 בגלוי, והחוקרים מדווחים שהיבול הלך בעקבות מספר הפירות.',
    source: { url: 'https://doi.org/10.17660/ActaHortic.2020.1268.34', en: 'Dovjek et al., Acta Horticulturae 1268, 2020, pp. 265–270', he: 'דובייק ואחרים, Acta Horticulturae 1268, ‏2020, עמ׳ 265–270' },
  },
};

export const cropEvidence = crop => (crop && Object.hasOwn(CROP_EVIDENCE, crop)) ? CROP_EVIDENCE[crop] : null;
