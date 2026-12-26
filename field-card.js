// Field card: the map's detail panel for a project record, built to the Living Fields field-card
// prototype (layout, classes and wording). Every value comes from the published project record and
// the outcomes file; a missing value is shown as missing, never as zero.
import {claimLabel,evidenceStatusLabel,localityLabel,roleLabel} from './site-copy.js';
import {fmtDay} from './candidate-panel.js';
import {districtLabels,safeURL,stageClaim,projectClaimFreshness} from './map-data.js';
import {projectLocationHTML} from './map-detail.js';

const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LF='/assets/living-fields/';
const STAGE={operational:['Reported operational','דווח כפעיל'],pilot_operational:['Reported pilot operating','דווח כפיילוט פעיל'],commissioned:['Reported commissioned','דווח כהופעל'],construction:['Reported under construction','דווח בהקמה'],under_construction:['Reported under construction','דווח בהקמה'],permitting_procurement:['Permits and procurement','היתרים ורכש'],permits_procurement:['Permits and procurement','היתרים ורכש'],planning:['In planning','בתכנון'],planned:['Planned','מתוכנן'],research_pilot:['Research pilot','פיילוט מחקר'],announced:['Announced','הוכרז'],unknown:['Stage not established','שלב לא נקבע']};
const PLAN={approved:['Plan approved','תוכנית מאושרת'],deposited:['Plan deposited','תוכנית בהפקדה'],in_process:['Plan in process','תוכנית בהליך']};
const CROP={'table grapes':['Table grapes','ענבי מאכל','grapes','#E9DDFC'],'wine grapes':['Wine grapes','ענבי יין','grapes','#E9DDFC'],'vineyards':['Vineyards','כרמים','grapes','#E9DDFC'],'lychee':['Lychee','ליצ׳י','apple','#FCE4D1'],'mango':['Mango','מנגו','mango','#FCE4D1'],'avocado':['Avocado','אבוקדו','avocado','#FCE4D1'],'citrus':['Citrus','הדרים','citrus','#FCE4D1'],'field crops':['Field crops','גידולי שדה','wheat','#F8EBC6'],'wheat':['Wheat','חיטה','wheat','#F8EBC6'],'barley':['Barley','שעורה','wheat','#F8EBC6'],'triticale':['Triticale','טריטיקלה','wheat','#F8EBC6'],'corn':['Corn','תירס','maize','#F8EBC6'],'potatoes':['Potatoes','תפוחי אדמה','roots','#E8F1D6'],'sweet potatoes':['Sweet potatoes','בטטה','roots','#E8F1D6'],'onion':['Onion','בצל','roots','#E8F1D6'],'onions':['Onions','בצל','roots','#E8F1D6'],'butternut squash':['Butternut squash','דלעת ערמונים','melon','#E8F1D6']};
const crop=c=>CROP[c]||CROP[String(c).split(' — ')[0]]||[c,c,'field-parcels','#fffef7'];
const icon=id=>`<img class="lf-ic" src="${LF}icons/${id}.svg" alt="">`;
const link=(url,text)=>{const h=safeURL(url);return h?`<a href="${e(h)}" target="_blank" rel="noopener noreferrer">${e(text)}</a>`:e(text);};
const claim=(p,prop)=>(p.claims||[]).find(c=>c.property===prop);
const T=(en,he)=>`data-en="${e(en)}" data-he="${e(he)}"`;

export function fieldCardHTML(r,registry,lang,outcomes){
 const he=lang==='he',t=(a,b)=>he?b:a,L=x=>x[he?1:0],p=r.raw,c=stageClaim(p);
 const day=v=>v?(fmtDay(v,lang)||e(v)):null;
 const src=id=>registry.sources?.find(s=>s.sourceId===id&&s.visibility!=='private');
 const srcTitle=s=>he?s.originalTitle||s.title:s.title;
 const en=he?' lang="en" dir="ltr"':'';
 const name=he?(p.site?.localityHe||localityLabel(r,lang)||p.nameOriginal||p.name):(p.site?.locality||p.name);
 const district=r.districtKeys?.map(k=>districtLabels[k]?.[he?1:0]||k).join(' · ')||r.district;
 const kind=t('Agrivoltaics','אגרו־וולטאי');
 const stageCode=c?.value?.code||'unknown';
 const plan=(p.officialPlanLinks||[]).find(x=>x.officialStatus);
 const freshness=c?projectClaimFreshness(c):'unknown';
 const out=outcomes?.projects?.find(o=>o.projectId===r.id);
 const obs=out?.observations||[];
 const crops=claim(p,'crop_groups')?.value||[];
 const c0=crops.length?crop(crops[0]):null;
 // tiles
 const capC=claim(p,'installation_capacity_storage')||claim(p,'installed_capacity')||claim(p,'planned_capacity');
 let capB,capS;const cv=capC?.value;
 if(!capC){capB=t('Not published','לא פורסם');capS=t('No capacity in this record','אין הספק ברשומה');}
 else if(cv==null){capB=capC.evidenceStatus==='conflicting'?t('Unresolved','לא מאומת'):t('Not published','לא פורסם');capS=capC.evidenceStatus==='conflicting'?t('Sources use different bases','המקורות בבסיסים שונים'):t('No value published','לא פורסם ערך');}
 else if(typeof cv==='string'){capB=cv;capS=t('Planned, as reported','מתוכנן, לפי דיווח');}
 else{capB=cv.capacity?`${cv.capacity.value} ${cv.capacity.unit}`:'—';capS=t('Reported, not verified as built','מדווח, לא אומת כבנוי');}
 const area=p.site?.officialBoundaryAreaDunam;const prec=p.site?.centroidPrecision;
 const bndB=area?`${Number(area).toLocaleString(lang,{maximumFractionDigits:1})} ${t('dunam','דונם')}`:prec==='parcel'?t('Plan area point','נקודה בשטח התוכנית'):prec==='locality'?t('Locality only','יישוב בלבד'):t('Point only','נקודה בלבד');
 const bndS=area?t('Official plan boundary','גבול התוכנית הרשמית'):t('Not a surveyed polygon','לא פוליגון מדוד');
 const water=obs.find(o=>o.dimensionCode==='water_use'&&o.dataType==='quantitative');
 const tile=(cls,style,ic,label,b,small)=>`<div class="tile${cls?' '+cls:''}"${style?` style="background:${style}"`:''}><div class="mini">${icon(ic)}<span>${e(label)}</span></div><b>${e(b)}</b><small>${e(small)}</small></div>`;
 const tiles=tile('',c0?c0[3]:'',c0?c0[2]:'field-parcels',t('CROP','גידול'),c0?L(c0):t('Not reported','לא דווח'),crops.length>1?t('Other crops reported','דווחו גידולים נוספים'):crops.length?t('Only crop reported','הגידול היחיד שדווח'):t('No crop in this record','אין גידול ברשומה'))
  +tile('','', 'solar-panels',t('PV CAPACITY','הספק PV'),capB,capS)
  +tile('','', 'field-parcels',t('FIELD BOUNDARY','גבול החלקה'),bndB,bndS)
  +tile('','', 'water',t('WATER SAVING','חיסכון במים'),water?water.displayValue:t('Not reported','לא נמדד'),water?(water.periodLabel||''):t('No water figure in this record','אין נתון מים ברשומה'));
 // plan to power: four steps
 const tl=(p.timeline||[]).filter(x=>x.track!=='editorial');
 const grid=tl.find(x=>x.track==='actual'&&/commercial operation date|connected|grid connection|register/i.test(x.label));
 const approved=plan?.officialStatus==='approved'?plan.officialStatusObservedAt:null;
 const opCodes=['operational','pilot_operational','commissioned'],buildCodes=['construction','under_construction','permitting_procurement','permits_procurement'];
 const now=opCodes.includes(stageCode)?3:buildCodes.includes(stageCode)?2:approved?1:0;
 const steps=[[t('Submitted','הוגש'),null],[t('Approved','אושר'),approved],[t('Build / grid','הקמה / רשת'),grid?.date],[t('Operating','פעיל'),opCodes.includes(stageCode)?c?.observedAt:null]];
 const stepHTML=steps.map(([lab,d],i)=>{const cls=i===now?'now':(d||i<now)?'done':'';const sub=i===3&&opCodes.includes(stageCode)?t('Reported','לפי דיווח'):d?day(d):i===0?'':i<now?t('Date unknown','מועד לא ידוע'):t('Not yet','עדיין לא');return `<div class="step${cls?' '+cls:''}"><b>${e(lab)}</b><span>${e(sub)}</span></div>`;}).join('');
 const stepNote=t(`Approval date from the planning register${grid?'; grid date from the Electricity Authority register entry in this record':''}. “Operating” is the reported stage, with its newest source dated ${day(c?.observedAt)||'—'}.`,`תאריך האישור ממרשם התכנון${grid?'; תאריך הרשת מרשומת רשות החשמל ברשומה':''}. ״פעיל״ הוא השלב המדווח, והמקור החדש ביותר מתוארך ל־${day(c?.observedAt)||'—'}.`);
 // measured agriculture
 const agri=obs.filter(o=>o.dimensionCode==='agricultural_output'&&o.dataType==='quantitative');
 const measured=agri.length?agri.map(o=>{const s=(o.sourceIds||[]).map(src).find(Boolean);return `<div class="evidence"><div class="evidence-top"><h3${en}>${e(o.label)}</h3><span class="tag">${t('ONE HARVEST','בציר אחד')}</span></div><div class="plot"${en}>${e(o.periodLabel||'')} · ${e(o.displayValue)}</div><div class="source"><span${en}>${e(o.claimBoundary||'')} </span>${s?link(s.url,srcTitle(s)+' →'):''}</div></div>`;}).join(''):`<div class="evidence"><div class="evidence-top"><h3>${t('No measured crop results','אין תוצאות גידול מדודות')}</h3><span class="tag">${t('NOT PUBLISHED','לא פורסם')}</span></div><div class="source">${t('No measured harvest or yield is published in this record. That does not mean none exists.','לא פורסם ברשומה יבול או בציר מדודים. אין בכך כדי לקבוע שאין כאלה.')}</div></div>`;
 // farming tab
 const art=c0?c0[2]:'field-parcels';
 const farmItems=[[t('Crops','גידולים'),crops.length?crops.map(x=>L(crop(x))).join(', ')+'.':t('No crop is reported in this record.','לא דווח גידול ברשומה.'),'']];
 agri.forEach(o=>farmItems.push([t('Measured harvest','בציר נמדד')+(o.periodLabel?` — ${o.periodLabel}`:''),`${o.displayValue}. ${o.method||''} ${o.claimBoundary||''}`,en]));
 ['seasonal_crop_observation','pilot_configuration','project_scope'].map(k=>claim(p,k)).filter(Boolean).forEach(cl=>farmItems.push([claimLabel(cl.property,lang),he?cl.explanationHe||cl.explanation:cl.explanation,he&&!cl.explanationHe?en:'']));
 farmItems.push([t('Water, light and quality','מים, אור ואיכות'),water?`${water.displayValue}. ${water.method||''}`:t('No verified irrigation, light or quality figure in this record. Missing results stay blank rather than zero.','אין ברשומה נתון מאומת של השקיה, אור או איכות. נתון חסר נשאר ריק ולא אפס.'),water?en:'']);
 // energy tab
 const energyItems=[[L(STAGE[stageCode]||[c?.value?.label||'—',c?.value?.label||'—']),c?`${he?c.explanationHe||c.explanation:c.explanation} (${t('newest source','המקור החדש ביותר')} ${day(c.observedAt)||'—'}; ${t('checked','נבדק')} ${day(c.checkedAt)||'—'})`:t('No reviewed stage claim.','אין טענת שלב שנבדקה.'),he&&c&&!c.explanationHe?en:'']];
 if(capC)energyItems.push([t('Capacity','הספק')+(capC.evidenceStatus==='conflicting'?t(': conflicting definitions',': הגדרות סותרות'):''),he?capC.explanationHe||capC.explanation:capC.explanation,he&&!capC.explanationHe?en:'']);
 const storage=cv&&typeof cv==='object'&&cv.storage?`${cv.storage.value} ${cv.storage.unit} (${cv.storage.qualifier||''})`:null;
 energyItems.push([t('Storage and grid','אגירה ורשת'),[storage?t(`Storage reported: ${storage}.`,`דווחה אגירה: ${storage}.`):null,grid?`${grid.label} (${day(grid.date)}).`:null,...(p.dataGaps||[]).filter(g=>/storage|grid|connection/i.test(g))].filter(Boolean).join(' ')||t('No storage or grid figure in this record. Planning approval does not show grid availability.','אין ברשומה נתון אגירה או רשת. אישור תוכנית אינו מעיד על זמינות רשת.'),en]);
 energyItems.push([t('Organizations','ארגונים'),(p.organizations||[]).map(o=>`${o.name} — ${roleLabel(o.role,lang)}`).join('; '),'']);
 // sources tab
 const used=[...new Set([...(p.claims||[]).flatMap(cl=>(cl.evidence||[]).map(ev=>ev.sourceId)),...tl.map(x=>x.sourceId),...obs.flatMap(o=>o.sourceIds||[])])].map(src).filter(Boolean);
 const recordURL=`/?lang=${lang}&layer=projects&record=${encodeURIComponent(r.id)}`;
 const sourceItems=`<article><b>${t('SPFI project record','רשומת פרויקט SPFI')}</b><p>${t(`Newest source: ${day(c?.observedAt)||'—'}; checked by SPFI ${day(c?.checkedAt)||'—'}. Evidence is ${({current:'current',stale:'stale and needs re-checking',time_bounded:'time-bounded',unknown:'of unknown age'})[freshness]}.`,`מקור אחרון: ${day(c?.observedAt)||'—'}; נבדק בידי SPFI ${day(c?.checkedAt)||'—'}. הראיה ${({current:'עדכנית',stale:'לא עדכנית ודורשת בדיקה חוזרת',time_bounded:'מוגבלת בזמן',unknown:'בגיל לא ידוע'})[freshness]}.`)}</p><a href="${recordURL}">${t('Open record →','פתיחת הרשומה ←')}</a></article>`
  +used.map(s=>`<article><b${he&&!s.originalTitle?en:''}>${e(srcTitle(s))}</b><p>${e(s.publisher||'')}${s.publicationDate?` · ${day(s.publicationDate)}`:''}${s.locator?` · <span${en}>${e(s.locator)}</span>`:''}</p>${link(s.url,t('Read the source →','קריאת המקור ←'))}</article>`).join('')
  +`<article><b>${t('Evidence gaps','פערי מידע')}</b><p${en}>${e([...(p.dataGaps||[]),...(out?.dataGaps||[])].join(' ')||t('None listed.','לא צוינו.'))}</p></article>`
  +(p.claims||[]).map(cl=>`<article><b>${e(claimLabel(cl.property,lang))} · ${e(evidenceStatusLabel(cl.evidenceStatus,lang))}</b><p${he&&!cl.explanationHe?en:''}>${e(he?cl.explanationHe||cl.explanation:cl.explanation)}</p></article>`).join('');
 const list=items=>`<div class="detail-list">${items.map(([b,txt,attr])=>`<article><b>${e(b)}</b><p${attr||''}>${e(txt)}</p></article>`).join('')}</div>`;
 const planPage=plan?.planNumber&&/^[0-9]+-[0-9]+$/.test(plan.planNumber)?`/plans/${encodeURIComponent(plan.planNumber)}/${he?'he/':''}`:null;
 const statusBadges=`<span class="badge${opCodes.includes(stageCode)?' op':''}">${e(L(STAGE[stageCode]||[c?.value?.label||'—',c?.value?.label||'—']))}</span>${plan?`<span class="badge">${e(L(PLAN[plan.officialStatus]||[plan.officialStatus,plan.officialStatusOriginal||plan.officialStatus]))}</span>`:''}`;
 return `<div class="field-card" data-record="${e(r.id)}"><div class="handle"></div><div class="card-head"><div class="topline"><span class="eyebrow">${t('SITE PROFILE / PROJECT','פרופיל אתר / פרויקט')}</span><div><button type="button" class="expand" data-fc-expand aria-label="${t('Expand or collapse card','הרחבה או כיווץ של הכרטיס')}">↕</button> <button type="button" class="close" data-fc-close aria-label="${t('Close field card','סגירת כרטיס השדה')}">×</button></div></div><h2 class="title" id="detail-title">${e(name)}</h2><div class="loc">${[district,p.site?.planningArea&&!he?p.site.planningArea:null,kind].filter(Boolean).map(e).join(' · ')}</div><div class="statuses">${statusBadges}</div><div class="fresh">${t('Source','מקור')}: ${day(c?.observedAt)||'—'} · ${t('Checked by SPFI','נבדק')}: ${day(c?.checkedAt)||'—'}</div></div>
<nav class="tabs" role="tablist">${[['overview',t('Overview','סקירה')],['farming',t('Farming','חקלאות')],['energy',t('Energy','אנרגיה')],['sources',t('Sources','מקורות')]].map(([k,l],i)=>`<button type="button" role="tab" class="${i?'':'active'}" aria-selected="${!i}" data-fc-tab="${k}">${l}</button>`).join('')}</nav>
<div class="card-body"><section data-fc-panel="overview"><div class="metrics">${tiles}</div><div class="section-title">${t('PLAN TO POWER','מתכנון לייצור')}</div><div class="timeline">${stepHTML}</div><div class="note">${e(stepNote)}</div><div class="section-title">${t('MEASURED AGRICULTURE','חקלאות נמדדת')}</div>${measured}</section>
<section data-fc-panel="farming" class="hide"><img class="illustration" src="${LF}covers/${art}.svg" alt=""><div class="cap">${t('Original Living Fields illustration, not a photograph of this site.','איור Living Fields מקורי, לא צילום האתר.')}</div>${list(farmItems)}${projectLocationHTML(r,registry,lang)}</section>
<section data-fc-panel="energy" class="hide">${list(energyItems)}</section>
<section data-fc-panel="sources" class="hide"><div class="detail-list">${sourceItems}</div><!--fc-actions--></section></div>
<div class="foot"><button type="button" class="primary" data-fc-tab="sources">${t('View evidence & sources','ראיות ומקורות')}</button>${planPage?`<a class="secondary" href="${planPage}">${t('Open record ↗','פתיחת רשומה ↗')}</a>`:`<a class="secondary" href="${recordURL}">${t('Open record ↗','פתיחת רשומה ↗')}</a>`}</div></div>`;
}
