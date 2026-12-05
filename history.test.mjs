import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHistorySearch, equipment, incidents, reviewMatch } from './history.mjs';

const search = createHistorySearch(equipment, incidents);

test('T1 ranks the relevant same-equipment source and exposes the evidence', () => {
  const result = search('AH-01', 'Intermittent airflow and a rattling noise');
  assert.equal(result.kind, 'matches');
  assert.equal(result.matches[0].record.id, 'ISS-101');
  assert.deepEqual(result.matches[0].terms, ['intermittent', 'airflow', 'rattling']);
  assert.ok(result.matches.every(({ record }) => record.asset === 'AH-01'));
  assert.equal(result.matches[0].record.finding, incidents[0].finding);
});

test('T2 rejects weak matches and distinguishes equipment without history', () => {
  assert.deepEqual(search('AH-01', 'airflow'), { kind: 'weak-evidence', matches: [] });
  assert.deepEqual(search('AH-01', 'purple barcode'), { kind: 'weak-evidence', matches: [] });
  assert.deepEqual(search('FN-03', 'Intermittent airflow'), { kind: 'no-history', matches: [] });
});

test('T3 rejects missing or invalid input', () => {
  for (const [asset, symptom] of [['AH-01', ' and the '], ['AH-01', 'a'.repeat(301)], ['AH-01', null], ['unknown', 'airflow rattling']]) {
    assert.deepEqual(search(asset, symptom), { kind: 'invalid', matches: [] });
  }
});

test('T4 records an explicit review decision for a displayed record without changing its history', () => {
  const result = search('AH-01', 'Intermittent airflow and a rattling noise');
  const before = structuredClone(incidents);
  assert.deepEqual(reviewMatch(result, 'ISS-101', 'relevant'), { recordId: 'ISS-101', decision: 'relevant' });
  assert.deepEqual(reviewMatch(result, 'ISS-101', 'dismissed'), { recordId: 'ISS-101', decision: 'dismissed' });
  assert.throws(() => reviewMatch(result, 'ISS-201', 'relevant'));
  assert.throws(() => reviewMatch(result, 'ISS-101', 'approved-work'));
  assert.deepEqual(incidents, before);
});

