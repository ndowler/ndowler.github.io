import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, CLAIMS, OVER, draft, diff } from '../self-review/logic.js';

const textOf = (ids) => ids.map((id) => {
  const { date, title = '', lines } = ITEMS.find((item) => item.id === id);
  return [date, title, ...lines.flat()].join(' ');
}).join(' ');
const MONTHS = { January: 'Jan', May: 'May', July: 'Jul', August: 'Aug', October: 'Oct' };

test('every item belongs to exactly one claim', () => {
  assert.deepEqual(CLAIMS.flatMap((c) => c.items).sort(), ITEMS.map((item) => item.id).sort());
});

test('numbers, months and names in a true sentence are in the evidence it cites', () => {
  for (const s of CLAIMS) {
    const evidence = textOf(s.items);
    for (const fact of s.text.match(/\d+|Theo|Ines|Marcus Bell|Kofi|Tuesday|Thursday/g) ?? []) assert.match(evidence, new RegExp(`\\b${fact}`), `${fact} in "${s.text}"`);
    for (const [month, short] of Object.entries(MONTHS)) if (s.text.includes(month)) assert.ok(evidence.includes(short), `${month} in "${s.text}"`);
  }
});

test('one sentence overclaims until it is reworded or cut', () => {
  const texts = (fix) => draft(fix).filter((s) => !s.cut).map((s) => s.text);
  assert.equal(texts(null).filter((t) => /\bled\b/.test(t)).length, 1);
  assert.ok(texts(null).includes(OVER.text));
  assert.deepEqual(texts('reword'), CLAIMS.map((c) => c.text));
  assert.deepEqual(texts('cut'), CLAIMS.filter((c) => c.id !== OVER.id).map((c) => c.text));
});

test('diff rebuilds both versions', () => {
  const join = (...parts) => parts.filter(Boolean).join(' ');
  const after = CLAIMS.find((c) => c.id === OVER.id).text;
  const [start, gone, added, end] = diff(OVER.text, after);
  assert.equal(join(start, gone, end), OVER.text);
  assert.equal(join(start, added, end), after);
});
