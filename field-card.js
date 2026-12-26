// Field card: the map's detail panel for a project record, laid out as a tabbed card
// (Overview, Farming, Energy, Sources). Every value comes from the published project record and
// the outcomes file; a missing value is shown as missing, never as zero.
import {claimLabel,evidenceStatusLabel,localityLabel,roleLabel} from './site-copy.js';
import {fmtDay} from './candidate-panel.js';
import {districtLabels,safeURL,stageClaim,evidenceFreshness,projectClaimFreshness} from './map-data.js';
import {projectLocationHTML,prose} from './map-detail.js';

const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const STAGE={operational:['Operational','פעיל'],construction:['Under construction','בהקמה'],under_construction:['Under construction','בהקמה'],permitting_procurement:['Permits and procurement','היתרים ורכש'],permits_procurement:['Permits and procurement','היתרים ורכש'],planning:['In planning','בתכנון'],planned:['Planned','מתוכנן'],research_pilot:['Research pilot','פיילוט מחקר'],pilot_operational:['Pilot operating','פיילוט פעיל'],commissioned:['Commissioned','הופעל'],announced:['Announced','הוכרז'],unknown:['Not established','לא נקבע']};
const PLAN={approved:['Plan approved','תוכנית מאושרת'],deposited:['Plan deposited','תוכנית בהפקדה'],in_process:['Plan in process','תוכנית בהליך']};
const CROP_HE={'table grapes':'ענבי מאכל','wine grapes':'ענבי יין','vineyards':'כרמים','lychee':'ליצ׳י','mango':'מנגו','avocado':'אבוקדו','citrus':'הדרים','field crops':'גידולי שדה','wheat':'חיטה','barley':'שעורה','triticale':'טריטיקלה','corn':'תירס','potatoes':'תפוחי אדמה','sweet potatoes':'בטטה','onion':'בצל','onions':'בצל','butternut squash':'דלעת ערמונים'};
const cropName=(c,lang)=>lang==='he'?(CROP_HE[c]||CROP_HE[String(c).split(' — ')[0]]||c):c.charAt(0).toUpperCase()+c.slice(1);
const link=(url,text,cls='')=>{const h=safeURL(url);return h?`<a${cls?` class="${cls}"`:''} href="${e(h)}" target="_blank" rel="noopener noreferrer">${e(text)} ↗</a>`:e(text);};
const claim=(p,prop)=>(p.claims||[]).find(c=>c.property===prop);

function capacityTile(p,t){
 const c=claim(p,'installation_capacity_storage')||claim(p,'installed_capacity')||claim(p,'planned_capacity');
 if(!c)return [t('Not published','לא פורסם'),t('No capacity claim in this record','אין נתון הספק ברשומה')];
 const v=c.value;
 if(v==null)return [c.evidenceStatus==='conflicting'?t('Unresolved','לא מוכרע'):t('Not published','לא פורסם'),c.evidenceStatus==='conflicting'?t('Sources give different bases','המקורות נותנים בסיסים שונים'):t('No value published','לא פורסם ערך')];
 if(typeof v==='string')return [v,c.property==='planned_capacity'?t('Planned, as reported','מתוכנן, לפי הדיווח'):t('As reported','לפי הדיווח')];
 const cap=v.capacity;const st=v.storage;
 return [cap?`${cap.value} ${cap.unit}`:'—',[st?`${t('storage','אגירה')} ${st.value} ${st.unit}`:null,t('reported, not verified as built','מדווח, לא אומת כבנוי')].filter(Boolean).join(' · ')];
}

export function fieldCardHTML(r,registry,lang,outcomes){
 const he=lang==='he',t=(a,b)=>he?b:a,p=r.raw,c=stageClaim(p);
 const day=v=>v?(fmtDay(v,lang)||e(v)):null;
 const src=id=>registry.sources?.find(s=>s.sourceId===id&&s.visibility!=='private');
 const name=he?p.nameOriginal||p.name:p.name;
 const district=r.districtKeys?.map(k=>districtLabels[k]?.[he?1:0]||k).join(' · ')||r.district;
 const locLine=[localityLabel(r,lang),district,p.site?.planningArea&&!he?p.site.planningArea:null].filter(Boolean).map(e).join(' · ');
 const stage=c?.value?.code?STAGE[c.value.code]?.[he?1:0]||c.value.label:t('Stage not established','שלב לא נקבע');
 const plan=(p.officialPlanLinks||[]).find(x=>x.officialStatus);
 const freshness=c?projectClaimFreshness(c):'unknown';
 const fresh={current:t('current','עדכני'),stale:t('needs re-checking','דורש בדיקה חוזרת'),time_bounded:t('time-bounded','מוגבל בזמן'),unknown:t('unknown','לא ידוע')}[freshness];
 const out=outcomes?.projects?.find(o=>o.projectId===r.id);
 const obs=out?.observations||[];const quant=obs.filter(o=>o.dataType==='quantitative');
 const crops=claim(p,'crop_groups')?.value||[];
 const [capV,capN]=capacityTile(p,t);
 const area=p.site?.officialBoundaryAreaDunam;
 const tile=(cls,label,value,note)=>`<div class="fc-tile ${cls}"><span class="fc-mini">${e(label)}</span><b>${e(value)}</b>${note?`<small>${e(note)}</small>`:''}</div>`;
 const tiles=[
  tile('crop',t('Crop','גידול'),crops.length?cropName(crops[0],lang):t('Not reported','לא דווח'),crops.length>1?t(`${crops.length-1} more reported`,`עוד ${crops.length-1} דווחו`):crops.length?'':t('No crop claim in this record','אין נתון גידול ברשומה')),
  tile('',t('PV capacity','הספק PV'),capV,capN),
  tile('',t('Site area','שטח האתר'),area?`${Number(area).toLocaleString(lang,{maximumFractionDigits:1})} ${t('dunam','דונם')}`:t('Not published','לא פורסם'),area?t('Official plan boundary','לפי גבול התוכנית הרשמית'):t('No plan boundary linked','לא קושר גבול תוכנית')),
  tile('',t('Measured results','תוצאות נמדדות'),quant.length?quant[0].displayValue:t('None published','לא פורסמו'),quant.length?quant[0].label:t('No outcome figure in this record','אין נתון תוצאה ברשומה'))
 ].join('');
 const tl=(p.timeline||[]).filter(x=>x.track!=='editorial').slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
 const trackLabel={official:t('Official record','רשומה רשמית'),actual:t('Reported on the ground','דווח בשטח')};
 const ladder=tl.length?`<ol class="fc-ladder">${tl.map((x,i)=>{const s=src(x.sourceId);return `<li class="${x.track}${i===tl.length-1?' now':''}"><time datetime="${e(x.date)}">${day(x.date)||t('Date unknown','מועד לא ידוע')}</time><span class="fc-track">${e(trackLabel[x.track]||x.track)}</span><p${he?' lang="en" dir="ltr"':''}>${e(x.label)}</p>${s?link(s.url,he?s.originalTitle||s.title:s.title,'fc-src'):''}</li>`;}).join('')}</ol>`:`<p class="minor">${t('No dated steps in this record yet.','אין עדיין שלבים מתוארכים ברשומה.')}</p>`;
 const measured=obs.length?obs.map(o=>`<div class="fc-evidence"><div class="fc-ev-top"><h4${he?' lang="en" dir="ltr"':''}>${e(o.label)}</h4><span class="fc-tag">${o.dataType==='quantitative'?t('Reported figure','נתון מדווח'):t('Observed','נצפה')}</span></div><p class="fc-big"${he?' lang="en" dir="ltr"':''}>${e(o.displayValue)}</p><p class="minor"${he?' lang="en" dir="ltr"':''}>${e(o.periodLabel||'')}${o.claimBoundary?` · ${e(o.claimBoundary)}`:''}</p>${(o.sourceIds||[]).map(src).filter(Boolean).map(s=>link(s.url,he?s.originalTitle||s.title:s.title,'fc-src')).join('')}</div>`).join(''):`<p class="minor">${t('No measured crop, water or power results are published in this record. That does not mean none exist.','לא פורסמו ברשומה תוצאות מדודות של יבול, מים או חשמל. אין בכך כדי לקבוע שאין כאלה.')}</p>`;
 const claimBlock=cl=>`<div class="evidence"><strong>${e(claimLabel(cl.property,lang))}</strong>${prose(cl.explanation,cl.explanationHe,lang)}<p>${e(evidenceStatusLabel(cl.evidenceStatus,lang))}${cl.observedAt?` · ${t('source dated','תאריך המקור')} ${day(cl.observedAt)}`:''}${cl.checkedAt?` · ${t('checked','נבדק')} ${day(cl.checkedAt)}`:''}</p>${(cl.evidence||[]).map(ev=>src(ev.sourceId)).filter(Boolean).map(s=>`<p>${link(s.url,he?s.originalTitle||s.title:s.title)}</p>`).join('')}</div>`;
 const gaps=[...(p.dataGaps||[]),...(out?.dataGaps||[])];
 const planPage=plan?.planNumber&&/^[0-9]+-[0-9]+$/.test(plan.planNumber)?`/plans/${encodeURIComponent(plan.planNumber)}/${he?'he/':''}`:null;
 const usedSources=[...new Set([...(p.claims||[]).flatMap(cl=>(cl.evidence||[]).map(ev=>ev.sourceId)),...tl.map(x=>x.sourceId),...obs.flatMap(o=>o.sourceIds||[])])].map(src).filter(Boolean);
 const englishLeft=he&&(!p.summaryHe||(p.claims||[]).some(cl=>!cl.explanationHe));
 return `<div class="field-card">
<div class="fc-head"><span class="fc-eyebrow">${t('Site profile / Project','פרופיל אתר / פרויקט')}</span><h2 id="detail-title">${e(name)}</h2><p class="fc-loc">${locLine}</p>
<div class="fc-badges"><span class="fc-badge stage">${e(t('Reported stage: ','השלב המדווח: ')+stage)}</span>${plan?`<span class="fc-badge plan">${e((PLAN[plan.officialStatus]||[plan.officialStatus,plan.officialStatusOriginal||plan.officialStatus])[he?1:0])}</span>`:''}</div>
<p class="fc-fresh">${c?.observedAt?`${t('Newest source','המקור החדש ביותר')}: ${day(c.observedAt)}`:''}${c?.checkedAt?` · ${t('Checked by SPFI','נבדק בידי SPFI')}: ${day(c.checkedAt)}`:''} · ${e(fresh)}</p></div>
<div class="fc-tabs" role="tablist" aria-label="${t('Field card sections','חלקי כרטיס השדה')}">${[['overview',t('Overview','סקירה')],['farming',t('Farming','חקלאות')],['energy',t('Energy','אנרגיה')],['sources',t('Sources','מקורות')]].map(([k,l],i)=>`<button type="button" role="tab" id="fc-tab-${k}" aria-controls="fc-${k}" aria-selected="${i===0}" data-fc-tab="${k}"${i?' tabindex="-1"':''}>${l}</button>`).join('')}</div>
<section class="fc-panel" id="fc-overview" role="tabpanel" aria-labelledby="fc-tab-overview"><div class="fc-tiles">${tiles}</div>${prose(p.summary,p.summaryHe,lang)}<h3>${t('Plan to power','מתכנון לייצור')}</h3>${ladder}<h3>${t('Measured results','תוצאות נמדדות')}</h3>${measured}</section>
<section class="fc-panel" id="fc-farming" role="tabpanel" aria-labelledby="fc-tab-farming" hidden><h3>${t('Crops reported','גידולים שדווחו')}</h3>${crops.length?`<ul class="fc-crops">${crops.map(x=>`<li>${e(cropName(x,lang))}</li>`).join('')}</ul>`:`<p class="minor">${t('No crop claim in this record.','אין נתון גידול ברשומה.')}</p>`}${['crop_groups','seasonal_crop_observation','pilot_configuration','project_scope'].map(k=>claim(p,k)).filter(Boolean).map(claimBlock).join('')}${obs.filter(o=>o.dimensionCode==='agricultural_output'||o.dimensionCode==='dual_land_use'||o.dimensionCode==='water_use').map(o=>`<div class="evidence"><strong${he?' lang="en" dir="ltr"':''}>${e(o.label)}</strong><p${he?' lang="en" dir="ltr"':''}>${e(o.displayValue)}</p><p${he?' lang="en" dir="ltr"':''}>${t('Method','שיטה')}: ${e(o.method)}</p></div>`).join('')}${projectLocationHTML(r,registry,lang)}</section>
<section class="fc-panel" id="fc-energy" role="tabpanel" aria-labelledby="fc-tab-energy" hidden>${c?claimBlock(c):''}${['installation_capacity_storage','installed_capacity','planned_capacity','historical_capacity_storage'].map(k=>claim(p,k)).filter(Boolean).map(claimBlock).join('')}<h3>${t('Organizations','ארגונים')}</h3>${(p.organizations||[]).map(o=>`<p><bdi>${e(o.name)}</bdi> — ${e(roleLabel(o.role,lang))}</p>`).join('')}${gaps.length?`<h3>${t('What SPFI does not know yet','מה SPFI עוד לא יודעת')}</h3><ul class="fc-gaps">${gaps.map(g=>`<li${he?' lang="en" dir="ltr"':''}>${e(g)}</li>`).join('')}</ul>`:''}</section>
<section class="fc-panel" id="fc-sources" role="tabpanel" aria-labelledby="fc-tab-sources" hidden><h3>${t('Evidence and limitations','ראיות ומגבלות')}</h3>${(p.claims||[]).map(claimBlock).join('')}<h3>${t('All sources in this card','כל המקורות בכרטיס')}</h3><ul class="fc-sources">${usedSources.map(s=>`<li>${link(s.url,he?s.originalTitle||s.title:s.title)}<span>${e(s.publisher||'')}${s.publicationDate?` · ${day(s.publicationDate)}`:''}</span></li>`).join('')}</ul>${englishLeft?`<p class="minor">חלק מהסברי הראיות מוצגים באנגלית, כפי שנכתבו; שמות ומקורות מוצגים כפי שפורסמו.</p>`:''}</section>
<div class="fc-foot"><button type="button" class="fc-primary" data-fc-tab="sources">${t('Evidence and sources','ראיות ומקורות')}</button>${planPage?`<a class="fc-secondary" href="${planPage}">${t('Plan page','עמוד התוכנית')}</a>`:''}</div>
</div>`;
}
