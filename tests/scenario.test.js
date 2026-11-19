import test from 'node:test';
import assert from 'node:assert/strict';
import {validateScenario, parseScenario, exampleScenario, nextArrivalId, MAX_FILE_BYTES, decimalHundredths, minutes} from '../src/scenario.js';

test('example is a fresh validated document with fictional IDs', () => {
  const a = exampleScenario();
  const b = exampleScenario();
  assert.deepEqual(validateScenario(a), a);
  assert.equal(a.arrivals.length, 8);
  a.arrivals[0].id = 'changed';
  assert.equal(b.arrivals[0].id, 'P01');
});

test('validation clones caller data without mutating frozen objects', () => {
  const value = exampleScenario();
  value.arrivals.forEach(Object.freeze);
  Object.freeze(value.arrivals);
  Object.freeze(value);
  const result = validateScenario(value);
  assert.deepEqual(result, value);
  assert.notEqual(result, value);
  assert.notEqual(result.arrivals, value.arrivals);
  assert.notEqual(result.arrivals[0], value.arrivals[0]);
});

test('JSON import rejects invalid structure and malicious extra fields', () => {
  for (const text of ['[1]', 'null', '{', '{"schemaVersion":1,"servers":1,"arrivals":[],"__proto__":{}}', '{"schemaVersion":1,"servers":true,"arrivals":[]}']) {
    assert.throws(() => parseScenario(text));
  }
});

test('bounded JSON import accepts zero arrivals and exact supported version', () => {
  const input = {schemaVersion: 1, servers: 16, arrivals: []};
  assert.deepEqual(parseScenario(JSON.stringify(input)), input);
});

test('file limit is bytes, including UTF8 and explicitly measured uploads', () => {
  assert.equal(MAX_FILE_BYTES, 262144);
  assert.throws(() => parseScenario(' '.repeat(MAX_FILE_BYTES + 1)), RangeError);
  assert.throws(() => parseScenario(' '.repeat(MAX_FILE_BYTES + 1), 0), RangeError);
  assert.throws(() => parseScenario('{}', MAX_FILE_BYTES + 1), RangeError);
  assert.throws(() => parseScenario('{}', -1), RangeError);
});

test('raw accessors are rejected without invocation', () => {
  let reads = 0;
  const value = {schemaVersion: 1, servers: 1, arrivals: []};
  Object.defineProperty(value, 'servers', {get() { reads += 1; return 1; }, enumerable: true});
  assert.throws(() => validateScenario(value), TypeError);
  assert.equal(reads, 0);
});

test('prototype and symbol fields cannot cross the document boundary', () => {
  const inherited = Object.create({extra: 1});
  Object.assign(inherited, {schemaVersion: 1, servers: 1, arrivals: []});
  assert.throws(() => validateScenario(inherited));
  const symbol = {schemaVersion: 1, servers: 1, arrivals: [], [Symbol('extra')]: 1};
  assert.throws(() => validateScenario(symbol));
});

test('empty array positions and duplicate IDs are rejected', () => {
  assert.throws(() => validateScenario({schemaVersion: 1, servers: 1, arrivals: new Array(1)}));
  const value = exampleScenario();
  value.arrivals[1].id = value.arrivals[0].id;
  assert.throws(() => validateScenario(value));
});

test('text IDs are limited, not transformed into HTML', () => {
  const value = exampleScenario();
  for (const id of ['<script>', 'A B', 'José', 'A'.repeat(49), '_ID']) {
    value.arrivals[0].id = id;
    assert.throws(() => validateScenario(value));
  }
  value.arrivals[0].id = 'A-z_9';
  assert.equal(validateScenario(value).arrivals[0].id, 'A-z_9');
});

test('all numerical form values preserve strict integer bounds', () => {
  for (const [field, values] of [['arrival', [-1, 100001, 1.5, NaN, true]], ['duration', [0, 10001, Infinity, '4', false]]]) {
    for (const invalid of values) {
      const value = exampleScenario();
      value.arrivals[0][field] = invalid;
      assert.throws(() => validateScenario(value));
    }
  }
});

test('next-ID helper fills gaps and cannot collide with edited IDs', () => {
  assert.equal(nextArrivalId([]), 'P01');
  assert.equal(nextArrivalId([{id: 'P01'}, {id: 'P03'}]), 'P02');
  assert.equal(nextArrivalId(Array.from({length: 200}, (_, i) => ({id: `P${String(i + 1).padStart(2, '0')}`}))), 'P201');
});

test('Portuguese formatting treats hundredths and minutes explicitly', () => {
  assert.equal(decimalHundredths(463), '4,63');
  assert.equal(decimalHundredths(10000), '100');
  assert.equal(minutes(8), '8 min');
});
test('IDs must end at the actual string boundary, including imported JSON', () => {
  for (const id of ['A\n', 'A\r', 'A\r\n', 'A\u2028', 'A\u2029']) {
    const value = {schemaVersion: 1, servers: 1, arrivals: [{id, arrival: 0, duration: 1}]};
    assert.throws(() => validateScenario(value), TypeError);
    assert.throws(() => parseScenario(JSON.stringify(value)), TypeError);
  }
});
