// Field card: the map's detail panel for a project record, built to the Living Fields field-card
// prototype (layout, classes and wording). Every value comes from the published project record and
// the outcomes file; a missing value is shown as missing, never as zero.
import {claimLabel,evidenceStatusLabel,localityLabel,roleLabel,candidateRegionLabel,cropLabel} from './site-copy.js';
import {fmtDay} from './candidate-panel.js';
import {districtLabels,safeURL,stageClaim,projectClaimFreshness} from './map-data.js';
import {projectLocationHTML} from './map-detail.js';
import {localityEn as LOC_EN} from './locality-en.js';
import {planningFlags,readinessLabel} from './shortlist.js';
import {BANDS} from './env-overlay.js';

const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LF='/assets/living-fields/';
const STAGE={operational:['Reported operational','דווח כפעיל'],pilot_operational:['Reported pilot operating','דווח כפיילוט פעיל'],commissioned:['Reported commissioned','דווח כהופעל'],construction:['Reported under construction','דווח בהקמה'],under_construction:['Reported under construction','דווח בהקמה'],permitting_procurement:['Permits and procurement','היתרים ורכש'],permits_procurement:['Permits and procurement','היתרים ורכש'],planning:['In planning','בתכנון'],planned:['Planned','מתוכנן'],research_pilot:['Research pilot','פיילוט מחקר'],announced:['Announced','הוכרז'],unknown:['Stage not established','שלב לא נקבע']};
const PLAN={approved:['Plan approved','תוכנית מאושרת'],deposited:['Plan deposited','תוכנית בהפקדה'],in_process:['Plan in process','תוכנית בהליך']};
const CROP={'table grapes':['Table grapes','ענבי מאכל','grapes','#E9DDFC'],'wine grapes':['Wine grapes','ענבי יין','grapes','#E9DDFC'],'vineyards':['Vineyards','כרמים','grapes','#E9DDFC'],'lychee':['Lychee','ליצ׳י','apple','#FCE4D1'],'mango':['Mango','מנגו','mango','#FCE4D1'],'avocado':['Avocado','אבוקדו','avocado','#FCE4D1'],'citrus':['Citrus','הדרים','citrus','#FCE4D1'],'field crops':['Field crops','גידולי שדה','wheat','#F8EBC6'],'wheat':['Wheat','חיטה','wheat','#F8EBC6'],'barley':['Barley','שעורה','wheat','#F8EBC6'],'triticale':['Triticale','טריטיקלה','wheat','#F8EBC6'],'corn':['Corn','תירס','maize','#F8EBC6'],'potatoes':['Potatoes','תפוחי אדמה','roots','#E8F1D6'],'sweet potatoes':['Sweet potatoes','בטטה','roots','#E8F1D6'],'onion':['Onion','בצל','roots','#E8F1D6'],'onions':['Onions','בצל','roots','#E8F1D6'],'butternut squash':['Butternut squash','דלעת ערמונים','melon','#E8F1D6']};
const crop=c=>CROP[c]||CROP[String(c).split(' — ')[0]]||[c,c,'field-parcels','#fffef7'];
const icon=id=>`<img class="lf-ic" src="${LF}icons/${id}.svg" alt="">`;
const link=(url,text)=>{const h=safeURL(url);return h?`<a href="${e(h)}" target="_blank" rel="noopener noreferrer">${e(text)}</a>`:e(text);};
const claim=(p,prop)=>(p.claims||[]).find(c=>c.property===prop);
const RELATED={'project-maale-gilboa':{sourceId:'source-isees-2025-07-15',en:'Researchers measured the 2024 grape harvest on two plots under panels and in open control rows, five vines per treatment. Yields were lower under panels, but the differences were not statistically significant. The study does not show that its plots sit inside this plan, so its figures are not shown as this site\'s result.',he:'חוקרים מדדו את בציר 2024 בשתי חלקות מתחת לפאנלים ובשורות ביקורת פתוחות, חמש גפנים לכל טיפול. היבול היה נמוך יותר מתחת לפאנלים, אבל ההבדלים לא היו מובהקים סטטיסטית. המחקר אינו מראה שהחלקות שלו נמצאות בתוך התוכנית הזו, ולכן הנתונים שלו אינם מוצגים כתוצאה של האתר.'}};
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
 const rs=RELATED[r.id];const rsrc=rs?src(rs.sourceId):null;const related=rs&&rsrc?`<div class="evidence related"><div class="evidence-top"><h3>${t('Related site research','מחקר קשור באתר')}</h3><span class="tag">${t('NOT THIS PLAN','לא התוכנית הזו')}</span></div><div class="source">${e(t(rs.en,rs.he))} ${link(rsrc.url,(he?rsrc.originalTitle||rsrc.title:rsrc.title)+(rsrc.publicationDate?' · '+day(rsrc.publicationDate):'')+' →')}</div></div>`:'';
 const measured=agri.length?agri.map(o=>{const s=(o.sourceIds||[]).map(src).find(Boolean);return `<div class="evidence"><div class="evidence-top"><h3${en}>${e(o.label)}</h3><span class="tag">${t('ONE HARVEST','בציר אחד')}</span></div><div class="plot"${en}>${e(o.periodLabel||'')} · ${e(o.displayValue)}${s?.publicationDate?` · ${t('reported','דווח')} ${day(s.publicationDate)}`:''}</div><div class="source"><span${en}>${e(o.claimBoundary||'')} </span>${s?link(s.url,srcTitle(s)+' →'):''}</div></div>`;}).join('')+related:`<div class="evidence"><div class="evidence-top"><h3>${t('No measured crop results','אין תוצאות גידול מדודות')}</h3><span class="tag">${t('NOT PUBLISHED','לא פורסם')}</span></div><div class="source">${t('No measured harvest or yield is published in this record. That does not mean none exists.','לא פורסם ברשומה יבול או בציר מדודים. אין בכך כדי לקבוע שאין כאלה.')}</div></div>`;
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

// Same card shell for AGRO plan records and candidate fields (round 164). Each gets its own four tiles;
// nothing from a project record is shown on a record that is not linked to it, and a missing value stays
// "not in the record", never zero. The existing record panel moves into the second tab unchanged.
const tileHTML=(ic,label,b,small,style)=>`<div class="tile"${style?` style="background:${style}"`:''}><div class="mini">${icon(ic)}<span>${e(label)}</span></div><b>${e(b)}</b><small>${e(small)}</small></div>`;
function shell(lang,{id,eyebrow,title,loc,badges,fresh,note,tiles,middle,tab2,tab2label,sources,footLink,footLabel,footPrimary}){
 const he=lang==='he',t=(a,b)=>he?b:a;
 return `<div class="field-card" data-record="${e(id)}"><div class="handle"></div><div class="card-head"><div class="topline"><span class="eyebrow">${e(eyebrow)}</span><div><button type="button" class="expand" data-fc-expand aria-label="${t('Expand or collapse card','הרחבה או כיווץ של הכרטיס')}">↕</button> <button type="button" class="close" data-fc-close aria-label="${t('Close field card','סגירת כרטיס השדה')}">×</button></div></div><h2 class="title" id="detail-title">${e(title)}</h2><div class="loc">${loc}</div><div class="statuses">${badges}</div><div class="fresh">${fresh}</div></div>
<nav class="tabs" role="tablist">${[['overview',t('Overview','סקירה')],['record',tab2label],['sources',t('Sources','מקורות')]].map(([k,l],i)=>`<button type="button" role="tab" class="${i?'':'active'}" aria-selected="${!i}" data-fc-tab="${k}">${e(l)}</button>`).join('')}</nav>
<div class="card-body"><section data-fc-panel="overview">${note||''}<div class="metrics">${tiles}</div>${middle||''}</section>
<section data-fc-panel="record" class="hide"><div class="fc-legacy">${String(tab2).replace(/ id="detail-title"/g,'')}<!--fc-extra--></div></section>
<section data-fc-panel="sources" class="hide"><div class="detail-list">${sources}</div><!--fc-actions--></section></div>
<div class="foot${footPrimary?' foot-link-first':''}">${footPrimary&&footLink?`<a class="primary" href="${e(footLink)}">${e(footLabel)} <span aria-hidden="true">${he?'←':'→'}</span></a><button type="button" class="secondary" data-fc-tab="sources">${t('Evidence & sources','ראיות ומקורות')}</button>`:`<button type="button" class="primary" data-fc-tab="sources">${t('View evidence & sources','ראיות ומקורות')}</button>${footLink?`<a class="secondary" href="${e(footLink)}">${e(footLabel)}</a>`:''}`}</div></div>`;
}
const PLANSTAGE={'מאושרת':['Approved','מאושרת',true],'פרסום הפקדה בעיתונות':['Deposited for objections','הופקדה להתנגדויות'],'עמידה בתנאי סף':['Passed the threshold check','עמדה בתנאי הסף']};
const PLANSUB={'פורסם לאישור':['approval published','פורסם לאישור'],'הופק נוסח אישור':['approval text issued','הופק נוסח אישור'],'במילוי תנאים להפקדה':['meeting deposit conditions','במילוי תנאים להפקדה'],'בבדיקה תכנונית':['under planning review','בבדיקה תכנונית'],'בהפקדה':['open for objections','בהפקדה'],'בהליך אישור':['in the approval process','בהליך אישור'],'בהמתנה להכרעה':['awaiting a decision','בהמתנה להכרעה']};

export function planCardHTML(r,lang,inner,extra={}){
 const he=lang==='he',t=(a,b)=>he?b:a,day=v=>v?(fmtDay(v,lang)||v):null;
 const d=r.dates||{},st=PLANSTAGE[r.stage],sub=PLANSUB[r.sub];
 const linked=extra.spatial?.records?.find(x=>'plan-'+x.officialPlanId===r.id&&x.projectId)||null;
 const proj=linked?extra.projects?.find(p=>p.id===linked.projectId):null;
 const gridEv=proj?(proj.raw?.timeline||[]).find(x=>x.track==='actual'&&/Electricity Authority register|commercial operation date/i.test(x.label)):null;
 const read=day(r.retrievedAt?String(r.retrievedAt).slice(0,10):null)||'—';
 const area=r.area!=null?`${Number(r.area).toLocaleString(lang,{maximumFractionDigits:1})} ${t('dunam','דונם')}`:t('Not in the register','לא במרשם');
 const tiles=tileHTML('field-parcels',t('PLAN AREA','שטח התוכנית'),area,t(`AGRO register, read ${read}`,`מרשם AGRO, נקרא ${read}`))
  +tileHTML('solar-panels',t('PLANNED CAPACITY','הספק מתוכנן'),t('Not in the register','לא במרשם'),proj?t('The register has no MW field; see the linked project record','במרשם אין שדה הספק; ראו את רשומת הפרויקט המקושרת'):t('The register has no MW field','במרשם אין שדה הספק'))
  +tileHTML('flowers',t('STAGE','שלב תכנוני'),st?st[he?1:0]:r.stage||t('Unknown','לא ידוע'),r.date?t(`Status dated ${day(r.date)}`,`סטטוס מ־${day(r.date)}`):t('No status date in the register','אין תאריך סטטוס במרשם'))
  +tileHTML('grid',t('GRID EVIDENCE','אסמכתת רשת'),gridEv?t(`Grid ${day(gridEv.date)}`,`רשת ${day(gridEv.date)}`):t('None in our records','אין ברשומות שלנו'),gridEv?t('Electricity Authority register, via the linked project record','רשם רשות החשמל, דרך רשומת הפרויקט המקושרת'):t('Plan approval does not show grid availability','אישור תוכנית אינו מראה זמינות רשת'));
 const steps=[[t('Received','התקבלה'),d.received],[t('Deposit (gazette)','הפקדה ברשומות'),d.gazetteDeposit],[t('Deposit (press)','הפקדה בעיתונות'),d.pressDeposit],[t('Approval (gazette)','אישור ברשומות'),d.approval]];
 const last=steps.reduce((a,s,i)=>s[1]?i:a,-1);
 const stepHTML=steps.map(([lab,dt],i)=>{const cls=dt?(i===last?'now':'done'):'';const s=dt?day(dt):i===3&&r.sub==='הופק נוסח אישור'?t('Approval text issued; no gazette date yet','נוסח אישור הופק; עוד אין תאריך ברשומות'):t('No date in the register','אין תאריך במרשם');return `<div class="step${cls?' '+cls:''}"><b>${e(lab)}</b><span>${e(s)}</span></div>`;}).join('');
 const middle=`<div class="section-title">${t('PLANNING STEPS','שלבי התכנון')}</div><div class="timeline">${stepHTML}</div><div class="note">${e(t('Dates from the Planning Administration AGRO layer. A planning record shows what may be built, not what has been built.','תאריכים משכבת AGRO של מינהל התכנון. רשומת תכנון מראה מה מותר לבנות, לא מה נבנה.'))}</div>`
  +(proj?`<div class="section-title">${t('LINKED PROJECT','פרויקט מקושר')}</div><div class="evidence"><div class="evidence-top"><h3>${e(he?proj.nameHe||proj.name:proj.name)}</h3><span class="tag">${t('MATCHED','מקושר')}</span></div><div class="source">${t('SPFI matched this plan to a reviewed project record. Crop, capacity and results are on the project card.','SPFI קישרה את התוכנית לרשומת פרויקט שנבדקה. גידול, הספק ותוצאות מופיעים בכרטיס הפרויקט.')} <a href="/?lang=${lang}&layer=projects&record=${encodeURIComponent(proj.id)}">${t('Open the project card →','פתיחת כרטיס הפרויקט ←')}</a></div></div>`:'');
 const locs=String(r.locality||'').split(',').map(x=>x.trim()).filter(x=>x&&x!=='(חסר)');const name=(he?locs.join(', '):locs.map(x=>LOC_EN[x]||x).join(', '))||r.planNumber;
 const planPage=/^[0-9]+-[0-9]+$/.test(r.planNumber||'')?`/plans/${encodeURIComponent(r.planNumber)}/${he?'he/':''}`:null;
 const sources=`<article><b>${t('Israel Planning Administration, AGRO layer','מינהל התכנון, שכבת AGRO')}</b><p>${t(`Plan ${e(r.planNumber||'')}; read ${read}. For binding information use the official record on Mavat.`,`תוכנית ${e(r.planNumber||'')}; נקראה ${read}. למידע מחייב יש לפנות לרשומה במבא״ת.`)}</p>${r.url?link(r.url,t('Official record on Mavat →','הרשומה במבא״ת ←')):''}</article>`;
 return shell(lang,{id:r.id,eyebrow:t('SITE PROFILE / PLAN','פרופיל אתר / תוכנית'),title:name||r.planNumber,loc:[e(r.planNumber||''),t('AGRO planning record','רשומת תכנון AGRO')].join(' · '),badges:`<span class="badge${st?.[2]?' op':''}">${e(st?st[he?1:0]:r.stage||'—')}</span>${sub?`<span class="badge">${e(sub[he?1:0])}</span>`:''}`,fresh:`${t('Source','מקור')}: ${t('AGRO register','מרשם AGRO')} · ${t('read','נקרא')} ${read}`,tiles,middle,tab2:inner,tab2label:t('Record','רשומה'),sources,footLink:planPage,footLabel:t('Open plan page ↗','עמוד התוכנית ↗')});
}

export function candidateCardHTML(r,lang,inner,extra={}){
 const he=lang==='he',t=(a,b)=>he?b:a,raw=r.raw||{},day=(v,p)=>v?(fmtDay(v,lang,p)||v):null;
 const rec=day(raw.sourceRecordDate||raw.sourceUpdatedAt,raw.sourceRecordDatePrecision)||'—';
 const checked=day(raw.constraints?.checkedAt?String(raw.constraints.checkedAt).slice(0,10):null);
 const agro=raw.planningOverlap?.status;
 const g=raw.gridProximity;const band=BANDS;
 const cropName=cropLabel(raw,lang)||(he?raw.crop:raw.cropNameEn)||null;
 const area=raw.areaDunam!=null?`${Number(raw.areaDunam).toLocaleString(lang,{maximumFractionDigits:1})} ${t('dunam','דונם')}`:t('Not in the record','לא ברשומה');
 const pf=planningFlags(raw,lang);
 const flagNote=[pf.note,checked?t(`TAMA 1, 35 and 1/26 checked ${checked}`,`תמ״א 1, 35 ו־1/26 נבדקו ${checked}`):null].filter(Boolean).join(' · ')||t('Screening not run','הסינון לא בוצע');
 const tiles=tileHTML('field-parcels',t('FIELD AREA','שטח החלקה'),area,t(`Ministry of Agriculture record, ${rec}`,`רשומת משרד החקלאות, ${rec}`))
  +tileHTML(({cereals:'wheat',fruits:'apple',tubers_roots:'roots',maize:'maize',forages:'wheat',fruiting_vegetables:'tomato',leafy_vegetables:'leafy-greens',grain_legumes:'legumes'})[raw.cropShade?.group]||(raw.category==='הדרים בשטח פתוח'?'citrus':raw.category==='פרחים'?'flowers':'field-parcels'),t('CROP OR LAND USE','גידול או שימוש קרקע'),cropName||t('Not in the record','לא ברשומה'),t(`Recorded ${day(raw.cropRecordedAt,raw.cropRecordedAtPrecision)||rec}`,`נרשם ${day(raw.cropRecordedAt,raw.cropRecordedAtPrecision)||rec}`),({cereals:'#F8EBC6',maize:'#F8EBC6',forages:'#F8EBC6',fruits:'#FCE4D1',tubers_roots:'#E8F1D6',fruiting_vegetables:'#E8F1D6',leafy_vegetables:'#E8F1D6',grain_legumes:'#E8F1D6'})[raw.cropShade?.group]||'')
  +tileHTML('flowers',t('PLANNING FLAGS','סימוני תכנון'),pf.value,flagNote)
  +tileHTML('grid',t('GRID EVIDENCE','ראיות לחיבור לרשת'),t('Not in this record','לא ברשומה'),g?t(`No IEC likelihood class matched yet. Nearest mapped ≥110 kV line ${band[g.hvLineBand]?.[0]||g.hvLineBand} (OpenStreetMap)`,`עוד לא הותאם סיווג מפת חח״י. קו ≥110 ק״ו ממופה הקרוב: ${band[g.hvLineBand]?.[1]||g.hvLineBand} (OpenStreetMap)`):t('No IEC likelihood class matched yet','עוד לא הותאם סיווג מפת חח״י'));
 const note=`<div class="note"><b>${t('Candidate field — screening only.','חלקה מועמדת — בדיקה ראשונית בלבד.')}</b> ${e(t('This is a farm parcel picked for research, not a proposed project, a plan or a permit. Unknown values stay unknown, not zero.','זו חלקה חקלאית שנבחרה לצורכי מחקר, לא פרויקט מוצע, לא תוכנית ולא היתר. ערך לא ידוע נשאר לא ידוע, לא אפס.'))}</div>`;
 const ready=`<div class="section-title">${t('DATA READINESS','מוכנות נתונים')}</div><p class="fc-ready"><b>${e(readinessLabel(raw.screeningScore,lang))}</b></p><div class="note">${e(t('How complete and recent the public record is: shape, area, record date, missing fields and distance from AGRO plans. It is not a suitability rating.','עד כמה הרשומה הציבורית שלמה ועדכנית: צורה, שטח, תאריך הרשומה, שדות חסרים ומרחק מתוכניות AGRO. זה אינו דירוג התאמה.'))}</div>`;
 const unknown=`<div class="section-title">${t('WHAT SPFI DOES NOT KNOW YET','מה SPFI עוד לא יודע')}</div><ul class="fc-unknowns">${[t('Grid capacity, and an IEC likelihood class for this field','קיבולת רשת וסיווג סבירות של חח״י לחלקה זו'),t('Whether the farmer or landowner is interested','האם החקלאי או בעל הקרקע מעוניינים'),t('Soil, access and drainage on the ground','קרקע, גישה וניקוז בשטח'),t('How this crop yields under panels here; most trials are from other climates','איך הגידול מניב מתחת לפאנלים כאן; רוב הניסויים מאקלים אחר')].map(x=>`<li>${e(x)}</li>`).join('')}</ul>`;
 const lname=localityLabel(r,lang);const name=(!he&&LOC_EN[r.locality]||lname)||cropName;
 const sources=`<article><b>${t('Ministry of Agriculture and Food Security, agricultural parcels','משרד החקלאות וביטחון המזון, חלקות חקלאיות')}</b><p>${t(`Record dated ${rec}`,`רשומה מ־${rec}`)}</p>${raw.sourceUrl?link(raw.sourceUrl,t('Read the source →','קריאת המקור ←')):''}</article><article><b>${t('Planning Administration, TAMA 1, 35 and 1/26; AGRO layer','מינהל התכנון, תמ״א 1, 35 ו־1/26; שכבת AGRO')}</b><p>${t(`Checked ${checked||'—'}`,`נבדק ${checked||'—'}`)}</p></article><article><b>${t('Grid distances: OpenStreetMap contributors (ODbL)','מרחקי רשת: OpenStreetMap (ODbL)')}</b><p>${t('Distance bands to mapped lines, not connection capacity.','טווחי מרחק לקווים ממופים, לא קיבולת חיבור.')}</p></article>`;
 return shell(lang,{id:r.id,eyebrow:t('CANDIDATE FIELD — SCREENING ONLY','חלקה מועמדת — בדיקה ראשונית בלבד'),title:name||t('Candidate field','חלקה מועמדת'),loc:[cropName,candidateRegionLabel(r.district,lang)].filter(Boolean).map(e).join(' · '),badges:`<span class="badge">${t('Screening only','בדיקה ראשונית בלבד')}</span>${Number.isFinite(raw.screeningScore)?`<span class="badge">${t(`Data readiness ${raw.screeningScore}/100`,`מוכנות נתונים ${raw.screeningScore}/100`)}</span>`:''}`,fresh:`${t('Source','מקור')}: ${rec} · ${t('Checked by SPFI','נבדק')}: ${checked||'—'}`,note,tiles,middle:ready+unknown,tab2:inner,tab2label:t('Screening','סינון'),sources,footLink:`./design/?id=${encodeURIComponent(r.id)}&lang=${lang}`,footLabel:t('Explore 5 concepts','בחינת 5 קונספטים'),footPrimary:true});
}
