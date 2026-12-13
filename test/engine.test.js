import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sample, validate, compare, trialPlan, reviewPacket, comparisonCsv } from '../site/engine.js';
const fixture = () => structuredClone(sample);

test('the demo distinguishes lot results, typical values and ingredient ranges', () => {
  const [reference, typical, disclosure] = compare(fixture());
  assert.equal(reference.verdict, 'Meets screening criteria');
  assert.equal(reference.cost, 12);
  assert.equal(typical.results.active.state, 'Indicative');
  assert.equal(typical.cost, null);
  assert.equal(disclosure.results.active.state, 'Needs verification');
  assert.equal(disclosure.results.performance.state, 'Needs verification');
  assert.equal(disclosure.cost, null);
});

test('an eligible CoA result enables cost and screening', () => {
  const data = fixture();
  data.evidence.push({ ...data.evidence[0], id:'E10',grade:'B',lot:'B2811',low:28,high:28 });
  const row = compare(data)[1];
  assert.equal(row.verdict,'Meets screening criteria');
  assert.equal(row.cost.toFixed(2),'10.89');
});

test('method and lot must match, and unreviewed entries cannot pass', () => {
  const data = fixture();
  data.evidence[0].lot = 'Other';
  data.evidence[1].condition += ' modified';
  data.evidence[2].checked = false;
  const row = compare(data)[0];
  for (const result of Object.values(row.results)) assert.equal(result.state,'Needs verification');
});

test('a conflict blocks active-equivalent cost', () => {
  const data = fixture();
  data.evidence.push({...data.evidence[0],id:'E10',low:32,high:32});
  const row = compare(data)[0];
  assert.equal(row.results.active.state,'Conflict');
  assert.equal(row.cost,null);
  assert.match(trialPlan(data,'A')[0].action,/Reconcile/);
});

test('identical reported values do not create a conflict', () => {
  const data = fixture();
  data.evidence.push({...data.evidence[0],id:'E10'});
  assert.equal(compare(data)[0].results.active.state,'Meets gate');
});

test('property range and screening gate are handled independently', () => {
  const data = fixture();
  data.limits.viscosity = 700;
  assert.equal(compare(data)[1].verdict,'Outside criteria');
  data.evidence[0].high = 35;
  assert.equal(compare(data)[0].results.active.value,undefined);
});

test('the proposed trial lists methods, gates and evidence IDs', () => {
  const plan = trialPlan(fixture(),'C');
  assert.deepEqual(plan.map(x => x.property),['Active content','Bench performance']);
  assert.deepEqual(plan.map(x => x.evidence),[['E07'],['E09']]);
  assert.equal(plan[1].gate,'≥85 %');
  assert.match(plan[1].method,/F-01/);
});

test('invalid imported data is rejected', () => {
  const data = fixture();
  data.evidence[0].high = 10;
  assert.throws(() => validate(data),/maximum/);
  data.evidence[0].high = 30;
  data.evidence[1].id = data.evidence[0].id;
  assert.throws(() => validate(data),/unique/);
  assert.throws(() => validate({version: 9}),/version 1/);
});

test('Grok packet includes unresolved numeric evidence and excludes identifying fields', () => {
  const prompt = reviewPacket(fixture());
  assert.match(prompt,/"type": "sds"/);
  assert.match(prompt,/"id": "E07"/);
  assert.doesNotMatch(prompt,/Bracken|B2811|DF-Blend|15–40 wt%|Lab record|USD/);
});

test('CSV contains evidence IDs and protects formula-like text', () => {
  const data = fixture();
  data.grades[1].name = '=SUM(1,2)';
  const csv = comparisonCsv(data);
  assert.ok(csv.includes('"\'=SUM(1,2)"'));
  assert.match(csv,/"E04"/);
  assert.match(csv,/"12.00"/);
});
