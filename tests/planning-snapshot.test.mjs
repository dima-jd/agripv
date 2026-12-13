import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file) => JSON.parse(readFileSync(new URL(`../data/${file}.json`, import.meta.url)));
const plans = read('plans'), candidates = read('candidates'), spatial = read('spatial');
const provenance = read('provenance'), potential = read('potential');
const projects = read('projects'), pv = read('pvplans'), storage = read('storage');

test('published planning and candidate dates describe the same AGRO batch', () => {
  assert.equal(provenance.planningBatchId, plans.batchId);
  assert.equal(provenance.planningRetrievedAt, plans.retrievedAt);
  assert.equal(provenance.planningSourceLastEditAt, plans.sourceLastEditAt);
  assert.equal(candidates.planningSource.batchId, plans.batchId);
  assert.equal(candidates.snapshotAt, provenance.candidatesSnapshotAt);
  assert.equal(candidates.methodologyVersion, provenance.candidatesMethodology);
  assert.equal(potential.agripvSummarySource.candidatesSnapshotAt, candidates.snapshotAt);
  assert.equal(potential.agripvSummarySource.methodologyVersion, candidates.methodologyVersion);
});

test('record counts and related planning retrieval dates agree with their payloads', () => {
  assert.equal(provenance.counts.plans, plans.features.length);
  assert.equal(provenance.counts.candidates, candidates.features.length);
  assert.equal(potential.summary.agripvScreeningQueuePublished, candidates.features.length);
  assert.equal(new Set(candidates.features.map((item) => item.id)).size, candidates.features.length);
  assert.equal(provenance.counts.pvplans, pv.features.length);
  assert.equal(provenance.pvPlansRetrievedAt, pv.retrievedAt);
  assert.equal(provenance.counts.storage, storage.features.length);
  assert.equal(provenance.storagePlansRetrievedAt, storage.retrievedAt);
});

test('construction watch matches the published plan batch and reviewed project IDs', () => {
  const reviewed = new Set(projects.projects.filter((p) => p.publicationState === 'published').map((p) => p.projectId));
  assert.equal(spatial.sourceBatchId, plans.batchId);
  assert.equal(provenance.constructionWatchBatchId, spatial.spatialBatchId);
  assert.equal(spatial.projectReviewBatchId, `project-review-${projects.reviewedAt}`);
  assert.equal(spatial.records.length, plans.features.length);
  for (const row of spatial.records) {
    if (row.projectId) assert.ok(reviewed.has(row.projectId), row.projectId);
    if (row.constructionWatch.category === 'observed_physical') {
      assert.ok(row.projectId, `Plan ${row.officialPlanId} has no reviewed project evidence`);
    }
  }
});
