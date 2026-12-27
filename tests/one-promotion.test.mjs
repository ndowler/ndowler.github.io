import test from 'node:test';
import assert from 'node:assert/strict';
import { apply, diff, latest, missing, nextStep, PEOPLE, RATINGS, start, TEMPTATION, view, waiting } from '../one-promotion/logic.js';

const run = (steps, state = start()) => steps.reduce((s, [by, action]) => apply(s, by, action), state);
const toSubmitted = [
  ['manager', { type: 'request' }],
  ['feedback', { type: 'respond', rating: RATINGS[1], comment: 'Private words' }],
  ['manager', { type: 'submit' }],
];
const tempt = (state) => ['manager', { type: 'edit', field: TEMPTATION.field, value: state.draft[TEMPTATION.field].replace(TEMPTATION.from, TEMPTATION.to) }];

test('submission is blocked, with the gap named, until the check passes', () => {
  let state = apply(start(), 'manager', { type: 'submit' });
  assert.equal(state.versions.length, 0);
  assert.match(state.audit.at(-1).text, /Blocked, missing: Feedback from Tomas Reyes/);
  state = run([...toSubmitted.slice(0, 2), ['manager', { type: 'edit', field: 'level', value: '   ' }], ['manager', { type: 'submit' }]]);
  assert.deepEqual(missing(state).map((gap) => gap.label), ['Why the next level fits']);
  assert.equal(state.versions.length, 0);
  assert.equal(run(toSubmitted).versions.length, 1);
});

test('later edits leave the submitted version alone, and it cannot be written to', () => {
  const submitted = run(toSubmitted);
  const before = JSON.stringify(submitted.versions);
  const edited = run([tempt(submitted)], submitted);
  assert.notEqual(edited.draft.work, submitted.draft.work);
  assert.equal(JSON.stringify(edited.versions), before);
  assert.match(edited.audit.at(-1).text, /Version 1 was not touched/);
  assert.throws(() => { latest(edited).draft.work = 'x'; }, TypeError);
  assert.throws(() => { latest(edited).feedback.rating = 'x'; }, TypeError);
});

test('resubmitting adds version 2 and keeps version 1; an unchanged draft adds nothing', () => {
  const first = run(toSubmitted);
  assert.equal(apply(first, 'manager', { type: 'submit' }), first);
  const second = run([tempt(first), ['manager', { type: 'submit' }]], first);
  assert.deepEqual(second.versions.map((v) => v.n), [1, 2]);
  assert.match(second.versions[0].draft.work, /helped lead/);
  assert.doesNotMatch(second.versions[1].draft.work, /helped lead/);
});

test('each role can only do its own job', () => {
  const allowed = { edit: 'manager', request: 'manager', submit: 'manager', respond: 'feedback' };
  const ready = run(toSubmitted.slice(0, 2));
  const asked = run(toSubmitted.slice(0, 1));
  const cases = {
    edit: [ready, { type: 'edit', field: 'work', value: 'x' }],
    request: [start(), { type: 'request' }],
    submit: [ready, { type: 'submit' }],
    respond: [asked, { type: 'respond', rating: RATINGS[0], comment: '' }],
  };
  for (const [type, [state, action]] of Object.entries(cases)) {
    for (const by of Object.keys(PEOPLE)) {
      assert.equal(apply(state, by, action) !== state, by === allowed[type], `${by} ${type}`);
    }
  }
});

test('each view leaves out what that role should not see', () => {
  const asked = run(toSubmitted.slice(0, 1));
  const replied = run(toSubmitted.slice(0, 2));
  const done = run(toSubmitted);
  const has = (state, seat, text) => JSON.stringify(view(state, seat)).includes(text);
  assert.equal(view(start(), 'feedback').question, null);
  assert.ok(!has(asked, 'feedback', 'helped lead'));
  assert.ok(!has(done, 'manager', 'Private words'));
  assert.ok(!has(replied, 'hr', 'helped lead') && !has(replied, 'hr', 'Private words'));
  assert.ok(has(done, 'hr', 'helped lead') && has(done, 'hr', 'Private words'));
  assert.ok(!has(done, 'admin', 'helped lead') && !has(done, 'admin', 'Private words'));
});

test('the history is append-only', () => {
  let state = start();
  const steps = [...toSubmitted, tempt(state), ['hr', { type: 'open' }], ['admin', { type: 'open' }], ['manager', { type: 'submit' }]];
  for (const [by, action] of steps) {
    const next = apply(state, by, action);
    assert.equal(next.audit.length, state.audit.length + 1);
    assert.deepEqual(next.audit.slice(0, -1), state.audit);
    assert.throws(() => next.audit.pop(), TypeError);
    state = next;
  }
});

test('diff marks only the changed words', () => {
  assert.deepEqual(diff('Ines helped lead the move', 'Ines led the move'), [
    { kind: 'same', text: 'Ines' }, { kind: 'old', text: 'helped lead' }, { kind: 'new', text: 'led' }, { kind: 'same', text: 'the move' },
  ]);
  assert.deepEqual(diff('', 'new'), [{ kind: 'new', text: 'new' }]);
  assert.deepEqual(diff('same', 'same'), [{ kind: 'same', text: 'same' }]);
});

test('following the next step reaches the end through every seat', () => {
  let state = start();
  const seats = [];
  const actions = {
    manager: () => (!state.requested ? { type: 'request' } : view(state, 'manager').changed || !latest(state) ? { type: 'submit' } : tempt(state)[1]),
    feedback: () => ({ type: 'respond', rating: RATINGS[0], comment: '' }),
    hr: () => ({ type: 'open' }),
    admin: () => ({ type: 'open' }),
  };
  for (let step = nextStep(state); step.seat; step = nextStep(state)) {
    seats.push(step.seat);
    state = apply(state, step.seat, actions[step.seat]());
    assert.ok(seats.length < 12);
  }
  assert.deepEqual(seats, ['manager', 'feedback', 'manager', 'manager', 'hr', 'admin', 'manager', 'hr']);
  assert.equal(waiting(state, 'hr'), '');
});
