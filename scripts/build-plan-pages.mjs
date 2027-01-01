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
Object.assign(enName,{'אילת השחר':'Ayelet HaShahar','אל-עזי':'Al-Azi','אלמות':'Alumot','בטחה':'Bitha','דברת':'Daverat','כנרת':'Kinneret','מולדת בני ברית':'Moledet','מזרע':'Mizra','מסלות':'Mesilot','מעלה גלבע':"Ma'ale Gilboa",'מרחביה (קבוץ)':'Merhavia (kibbutz)','נגה':'Noga','נוה איתן':'Neve Eitan','נחל עז':'Nahal Oz','עין חרוד (אחוד)':'Ein Harod (Ihud)','עין חרוד (מאוחד)':'Ein Harod (Meuhad)','תמורים':'Timorim','בית השיטה':'Bet HaShitta'});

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
const readAtBy={};for(const a of plans.amendments||[])for(const n of [...(a.completed||[]),...(a.changed||[]),...(a.added||[])]){const d=a.registerReadAt.slice(0,10);if(readAtBy[n]&&readAtBy[n]>d)continue;if(a.completed?.includes(n)||readAtBy[n])readAtBy[n]=d;}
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
.fig .badge{display:inline-block;color:#fff;font-size:13px}.skip{position:absolute;inset-inline-start:8px;top:-60px;background:var(--bg);color:var(--ink);padding:10px 14px;border-radius:6px;z-index:5}.skip:focus{top:8px}
a:focus-visible,summary:focus-visible{outline:3px solid #a35300;outline-offset:3px}
.steps{list-style:none;padding:0;margin:8px 0;display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.steps li{border-top:4px solid var(--line);padding:8px 4px 0;font-size:13.5px}.steps li.done{border-color:var(--green)}.steps li b{display:block;font-size:14px}.steps li span{color:var(--muted)}
@media (max-width:620px){.steps{grid-template-columns:1fr 1fr}}
.outline{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.outline svg{width:220px;height:220px;background:var(--paper);border:1px solid var(--line);border-radius:10px}
dl{display:grid;grid-template-columns:minmax(140px,220px) 1fr;gap:6px 14px;margin:0}dt{color:var(--muted);font-size:14px}dd{margin:0}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}.actions a{border:1px solid var(--line);border-radius:8px;padding:8px 12px;text-decoration:none;font-weight:600}
.unknown{background:var(--paper);border-inline-start:4px solid var(--yellow);padding:12px 14px;border-radius:6px}
ul.plans{list-style:none;padding:0;margin:0}.find{margin:14px 0 4px}.find label{display:block;font-weight:700;margin:0 0 6px}.find input{width:100%;max-width:420px;min-height:44px;font:inherit;padding:8px 12px;border:1px solid #8b9690;border-radius:8px}.find input:focus{outline:3px solid var(--blue);outline-offset:1px}.find .official{margin:6px 0 0}ul.plans li{padding:7px 0;border-bottom:1px solid var(--line)}ul.plans li span{color:var(--muted);font-size:14px}ul.plans .fw{font-size:13px;font-weight:600;border:1px solid var(--line);border-radius:999px;padding:1px 8px;white-space:nowrap}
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

function head({lang,title,desc,url,alt,ld,type='article',imgAlt}){
 const img=`${SITE}/${lang==='he'?'agripv-preview-he.png':'agripv-preview.png'}`,ia=imgAlt||(lang==='he'?'AgriPV ישראל: חקלאות וסולאר, מפת ראיות פתוחה':'AgriPV Israel, farming plus solar: an open evidence map');
 return `<!doctype html>
<html lang="${lang}" dir="${lang==='he'?'rtl':'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${alt.en}"><link rel="alternate" hreflang="he" href="${alt.he}"><link rel="alternate" hreflang="x-default" href="${alt.en}">
<link rel="icon" href="/favicon.svg">
<meta property="og:site_name" content="AgriPV Israel"><meta property="og:type" content="${type}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="${lang==='he'?'he_IL':'en_US'}"><meta property="og:image" content="${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(ia)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${img}"><meta name="twitter:image:alt" content="${esc(ia)}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>
<style>${css}</style></head><body>
<a class="skip" href="#main">${lang==='he'?'דילוג לתוכן הראשי':'Skip to main content'}</a>
<div class="top"><a class="brand" href="${lang==='he'?SITE+'/?lang=he':SITE+'/'}">${lang==='he'?'AgriPV ישראל':'AgriPV Israel'}</a><a href="${lang==='he'?alt.en:alt.he}" hreflang="${lang==='he'?'en':'he'}" lang="${lang==='he'?'en':'he'}" aria-label="${lang==='he'?'English':'עברית'}">${lang==='he'?'EN':'HE'}</a></div><main id="main">`;
}
const foot=(lang,at=regAt)=>`<footer>${lang==='he'?`מקור: מינהל התכנון, שכבת AGRO, נקראה ב־${fmtDay(at,'he')}. למידע מחייב יש לפנות לרשומה הרשמית במבא״ת. שמות היישובים: הלמ״ס, קובץ היישובים 2023. עמוד של <a href="${SPFI}/he/">SPFI</a>.`:`Source: Israel Planning Administration (מינהל התכנון), AGRO layer, read on ${fmtDay(at,'en')}. For authoritative or legally binding information, use the official record on Mavat. Locality names: Israel Central Bureau of Statistics, Localities 2023; some spellings by SPFI. A page by <a href="${SPFI}/en/">SPFI</a>.`}</footer></main></body></html>\n`;

function planPage(r,lang){
 const he=lang==='he';const nameL=he?labelHe(r):labelEn(r);const st=r.st;const url=pageURL(r,lang);const alt={en:pageURL(r,'en'),he:pageURL(r,'he')};
 const areaTxt=r.area?num(r.area,lang):null;const stDate=fmtDay(r.dates.status,lang);
 // Hebrew titles stay within 60 characters so search results show them whole (Sam's round 178):
 // the full title where it fits, then shorter forms; the description still names the plan type.
 const fit=c=>c.find(x=>x.length<=60)||c[c.length-1];
 const title=r.national?(he?fit([`${nameL} ${r.planNumber} במרשם האגרו־וולטאי: ${st.he} | AgriPV ישראל`,`${nameL} ${r.planNumber} במרשם האגרו־וולטאי: ${st.he}`]):`${nameL} ${r.planNumber} in the AgriPV register: ${st.en} | AgriPV Israel`):he?fit([`תוכנית אגרו־וולטאית ${nameL} ${r.planNumber}: ${st.he} | AgriPV ישראל`,`${nameL} ${r.planNumber}: ${st.he} | AgriPV`,`${nameL} ${r.planNumber} | AgriPV`]):`${nameL} agrivoltaic plan ${r.planNumber}: ${st.en} | AgriPV Israel`;
 const desc=r.national?(he?`רשומת מסגרת תכנון ארצית ${r.planNumber}, בסיווג ${st.he} במרשם AGRO${stDate?` (${stDate})`:''}. זו אינה תוכנית אתר אגרו־וולטאי יחיד או היתר בנייה. מועדים וקישור לרשומה הרשמית.`:`National planning framework record ${r.planNumber}, classified as ${st.en} in the AGRO register${stDate?` (${stDate})`:''}. It is not a single agrivoltaic site plan or a building permit. Dates and the official record.`):he?`תוכנית אתר אגרו־וולטאי ${nameL}${areaTxt?`, ${areaTxt} דונם`:''}${r.distHe?`, ${r.distHe}`:''}. סטטוס רשמי: ${st.he}${stDate?` (${stDate})`:''}. מועדים, קווי מתאר, מפה וקישור לרשומה הרשמית.`:`Agrivoltaic (AgriPV) site plan ${r.planNumber} at ${nameL}${areaTxt?`, ${areaTxt} dunam`:''}${r.distEn?` in the ${r.distEn}`:''}. Official status: ${st.en}${stDate?` (${stDate})`:''}. Dates, outline, map and the official record.`;
 const ld={'@context':'https://schema.org','@graph':[{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:he?'AgriPV ישראל':'AgriPV Israel',item:he?SITE+'/he/':SITE+'/'},{'@type':'ListItem',position:2,name:he?'רשומות התכנון':'Planning records',item:`${SITE}/plans/${he?'he/':''}`},{'@type':'ListItem',position:3,name:`${nameL} ${r.planNumber}`,item:url}]},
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
 `<p class="crumbs"><a href="${he?SITE+'/he/':SITE+'/'}">${he?'AgriPV ישראל':'AgriPV Israel'}</a> / <a href="${SITE}/plans/${he?'he/':''}">${he?'רשומות התכנון':'Planning records'}</a></p>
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

// Text a reader may search the plan list by, in both languages: locality, plan number, stage and district.
const findText=r=>[labelEn(r),labelHe(r),r.planNumber,r.st.en,r.st.he,r.distEn,r.distHe,...r.locs].filter(Boolean).join(' ').toLowerCase();
const findScript=lang=>{const he=lang==='he';const one=he?'רשומה אחת מתאימה':'1 matching record',many=he?'{n} רשומות מתאימות':'{n} matching records',none=he?'אין רשומה מתאימה. נסו שם יישוב אחר או מספר תוכנית.':'No matching record. Try another locality or a plan number.';
 return `(()=>{const box=document.getElementById('find'),q=document.getElementById('plan-q'),out=document.getElementById('plan-count');if(!box||!q)return;box.hidden=false;const rows=[...document.querySelectorAll('ul.plans li[data-find]')];const norm=v=>v.toLowerCase().replace(/[\\u0591-\\u05c7"'׳״]/g,'').replace(/[‐-―־-]/g,' ').replace(/\\s+/g,' ').trim();const keys=rows.map(li=>norm(li.dataset.find)+' '+li.dataset.find.replace(/\\D/g,''));const run=()=>{const t=norm(q.value).split(' ').filter(Boolean);let n=0;rows.forEach((li,i)=>{const hit=t.every(w=>keys[i].includes(w)||(/^\\d+$/.test(w)&&keys[i].includes(w)));li.hidden=!hit;if(hit)n++;});document.querySelectorAll('ul.plans').forEach(ul=>{const show=[...ul.children].some(li=>!li.hidden);ul.hidden=!show;const h=ul.previousElementSibling;if(h&&h.tagName==='H2')h.hidden=!show;});out.textContent=t.length?(n===0?${JSON.stringify(none)}:n===1?${JSON.stringify(one)}:${JSON.stringify(many)}.replace('{n}',n)):'';};q.addEventListener('input',run);const p=new URLSearchParams(location.search).get('q');if(p){q.value=p;run();}})();`;};
function indexPage(lang){
 const he=lang==='he';const url=`${SITE}/plans/${he?'he/':''}`;const alt={en:`${SITE}/plans/`,he:`${SITE}/plans/he/`};
 const counts={approved:0,deposited:0,threshold:0,other:0};records.forEach(r=>counts[r.st.key]++);const n=records.length;
 const nat=records.filter(r=>r.national),site=n-nat.length,natApp=nat.filter(r=>r.st.key==='approved').length,siteApp=counts.approved-natApp;
 // Round 203: keep the site-plan records apart from the national framework, with counts from the same snapshot.
 const natEn=nat.length===1?'one national framework':`${nat.length} national frameworks`,natHe=nat.length===1?'מסגרת ארצית אחת':`${nat.length} מסגרות ארציות`;
 const title=he?'רשומות תכנון אגרו־וולטאי בישראל | AgriPV ישראל':'AgriPV planning records in Israel | AgriPV Israel';
 const desc=he?`${n} רשומות תכנון בשכבת AGRO של מינהל התכנון: ${site} תוכניות לאתרים ו${natHe}. ${counts.approved} מסווגות כמאושרות, ${counts.deposited} בהפקדה, ${counts.threshold} עמדו בתנאי הסף. עמוד לכל תוכנית, לפי מחוז.`:`${n} planning records in the Planning Administration's AGRO layer: ${site} site-plan records and ${natEn}. ${counts.approved} classified as approved, ${counts.deposited} deposited for objections, ${counts.threshold} past the threshold check. One page per plan, by district.`;
 const ld={'@context':'https://schema.org','@type':'CollectionPage',name:title,url,inLanguage:lang,dateModified:lastRead,hasPart:records.map(r=>({'@type':'WebPage',url:pageURL(r,lang)}))};
 const order=['approved','deposited','threshold'];const tone=Object.fromEntries(Object.values(statusInfo).map(s=>[s.key,s.tone]));const lab=Object.fromEntries(Object.values(statusInfo).map(s=>[s.key,he?s.he:s.en]));
 const groups={};for(const r of records){const k=r.national?(he?'ארציות':'National'):(he?r.distHe:r.distEn)||'—';(groups[k]??=[]).push(r);}
 const gk=Object.keys(groups).sort((a,b)=>groups[b].length-groups[a].length);
 return head({lang,title,desc,url,alt,ld,type:'website',imgAlt:he?'רשומות התכנון האגרו־וולטאי בישראל':'AgriPV planning records in Israel'})+
 `<p class="crumbs"><a href="${he?SITE+'/he/':SITE+'/'}">${he?'AgriPV ישראל':'AgriPV Israel'}</a></p>
<h1>${he?'רשומות תכנון אגרו־וולטאי בישראל':'AgriPV planning records in Israel'}</h1>
<p class="lead">${he?`<bdi>${n}</bdi> רשומות תכנון: <bdi>${site}</bdi> רשומות של תוכניות לאתרים ו${natHe}. <bdi>${counts.approved}</bdi> רשומות מסווגות כמאושרות: <bdi>${siteApp}</bdi> תוכניות לאתרים${natApp?(natApp===1?' והמסגרת הארצית':` ו־<bdi>${natApp}</bdi> מסגרות ארציות`):''}.`:`${n} planning records: ${site} site-plan records and ${natEn}. ${counts.approved} classified as approved: ${siteApp} site-plan records${natApp?(natApp===1?' and the national framework':` and ${natApp} national frameworks`):''}.`}</p>
<p class="official">${he?`מקור: מינהל התכנון, מרשם AGRO. נבדק ב־${fmtDay(regAt,'he')}. סיווג רשומת תכנון כמאושרת אינו מעיד על היתר בנייה, חיבור לרשת או מתקן פעיל. לכל רשומה יש כאן עמוד עם הסטטוס, המועדים וקווי המתאר.`:`Source: Planning Administration, AGRO register. Checked ${fmtDay(regAt,'en')}. An approved planning record is not proof of a building permit, grid connection or an operating project. Each record has a page here with its status, dates and outline.`}</p>
<div class="bar" role="img" aria-label="${esc(order.map(k=>`${lab[k]}: ${counts[k]}`).join(', '))}">${order.map(k=>`<i style="width:${(counts[k]/n*100).toFixed(2)}%;background:${tone[k]}"></i>`).join('')}</div>
<div class="legend">${order.map(k=>`<span><i style="background:${tone[k]}"></i>${esc(lab[k])}: ${counts[k]}</span>`).join('')}</div>
<div class="find" id="find" hidden><label for="plan-q">${he?'חיפוש לפי יישוב, מספר תוכנית או שלב':'Search by locality, plan number or stage'}</label><input id="plan-q" type="search" autocomplete="off" spellcheck="false"><p id="plan-count" class="official" role="status" aria-live="polite"></p></div>
${gk.map(g=>`<h2>${esc(g)} <span class="official">· ${groups[g].length}</span></h2><ul class="plans">${groups[g].sort((a,b)=>order.indexOf(a.st.key)-order.indexOf(b.st.key)||(b.area||0)-(a.area||0)).map(r=>`<li data-find="${esc(findText(r))}"><a href="${esc(pageURL(r,lang))}"><bdi>${esc(he?labelHe(r):labelEn(r))}</bdi></a>${r.national?` <b class="fw">${he?'מסגרת ארצית (לא אתר)':'National framework (not a site)'}</b>`:''} <span>· ${esc(r.planNumber||'')} · ${r.area?num(r.area,lang)+(he?' דונם':' dunam'):''} · ${esc(he?r.st.he:r.st.en)}</span></li>`).join('')}</ul>`).join('\n')}
<script>${findScript(lang)}</script>
`+foot(lang);
}

const out=join(root,'plans');if(existsSync(out))rmSync(out,{recursive:true});
const write=(p,s)=>{mkdirSync(dirname(p),{recursive:true});writeFileSync(p,s);};
write(join(out,'index.html'),indexPage('en'));write(join(out,'he','index.html'),indexPage('he'));
for(const r of records){write(join(out,r.slug,'index.html'),planPage(r,'en'));write(join(out,r.slug,'he','index.html'),planPage(r,'he'));}

// Hebrew landing page for the atlas (Sam's rounds 183 and 189): static, Hebrew from the first byte, no
// scripts and no map library. Layout from Sam's round 189 revision; every count and date below comes from
// the same data as the plan pages, so none is typed by hand. No English equivalent yet, so it is
// self-canonical with no language pair.
function landingPage(){
 const url=`${SITE}/he/`;const n=records.length;const nat=records.filter(r=>r.national);
 const approved=records.filter(r=>r.st.key==='approved').length;const natApproved=nat.filter(r=>r.st.key==='approved').length;
 const pubs=projects.length;const checks=projects.map(p=>(JSON.stringify(p).match(/"checkedAt":"(\d{4}-\d{2}-\d{2})/g)||[]).map(x=>x.slice(-10)).sort().at(-1)).filter(Boolean).sort();
 const t=d=>`<time datetime="${d}">${fmtDay(d,'he')}</time>`;
 const title='מפת אגרו־וולטאי בישראל | תוכניות ופרויקטים | AgriPV ישראל';
 const desc='מפה פתוחה של תוכניות ופרויקטים אגרו־וולטאיים בישראל. חפשו לפי יישוב, גידול ושלב, בדקו מקורות ותאריכים והורידו נתונים.';
 const map=`${SITE}/he/map/`;const list=`${SITE}/he/map/?layer=projects&amp;view=list`;
 const ld={'@context':'https://schema.org','@graph':[
  {'@type':'WebPage','@id':url+'#page',url,name:title,description:desc,inLanguage:'he',dateModified:lastRead,isPartOf:{'@type':'WebSite','@id':SITE+'/#website',name:'AgriPV Israel',url:SITE+'/'},about:{'@id':map+'#application'},significantLink:[map,`${SITE}/plans/he/`,`${SITE}/fields/he/`]},
  {'@type':'WebApplication','@id':map+'#application',name:'מפת אגרו־וולטאי בישראל',url:map,inLanguage:'he',description:'מפה של פרויקטים שנבדקו, תוכניות תכנון וחלקות מועמדות. אין בה קביעת התאמה, היתר או אישור להקמה.',applicationCategory:'EducationalApplication',operatingSystem:'Web browser',isAccessibleForFree:true,publisher:{'@type':'Organization','@id':SPFI+'/#organization',name:'SPFI',url:SPFI+'/'}}]};
 const style=`:root{--ink:#152029;--muted:#52616a;--line:#dce1df;--paper:#f6f7f3;--forest:#102d29;--lime:#d4f56d;--link:#17664d;--bg:#fff}
@media(prefers-color-scheme:dark){:root{--ink:#e8ecee;--muted:#bfcbcd;--line:#414b4b;--paper:#222a2b;--bg:#15191b;--link:#a3d5b6}}
*{box-sizing:border-box} body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.58 'DM Sans','Assistant',system-ui,'Segoe UI',Arial,sans-serif} a{color:var(--link);text-underline-offset:3px} a:focus-visible,summary:focus-visible{outline:3px solid #a35300;outline-offset:4px}
.skip{position:absolute;transform:translateY(-200%);background:var(--bg);padding:10px;z-index:2}.skip:focus{transform:none}
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 18px;border-bottom:1px solid var(--line);font-size:14px}.top a{display:inline-flex;align-items:center;min-height:44px}.brand{color:var(--ink);font-weight:750;text-decoration:none}
main{max-width:860px;margin:auto;padding:18px 18px 40px}h1{font-size:clamp(25px,5vw,36px);line-height:1.18;margin:0 0 10px}h2{font-size:21px;line-height:1.3;margin:24px 0 10px}h3{margin:0 0 5px;font-size:17px}p{margin:0 0 12px}
.hero{background:var(--forest);color:#fff;border-radius:14px;padding:22px 20px;margin:0 0 12px}.hero .eyebrow{color:var(--lime);font-size:13px;font-weight:700;margin:0 0 7px}.hero p{margin:0 0 13px;max-width:56ch}.cta{display:flex;flex-wrap:wrap;gap:9px;align-items:center}.cta a{min-height:44px;padding:10px 17px;border-radius:999px;font-weight:700;text-decoration:none;text-align:center}.cta .go{background:var(--lime);color:var(--forest)}.cta .alt{border:1px solid #a7b9b0;color:#fff}
.snapshot{background:var(--paper);border:1px solid var(--line);border-radius:12px;padding:12px 14px;margin:0 0 22px}.snapshot h2{font-size:16px;margin:0 0 9px}.figs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.fig{min-width:0;padding:4px 5px 8px;border-inline-end:1px solid var(--line)}.fig:last-child{border:none}.fig b{display:block;font-size:clamp(25px,6vw,34px);line-height:1.1;font-weight:760}.fig span{display:block;font-size:13px;font-weight:650;line-height:1.35;margin-top:4px;overflow-wrap:anywhere}.projects-fig{padding-inline-start:7px}.provenance{border-top:1px solid var(--line);padding-top:9px;margin-top:7px;color:var(--muted);font-size:13px;line-height:1.5}.provenance p{margin:0 0 5px}time{white-space:normal}.caution{font-size:13px;line-height:1.45;color:var(--ink);margin:7px 0 0;padding-inline-start:9px;border-inline-start:3px solid #94712d}
.routes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.route{display:flex;flex-direction:column;min-width:0;border:1px solid var(--line);border-radius:10px;padding:13px;background:var(--bg)}.route svg{width:31px;height:31px;color:var(--link);margin-bottom:7px;flex:none}.route p{font-size:14px;line-height:1.48;color:var(--muted)}.route a{display:flex;align-items:center;min-height:44px;margin-top:auto;font-weight:700}.links{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 0}.links a{display:inline-flex;align-items:center;min-height:44px;border:1px solid var(--line);border-radius:8px;padding:7px 12px;text-decoration:none;font-weight:650}.note{padding:12px 14px;background:var(--paper);border-inline-start:4px solid #94712d;border-radius:7px}.note p:last-child{margin-bottom:0}
footer{border-top:1px solid var(--line);margin-top:30px;padding-top:12px;font-size:13px;color:var(--muted)}footer a{display:inline-flex;align-items:center;min-height:44px;margin-inline-end:12px}
@media(max-width:620px){main{padding:14px 16px 32px}.hero{padding:17px 16px;margin-bottom:10px}.hero p{font-size:16px;line-height:1.5}.cta{gap:7px}.cta a{padding:9px 13px}.routes{grid-template-columns:1fr;gap:8px}.route{display:grid;grid-template-columns:35px minmax(0,1fr);column-gap:9px}.route svg{grid-row:1/4;margin:2px 0 0}.route h3,.route p,.route a{grid-column:2}.route p{margin-bottom:0}.figs{gap:3px}.fig{padding-inline:3px}.snapshot{padding:11px 10px}.top{padding:4px 16px}}
@media(max-width:350px){main{padding-inline:12px}.hero{padding:15px 13px}.cta a{width:100%}.fig span{font-size:12px}.top{padding-inline:12px}}`;
 return `<!doctype html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="he" href="${url}">
<link rel="icon" href="/favicon.svg">
<meta property="og:site_name" content="AgriPV Israel"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:locale" content="he_IL"><meta property="og:image" content="${SITE}/agripv-preview-he.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="AgriPV ישראל: חקלאות וסולאר, מפת ראיות פתוחה"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${SITE}/agripv-preview-he.png"><meta name="twitter:image:alt" content="AgriPV ישראל: חקלאות וסולאר, מפת ראיות פתוחה">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g,'\\u003c')}</script>
<style>
${style}
</style></head><body>
<a class="skip" href="#main">דילוג לתוכן הראשי</a>
<header class="top"><a class="brand" href="${url}"><bdi>AgriPV</bdi>&nbsp;ישראל</a><a href="${SITE}/?lang=en" lang="en">English map</a></header>
<main id="main">
<section class="hero" aria-labelledby="page-title">
<p class="eyebrow">אטלס הנתונים של <bdi>SPFI</bdi> · חקלאות וסולאר</p>
<h1 id="page-title">מפת אגרו־וולטאי בישראל</h1>
<p>חפשו תוכניות, פרויקטים וחלקות חקלאיות. בדקו מה ידוע על כל אתר, באיזה שלב הוא נמצא ומהם המקורות והתאריכים.</p>
<div class="cta"><a class="go" href="${map}">פתיחת המפה</a><a class="alt" href="${SITE}/plans/he/">רשימת התוכניות</a></div>
</section>
<section class="snapshot" aria-labelledby="snapshot-heading">
  <h2 id="snapshot-heading">תמונת מצב לפי הנתונים שפורסמו</h2>
  <div class="figs">
    <div class="fig"><b><bdi>${n}</bdi></b><span>רשומות תכנון</span></div>
    <div class="fig"><b><bdi>${approved}</bdi></b><span>מסווגות כמאושרות</span></div>
    <div class="fig projects-fig"><b><bdi>${pubs}</bdi></b><span>רשומות פרויקטים שנבדקו</span></div>
  </div>
  <div class="provenance">
    <p><strong>תכנון:</strong> <a href="${SITE}/plans/he/">נתוני AGRO, מינהל התכנון</a> · נקראו ב־${t(regAt)}${lastRead!==regAt?` · השלמות נקודתיות עד ${t(lastRead)}`:''}. מסגרות ארציות: <bdi>${nat.length}</bdi> (בסיווג מאושר: <bdi>${natApproved}</bdi>).</p>
    <p><strong>פרויקטים:</strong> <a href="${list}">רשומות SPFI</a> · ראיות לשלב הביצוע נבדקו בין ${t(checks[0])} ל־${t(checks.at(-1))}.</p>
  </div>
  <p class="caution">זו תמונת מצב מתוארכת, לא ספירה חיה. סיווג תכנוני מאושר אינו היתר בנייה או אישור חיבור לרשת. הרשומות עשויות לחפוף; אין לחבר את הספירות.</p>
</section>
<section aria-labelledby="start">
<h2 id="start">מה תרצו לבדוק?</h2>
<div class="routes">
<article class="route"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="5" y="5" width="22" height="22" rx="3"/><path d="M10 11h12M10 16h12M10 21h8"/></svg><h3>תוכנית ומסמכי תכנון</h3><p>מצאו תוכנית לפי מחוז או מספר, ובדקו את הסיווג במרשם ואת המסמך הרשמי.</p><a href="${SITE}/plans/he/">עיון בכל התוכניות ←</a></article>
<article class="route"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 25h24M7 18l3-8h15l3 8zM17 10v8M13 18v7M22 18v7M3 7h4M5 5v4"/></svg><h3>פרויקטים בשטח</h3><p>עיינו בפרויקטים שנבדקו, בשלב הביצוע המדווח ובמקורות על החקלאות והחשמל.</p><a href="${list}">פתיחת רשימת הפרויקטים ←</a></article>
<article class="route"><svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 8l8-4 16 5-3 17-13 2-8-8zM12 4v24M20 7l-2 20"/></svg><h3>חלקה חקלאית</h3><p>חפשו לפי יישוב או מזהה חלקה וקבלו נקודת פתיחה לבדיקת מידע תכנוני וסביבתי.</p><a href="${SITE}/fields/he/">בדיקת חלקה ←</a></article>
</div></section>
<section aria-labelledby="stages"><h2 id="stages">מתוכנית על הנייר לפרויקט בשטח</h2>
<p>אגרו־וולטאיקה משלבת פעילות חקלאית וייצור חשמל סולארי באותו שטח. במרשם התכנון אפשר להבחין בין רשומות שעומדות בתנאי סף, רשומות בהליכי הפקדה ורשומות שמסווגות כמאושרות. בשכבה הנפרדת של הפרויקטים שנבדקו יש גם אתרים שדווחו כפעילים, מתקנים בבנייה ופיילוטים מחקריים.</p>
<p>פתחו את הרשומה שמעניינת אתכם ובדקו את מסמך המקור ואת תאריך הראיה. נתון שאינו מופיע אינו בהכרח אפס; אתר שלא מופיע במפה אינו בהכרח אתר שאינו קיים.</p>
<div class="note"><strong>מה המפה לא קובעת:</strong><p>שכבות התכנון והרגישות הסביבתית מסייעות בבדיקה ראשונית בלבד. הן אינן קובעות זכויות בקרקע, היתר בנייה, התאמה חקלאית או הנדסית, או התחייבות לחיבור לרשת.</p></div>
<div class="links"><a href="${SPFI}/he/article-agripv-pilot-call-host-farmer-guide/">מדריך לחקלאים</a><a href="${SPFI}/he/methods/">איך קוראים את הנתונים</a></div></section>
<section aria-labelledby="data"><h2 id="data">נתונים, מקורות ותיקונים</h2>
<p>אפשר לעיין ברשומות גם ללא תצוגת המפה, לבדוק מקורות ציבוריים ולפתוח את מסמכי התכנון במבא״ת. לכתבה, מחקר או השוואה בין אזורים יש לציין את מקור הנתון, את תאריך התצפית או הבדיקה ואת סיווג הרשומה. כך לא מבלבלים בין תוכנית שאושרה לבין מתקן שהוקם או תוצאות שנמדדו בשטח.</p>
<p>במפה ניתן לפתוח את כלי ההורדה ולייצא את הנתונים הזמינים לפי המסננים, בכפוף לתנאי השימוש. אם מצאתם טעות, אפשר להצביע על הרשומה ולצרף קישור למסמך המקורי דרך עמוד התיקונים.</p>
<div class="links"><a href="${SITE}/he/map/?layer=projects">מפה וכלי הורדה</a><a href="${SPFI}/he/methods/">שיטות עבודה ומקורות</a><a href="${SPFI}/he/corrections/">דיווח על תיקון</a></div></section>
<footer>מידע עצמאי של <bdi>SPFI</bdi>. הנתונים אינם תחליף לרשומה הרשמית במבא״ת.<br><a href="https://mavat.iplan.gov.il/">מינהל התכנון – מבא״ת</a><a href="${SPFI}/he/">SPFI בעברית</a></footer>
</main></body></html>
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
