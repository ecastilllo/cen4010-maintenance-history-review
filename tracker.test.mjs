import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script, runInNewContext } from 'node:vm';

const html = readFileSync(new URL('index.html', import.meta.url), 'utf8');
const application = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const seed = JSON.parse(html.match(/<script type="application\/json" id="seed">([\s\S]*?)<\/script>/)[1]);

const beforeStore = application.split('/* ---------- local storage layer')[0];
const csv = application.match(/function csv\(rows,cols\)\{[\s\S]*?\n\}/)[0];

test('T13 service search matches assets, report titles and filenames across old and imported records', () => {
  const helpers = application.slice(application.indexOf('function serviceReportNames('), application.indexOf('function vService('));
  const search = runInNewContext(helpers + '\n;({serviceReportNames, normalizeServiceSearch, serviceMatchesSearch})', {URL});
  const legacy = {...seed.collections.services[0], _assetName: 'Training Air Handler'};
  const imported = {...legacy, intakeSource: {title: '02-filter_check.txt'}, reportName: 'Quarterly visit',
    docLink: 'https://example.org/reports/Air%20Balance.pdf?download=1#page=2'};
  function matches(record, query) {
    const terms = search.normalizeServiceSearch(query).split(/\s+/).filter(Boolean);
    return search.serviceMatchesSearch({...record, _reports: search.serviceReportNames(record)}, terms);
  }
  assert.deepEqual(Array.from(search.serviceReportNames(imported)), ['Quarterly visit', '02-filter_check.txt', 'Air Balance.pdf']);
  assert.ok(matches(imported, 'BALANCE AH-101'));
  assert.ok(matches(imported, 'filter check handler'));
  assert.ok(matches(imported, 'quarterly visit'));
  assert.ok(matches(legacy, 'Air Handler'));
  assert.ok(matches(legacy, 'intake filter'));
  assert.ok(matches(legacy, ' '));
  assert.ok(!matches(legacy, 'quarterly visit'));
  assert.ok(!matches(imported, 'AH-101 unrelated'));
  assert.deepEqual(Array.from(search.serviceReportNames({docLink: 'reports\\45% load.pdf'})), ['45% load.pdf']);
});

class DemoDate extends Date {
  constructor(...parts) {
    if (parts.length) super(...parts);
    else super(2026, 11, 4, 12);
  }
}

function tracker() {
  const code = `${beforeStore}\n${csv}\nObject.assign(S, fixtures); return { S, calcEq, calcPm, statusOf, csv, iso, addSampleHistory }; })()`;
  return runInNewContext(code, { Date: DemoDate, fixtures: structuredClone(seed.collections) });
}

test('T1 artifact script parses and the published seed contains only the fictional fixtures', () => {
  assert.doesNotThrow(() => new Script(application));
  assert.equal(seed.schema, 1);
  assert.doesNotMatch(html, /FXI|OneDrive|(?:[A-Z]:\\{1,2}Users\\{1,2})|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i);
  for (const [section, records] of Object.entries(seed.collections)) {
    assert.ok(records.length > 0, section);
    assert.ok(records.every(({ _id }) => /^sample-/.test(_id) || (section === 'settings' && _id === 'config')));
  }
});

test('T2 latest service advances the next calendar due date and changes the status', () => {
  const { S, calcEq, iso } = tracker();
  S.settings = S.settings[0];
  const asset = S.equipment.find(({ trackingId }) => trackingId === 'AH-101');
  assert.equal(calcEq(asset).st, 'OVERDUE');
  assert.equal(iso(calcEq(asset).next), '2026-10-31');
  S.services.push({ itemId: 'AH-101', date: '2026-12-04' });
  assert.equal(iso(calcEq(asset).last), '2026-12-04');
  assert.equal(iso(calcEq(asset).next), '2027-01-03');
  assert.equal(calcEq(asset).st, 'DUE SOON');
});

test('T3 fixed deadlines are honored and incomplete schedules show no data', () => {
  const { S, calcEq, iso } = tracker();
  S.settings = S.settings[0];
  const scale = S.equipment.find(({ trackingId }) => trackingId === 'SC-301');
  assert.equal(iso(calcEq(scale).next), '2027-01-08');
  assert.equal(calcEq(S.equipment.find(({ trackingId }) => trackingId === 'FN-401')).st, 'NO DATA');
});

test('T4 runtime and calendar schedules use the earlier deadline and handle missing readings', () => {
  const { S, calcPm, iso } = tracker();
  S.settings = S.settings[0];
  const pm = S.pms[0];
  const input = calcPm(pm);
  assert.equal(input.rem, 2);
  assert.equal(input.by, 'Run hours');
  assert.equal(iso(input.next), '2026-12-04');
  assert.equal(calcPm({ ...pm, currentHours: '' }).by, 'Calendar');
  assert.equal(calcPm({ ...pm, currentHours: 201 }).st, 'OVERDUE');
});

test('T5 CSV preserves commas, line breaks, and quotes in record fields', () => {
  const { csv } = tracker();
  assert.equal(csv([{ notes: 'Checked, then wrote "OK"\nDone' }], ['notes']), 'notes\r\n"Checked, then wrote ""OK""\nDone"');
});

test('T7 expanded history links each service and issue to a unique fixture asset', () => {
  const { equipment, pms, services, issues, contractors, contacts } = seed.collections;
  const assetIds = [...equipment.map(({trackingId})=>trackingId), ...pms.map(({pmId})=>pmId)];
  assert.equal(new Set(assetIds).size, assetIds.length);
  assert.deepEqual([equipment.length, pms.length, services.length, issues.length, contractors.length, contacts.length], [12, 5, 39, 10, 8, 6]);
  assert.ok(services.every(({itemId})=>assetIds.includes(itemId)));
  assert.ok(issues.every(({trackingId})=>assetIds.includes(trackingId)));
  assert.ok(issues.some(({status})=>status==='Open'));
  assert.ok(issues.some(({status})=>status==='Closed'));
  assert.ok(contractors.some(({followUp})=>followUp==='Y'));
});

test('T8 sample history is added once while preserving existing records and linked data', () => {
  const { addSampleHistory } = tracker();
  const snapshot = structuredClone(seed);
  delete snapshot.meta.sampleRevision;
  for (const records of Object.values(snapshot.collections)) {
    records.splice(0, records.length, ...records.filter(({_id})=>!_id.startsWith('sample-history-')));
  }
  snapshot.collections.equipment[0].name = 'Edited air handler';
  snapshot.collections.settings[0].warn1 = 21;
  const before = structuredClone(snapshot);
  assert.equal(addSampleHistory(snapshot,seed,{name:'linked.json'}),false);
  assert.deepEqual(snapshot,before);
  assert.equal(addSampleHistory(snapshot,seed,null),true);
  assert.equal(snapshot.collections.equipment[0].name,'Edited air handler');
  assert.equal(snapshot.collections.settings[0].warn1,21);
  assert.equal(snapshot.collections.services.length,39);
  snapshot.collections.services.pop();
  assert.equal(addSampleHistory(snapshot,seed,null),false);
  assert.equal(snapshot.collections.services.length,38);
});
