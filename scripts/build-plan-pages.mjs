// Builds one static, crawlable page per AGRO plan (English and Hebrew) plus an index in each language.
// Run: node scripts/build-plan-pages.mjs   (reads data/, writes plans/ and updates sitemap.xml)
import {readFileSync,writeFileSync,mkdirSync,rmSync,existsSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const SITE='https://agripv.spfi.co.il';
const SPFI='https://spfi.co.il';
const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const plans=read('data/plans.json');
const spatial=read('data/spatial.json');
const projects=read('data/projects.json').projects.filter(p=>p.publicationState==='published');
const loc=read('fields/locality-names-en.json');

// Locality names in English: CBS list first, then SPFI transliterations for names the CBS file spells differently.
const enName={};
for(const [k,v] of Object.entries(loc.names)) for(const part of k.split('\t')) enName[part.trim()]=v;
Object.assign(enName,{'אילת השחר':'Ayelet HaShahar','אל-עזי':'Al-Azi','אלמות':'Alumot','בטחה':'Bitha','דברת':'Daverat','כנרת':'Kinneret','מולדת בני ברית':'Moledet','מזרע':'Mizra','מסלות':'Mesilot','מעלה גלבע':"Ma'ale Gilboa",'מרחביה (קבוץ)':'Merhavia (kibbutz)','נגה':'Noga','נוה איתן':'Neve Eitan','נחל עז':'Nahal Oz','עין חרוד (אחוד)':'Ein Harod (Ihud)','עין חרוד (מאוחד)':'Ein Harod (Meuhad)','תמורים':'Timorim'});

const F=(p,k)=>{const v=p['AGRO_csv_'+k];return v==null||v==='(חסר)'||v===''?null:v;};
const list=v=>v?String(v).split(',').map(s=>s.trim()).filter(Boolean):[];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=ms=>ms?new Date(ms).toISOString().slice(0,10):null;
const MONTHS_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTHS_HE=['בינואר','בפברואר','במרץ','באפריל','במאי','ביוני','ביולי','באוגוסט','בספטמבר','באוקטובר','בנובמבר','בדצמבר'];
const fmtDay=(d,lang)=>{if(!d)return null;const [y,m,dd]=d.split('-').map(Number);return lang==='he'?`${dd} ${MONTHS_HE[m-1]} ${y}`:`${dd} ${MONTHS_EN[m-1]} ${y}`;};
const num=(n,lang)=>Number(n).toLocaleString(lang==='he'?'he-IL':'en-US',{maximumFractionDigits:1});

const statusInfo={
 'מאושרת':{key:'approved',en:'approved',he:'מאושרת',tone:'#17664d'},
 'פרסום הפקדה בעיתונות':{key:'deposited',en:'deposited for public objections',he:'הופקדה להתנגדויות',tone:'#153eeb'},
 'עמידה בתנאי סף':{key:'threshold',en:'passed the initial threshold check',he:'עמדה בתנאי הסף',tone:'#8a6d00'},
};
const subEn={'פורסם לאישור':'approval published','במילוי תנאים להפקדה':'meeting the conditions for deposit','בבדיקה תכנונית':'under planning review','בהפקדה':'open for objections','בהליך אישור':'in the approval process','הופק נוסח אישור':'approval text issued','בהמתנה להכרעה':'awaiting a decision'};
const authEn={'מחוזית':'District planning committee','ארצית':'National planning'};
const typeEn={'מפורטת':'Detailed plan','תמ"א':'National outline plan','תשתית לאומית':'National infrastructure plan'};
const subTypeEn={'תכנית מתאר מקומית':'Local outline plan','תכנית מפורטת':'Detailed plan','תכנית מתאר ארצית':'National outline plan','תכנית מתאר מקומית בסמכות ארצית לפי תיקון 132 לחוק':'Local outline plan under national authority (amendment 132)','תכנית לתשתית לאומית':'National infrastructure plan'};
const distInfo={'צפון':['Northern District','מחוז צפון'],'דרום':['Southern District','מחוז דרום'],'חיפה':['Haifa District','מחוז חיפה'],'ירושלים':['Jerusalem District','מחוז ירושלים'],'מרכז':['Central District','מחוז מרכז']};

const completedSet=new Set((plans.amendments||[]).flatMap(a=>a.completed||[]));
const addedSet=new Set((plans.amendments||[]).flatMap(a=>a.added||[]).filter(n=>!completedSet.has(n)));
const instEn={'צפון':'Northern District committee','דרום':'Southern District committee','חיפה':'Haifa District committee','ירושלים':'Jerusalem District committee','מרכז':'Central District committee','מטה':'Planning Administration headquarters'};
const fullAmend=(plans.amendments||[]).filter(a=>!a.completed);
const regAt=fullAmend.at(-1)?.registerReadAt?.slice(0,10)||plans.retrievedAt?.slice(0,10);
const readAtBy={};for(const a of plans.amendments||[])for(const n of a.completed||[])readAtBy[n]=a.registerReadAt.slice(0,10);
const lastRead=[regAt,...Object.values(readAtBy)].sort().at(-1);
const readOf=r=>readAtBy[r.planNumber]||regAt;
const spatialBy=Object.fromEntries(spatial.records.map(r=>[r.officialPlanId,r]));
const projectBy=Object.fromEntries(projects.map(p=>[p.projectId,p]));

const slugOf=(planNumber,mainId)=>/^[0-9]+-[0-9]+$/.test(planNumber||'')?planNumber:'p'+mainId;

function centroid(g){const pts=[];const walk=c=>typeof c[0]==='number'?pts.push(c):c.forEach(walk);if(g)walk(g.coordinates);if(!pts.length)return null;let x=0,y=0;for(const p of pts){x+=p[0];y+=p[1];}return [+(x/pts.length).toFixed(5),+(y/pts.length).toFixed(5)];}

const records=plans.features.map(f=>{
 const p=f.properties;const mainId=String(F(p,'מספר_תכנית_ראשי'));const planNumber=F(p,'מספר_תכנית');
 const stage=F(p,'סטטוס_דשבורד');const locs=list(F(p,'ישובים'));const dists=list(F(p,'מחוזות'));const regions=list(F(p,'מרחבי_תכנון'));
 const golan=regions.length===1&&regions[0]==='גולן';
 const national=dists.length>1;
 return {f,p,mainId,planNumber,slug:slugOf(planNumber,mainId),name:F(p,'שם_תכנית'),stage,st:statusInfo[stage]||{key:'other',en:stage,he:stage,tone:'#59656e'},sub:F(p,'סטטוס_משני'),
  locs,locsEn:locs.map(l=>enName[l]||null),dists,regions,golan,national,
  distEn:golan?'Golan Heights':national?'several districts':distInfo[dists[0]]?.[0]||dists[0]||null,
  distHe:golan?'רמת הגולן':national?'כמה מחוזות':distInfo[dists[0]]?.[1]||dists[0]||null,
  area:F(p,'סהכ_מוצע'),url:F(p,'קישור_לתכנית'),type:F(p,'סוג_תכנית'),subType:F(p,'תת_סוג_תכנית'),auth:F(p,'סמכות'),inst:F(p,'מוסד_תכנון'),uses:list(F(p,'יעודי_קרקע')),
  dates:{received:day(F(p,'תאריך_קבלת_תכנית')),gazetteDeposit:day(F(p,'תאריך_הפקדה_ברשומות')),pressDeposit:day(F(p,'תאריך_פרסום_הפקדה_בעיתון')),approval:day(F(p,'תאריך_פרסום_אישור_ברשומות')),status:day(F(p,'תאריך_עדכון_סטטוס'))},
  partial:addedSet.has(planNumber),c:centroid(f.geometry),spatial:spatialBy[mainId]||null};
});

const labelEn=r=>r.national?'National outline plan':(r.locsEn.filter(Boolean).join(', ')||(r.locs.length?r.locs.join(', '):null)||r.regions.join(', ')||'Unnamed site');
const labelHe=r=>r.national?'תוכנית מתאר ארצית':(r.locs.join(', ')||r.regions.join(', ')||'אתר ללא שם');
const pageURL=(r,lang)=>`${SITE}/plans/${r.slug}/${lang==='he'?'he/':''}`;
const mapURL=(lang,layer,record)=>`${SITE}/?lang=${lang}&layer=${layer}&record=${encodeURIComponent(record)}`;

const css=`:root{--ink:#152029;--muted:#59656e;--line:#dce1df;--paper:#f6f7f3;--blue:#153eeb;--green:#17664d;--yellow:#ffe050;--bg:#fff}
@media (prefers-color-scheme:dark){:root{--ink:#e8ecee;--muted:#a3aeb5;--line:#2c3337;--paper:#1c2124;--bg:#15191b;--blue:#8aa2ff;--green:#6fcf97}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 'DM Sans','Assistant',system-ui,'Segoe UI',Arial,sans-serif}
main{max-width:860px;margin:0 auto;padding:20px 18px 48px}a{color:var(--blue)}
.top{display:flex;justify-content:space-between;gap:12px;align-items:center;font-size:14px;border-bottom:1px solid var(--line);padding:10px 18px}
.top .brand{font-weight:700;color:var(--ink);text-decoration:none}.crumbs{font-size:13px;color:var(--muted);margin:0 0 6px}.crumbs a{color:var(--muted)}
h1{font-size:28px;line-height:1.25;margin:4px 0 10px}h2{font-size:19px;margin:30px 0 10px}.lead{font-size:17px}
.official{color:var(--muted);font-size:14px}.figs{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin:18px 0}
.fig{background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:12px 14px}.fig b{display:block;font-size:22px;line-height:1.2}.fig span{font-size:13px;color:var(--muted)}
.badge{display:inline-block;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:600;color:#fff}
.steps{list-style:none;padding:0;margin:8px 0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.steps li{border-top:4px solid var(--line);padding:8px 4px 0;font-size:13.5px}.steps li.done{border-color:var(--green)}.steps li b{display:block;font-size:14px}.steps li span{color:var(--muted)}
@media (max-width:620px){.steps{grid-template-columns:1fr 1fr}}
.outline{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.outline svg{width:220px;height:220px;background:var(--paper);border:1px solid var(--line);border-radius:10px}
dl{display:grid;grid-template-columns:minmax(140px,220px) 1fr;gap:6px 14px;margin:0}dt{color:var(--muted);font-size:14px}dd{margin:0}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}.actions a{border:1px solid var(--line);border-radius:8px;padding:8px 12px;text-decoration:none;font-weight:600}
.unknown{background:var(--paper);border-inline-start:4px solid var(--yellow);padding:12px 14px;border-radius:6px}
ul.plans{list-style:none;padding:0;margin:0}ul.plans li{padding:7px 0;border-bottom:1px solid var(--line)}ul.plans li span{color:var(--muted);font-size:14px}
.bar{display:flex;height:22px;border-radius:6px;overflow:hidden;margin:8px 0 4px}.bar i{display:block}.legend{display:flex;flex-wrap:wrap;gap:14px;font-size:14px}.legend i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-inline-end:6px}
footer{border-top:1px solid var(--line);margin-top:36px;padding-top:14px;font-size:13px;color:var(--muted)}`;

function outlineSVG(r,lang){
 const g=r.f.geometry;if(!g)return '';const rings=[];const take=c=>typeof c[0][0]==='number'?rings.push(c):c.forEach(take);take(g.coordinates);
 let minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;const k=Math.cos((r.c?.[1]||31.5)*Math.PI/180);
 for(const ring of rings)for(const [x,y] of ring){const X=x*k;minX=Math.min(minX,X);maxX=Math.max(maxX,X);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 const w=maxX-minX,h=maxY-minY,s=180/Math.max(w,h,1e-9),ox=(200-w*s)/2,oy=(200-h*s)/2;
 const d=rings.map(ring=>'M'+ring.map(([x,y])=>`${((x*k-minX)*s+ox).toFixed(1)},${((maxY-y)*s+oy).toFixed(1)}`).join('L')+'Z').join('');
 const widthM=Math.round(w*111320),heightM=Math.round(h*110574);
 const title=lang==='he'?`קווי המתאר של התוכנית, כ־${num(widthM,'he')} על ${num(heightM,'he')} מטר`:`Outline of the plan, about ${num(widthM,'en')} by ${num(heightM,'en')} metres`;
 return `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(title)}"><title>${esc(title)}</title><path d="${d}" fill="#17664d" fill-opacity=".28" stroke="#17664d" stroke-width="1.5" fill-rule="evenodd"/></svg><p class="official">${esc(title)}. ${lang==='he'?'צפון למעלה. קווי המתאר משכבת AGRO; אינם קביעה של זכויות בקרקע.':'North is up. Outline from the AGRO layer; not a land-rights determination.'}</p>`;
}

const steps=[['received','Plan received','התוכנית התקבלה'],['gazetteDeposit','Deposit in the official gazette','הפקדה ברשומות'],['pressDeposit','Deposit published in newspapers','פרסום ההפקדה בעיתונות'],['approval','Approval published in the gazette','פרסום האישור ברשומות']];

function watchLine(r,lang){
 const w=r.spatial?.constructionWatch;const proj=r.spatial?.projectId?projectBy[r.spatial.projectId]:null;const out=[];
 if(proj){const nm=lang==='he'?proj.nameOriginal||proj.name:proj.name;out.push(lang==='he'?`SPFI מקשרת את התוכנית ל<a href="${esc(mapURL('he','projects',proj.projectId))}">${esc(nm)}</a> במפה.`:`SPFI links this plan to <a href="${esc(mapURL('en','projects',proj.projectId))}">${esc(nm)}</a> on the map.`);}
 if(w&&(w.category==='observed_physical'||w.category==='preconstruction_signal')){
  const stageEn={operational:'operating',construction:'under construction',preconstruction:'before construction'}[w.stage]||w.stage;
  const stageHe={operational:'פעיל',construction:'בהקמה',preconstruction:'לפני הקמה'}[w.stage]||w.stage;
  out.push(lang==='he'?`ראיה שנבדקה מתארת את האתר כ${esc(stageHe)}; המקור מתוארך ל־${esc(fmtDay(w.observedAt,'he'))} ונבדק ב־${esc(fmtDay(w.checkedAt,'he'))}.`:`Reviewed evidence describes the site as ${esc(stageEn)}; the source is dated ${esc(fmtDay(w.observedAt,'en'))} and was checked on ${esc(fmtDay(w.checkedAt,'en'))}.`);
 }
 return out.length?`<h2>${lang==='he'?'מה ידוע על האתר בשטח':'What is known on the ground'}</h2><p>${out.join(' ')}</p>`:'';
}

function nearby(r,lang){
 const same=records.filter(o=>o!==r&&!o.national&&(o.regions.some(x=>r.regions.includes(x))||(!r.regions.length&&o.dists[0]===r.dists[0])));
 const pool=(same.length>=3?same:records.filter(o=>o!==r&&!o.national&&o.dists[0]===r.dists[0])).slice().sort((a,b)=>(b.area||0)-(a.area||0)).slice(0,6);
 if(!pool.length)return '';
 return `<h2>${lang==='he'?'תוכניות נוספות באזור':'Other plans in the area'}</h2><ul class="plans">${pool.map(o=>`<li><a href="${esc(pageURL(o,lang))}">${esc(lang==='he'?labelHe(o):labelEn(o))}</a> <span>· ${esc(o.planNumber||'')} · ${o.area?num(o.area,lang)+(lang==='he'?' דונם':' dunam'):''} · ${esc(lang==='he'?o.st.he:o.st.en)}</span></li>`).join('')}</ul>`;
}

function head({lang,title,desc,url,alt,ld}){
 return `<!doctype html>
<html lang="${lang}" dir="${lang==='he'?'rtl':'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${alt.en}"><link rel="alternate" hreflang="he" href="${alt.he}"><link rel="alternate" hreflang="x-default" href="${alt.en}">
<link rel="icon" href="/favicon.svg">
<meta property="og:site_name" content="AgriPV Israel"><meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="${lang==='he'?'he_IL':'en_US'}"><meta property="og:image" content="${SITE}/${lang==='he'?'agripv-preview-he.png':'agripv-preview.png'}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>
<style>${css}</style></head><body>
<div class="top"><a class="brand" href="${lang==='he'?SITE+'/?lang=he':SITE+'/'}">${lang==='he'?'AgriPV ישראל':'AgriPV Israel'}</a><a href="${lang==='he'?alt.en:alt.he}" hreflang="${lang==='he'?'en':'he'}" lang="${lang==='he'?'en':'he'}">${lang==='he'?'English':'עברית'}</a></div><main>`;
}
const foot=(lang,at=regAt)=>`<footer>${lang==='he'?`מקור: מינהל התכנון, שכבת AGRO, נקראה ב־${fmtDay(at,'he')}. למידע מחייב יש לפנות לרשומה הרשמית במבא״ת. שמות היישובים: הלמ״ס, קובץ היישובים 2023. עמוד של <a href="${SPFI}/he/">SPFI</a>.`:`Source: Israel Planning Administration (מינהל התכנון), AGRO layer, read on ${fmtDay(at,'en')}. For authoritative or legally binding information, use the official record on Mavat. Locality names: Israel Central Bureau of Statistics, Localities 2023; some spellings by SPFI. A page by <a href="${SPFI}/en/">SPFI</a>.`}</footer></main></body></html>\n`;

function planPage(r,lang){
 const he=lang==='he';const nameL=he?labelHe(r):labelEn(r);const st=r.st;const url=pageURL(r,lang);const alt={en:pageURL(r,'en'),he:pageURL(r,'he')};
 const areaTxt=r.area?num(r.area,lang):null;const stDate=fmtDay(r.dates.status,lang);
 // Hebrew titles stay within 60 characters so search results show them whole (Sam's round 178):
 // the full title where it fits, then shorter forms; the description still names the plan type.
 const fit=c=>c.find(x=>x.length<=60)||c[c.length-1];
 const title=r.national?(he?fit([`${nameL} ${r.planNumber} במרשם האגרו־וולטאי: ${st.he} | AgriPV ישראל`,`${nameL} ${r.planNumber} במרשם האגרו־וולטאי: ${st.he}`]):`${nameL} ${r.planNumber} in the AgriPV register: ${st.en} | AgriPV Israel`):he?fit([`תוכנית אגרו־וולטאית ${nameL} ${r.planNumber}: ${st.he} | AgriPV ישראל`,`${nameL} ${r.planNumber}: ${st.he} | AgriPV`,`${nameL} ${r.planNumber} | AgriPV`]):`${nameL} agrivoltaic plan ${r.planNumber}: ${st.en} | AgriPV Israel`;
 const desc=he?`תוכנית אתר אגרו־וולטאי ${nameL}${areaTxt?`, ${areaTxt} דונם`:''}${r.distHe?`, ${r.distHe}`:''}. סטטוס רשמי: ${st.he}${stDate?` (${stDate})`:''}. מועדים, קווי מתאר, מפה וקישור לרשומה הרשמית.`:`Agrivoltaic (AgriPV) site plan ${r.planNumber} at ${nameL}${areaTxt?`, ${areaTxt} dunam`:''}${r.distEn?` in the ${r.distEn}`:''}. Official status: ${st.en}${stDate?` (${stDate})`:''}. Dates, outline, map and the official record.`;
 const ld={'@context':'https://schema.org','@graph':[{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:he?'AgriPV ישראל':'AgriPV Israel',item:he?SITE+'/he/':SITE+'/'},{'@type':'ListItem',position:2,name:he?'כל התוכניות':'All plans',item:`${SITE}/plans/${he?'he/':''}`},{'@type':'ListItem',position:3,name:`${nameL} ${r.planNumber}`,item:url}]},
  // Sam's round 184: the page is about a planning record (a document), which is about a proposed site.
  // The national framework covers Israel, so it gets no point. No capacity, owner or build date is asserted.
  {'@type':'WebPage','@id':url+'#page',name:title,url,inLanguage:lang,dateModified:readOf(r),isPartOf:{'@type':'WebSite','@id':SITE+'/#website',name:'AgriPV Israel',url:SITE+'/'},mainEntity:{'@id':url+'#planning-record'}},
  {'@type':'CreativeWork','@id':url+'#planning-record',name:r.national?`${nameL} ${r.planNumber}`:`${nameL} ${he?'תוכנית אגרו־וולטאית':'agrivoltaic site plan'} ${r.planNumber}`,identifier:r.planNumber,inLanguage:'he',url,...(r.url?{isBasedOn:r.url}:{}),
   description:he?`רשומת תכנון: ${st.he}${stDate?` (סטטוס מ־${stDate})`:''}. אינה ראיה להקמה או להפעלה.`:`Planning record: ${st.en}${stDate?` (status dated ${stDate})`:''}. Not proof of construction or operation.`,
   ...(r.national?{spatialCoverage:{'@type':'Place',name:he?'ישראל':'Israel'}}:{about:{'@id':url+'#proposed-site'}})},
  ...(r.national?[]:[{'@type':'Place','@id':url+'#proposed-site',name:`${nameL} ${he?'תוכנית':'plan'} ${r.planNumber}`,...(r.c?{geo:{'@type':'GeoCoordinates',latitude:r.c[1],longitude:r.c[0]}}:{})}])]};
 const lead=he
  ?`זו רשומת התכנון הרשמית של תוכנית לאתר אגרו־וולטאי${areaTxt?` בשטח ${areaTxt} דונם`:''}${r.locs.length&&!r.national?` ב${esc(r.locs.join(', '))}`:''}${r.regions.length===1?`, במרחב התכנון ${esc(r.regions[0])}`:''}${r.distHe?` (${esc(r.distHe)})`:''}. מינהל התכנון מסווג אותה כ״${esc(r.stage)}״${r.sub?`, ${esc(r.sub)}`:''}${stDate?`, בסטטוס מ־${esc(stDate)}`:''}. רשומת תכנון מראה מה מותר לבנות, לא מה נבנה.`
  :`This is the official planning record for an agrivoltaic site plan${areaTxt?` of ${areaTxt} dunam`:''}${r.locsEn.length&&!r.national?` at ${esc(nameL)}`:''}${r.distEn?`, ${r.golan||r.national?'':'in the '}${esc(r.distEn)}`:''}. The Planning Administration lists it as ${esc(r.stage)} (${esc(st.en)})${r.sub?`, ${esc(r.sub)} (${esc(subEn[r.sub]||'')})`:''}${stDate?`, with the status dated ${esc(stDate)}`:''}. A planning record shows what may be built, not what has been built.`;
 const figs=[[`<span class="badge" style="background:${st.tone}">${esc(he?st.he:st.en)}</span>`,he?'סטטוס רשמי':'Official status'],[areaTxt?`${areaTxt}`:'—',he?'דונם בתוכנית':'dunam in the plan'],[stDate||'—',he?'תאריך הסטטוס':'Status date'],[esc((he?r.distHe:r.distEn)||'—'),he?'מחוז':'District']];
 const stepsHTML=`<ol class="steps">${steps.map(([k,en,heL])=>`<li class="${r.dates[k]?'done':''}"><b>${he?heL:en}</b><span>${r.dates[k]?esc(fmtDay(r.dates[k],lang)):k==='approval'&&r.sub==='הופק נוסח אישור'?(he?'נוסח האישור הופק; תאריך הפרסום ברשומות עוד לא במרשם':'approval text issued; gazette date not yet in the register'):r.partial?(he?'לא בתמצית שבידינו':'not in our extract'):(he?'אין תאריך':'no date')}</span></li>`).join('')}</ol>`;
 const det=[[he?'שם רשמי':'Official name (Hebrew)',r.name&&`<span lang="he" dir="rtl">${esc(r.name)}</span>`],[he?'מספר תוכנית':'Plan number',esc(r.planNumber)],[he?'סוג תוכנית':'Plan type',r.subType&&(he?esc(r.subType):`${esc(subTypeEn[r.subType]||typeEn[r.type]||'')} <span lang="he" class="official">(${esc(r.subType)})</span>`)],[he?'סמכות':'Approving authority',r.auth&&(he?esc(r.auth):`${esc(authEn[r.auth]||r.auth)}`)],[he?'מוסד תכנון':'Planning institution',r.inst&&(he?esc(r.inst):esc(instEn[r.inst]||r.inst))],[he?'מרחב תכנון':'Planning area (Hebrew)',r.regions.length&&`<span lang="he">${esc(r.regions.join(', '))}</span>`],[he?'ייעודי קרקע':'Land-use designations (Hebrew)',r.uses.length&&`<span lang="he">${esc(r.uses.join(', '))}</span>`],[he?'יישובים':'Localities',r.locs.length&&(he?esc(r.locs.join(', ')):esc(r.locs.map(l=>enName[l]||l).join(', ')))]].filter(x=>x[1]);
 const unknown=he
  ?`<p class="unknown"><b>מה SPFI עוד לא יודעת:</b> ${r.spatial?.constructionWatch?.category==='observed_physical'?'':'האם נבנו באתר פאנלים והאם מעבדים בו חקלאות; '}מה ההספק המתוכנן במגה־ואט; האם ומתי יקבל האתר חיבור לרשת; ומי מחזיק בזכויות בקרקע. הרשומה במרשם התכנון אינה מספקת אף אחד מהנתונים האלה.</p>`
  :`<p class="unknown"><b>What SPFI does not know yet:</b> ${r.spatial?.constructionWatch?.category==='observed_physical'?'':'whether panels have been built here or crops are farmed under them; '}the planned capacity in megawatts; whether and when the site gets a grid connection; and who holds the land rights. The planning register gives none of these.</p>`;
 return head({lang,title,desc,url,alt,ld})+
 `<p class="crumbs"><a href="${he?SITE+'/he/':SITE+'/'}">${he?'AgriPV ישראל':'AgriPV Israel'}</a> / <a href="${SITE}/plans/${he?'he/':''}">${he?'כל התוכניות':'All plans'}</a></p>
<h1>${esc(nameL)}: ${r.national?(he?'תוכנית במרשם האגרו־וולטאי':'plan in the AgriPV register'):(he?'תוכנית לאתר אגרו־וולטאי':'agrivoltaic site plan')} ${esc(r.planNumber)}</h1>
<p class="lead">${lead}</p>
<div class="figs">${figs.map(([v,l])=>`<div class="fig"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
<div class="actions"><a href="${esc(mapURL(lang,'plans','plan-'+r.mainId))}">${he?'הצגה במפה':'Open on the map'}</a>${r.url?`<a href="${esc(r.url)}" rel="noopener">${he?'הרשומה הרשמית במבא״ת':'Official record on Mavat'}</a>`:''}</div>
<h2>${he?'שלבי התכנון':'Planning steps'}</h2>${stepsHTML}
<p class="official">${he?'תאריכים לפי שכבת AGRO. תוכנית יכולה לדלג על שלב או להיתקע בו.':'Dates from the AGRO layer. A plan can skip a step or stay at one for years.'}${r.partial?(he?' התוכנית נוספה למרשם אחרי 13 בדצמבר, והתמצית שבידינו כוללת רק חלק מהשדות.':' This plan joined the register after 13 December, and our extract carries only some of its fields.'):''}</p>
${r.f.geometry?`<h2>${he?'קווי המתאר':'Outline'}</h2><div class="outline">${outlineSVG(r,lang)}</div>`:''}
${watchLine(r,lang)}
<h2>${he?'פרטי הרשומה':'Record details'}</h2><dl>${det.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
${unknown}
${nearby(r,lang)}
<h2>${he?'לקריאה נוספת ב־SPFI':'Further reading on SPFI'}</h2><ul class="plans">
<li><a href="${SPFI}/${lang}/agrivoltaics/">${he?'אגרו־וולטאי בישראל: תוכניות, כללים וניסויי גידול':'Agrivoltaics in Israel: plans, rules and crop trials'}</a></li>
<li><a href="${SPFI}/${lang}/article-agripv-largest-plans-map/">${he?'איפה ישראל מתכננת את שדות האגרו־וולטאי הגדולים':'Where Israel plans its largest AgriPV fields'}</a></li>
<li><a href="${SPFI}/${lang}/article-agripv-optimal-cultivation-rules/">${he?'לאגרו-וולטאי יש שופט: הכללים לגידול מתחת לפאנלים':'AgriPV gets a referee: the rules for farming under the panels'}</a></li></ul>
`+foot(lang,readOf(r));
}

function indexPage(lang){
 const he=lang==='he';const url=`${SITE}/plans/${he?'he/':''}`;const alt={en:`${SITE}/plans/`,he:`${SITE}/plans/he/`};
 const counts={approved:0,deposited:0,threshold:0,other:0};records.forEach(r=>counts[r.st.key]++);const n=records.length;
 const title=he?`כל ${n} התוכניות לאגרו־וולטאי במרשם התכנון | AgriPV ישראל`:`All ${n} agrivoltaic plans in Israel's planning register | AgriPV Israel`;
 const desc=he?`${n} תוכניות לאתרים אגרו־וולטאיים בשכבת AGRO של מינהל התכנון: ${counts.approved} מאושרות, ${counts.deposited} בהפקדה, ${counts.threshold} עמדו בתנאי הסף. עמוד לכל תוכנית, לפי מחוז.`:`${n} agrivoltaic site plans in the Planning Administration's AGRO layer: ${counts.approved} approved, ${counts.deposited} deposited for objections, ${counts.threshold} past the threshold check. One page per plan, by district.`;
 const ld={'@context':'https://schema.org','@type':'CollectionPage',name:title,url,inLanguage:lang,dateModified:lastRead,hasPart:records.map(r=>({'@type':'WebPage',url:pageURL(r,lang)}))};
 const order=['approved','deposited','threshold'];const tone=Object.fromEntries(Object.values(statusInfo).map(s=>[s.key,s.tone]));const lab=Object.fromEntries(Object.values(statusInfo).map(s=>[s.key,he?s.he:s.en]));
 const groups={};for(const r of records){const k=r.national?(he?'ארציות':'National'):(he?r.distHe:r.distEn)||'—';(groups[k]??=[]).push(r);}
 const gk=Object.keys(groups).sort((a,b)=>groups[b].length-groups[a].length);
 return head({lang,title,desc,url,alt,ld})+
 `<p class="crumbs"><a href="${he?SITE+'/he/':SITE+'/'}">${he?'AgriPV ישראל':'AgriPV Israel'}</a></p>
<h1>${he?`כל ${n} התוכניות לאגרו־וולטאי במרשם התכנון`:`All ${n} agrivoltaic plans in Israel's planning register`}</h1>
<p class="lead">${he?`שכבת AGRO של מינהל התכנון מונה ${n} תוכניות לאתרים שמשלבים חקלאות וייצור חשמל סולארי. ${counts.approved} מאושרות. תוכנית מאושרת אינה היתר בנייה, חיבור לרשת או ראיה לכך שמעבדים בה חקלאות. לכל תוכנית יש כאן עמוד עם הסטטוס, המועדים וקווי המתאר.`:`The Planning Administration's AGRO layer lists ${n} plans for sites that combine farming with solar power. ${counts.approved} are approved. An approved plan is not a building permit, a grid connection or evidence of farming. Each plan has a page here with its status, dates and outline.`}</p>
<div class="bar" role="img" aria-label="${esc(order.map(k=>`${lab[k]}: ${counts[k]}`).join(', '))}">${order.map(k=>`<i style="width:${(counts[k]/n*100).toFixed(2)}%;background:${tone[k]}"></i>`).join('')}</div>
<div class="legend">${order.map(k=>`<span><i style="background:${tone[k]}"></i>${esc(lab[k])}: ${counts[k]}</span>`).join('')}</div>
${gk.map(g=>`<h2>${esc(g)} <span class="official">· ${groups[g].length}</span></h2><ul class="plans">${groups[g].sort((a,b)=>order.indexOf(a.st.key)-order.indexOf(b.st.key)||(b.area||0)-(a.area||0)).map(r=>`<li><a href="${esc(pageURL(r,lang))}">${esc(he?labelHe(r):labelEn(r))}</a> <span>· ${esc(r.planNumber||'')} · ${r.area?num(r.area,lang)+(he?' דונם':' dunam'):''} · ${esc(he?r.st.he:r.st.en)}</span></li>`).join('')}</ul>`).join('\n')}
`+foot(lang);
}

const out=join(root,'plans');if(existsSync(out))rmSync(out,{recursive:true});
const write=(p,s)=>{mkdirSync(dirname(p),{recursive:true});writeFileSync(p,s);};
write(join(out,'index.html'),indexPage('en'));write(join(out,'he','index.html'),indexPage('he'));
for(const r of records){write(join(out,r.slug,'index.html'),planPage(r,'en'));write(join(out,r.slug,'he','index.html'),planPage(r,'he'));}

// Hebrew landing page for the atlas (Sam's round 183): static, Hebrew from the first byte, no map library.
// Its numbers come from the same data as the plan pages, with their dates, so they are never typed by hand.
// There is no English equivalent, so it is self-canonical with no language pair.
function landingPage(){
 const url=`${SITE}/he/`;const n=records.length;const nat=records.filter(r=>r.national).length;
 const approved=records.filter(r=>r.st.key==='approved').length;
 const pubs=projects.length;const checks=projects.map(p=>(JSON.stringify(p).match(/"checkedAt":"(\d{4}-\d{2}-\d{2})/g)||[]).map(x=>x.slice(-10)).sort().at(-1)).filter(Boolean).sort();
 const from=fmtDay(checks[0],'he'),to=fmtDay(checks.at(-1),'he');
 const title='מפת אגרו־וולטאי בישראל | תוכניות ופרויקטים | AgriPV ישראל';
 const desc='מפה פתוחה של תוכניות ופרויקטים אגרו־וולטאיים בישראל. חפשו לפי יישוב, גידול ושלב, בדקו מקורות ותאריכים והורידו נתונים.';
 const map=`${SITE}/?lang=he`;
 const readHe=fmtDay(regAt,'he')+(lastRead!==regAt?`, עם בדיקות חוזרות של תוכניות בודדות עד ${fmtDay(lastRead,'he')}`:'');
 const ld={'@context':'https://schema.org','@graph':[
  {'@type':'WebPage','@id':url+'#page',url,name:title,description:desc,inLanguage:'he',dateModified:lastRead,isPartOf:{'@type':'WebSite','@id':SITE+'/#website',name:'AgriPV Israel',url:SITE+'/'},about:{'@id':map+'#application'},significantLink:[map,`${SITE}/plans/he/`,`${SITE}/fields/he/`]},
  {'@type':'WebApplication','@id':map+'#application',name:'מפת אגרו־וולטאי בישראל',url:map,inLanguage:'he',description:'מפה של פרויקטים שנבדקו, תוכניות תכנון וחלקות מועמדות. אין בה קביעת התאמה, היתר או אישור להקמה.',applicationCategory:'EducationalApplication',operatingSystem:'Web browser',isAccessibleForFree:true,publisher:{'@type':'Organization','@id':SPFI+'/#organization',name:'SPFI',url:SPFI+'/'}}]};
 const extra=`.hero{background:#102d29;color:#fff;border-radius:14px;padding:22px 20px;margin:10px 0 18px}.hero h1{color:#fff;margin-top:0}.hero p{margin:0 0 14px}
.cta{display:flex;flex-wrap:wrap;gap:10px}.cta a{display:inline-block;border-radius:999px;padding:11px 18px;font-weight:700;text-decoration:none;min-height:44px}
.cta .go{background:#d4f56d;color:#102d29}.cta .alt{border:1px solid #9fb3ab;color:#fff}.sec{display:flex;flex-wrap:wrap;gap:14px;margin:0 0 6px;font-size:15px}.sec a{color:#d4f56d}
.strip{background:var(--paper);border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:0 0 18px}.strip b{font-size:17px}.strip p{margin:4px 0 0}
.preview{display:block;margin:0 0 6px}.preview img{width:100%;height:auto;border-radius:10px;border:1px solid var(--line)}
.links{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0 0}.links a{border:1px solid var(--line);border-radius:8px;padding:8px 12px;text-decoration:none;font-weight:600}`;
 return `<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="he" href="${url}">
<link rel="icon" href="/favicon.svg">
<meta property="og:site_name" content="AgriPV Israel"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="he_IL"><meta property="og:image" content="${SITE}/agripv-preview-he.png"><meta property="og:image:alt" content="AgriPV ישראל: חקלאות וסולאר, מפת ראיות פתוחה"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>
<style>${css}
${extra}</style></head><body>
<div class="top"><a class="brand" href="${url}">AgriPV ישראל</a><a href="${SITE}/" hreflang="en" lang="en">English map</a></div><main>
<section class="hero"><h1>מפת אגרו־וולטאי בישראל</h1>
<p>איפה בישראל מתקדם השילוב בין חקלאות לייצור חשמל סולארי? האטלס של SPFI מרכז במקום אחד תוכניות תכנון, פרויקטים שנבדקו ומידע על חלקות חקלאיות. אפשר לחפש יישוב, שם פרויקט או מספר תוכנית, לעבור בין שכבות המידע ולפתוח את הרשומה שמעניינת אתכם. לכל רשומה מוצגים המקור והתאריך, כדי שתוכלו לבדוק בעצמכם על מה מבוסס המידע.</p>
<div class="cta"><a class="go" href="${map}">לפתיחת המפה האינטראקטיבית</a><a class="alt" href="${SITE}/plans/he/">לכל התוכניות לפי מחוז</a></div>
<p class="sec"><a href="${SITE}/fields/he/">בדיקת חלקה חקלאית</a><a href="${SPFI}/he/methods/">איך קוראים את הנתונים</a></p></section>
<div class="strip"><b>${n} רשומות תכנון (כולל ${nat===1?'מסגרת ארצית אחת':`${nat} מסגרות ארציות`}) · ${approved} מסווגות כמאושרות · ${pubs} רשומות פרויקטים שנבדקו</b>
<p class="official">מרשם התכנון (שכבת AGRO של מינהל התכנון) נקרא ב־${readHe}. רשומות הפרויקטים נבדקו בין ${from} ל־${to}. אלה מספרים נכון לתאריכים האלה, לא ספירה חיה. ״מאושרת״ היא סיווג תכנוני, לא היתר בנייה או חיבור לרשת.</p></div>
<a class="preview" href="${map}"><img src="${SITE}/agripv-preview-he.png" width="1200" height="630" loading="lazy" alt="תצוגה מקדימה של מפת האגרו־וולטאי בישראל. המפה עצמה נפתחת בקישור."></a>
<h2>מתוכנית על הנייר לפרויקט בשטח</h2>
<p>אגרו־וולטאיקה משלבת פעילות חקלאית וייצור חשמל פוטו־וולטאי באותו שטח. לא כל תוכנית מגיעה להקמה, ולא כל מתקן שהוכרז כבר מחובר לרשת. במרשם התכנון אנחנו מבחינים בין תוכניות שעמדו בתנאי סף, תוכניות בהליכי הפקדה ותוכניות שמסווגות כמאושרות. בנפרד אנחנו מציגים פרויקטים שנבדקו באמצעות ראיות ציבוריות, ובהם אתרים פעילים, מתקנים בבנייה ופיילוטים מחקריים. בכל מקרה חשוב לקרוא את מועד העדכון של הרשומה ואת מסמך המקור, ולא להסיק מהצבע במפה שמתקן כבר מייצר חשמל.</p>
<div class="links"><a href="${SITE}/plans/he/">לכל התוכניות</a><a href="${SITE}/?lang=he&amp;layer=projects">לפרויקטים במפה</a></div>
<h2>מחפשים מידע על חלקה חקלאית?</h2>
<p>חקלאים, יזמים וחוקרים יכולים להתחיל בחיפוש לפי יישוב או מזהה חלקה. שכבות התכנון והרגישות הסביבתית מסייעות לזהות נושאים שדורשים בדיקה נוספת. אפשר להשוות בין אזורים, לעיין בפרויקטים קרובים ולבדוק אילו נתונים עדיין חסרים. המפה אינה קובעת התאמה משפטית, הנדסית או חקלאית, ואינה מהווה אישור בנייה, זכויות בקרקע או התחייבות לחיבור לרשת. לפני החלטה על השקעה או שינוי בשימוש בקרקע יש לפנות למסמכי התכנון, לגורמים המוסמכים ולבעלי המקצוע המתאימים.</p>
<div class="links"><a href="${SITE}/fields/he/">בדיקת חלקה</a><a href="${SPFI}/he/article-agripv-pilot-call-host-farmer-guide/">מדריך לחקלאים</a></div>
<h2>נתונים פתוחים שאפשר לבדוק</h2>
<p>האטלס מיועד גם למי שרוצה להבין את התמונה הארצית: עיתונאים, חוקרים, מקבלי החלטות וכל מי שמתעניין באנרגיה ובחקלאות. הרשומות כוללות קישורים למקורות הציבוריים שמהם נאסף המידע, ובמקרים המתאימים גם את קווי המתאר של התוכנית. אפשר לעיין ברשימה במקום במפה ולהוריד את הנתונים הזמינים, לפי המסננים ובהתאם לתנאי השימוש. כשנתון חסר, אנחנו מסמנים אותו כחסר ולא מנחשים, ומפרידים בין מה שתוכנן, מה שהוקם ומה שנמדד בפועל. כך אפשר לחזור למקור, להשוות בין מועדים ולצטט נתונים עם תאריך ברור. מצאתם טעות? נשמח לקבל הפניה למסמך המקורי דרך עמוד התיקונים.</p>
<div class="links"><a href="${SPFI}/he/methods/">שיטות העבודה והמקורות</a><a href="${SPFI}/he/corrections/">דיווח על תיקון</a></div>
<footer>מקורות: מינהל התכנון, שכבת AGRO, נקראה ב־${readHe}; רשומות הפרויקטים של SPFI, נבדקו בין ${from} ל־${to}. למידע מחייב יש לפנות לרשומה הרשמית במבא״ת. עמוד של <a href="${SPFI}/he/">SPFI</a>.</footer></main></body></html>
`;
}
write(join(root,'he','index.html'),landingPage());

// English locality names for the map's field cards (plans and candidate fields), from the same table as these pages
{const cand=JSON.parse(readFileSync(join(root,'data/candidates.json'),'utf8'));const need=new Set([...records.flatMap(r=>r.locs),...(cand.features||[]).map(f=>f.properties?.locality).filter(Boolean)]);const names={};for(const n of [...need].sort())if(enName[n])names[n]=enName[n];writeFileSync(join(root,'locality-en.js'),'// Generated by scripts/build-plan-pages.mjs from fields/locality-names-en.json (CBS Localities 2023; some spellings by SPFI).\nexport const localityEn='+JSON.stringify(names)+';\n');}
// sitemap: keep existing non-plan entries, then add plan pages
const sm=readFileSync(join(root,'sitemap.xml'),'utf8').replace(/\n? <url><loc>https:\/\/agripv\.spfi\.co\.il\/(?:plans\/|he\/<)[\s\S]*?<\/url>/g,'');
const entry=(a,b,at=regAt)=>[a,b].map(u=>` <url><loc>${u}</loc><lastmod>${at}</lastmod><xhtml:link rel="alternate" hreflang="en" href="${a}"/><xhtml:link rel="alternate" hreflang="he" href="${b}"/></url>`).join('\n');
const add=[` <url><loc>${SITE}/he/</loc><lastmod>${lastRead}</lastmod></url>`,entry(`${SITE}/plans/`,`${SITE}/plans/he/`,lastRead),...records.map(r=>entry(pageURL(r,'en'),pageURL(r,'he'),readOf(r)))].join('\n');
writeFileSync(join(root,'sitemap.xml'),sm.replace('</urlset>',add+'\n</urlset>'));
console.log(`plan pages: ${records.length} plans, ${records.length*2+2} pages`);
