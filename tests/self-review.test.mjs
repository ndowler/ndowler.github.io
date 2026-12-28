import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, CLAIMS, draft, diff } from '../self-review/logic.js';

const all = ITEMS.map((item) => item.id);
const textOf = (ids) => ids.map((id) => {
  const { date, title = '', lines } = ITEMS.find((item) => item.id === id);
  return [date, title, ...lines.flat()].join(' ');
}).join(' ');
const subsets = Array.from({ length: 2 ** all.length }, (_, bits) => new Set(all.filter((_, i) => bits >> i & 1)));
const live = (sentences) => sentences.filter((s) => s.status === 'ok' || s.status === 'over');
const MONTHS = { January: 'Jan', May: 'May', July: 'Jul', August: 'Aug', October: 'Oct' };

test('every item belongs to exactly one claim', () => {
  assert.deepEqual(CLAIMS.flatMap((c) => c.items).sort(), [...all].sort());
});

test('every evidence subset gives sentences that cite only kept items', () => {
  for (const kept of subsets) for (const fix of [null, 'reword', 'cut']) {
    for (const s of draft(kept, fix)) {
      assert.ok(s.text, `${s.id} has no wording for ${[...kept]}`);
      assert.ok(s.cites.every((id) => kept.has(id)));
      assert.equal(s.cites.length > 0, live([s]).length === 1);
    }
  }
});

test('numbers, months and names in a supported sentence are in the evidence it cites', () => {
  for (const kept of subsets) for (const s of draft(kept, 'reword').filter((s) => s.status === 'ok')) {
    const evidence = textOf(s.cites);
    for (const fact of s.text.match(/\d+|\b(two|three|four|five|six|nine)\b|Theo|Ines|Marcus Bell|Kofi|Tuesday|Thursday/g) ?? [])
      assert.match(evidence, new RegExp(`\\b${fact}`), `${fact} in "${s.text}"`);
    for (const [month, short] of Object.entries(MONTHS)) if (s.text.includes(month)) assert.ok(evidence.includes(short), `${month} in "${s.text}"`);
  }
});

test('one sentence overclaims, whichever of its items are kept, and none once it is fixed', () => {
  for (const kept of subsets) {
    const over = draft(kept).filter((s) => s.status === 'over');
    assert.equal(over.length, kept.has('move1') || kept.has('move2') ? 1 : 0);
    for (const s of over) {
      assert.match(s.text, /^I led /);
      assert.match(textOf(s.cites), /Marcus Bell/);
      assert.ok(s.why);
    }
    for (const fix of ['reword', 'cut']) assert.ok(draft(kept, fix).every((s) => s.status !== 'over' ));
  }
  assert.ok(draft(new Set(all), 'reword').every((s) => !/\bled\b/.test(s.text)));
});

test('removing an item always changes its sentence', () => {
  for (const fix of [null, 'reword']) for (const { id, items } of CLAIMS) {
    const wordings = subsets.map((kept) => draft(kept, fix).find((s) => s.id === id)).filter((s) => s.cites.length);
    assert.equal(new Set(wordings.map((s) => s.text)).size, 2 ** items.length - 1);
  }
});

test('nothing kept leaves nothing to sign', () => {
  assert.equal(live(draft(new Set())).length, 0);
});

test('diff rebuilds both versions', () => {
  const join = (...parts) => parts.filter(Boolean).join(' ');
  const { says } = CLAIMS[0];
  const [start, gone, added, end] = diff(says['setup1+setup2'], says.setup1);
  assert.equal(join(start, gone, end), says['setup1+setup2']);
  assert.equal(join(start, added, end), says.setup1);
});
