// Presentation-only labels. Preserve source spellings and geographies in the data/export.
const regions = {
  'נגב':['Negev','נגב'],
  'שפלה והר':['Lowlands and Highlands','שפלה והר'],
  'צפון מרחב גליל גולן':['Galilee–Golan','צפון מרחב גליל גולן'],
  'צפון מרחב עמקים':['Northern Valleys','צפון מרחב עמקים'],
  'מרכז':['Central','מרכז']
};
const crops = {
  'רימון':'Pomegranate','פפריקה לתעשייה':'Paprika for processing','תפוחי אדמה סתיו':'Autumn potatoes',
  'טבורי':'Navel orange','אשכולית לבנה':'White grapefruit','פומלית':'Sweetie citrus','תאנים':'Figs',
  'צנונית':'Radish','קמבריה':'Cambria','טבורי ראוסטנברג':'Rustenberg navel orange',
  'אבטיח לפיצוח':'Watermelon for edible seeds','תירס לזרעים מכלוא':'Hybrid maize for seed',
  'שמוטי':'Shamouti orange','מנגולד (סלק עלים)':'Swiss chard',
  'פטרוזיליה בשטח פתוח לשוק מקומי':'Open-field parsley for the local market',
  'סטאר רובי (סאו רייז)':'Star Ruby grapefruit','פסיפלורה':'Passion fruit',
  'מלון סתיו במינהרות ובשפ (2 מחזורים בשנה)-ערבה':'Autumn melon, Arava (two crop cycles a year)',
  'שאר תבלינים אחרים לייצוא בש"פ':'Other herbs for export',
  'משתלת דקליים ועצי נוי במיכלים':'Container nursery for palms and ornamental trees',
  'מלון בשטח פתוח':'Open-field melon'
};
const localities = {
  "Ma'ale Gilboa":'מעלה גלבוע','Beit HaEmek':'בית העמק','Eilot':'אילות','Kfar Pines':'כפר פינס',
  'Gan Hashomron':'גן השומרון','Beer Milka':'באר מילכה','Yesha':'ישע','Yotvata':'יטבתה',
  'Ramat Negev Desert Agro-Research Center':'מרכז מו״פ חקלאי רמת נגב'
};
const claims = {
  actual_implementation_stage:['Reported stage','שלב מדווח'],
  project_organization_roles:['Project partners and roles','שותפים ותפקידיהם'],
  crop_groups:['Crops','גידולים'],
  installed_capacity:['Installed capacity','הספק מותקן'],
  installation_capacity_storage:['Solar capacity and storage','הספק סולארי ואגירה'],
  historical_capacity_storage:['Earlier capacity and storage figures','נתוני הספק ואגירה קודמים'],
  planned_capacity:['Planned capacity','הספק מתוכנן'],
  project_scope:['Project scope','היקף הפרויקט'],
  pilot_configuration:['Pilot setup','תצורת הפיילוט'],
  seasonal_crop_observation:['Seasonal crop observation','תצפית עונתית על גידולים']
};
const roles = {
  energy_developer_operator:['Energy developer and operator','יזם ומפעיל בתחום האנרגיה'],
  landholder_agricultural_partner:['Landholder and farming partner','בעל זכויות בקרקע ושותף חקלאי'],
  energy_developer:['Energy developer','יזם בתחום האנרגיה'],
  energy_developer_research_operator:['Energy developer and research operator','יזם בתחום האנרגיה ומפעיל המחקר'],
  agricultural_site_partner:['Farm site partner','שותף לאתר החקלאי'],
  technology_developer:['Technology developer','מפתח הטכנולוגיה'],
  research_host_agronomic_partner:['Research host and agronomy partner','מארח המחקר ושותף אגרונומי'],
  research_operator:['Research operator','מפעיל המחקר'],
  energy_project_partner:['Energy project partner','שותף לפרויקט האנרגיה'],
  regional_partner:['Regional partner','שותף אזורי'],
  agricultural_partner:['Farming partner','שותף חקלאי'],
  regional_energy_partner:['Regional energy partner','שותף אזורי בתחום האנרגיה']
};
const statuses = {
  corroborated:['Corroborated','נתמך במקורות נוספים'],
  documented:['Documented','מתועד'],
  conflicts:['Conflicting evidence','ראיות סותרות'],
  conflicted:['Conflicting evidence','ראיות סותרות'],
  not_established:['Not established','לא הוכח'],
  unknown:['Unknown','לא ידוע']
};
const textLabel=(lookup,key,lang)=>lookup[key]?.[lang==='he'?1:0]??String(key||'').replaceAll('_',' ');
export const claimLabel=(key,lang)=>textLabel(claims,key,lang);
export const roleLabel=(key,lang)=>textLabel(roles,key,lang);
export const evidenceStatusLabel=(key,lang)=>textLabel(statuses,key,lang);
export const candidateRegionLabel=(key,lang)=>textLabel(regions,key,lang);
export function localityLabel(record,lang){
 const value=record?.locality;
 if(!value) return '';
 if(record.layer==='candidates' && /^עיר\s*\/\s*כפר\s+ב\s*[-־]?\s*\d+$/u.test(value.trim()))return lang==='he'?'היישוב לא צוין במקור':'Locality not named in source';
 return lang==='he'&&record.layer==='projects'?(localities[value]??value):value;
}
export function cropLabel(raw,lang){
 const original=raw?.crop||'';
 return lang==='he'?original:(raw?.cropNameEn||crops[original]||original);
}
export const formatDunam=(value,lang)=> Number(value).toLocaleString(lang==='he'?'he-IL':'en-GB',{minimumFractionDigits:1,maximumFractionDigits:1});
export function layerDependencies(layer){
 if (layer==='public'||layer==='industrial') return [];
 return [layer,...(layer==='projects'?['outcomes']:layer==='plans'?['spatial']:[])];
}
