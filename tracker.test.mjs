import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Script, runInNewContext } from 'node:vm';

const html = readFileSync(new URL('index.html', import.meta.url), 'utf8');
const application = html.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const seed = JSON.parse(html.match(/<script type="application\/json" id="seed">([\s\S]*?)<\/script>/)[1]);

const beforeStore = application.split('/* ---------- local storage layer')[0];
const csv = application.match(/function csv\(rows,cols\)\{[\s\S]*?\n\}/)[0];

class DemoDate extends Date {
  constructor(...parts) {
    if (parts.length) super(...parts);
    else super(2026, 11, 4, 12);
  }
}

function tracker() {
  const code = `${beforeStore}\n${csv}\nObject.assign(S, fixtures); return { S, calcEq, calcPm, statusOf, csv, iso }; })()`;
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
