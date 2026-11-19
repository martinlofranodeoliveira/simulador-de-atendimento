import test from 'node:test';
import assert from 'node:assert/strict';
import {simulate} from '../src/engine.js';

const document = (servers = 1, arrivals = []) => ({schemaVersion: 1, servers, arrivals});
const job = (id, arrival, duration) => ({id, arrival, duration});
const zeroSummary = {arrivals: 0, totalWait: 0, maxWait: 0, waited: 0, serviceMinutes: 0, elapsedMinutes: 0, idleMinutes: 0, utilizationBasisPoints: 0, meanWaitHundredths: 0};

test('empty scenario has a closed, complete result and zero measures', () => {
  assert.deepEqual(simulate(document(16)), {schemaVersion: 1, status: 'complete', servers: 16, jobs: [], summary: zeroSummary});
});

test('one arrival includes initial idle time in the observation', () => {
  assert.deepEqual(simulate(document(2, [job('A', 12, 6)])), {
    schemaVersion: 1, status: 'complete', servers: 2,
    jobs: [{id: 'A', arrival: 12, duration: 6, server: 1, start: 12, end: 18, wait: 0}],
    summary: {arrivals: 1, totalWait: 0, maxWait: 0, waited: 0, serviceMinutes: 6, elapsedMinutes: 18, idleMinutes: 30, utilizationBasisPoints: 1667, meanWaitHundredths: 0}
  });
});

test('same-time arrivals preserve input order rather than sorting IDs', () => {
  const result = simulate(document(1, [job('B', 0, 2), job('A', 0, 1)]));
  assert.deepEqual(result.jobs, [
    {id: 'B', arrival: 0, duration: 2, server: 1, start: 0, end: 2, wait: 0},
    {id: 'A', arrival: 0, duration: 1, server: 1, start: 2, end: 3, wait: 2}
  ]);
  assert.deepEqual(result.summary, {arrivals: 2, totalWait: 2, maxWait: 2, waited: 1, serviceMinutes: 3, elapsedMinutes: 3, idleMinutes: 0, utilizationBasisPoints: 10000, meanWaitHundredths: 100});
});

test('free servers use smallest index, not the oldest idle time', () => {
  const result = simulate(document(2, [job('A', 0, 2), job('B', 0, 1), job('C', 3, 1)]));
  assert.deepEqual(result.jobs.map(({server, start, end}) => [server, start, end]), [[1, 0, 2], [2, 0, 1], [1, 3, 4]]);
  assert.equal(result.summary.utilizationBasisPoints, 5000);
});

test('busy servers choose earliest availability and break ties by index', () => {
  const result = simulate(document(2, [job('A', 0, 4), job('B', 0, 2), job('C', 0, 2), job('D', 0, 1)]));
  assert.deepEqual(result.jobs.map(({id, server, start, end, wait}) => [id, server, start, end, wait]), [
    ['A', 1, 0, 4, 0], ['B', 2, 0, 2, 0], ['C', 2, 2, 4, 2], ['D', 1, 4, 5, 4]
  ]);
});

test('sorting arrivals does not reorder the caller array', () => {
  const input = document(1, [job('E', 5, 3), job('A', 0, 2), job('B', 1, 2)]);
  const before = structuredClone(input);
  const result = simulate(input);
  assert.deepEqual(input, before);
  assert.deepEqual(result.jobs.map(({id, start, wait}) => [id, start, wait]), [['A', 0, 0], ['B', 2, 1], ['E', 5, 0]]);
  assert.equal(result.summary.meanWaitHundredths, 33);
  assert.equal(result.summary.utilizationBasisPoints, 8750);
});

test('sample scenario exposes its complete independently hand-checked trace', () => {
  const input = document(2, [job('P01', 0, 8), job('P02', 0, 5), job('P03', 2, 7), job('P04', 4, 4), job('P05', 6, 10), job('P06', 8, 6), job('P07', 8, 5), job('P08', 12, 8)]);
  const result = simulate(input);
  assert.deepEqual(result.jobs.map(({id, server, start, end, wait}) => [id, server, start, end, wait]), [
    ['P01', 1, 0, 8, 0], ['P02', 2, 0, 5, 0], ['P03', 2, 5, 12, 3], ['P04', 1, 8, 12, 4],
    ['P05', 1, 12, 22, 6], ['P06', 2, 12, 18, 4], ['P07', 2, 18, 23, 10], ['P08', 1, 22, 30, 10]
  ]);
  assert.deepEqual(result.summary, {arrivals: 8, totalWait: 37, maxWait: 10, waited: 6, serviceMinutes: 53, elapsedMinutes: 30, idleMinutes: 7, utilizationBasisPoints: 8833, meanWaitHundredths: 463});
});

test('zero-wait jobs are not counted as waited, including exact end boundaries', () => {
  const result = simulate(document(1, [job('A', 0, 2), job('B', 2, 2), job('C', 4, 1)]));
  assert.equal(result.summary.waited, 0);
  assert.equal(result.summary.totalWait, 0);
  assert.equal(result.summary.utilizationBasisPoints, 10000);
});

test('maximum supported batch stays exact and within bounded arithmetic', () => {
  const result = simulate(document(1, Array.from({length: 200}, (_, i) => job(`J${i}`, 100000, 10000))));
  assert.equal(result.jobs.length, 200);
  assert.equal(result.jobs.at(-1).end, 2100000);
  assert.deepEqual(result.summary, {arrivals: 200, totalWait: 199000000, maxWait: 1990000, waited: 199, serviceMinutes: 2000000, elapsedMinutes: 2100000, idleMinutes: 100000, utilizationBasisPoints: 9524, meanWaitHundredths: 99500000});
});

test('frozen input and repeat calls return independent result objects', () => {
  const row = Object.freeze(job('A', 1, 3));
  const input = Object.freeze(document(1, Object.freeze([row])));
  const first = simulate(input);
  const second = simulate(input);
  assert.deepEqual(first, second);
  assert.notEqual(first, second);
  assert.notEqual(first.jobs, second.jobs);
  assert.notEqual(first.jobs[0], row);
  assert.notEqual(first.summary, second.summary);
  first.jobs[0].id = 'changed';
  assert.equal(second.jobs[0].id, 'A');
  assert.equal(row.id, 'A');
});

test('top-level schema is closed and versioned', () => {
  for (const input of [null, [], 'x', 1, {}, {schemaVersion: 1, servers: 1}, {...document(), extra: true}, {...document(), schemaVersion: true}, {...document(), schemaVersion: 2}]) {
    assert.throws(() => simulate(input), (error) => error instanceof TypeError || error instanceof RangeError);
  }
});

test('server counts reject booleans, fractions, infinities and bounds', () => {
  for (const servers of [0, 17, -1, 1.5, '2', true, null, NaN, Infinity]) {
    assert.throws(() => simulate(document(servers)), (error) => error instanceof TypeError || error instanceof RangeError);
  }
});

test('arrival shape and identifier uniqueness are mandatory', () => {
  for (const arrivals of [null, {}, [null], [job('', 0, 1)], [job('_A', 0, 1)], [job('á', 0, 1)], [job('A'.repeat(49), 0, 1)], [job('A', 0, 1), job('A', 1, 1)], [{...job('A', 0, 1), unknown: 1}], [{id: 'A', arrival: 0}]]) {
    assert.throws(() => simulate(document(1, arrivals)), (error) => error instanceof TypeError || error instanceof RangeError);
  }
});

test('integer arrival and duration bounds are strict', () => {
  for (const arrival of [-1, 100001, 0.5, '0', false, NaN, Infinity]) {
    assert.throws(() => simulate(document(1, [job('A', arrival, 1)])), (error) => error instanceof TypeError || error instanceof RangeError);
  }
  for (const duration of [0, -1, 10001, 1.5, '1', true, NaN, Infinity]) {
    assert.throws(() => simulate(document(1, [job('A', 0, duration)])), (error) => error instanceof TypeError || error instanceof RangeError);
  }
});

test('over-capacity batch is rejected rather than truncated', () => {
  assert.throws(() => simulate(document(1, Array.from({length: 201}, (_, i) => job(`A${i}`, 0, 1)))), (error) => error instanceof TypeError || error instanceof RangeError);
});
