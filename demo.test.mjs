import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';

class Element extends EventTarget {
  children = [];
  attributes = new Map();
  textContent = '';

  append(child) { this.children.push(child); }
  replaceChildren() { this.children.length = 0; }
  setAttribute(name, value) { this.attributes.set(name, value); }
}

test('T5 built demo drives the search, review, and exception UI', async () => {
  const file = (name) => new URL(name, import.meta.url);
  execFileSync(process.execPath, [fileURLToPath(file('build.mjs'))]);
  const html = await readFile(file('demo.html'), 'utf8');
  const bundledScript = html.match(/<script type="module">([\s\S]*?)<\/script>/)?.[1];
  assert.ok(bundledScript);
  assert.doesNotMatch(bundledScript, /^import /m);

  const elements = new Map(['#search', '#asset', '#symptom', '#results'].map((id) => [id, new Element()]));
  const document = { querySelector: (id) => elements.get(id), createElement: () => new Element() };
  runInNewContext(bundledScript.replace(/^export /gm, ''), { document });

  const form = elements.get('#search');
  const asset = elements.get('#asset');
  const symptom = elements.get('#symptom');
  const results = elements.get('#results');
  assert.equal(asset.children.length, 3);
  asset.value = 'AH-01';
  symptom.value = 'Intermittent airflow and a rattling noise';
  form.dispatchEvent(new Event('submit', { cancelable: true }));
  assert.equal(results.children[0].textContent, 'Candidate incidents');
  const card = results.children[2];
  assert.match(card.children[1].textContent, /ISS-101/);
  const [relevant, dismiss] = card.children[5].children;
  const status = card.children[6];
  relevant.dispatchEvent(new Event('click'));
  assert.equal(status.textContent, 'Marked relevant for this review');
  dismiss.dispatchEvent(new Event('click'));
  assert.equal(status.textContent, 'Dismissed for this review');
  assert.equal(relevant.attributes.get('aria-pressed'), 'false');

  for (const [equipmentId, description, heading] of [
    ['AH-01', 'airflow', 'No strong match'],
    ['FN-03', 'airflow rattling', 'No incident history'],
    ['AH-01', 'and the', 'Check the symptom'],
  ]) {
    asset.value = equipmentId;
    symptom.value = description;
    symptom.dispatchEvent(new Event('input'));
    assert.equal(results.children.length, 0);
    form.dispatchEvent(new Event('submit'));
    assert.equal(results.children[0].textContent, heading);
  }
});
