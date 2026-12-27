import test from 'node:test';
import assert from 'node:assert/strict';
import { trace, score, RECORD, FIXES, PASSES } from '../pass-the-audit/logic.js';

const [query, review, action, notice] = RECORD;
const gaps = (...entries) => trace(entries).gaps.map((g) => g.text);
const onTime = { ...review, recorded_at: '2026-12-01T10:05:00Z' };
const sent = { ...notice, sent_at: '2026-12-09T09:00:00Z' };

test('the case has exactly the two planted gaps', () => {
  assert.deepEqual(gaps(...RECORD), [
    'review 2 was entered in the ledger after the action',
    'notice 4 is required but not sent',
  ]);
});

test('the record is one the ledger would accept', () => {
  RECORD.forEach((e, i) => {
    assert.equal(e.seq, i + 1);
    if (i) assert.ok(e.recorded_at > RECORD[i - 1].recorded_at);
    for (const ref of [e.queries, e.reviews, e.action].flat()) assert.ok(ref === undefined || ref < e.seq);
  });
});

test('records with no gaps', () => {
  assert.deepEqual(gaps(query, onTime, action, sent), []);
  assert.deepEqual(gaps(query, onTime, action, { ...notice, required: false }), []);
  assert.deepEqual(gaps({ ...action, queries: [], reviews: [] }), [], 'no AI involved');
});

test('every other gap rule', () => {
  assert.deepEqual(gaps(query, { ...action, reviews: [] }), ['query 1 has no human review', 'no notice determination recorded']);
  assert.deepEqual(gaps({ ...query, asked_at: '2026-12-09T00:00:00Z' }, onTime, action, sent), ['query 1 is dated after the action']);
  assert.deepEqual(gaps(query, { ...onTime, reliance: 'primary', evidence: [] }, action, sent), [
    'review 2 reports primary reliance with no corroborating evidence',
  ]);
  // Dated after wins over entered after, so a late review is reported once.
  assert.deepEqual(gaps(query, { ...review, reviewed_at: '2026-12-09T00:00:00Z' }, action, sent), ['review 2 is dated after the action']);
});

test('times compare across offsets', () => {
  assert.deepEqual(gaps(query, { ...onTime, recorded_at: '2026-12-09T00:30:00+09:00' }, action, sent), []);
});

test('scoring accepts either side of a gap and separates the rest', () => {
  const found = trace(RECORD).gaps;
  const s = score(new Set(['3.decided_at', '2.reliance']), found);
  assert.deepEqual(s.found.map((g) => g.rule), ['entered-late']);
  assert.deepEqual(s.missed.map((g) => g.rule), ['not-sent']);
  assert.deepEqual(s.extra, ['2.reliance']);
});

test('what the page says about each correction', () => {
  assert.deepEqual(gaps(...RECORD, FIXES.notice), ['review 2 was entered in the ledger after the action']);
  assert.deepEqual(gaps(...RECORD, FIXES.review), [
    'review 5 was entered in the ledger after the action',
    'notice 4 is required but not sent',
  ]);
  assert.deepEqual(gaps(...RECORD, FIXES.action), ['notice 4 is required but not sent']);
  assert.deepEqual(trace([...RECORD, FIXES.action]).superseded, [action], 'the first date stays visible');
});

test('no fact is both a gap and explained as passing', () => {
  const counted = trace(RECORD).gaps.flatMap((g) => g.facts);
  for (const fact of PASSES.flatMap((p) => p.facts)) {
    const [seq, field] = fact.split('.');
    assert.ok(field in RECORD[seq - 1], fact);
    assert.ok(!counted.includes(fact), fact);
  }
});
