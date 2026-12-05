import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const load = path => readFileSync(new URL(path,import.meta.url),'utf8');
const script = load('intake.js');
const intake = runInNewContext(`${script}\nMaintenanceIntake;`,{crypto:webcrypto,TextEncoder});
const html = load('index.html');
const seed = JSON.parse(html.match(/<script type="application\/json" id="seed">([\s\S]*?)<\/script>/)[1]);
const assets = seed.collections.equipment.map(item=>({id:item.trackingId,name:item.name,type:'equipment',recordId:item._id}));

test('T9 model distinguishes held-out emails and drive records by their text',()=>{
  const expected = ['request','service','schedule','other','request'];
  for (const [index,source] of intake.examples.entries()) {
    assert.equal(intake.inspect({...source,title:'anonymous.txt',kind:'Shared-drive file'},assets).label,expected[index]);
  }
  assert.equal(intake.classify('xqzx wzxq xxww').label,'uncertain');
});

test('T10 extraction keeps source evidence and blocks incomplete or conflicting fields',()=>{
  const [request,,schedule,,incomplete] = intake.examples;
  const accepted = intake.inspect(request,assets);
  assert.equal(accepted.reason,'');
  assert.equal(accepted.asset.id,'AH-101');
  assert.equal(accepted.date,'2026-12-03');
  assert.ok(accepted.evidence.every(line=>request.text.includes(line)));
  assert.match(intake.inspect(incomplete,assets).reason,/asset ID/);
  assert.match(intake.inspect({...request,text:request.text+'\nAsset: PS-410'},assets).reason,/asset ID/);
  assert.match(intake.inspect({...schedule,text:schedule.text.replace('2026-12-18','2026-02-30')},assets).reason,/valid due date/);
  assert.match(intake.inspect({...schedule,text:schedule.text+'\nDue date: 2026-12-19'},assets).reason,/valid due date/);
});

test('T11 source fingerprints identify re-imported text independent of line endings',async()=>{
  const text = intake.examples[0].text;
  assert.equal(await intake.fingerprint(text),await intake.fingerprint(text.replaceAll('\n','\r\n')+'\n'));
  assert.notEqual(await intake.fingerprint(text),await intake.fingerprint(intake.examples[1].text));
});
