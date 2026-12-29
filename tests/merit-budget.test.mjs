import test from 'node:test';
import assert from 'node:assert/strict';
import { POLICY, TEAM, plan, explain, budgetToCover } from '../merit-budget/logic.js';

// The 60 synthetic employees in merit-allocator's employees.csv: level, rating, salary, hire date.
const COMPANY = `
L2 outstanding 130000 2023-04-27
L1 meets 100800 2025-05-22
L1 meets 97900 2024-11-28
L3 below 163100 2023-02-17
L4 exceeds 239700 2024-10-28
L2 meets 126300 2024-09-08
L3 outstanding 138500 2025-03-27
L3 meets 168900 2024-03-20
L2 meets 111600 2024-06-20
L2 meets 141100 2022-05-02
L4 meets 214900 2024-10-17
L1 meets 96100 2022-02-13
L3 meets 143200 2023-02-12
L3 below 177700 2023-08-03
L1 below 84800 2021-09-25
L2 meets 100600 2025-07-09
L1 meets 91700 2024-11-19
L2 meets 121900 2025-02-11
L2 meets 137000 2024-05-06
L2 meets 102500 2020-05-30
L1 meets 89900 2023-01-27
L1 meets 96300 2024-01-04
L4 meets 188300 2022-08-19
L4 meets 173300 2021-04-27
L2 meets 113800 2025-03-21
L1 exceeds 91800 2024-02-13
L1 exceeds 91800 2025-06-28
L3 exceeds 159900 2024-06-09
L2 below 137200 2023-08-15
L1 outstanding 102500 2024-02-10
L3 below 155400 2023-05-09
L2 outstanding 121200 2023-05-09
L3 exceeds 149100 2024-09-26
L2 meets 109100 2024-02-28
L3 meets 186700 2021-10-05
L1 meets 87300 2024-01-23
L1 meets 87700 2020-06-06
L4 below 214800 2020-06-14
L1 exceeds 90000 2022-11-26
L3 meets 164600 2022-10-03
L1 meets 77500 2022-03-18
L1 meets 70700 2024-02-24
L4 below 180300 2022-05-12
L1 exceeds 95200 2021-01-15
L1 meets 101900 2024-01-30
L1 outstanding 70200 2020-03-13
L2 meets 131700 2021-09-14
L2 exceeds 113100 2024-06-24
L2 meets 112700 2024-01-25
L2 meets 122200 2023-10-22
L2 outstanding 103000 2023-09-23
L1 meets 86700 2024-09-19
L3 meets 139200 2023-03-25
L1 meets 86000 2024-06-14
L3 meets 131600 2020-12-18
L3 meets 152400 2023-06-04
L2 below 104100 2022-07-04
L4 exceeds 192800 2023-03-19
L3 meets 159100 2025-02-27
L1 meets 92900 2021-12-30
`.trim().split('\n').map((line) => {
  const [level, rating, salary, hired] = line.split(' ');
  return { level, rating, salary: +salary, hired };
});

// What merit_allocator.py awards them at each merit_budget_pct, in the same order.
const PYTHON_AWARDS = {
  1.6: '5309 41 1534 0 300 1979 5419 2647 1749 94 3367 1506 2244 0 0 1245 1437 1696 91 2631 1409 1509 2951 4449 1398 2815 1442 4904 0 2118 0 4949 4573 1710 0 1368 1375 0 2760 2579 1990 1815 0 2920 68 3580 2064 3469 1766 1915 5253 1359 3573 1347 3378 2388 0 5913 2104 1456',
  2.5: '7182 755 2663 0 300 3435 7257 4594 3035 1721 5845 2614 3895 0 0 1805 2494 2943 1671 3813 2445 2619 5122 6447 2425 3874 1985 6748 0 3300 0 6696 6292 2968 0 2375 2386 0 3798 4477 2883 2630 0 4017 1243 4795 3582 4773 3066 3324 7035 2358 5178 2339 4895 4145 0 8136 3652 2527',
  3.5: '9293 1504 3849 0 300 4966 9418 6641 4388 2856 8450 3779 5631 0 0 2497 3606 4255 3332 5277 3535 3787 7404 8922 3506 5185 2657 9032 0 4705 0 8664 8422 4290 0 3433 3448 0 5084 6473 3990 3640 0 5377 2479 6223 5179 6388 4431 4805 9131 3409 7167 3382 6775 5993 0 10890 5279 3653',
  5.0: '10400 1855 4405 0 300 5683 10624 7600 5022 2900 9670 4324 6444 0 0 2910 4126 4869 4110 6150 4045 4333 8473 10398 4012 5967 3057 10393 0 5500 0 9696 9691 4909 0 3928 3946 0 5850 7407 4650 4242 0 6188 3057 7020 5926 7351 5071 5499 10300 3901 8352 3870 7896 6858 0 12532 6041 4180',
  6.0: '10400 1855 4405 0 300 5683 10624 7600 5022 2900 9670 4324 6444 0 0 2910 4126 4869 4110 6150 4045 4333 8473 10398 4012 5967 3057 10393 0 5500 0 9696 9691 4909 0 3928 3946 0 5850 7407 4650 4242 0 6188 3057 7020 5926 7351 5071 5499 10300 3901 8352 3870 7896 6858 0 12532 6041 4180',
};

const total = (list) => list.reduce((a, b) => a + b, 0);

test('awards equal the Python program to the dollar', () => {
  for (const [pct, awards] of Object.entries(PYTHON_AWARDS)) {
    assert.equal(plan(COMPANY, POLICY, +pct).awards.join(' '), awards, `${pct}%`);
  }
});

test('refuses with the same two figures as the Python program', () => {
  const { status, budget, minimums, awards } = plan(COMPANY, POLICY, 1.5);
  assert.deepEqual([status, budget, minimums], ['refused', 114334, 117984]);
  assert.ok(awards.every((a) => a === null));
});

test('the demo team refuses, fits and runs out of people to pay inside the slider', () => {
  const status = (pct) => plan(TEAM, POLICY, pct).status;
  assert.equal(status(1), 'refused');
  assert.equal(status(2), 'refused');
  assert.equal(status(2.1), 'toTarget');
  assert.equal(status(3.5), 'toTarget');
  assert.equal(status(4.8), 'toMaximum');
  assert.equal(status(4.9), 'unspent');
  const { minimums, maximums, payroll } = plan(TEAM, POLICY, 3.5);
  assert.equal(budgetToCover(minimums, payroll), 2.1);
  assert.equal(budgetToCover(maximums, payroll), 4.9);
});

test('every budget is spent in full, inside every limit', () => {
  for (let tenths = 21; tenths <= 60; tenths++) {
    const { awards, bounds, budget, maximums } = plan(TEAM, POLICY, tenths / 10);
    assert.equal(total(awards), Math.min(budget, maximums));
    awards.forEach((a, i) => assert.ok(a >= bounds[i].lo && a <= bounds[i].hi));
  }
});

test('explanations name the rules that applied', () => {
  const result = plan(TEAM, POLICY, 3.5);
  const rules = (name) => {
    const i = TEAM.findIndex((p) => p.name === name);
    return explain(TEAM[i], POLICY, result, i).map(([rule]) => rule);
  };
  assert.deepEqual(rules('Priya Raman'), ['Rating and pay', 'The budget']);
  assert.deepEqual(rules('Caleb Arroyo'), ['Rating and pay', 'Part of a year', 'The budget']);
  assert.deepEqual(rules('Mei-Lin Harte'), ['Rating and pay', 'Top of the range', 'The budget']);
  assert.deepEqual(rules('Ines Takahashi'), ['Too new']);
});

test('a better rating for Dov comes out of other people’s raises, not the budget', () => {
  const before = plan(TEAM, POLICY, 3.5);
  for (const rating of ['exceeds', 'outstanding']) {
    const after = plan(TEAM.map((p) => (p.name === 'Dov Okafor' ? { ...p, rating } : p)), POLICY, 3.5);
    const change = after.awards.map((a, i) => a - before.awards[i]);
    assert.equal(total(change), 0);
    assert.equal(change.filter((d) => d > 0).length, 1);
    assert.ok(change.filter((d) => d < 0).length >= 8);
  }
});
