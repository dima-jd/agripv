const regions={
  north:['North','צפון'], haifa:['Haifa','חיפה'], central:['Central','מרכז'],
  telaviv:['Tel Aviv','תל אביב'], jerusalem:['Jerusalem','ירושלים'], south:['South','דרום'],
  multi:['Multiple districts','מספר מחוזות'], unknown:['Unassigned or outside coverage','ללא שיוך או מחוץ לכיסוי'],
  golan:['Golan Heights','רמת הגולן']
};
const districtAliases=new Map([
  ['north','north'],['northern','north'],['צפון','north'],['haifa','haifa'],['חיפה','haifa'],
  ['central','central'],['מרכז','central'],['tel aviv','telaviv'],['תל אביב','telaviv'],
  ['jerusalem','jerusalem'],['ירושלים','jerusalem'],['south','south'],['southern','south'],['דרום','south'],
  ['golan heights','golan'],['רמת הגולן','golan']
]);
function labeledDistrict(value){
  const keys=String(value??'').split(',').map(v=>districtAliases.get(v.trim().toLowerCase())).filter(Boolean);
  return new Set(keys).size>1?'multi':keys[0]||'unknown';
}
function inRing([x,y],ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [ax,ay]=ring[i],[bx,by]=ring[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
  }
  return inside;
}
function candidatesDistrict(feature,geography){
  if(['גולן','בוקעאתא'].includes(feature.properties?.authority)) return 'golan';
  const g=feature.geometry;
  const rings=g?.type==='Polygon'?[g.coordinates?.[0]]:g?.type==='MultiPolygon'?g.coordinates.map(p=>p[0]):[];
  const bins=new Set();
  for(const ring of rings){
    if(!ring?.length) continue;
    // Representative point of each outer ring: mean of vertices excluding duplicate closure.
    const last=ring[ring.length-1];
    const points=ring.length>1&&ring[0][0]===last[0]&&ring[0][1]===last[1]?ring.slice(0,-1):ring;
    const point=points.reduce(([x,y],[a,b])=>[x+a/points.length,y+b/points.length],[0,0]);
    const matched=Object.entries(geography.districts).filter(([,r])=>inRing(point,r[0])&&!r.slice(1).some(h=>inRing(point,h)));
    if(matched.length>1) return 'multi';
    bins.add(matched[0]?.[0]||'unknown');
  }
  return bins.size>1?'multi':Array.from(bins)[0]||'unknown';
}
const blank=()=>({screened:0,inProcess:0,approved:0,built:0});
const h=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
export function regionalCoverage({candidates,plans,projects,geography}){
  const ready={
    screened:Array.isArray(candidates?.features)&&!!geography?.districts,
    plans:Array.isArray(plans?.features),
    built:Array.isArray(projects?.projects)
  };
  const rows=Object.fromEntries(Object.keys(regions).map(k=>[k,blank()]));
  if(ready.screened){
    const seen=new Set();
    for(const feature of candidates.features){
      const id=feature.properties?.sourceParcelId??feature.properties?.candidateId;
      if(id==null||seen.has(String(id))) continue;
      seen.add(String(id));
      rows[candidatesDistrict(feature,geography)].screened++;
    }
  }
  let otherPlanStatus=0;
  if(ready.plans){
    const byNumber=new Map();
    for(const f of plans.features){
      const p=f.properties||{}, number=String(p['AGRO_csv_מספר_תכנית']||'').trim();
      if(!number) continue;
      const group=number.startsWith('219-')?'golan':labeledDistrict(p['AGRO_csv_מחוזות']);
      const status=p['AGRO_csv_סטטוס_ראשי'];
      if(!byNumber.has(number)) byNumber.set(number,{groups:new Set(),statuses:new Set()});
      byNumber.get(number).groups.add(group);byNumber.get(number).statuses.add(status);
    }
    for(const {groups,statuses} of byNumber.values()){
      const row=rows[groups.size>1?'multi':[...groups][0]];
      const status=[...statuses][0];
      if(statuses.size!==1||!['מאושרת','בתהליך'].includes(status)){otherPlanStatus++;continue;}
      row[status==='מאושרת'?'approved':'inProcess']++;
    }
  }
  let latestBuiltObservation=null;
  if(ready.built){
    const sources=new Map((projects.sources||[]).map(s=>[s.sourceId,s]));
    const sites=new Map();
    for(const p of projects.projects){
      const claim=p.claims?.find(c=>c.claimId===p.actualStageClaimId);
      const groups=new Set((claim?.evidence||[]).filter(ref=>['supports_directly','corroborates'].includes(ref.relationship)).map(ref=>sources.get(ref.sourceId)?.independenceGroup).filter(Boolean));
      if(p.publicationState!=='published'||!p.site?.siteId||claim?.visibility!=='public'||claim.editorialState!=='published'||
         !claim.observedAt||claim.evidenceStatus!=='corroborated'||groups.size<2||!['operational','commissioned'].includes(claim.value?.code)) continue;
      const key=p.officialPlanLinks?.some(l=>l.linkDecision==='approved'&&String(l.planNumber).startsWith('219-'))?'golan':labeledDistrict(p.site.district);
      if(latestBuiltObservation===null||claim.observedAt>latestBuiltObservation)latestBuiltObservation=claim.observedAt;
      if(!sites.has(p.site.siteId)) sites.set(p.site.siteId,new Set());
      sites.get(p.site.siteId).add(key);
    }
    for(const groups of sites.values()) rows[groups.size>1?'multi':[...groups][0]].built++;
  }
  const totals=blank();
  for(const row of Object.values(rows)) for(const k of Object.keys(totals)) totals[k]+=row[k];
  return {rows,totals,ready,otherPlanStatus,latestBuiltObservation};
}
export function coverageHTML(inputs,lang){
  const he=lang==='he', t=(a,b)=>he?b:a, ix=he?1:0;
  const {rows,totals,ready,otherPlanStatus,latestBuiltObservation}=regionalCoverage(inputs);
  const na=t('Not available','לא זמין');
  const n=(value,ok)=>ok?value.toLocaleString(he?'he-IL':'en-GB'):na;
  const day=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}/.test(value)?value.slice(0,10):na;
  const cells=(row)=>[n(row.screened,ready.screened),n(row.inProcess,ready.plans),n(row.approved,ready.plans),n(row.built,ready.built),na];
  const columns=[t('Screened shortlist','חלקות ברשימת הסינון'),t('Plans in process','תכניות בתהליך'),
    t('Approved plans','תכניות מאושרות'),t('Verified built sites','אתרים שהקמתם אומתה'),
    t('Comparable MWp','הספק בר־השוואה (MWp)')];
  const row=(label,values)=>`<tr><th scope="row">${h(label)}</th>${cells(values).map(v=>`<td>${h(v)}</td>`).join('')}</tr>`;
  return `<section class="coverage" aria-labelledby="coverage-title">
    <h3 id="coverage-title">${t('Regional Evidence Coverage','כיסוי ראיות לפי אזור')}</h3>
    <p>${t('Three different snapshots, not stages of the same pipeline. Do not add these columns or read them as conversion rates.',
      'שלוש תמונות מצב שונות, לא שלבים של אותו תהליך. אין לחבר את העמודות או לפרש אותן כשיעורי מעבר.')}</p>
    <div class="coverage-scroll" role="region" aria-labelledby="coverage-title" tabindex="0"><table>
    <thead><tr><th scope="col">${t('District','מחוז')}</th>${columns.map(c=>`<th scope="col">${h(c)}</th>`).join('')}</tr></thead>
    <tbody>${Object.keys(regions).filter(k=>k!=='golan').map(k=>row(regions[k][ix],rows[k])).join('')}</tbody>
    </table></div>
    <aside class="coverage-inset" aria-labelledby="coverage-golan"><h4 id="coverage-golan">${regions.golan[ix]}</h4>
    <dl>${columns.map((c,i)=>`<div><dt>${h(c)}</dt><dd>${h(cells(rows.golan)[i])}</dd></div>`).join('')}</dl>
    <p>${t('Shown separately and excluded from the district rows. Plans use committee prefix 219; shortlist uses explicit Golan authority, and verified sites use an explicit location or an exact linked plan.',
      'מוצג בנפרד ואינו נספר בשורות המחוזות. תכניות משויכות לפי קידומת ועדה 219; חלקות לפי רשות מזוהה בגולן, ואתרים מאומתים לפי מיקום מפורש או תכנית מקושרת במדויק.')}</p></aside>
    <p class="minor">${t('Published shortlist','רשימת הסינון שפורסמה')}: ${n(totals.screened,ready.screened)} (${day(inputs.candidates?.snapshotAt)}).
    ${t('AGRO statutory register','מרשם התכנון AGRO')}: ${n(totals.inProcess+totals.approved,ready.plans)} (${day(inputs.plans?.retrievedAt)}).
    ${t('Reviewed project records','רשומות פרויקטים שנבדקו')}: ${n(inputs.projects?.projects?.length,ready.built)} (${t('registry-wide review','סקירת המאגר המלא')}: ${day(inputs.projects?.reviewedAt)}).
    ${t('Latest qualifying built observation','תצפית אחרונה העומדת בתנאי האימות')}: ${day(latestBuiltObservation)}.
    ${otherPlanStatus?` ${t('Other or conflicting plan statuses omitted','סטטוסים אחרים או סותרים אינם נספרים')}: ${n(otherPlanStatus,true)}.`:''}</p>
    <p class="minor">${t('The shortlist is not the full screening universe. Plans are counted once by plan number and do not prove construction. Built sites are dated, corroborated commissioning or operations in reviewed records, not a census. Construction, research pilots and developer-only reports are not counted. Zero means none in these sources, not none in the district. Comparable AgriPV MWp is not available.',
      'הרשימה אינה כלל החלקות שנסקרו. כל תכנית נספרת פעם אחת לפי מספרה ואינה מעידה על הקמה. אתרים שהוקמו נספרים רק כשיש ראיות מתוארכות ומוצלבות להפעלה, לא כמפקד מלא. הקמה בתהליך, ניסויי מחקר ודיווחי יזם בלבד אינם נספרים. אפס מציין שאין תיעוד במקורות אלה, לא שאין אתרים במחוז. הספק אגרו־וולטאי בר־השוואה אינו זמין.')}</p>
    <p class="minor">${t('District geography','גאוגרפיית מחוזות')}: <a href="./data/coverage-districts.json">${h(inputs.geography?.version||na)}</a>.
    ${t('Parcels use representative points; plans and verified sites use reported district labels. Agricultural service regions are not districts.',
      'חלקות משויכות לפי נקודות מייצגות; תכניות ואתרים מאומתים לפי שמות המחוזות במקורות. מרחבי שירות חקלאיים אינם מחוזות.')}</p>
    </section>`;
}
