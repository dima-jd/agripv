import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export function checkSnapshot(dataDir) {
  const errors=[];
  const read=name=>JSON.parse(readFileSync(join(dataDir,name),'utf8'));
  for(const name of readdirSync(dataDir,{recursive:true})){
    if(/(?:^|[/\\])(?:public|industrial|public-space|industrial-authorities)\.(?:geo)?json$/i.test(name))errors.push('Restricted mirror file: '+name);
  }
  for(const [name,checks] of [
    ['potential.json', potential => [
      ...Object.keys(potential.summary??{}).filter(k=>/^(public|industrial)/.test(k)),
      ...['public','industrial'].flatMap(k=>potential.layers?.[k]||potential.geometry?.[k]?[k]:[]),
      ...(potential.officialMethod?.publicCovering||potential.officialMethod?.rooftops?['GovMap officialMethod']:[]),
    ]],
    ['provenance.json', provenance => Object.keys(provenance.counts??{}).filter(k=>/^(public|industrial)/.test(k))],
  ]){
    if(!existsSync(join(dataDir,name))){errors.push('Missing '+name);continue;}
    const data=read(name);
    for(const k of ['public','industrial'])if(data.govMapPublication?.[k]!=='link_only')errors.push(name+': expected '+k+' to be link_only');
    for(const k of checks(data))errors.push(name+': restricted payload key '+k);
  }
  return errors;
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const errors=checkSnapshot(resolve(process.argv[2]??'data'));
  if(errors.length){console.error(errors.join('\n'));process.exitCode=1;}
  else console.log('GovMap boundary: public and industrial data are link-only.');
}
