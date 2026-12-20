// Candidate shortlist wording shared by the map, the field panel and the design page.
// The published shortlist: how many fields it holds and how many eligible fields were ranked to pick them.
// map.js and the design page set it from candidates.json (summary.published, summary.rankedEligible).
let SHORTLIST = { published: null, ranked: null }
export function setShortlist(data) {
  const s = data?.summary
  if (s) SHORTLIST = { published: Number.isFinite(s.published) ? s.published : null, ranked: Number.isFinite(s.rankedEligible) ? s.rankedEligible : null }
}
export const shortlistSize = () => SHORTLIST.published

/** "#1 of 500 shortlisted fields". Without a known shortlist size it says "in the shortlist" and never "nationally". */
export function rankLabel(rank, lang, short = false) {
  const he = lang === 'he', n = v => Number(v).toLocaleString(he ? 'he-IL' : 'en-GB'), of = SHORTLIST.published
  if (short) return of ? (he ? `מקום ${n(rank)} מתוך ${n(of)}` : `#${n(rank)} of ${n(of)}`) : (he ? `מקום ${n(rank)} ברשימה` : `#${n(rank)} in shortlist`)
  return of ? (he ? `מקום ${n(rank)} מתוך ${n(of)} חלקות ברשימה המקוצרת` : `#${n(rank)} of ${n(of)} shortlisted fields`) : (he ? `מקום ${n(rank)} ברשימה המקוצרת` : `#${n(rank)} in the shortlist`)
}

/** How the shortlist was chosen, from candidates.json methodology (top N by screening score, no district quota). */
export function shortlistMethod(lang) {
  const he = lang === 'he', n = v => Number(v).toLocaleString(he ? 'he-IL' : 'en-GB'), { published: of, ranked } = SHORTLIST
  if (!of || !ranked) return he
    ? 'הרשימה המקוצרת כוללת את החלקות בעלות ציון הסינון הגבוה ביותר מבין החלקות הכשירות של משרד החקלאות, ללא מכסה לפי מחוז.'
    : 'The shortlist holds the highest-scoring of the eligible Ministry of Agriculture fields, with no district quota.'
  return he
    ? `איך נבחרו ${n(of)} החלקות: SPFI דירג ${n(ranked)} חלקות כשירות של משרד החקלאות (שטח פתוח מעובד, 20–250 דונם, מחוץ לשטחים שבהם תמ״א 1/24 אינה מתירה אגרו-וולטאיקה וללא חפיפה לתוכנית AGRO מעבר לשוליים) לפי צורה, שטח, עדכניות הרשומה, שלמות הנתונים ומרחק מתוכניות AGRO, ושמר את ${n(of)} בעלות הציון הגבוה ביותר. אין מכסה לפי מחוז, ואין זה מדגם אקראי.`
    : `How the ${n(of)} were chosen: SPFI ranked ${n(ranked)} eligible Ministry of Agriculture fields (cultivated open fields of 20–250 dunam, outside areas where TAMA 1/24 does not allow agrivoltaics, not overlapping a current AGRO plan beyond a small edge) on shape, area, record recency, data completeness and AGRO planning clearance, and kept the top ${n(of)}. There is no district quota, and it is not a random sample.`
}
