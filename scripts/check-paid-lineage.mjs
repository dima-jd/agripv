import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {isGovMapPotential} from '../map-data.js';

const uses = new Set(['paid_pilot','report','export','customer_screenshot','model_input','licensing_bundle']);

/** Pass one entry per artifact or model input, with every upstream source (not only the immediate producer). */
export function assertPaidLineage(entries) {
  if (!Array.isArray(entries)||!entries.length) throw Error('A nonempty paid artifact manifest is required');
  for (const entry of entries) {
    if (!entry?.artifact||!uses.has(entry.use)||!Array.isArray(entry.sources)||!entry.sources.length)
      throw Error('Every paid artifact must name its purpose and complete upstream lineage');
    for (const source of entry.sources) {
      if (!source?.sourceId || isGovMapPotential(source))
        throw Error(entry.artifact+': missing or restricted GovMap source lineage');
      if (source.commercialUse!=='cleared' || typeof source.authorizationRef!=='string' || !source.authorizationRef.trim())
        throw Error(entry.artifact+': commercial use not cleared for '+source.sourceId);
    }
  }
  return true;
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  try {
    if(!process.argv[2]) throw Error('Usage: node scripts/check-paid-lineage.mjs <manifest.json>');
    assertPaidLineage(JSON.parse(readFileSync(process.argv[2],'utf8')));
    console.log('Paid artifact manifest passed the GovMap and clearance checks.');
  } catch(error) {console.error(error.message);process.exitCode=1;}
}
