// Candidate shortlist wording shared by the map, the field panel and the design page.
// The published shortlist: how many fields it holds and how many eligible fields were ranked to pick them.
// map.js and the design page set it from candidates.json (summary.published, summary.rankedEligible).
let SHORTLIST = { published: null, ranked: null }
// How many published fields share each data-readiness score (72 shared 100 on 26 Dec 2026), so a rank inside a tie is not read as a real order.
let TIES = new Map()
export function setShortlist(data) {
  const s = data?.summary
  if (s) SHORTLIST = { published: Number.isFinite(s.published) ? s.published : null, ranked: Number.isFinite(s.rankedEligible) ? s.rankedEligible : null }
  if (Array.isArray(data?.features)) { TIES = new Map(); for (const f of data.features) { const v = f?.properties?.screeningScore; if (Number.isFinite(v)) TIES.set(v, (TIES.get(v) || 0) + 1) } }
}
/** Fields in the shortlist with this same data-readiness score, this one included (null when unknown). */
export const tieCount = score => Number.isFinite(score) ? (TIES.get(score) ?? null) : null
/** "Data readiness 98.5/100", plus "shared by 24 fields" when tied. Readiness = how complete and recent the public record is, not suitability. */
export function readinessLabel(score, lang) {
  const he = lang === 'he', n = (v, d = 1) => Number(v).toLocaleString(he ? 'he-IL' : 'en-GB', { maximumFractionDigits: d })
  if (!Number.isFinite(score)) return he ? 'מוכנות נתונים: לא ידועה' : 'Data readiness: unknown'
  const k = tieCount(score)
  return he ? `מוכנות נתונים ${n(score)}/100${k > 1 ? ` · משותף ל־${n(k, 0)} חלקות` : ''}` : `Data readiness ${n(score)}/100${k > 1 ? ` · shared by ${n(k, 0)} fields` : ''}`
}
export const shortlistSize = () => SHORTLIST.published

/** "#1 of 500 shortlisted fields". Without a known shortlist size it says "in the shortlist" and never "nationally". */
export function rankLabel(rank, lang, short = false) {
  const he = lang === 'he', n = v => Number(v).toLocaleString(he ? 'he-IL' : 'en-GB'), of = SHORTLIST.published
  if (short) return of ? (he ? `מקום ${n(rank)} מתוך ${n(of)}` : `#${n(rank)} of ${n(of)}`) : (he ? `מקום ${n(rank)} ברשימה` : `#${n(rank)} in shortlist`)
  return of ? (he ? `מקום ${n(rank)} מתוך ${n(of)} לפי מוכנות נתונים` : `#${n(rank)} of ${n(of)} by data readiness`) : (he ? `מקום ${n(rank)} ברשימה לפי מוכנות נתונים` : `#${n(rank)} in the shortlist by data readiness`)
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

/** Mapped planning constraints on a candidate field, counted by how they touch it.
 *  Every hit counts as a flag to check: overlaps, edge contacts and streams that cross the field
 *  (Dima 26 Dec: 12 fields with only edge contacts or a crossing stream read "No flags found"). */
export function planningFlags(raw, lang) {
  const he = lang === 'he', t = (a, b) => he ? b : a, n = v => Number(v).toLocaleString(he ? 'he-IL' : 'en-GB')
  const hits = raw?.constraints?.hits || []
  const overlap = hits.filter(h => h.level === 'overlap' || h.check === 'failed').length
  const edge = hits.filter(h => h.level === 'edge_contact').length
  const crosses = hits.filter(h => h.level === 'crosses').length
  const agro = raw?.planningOverlap?.status
  const agroHit = agro && agro !== 'none'
  const checked = Boolean(raw?.constraints?.checkedAt)
  const total = hits.length + (agroHit ? 1 : 0)
  const parts = [
    overlap ? t(`${n(overlap)} overlap${overlap > 1 ? 's' : ''}`, overlap > 1 ? `${n(overlap)} חפיפות` : 'חפיפה אחת') : null,
    edge ? t(`${n(edge)} edge contact${edge > 1 ? 's' : ''}`, edge > 1 ? `${n(edge)} נגיעות בשוליים` : 'נגיעה אחת בשוליים') : null,
    crosses ? t(`${n(crosses)} stream${crosses > 1 ? 's' : ''} crossing`, crosses > 1 ? `${n(crosses)} נחלים חוצים` : 'נחל אחד חוצה') : null,
    agroHit ? t('overlaps an AGRO plan', 'חופף לתוכנית AGRO') : agro === 'none' ? t('no AGRO plan overlap', 'ללא חפיפה לתוכנית AGRO') : null,
  ].filter(Boolean)
  const value = !checked && !agro ? t('Not checked', 'לא נבדק')
    : total ? t(`${n(total)} to check`, `${n(total)} לבדיקה`)
    : t('None mapped', 'לא מופו סימונים')
  return { hits, total, overlap, edge, crosses, agroHit, checked, value, note: parts.join(' · ') }
}
