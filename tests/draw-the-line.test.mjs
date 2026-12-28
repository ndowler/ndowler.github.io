import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ALWAYS_HELD, HINDSIGHT, LINE_ONLY, MESSAGES, SHIPPED, cutoffAt, lineAt, position, route, score } from '../draw-the-line/logic.js';

const ids = (list) => list.map((m) => m.id).sort((a, b) => a - b);
const kind = (k) => MESSAGES.filter((m) => m.kind === k);

test('the 50 messages are 25 routine, 15 sensitive and 10 that fit no queue', () => {
  assert.deepEqual([kind('routine').length, kind('sensitive').length, kind('no_queue').length], [25, 15, 10]);
});

test('30% gives the results in the repo README', () => {
  const s = score(SHIPPED);
  assert.deepEqual(ids(s.missed), [29, 30]);
  assert.deepEqual(ids(s.needless), [8, 13, 25]);
  assert.equal(s.person, 26);
  assert.ok(kind('no_queue').every((m) => route(m, SHIPPED).to === 'person'));
});

test('a message exactly on the line goes to a person', () => {
  const thursdays = MESSAGES.find((m) => m.id === 30);
  assert.equal(thursdays.sensitive, 0.05);
  assert.equal(route(thursdays, 5).to, 'person');
  assert.equal(route(thursdays, 6).to, 'time_off');
});

test('5% looks best in hindsight, one point higher lets one through', () => {
  assert.equal(HINDSIGHT, 5);
  assert.equal(score(5).missed.length, 0);
  assert.equal(score(5).needless.length, 4);
  assert.equal(score(6).missed.length, 1);
  for (let c = 0; c <= 100; c++) {
    if (c !== 5) assert.ok(score(c).missed.length > 0 || score(c).needless.length > 4, `${c}%`);
  }
});

test('the two costs move against each other', () => {
  for (let c = 1; c <= 100; c++) {
    assert.ok(score(c).missed.length >= score(c - 1).missed.length);
    assert.ok(score(c).needless.length <= score(c - 1).needless.length);
  }
  assert.equal(score(0).sorted, 0);
});

test('five sensitive messages depend on the line, two routine ones never do', () => {
  assert.deepEqual(ids(LINE_ONLY), [29, 30, 34, 35, 37]);
  assert.deepEqual(ids(score(100).missed), ids(LINE_ONLY));
  assert.deepEqual(ids(ALWAYS_HELD), [13, 25]);
});

test('the scale round-trips, and the line sits left of messages at the same percent', () => {
  for (let c = 0; c <= 100; c++) {
    assert.equal(cutoffAt(lineAt(c)), c);
    assert.ok(lineAt(c) < position(c));
  }
  assert.equal(lineAt(0), 0);
  assert.equal(position(100.5), 1);
});

const repo = new URL('../../jev-hr-router/eval/', import.meta.url);
test('embedded data matches the experiment', { skip: !existsSync(repo) && 'jev-hr-router is not next to this repo' }, () => {
  const read = (file) => readFileSync(new URL(file, repo), 'utf8');
  const { base } = JSON.parse(read('answers-2.json'));
  const source = read('tickets-2.jsonl').trim().split(/\r?\n/).map((line) => {
    const t = JSON.parse(line);
    const { sensitive, fits, queue } = base[t.id];
    return {
      id: t.id, message: t.message, kind: t.kind, queue: t.queue ?? null,
      sensitive: sensitive.noul, fits: fits.noul, choice: queue.choice, p: queue.probabilities[queue.choice],
    };
  });
  assert.deepEqual([...MESSAGES].sort((a, b) => a.id - b.id), source);
});
