// The merit half of https://github.com/ndowler/merit-allocator, ported from Python.
// Python uses exact fractions. Here every fractional amount is a whole number of
// 1/scale dollars, so nothing is ever rounded until the last step.

// Same rules as policy.json in that repo.
export const POLICY = {
  yearStart: '2025-01-01',
  yearEnd: '2025-12-31',
  hireCutoff: '2025-10-01',
  ranges: {
    L1: { min: 72000, mid: 90000, max: 108000 },
    L2: { min: 96000, mid: 120000, max: 144000 },
    L3: { min: 124000, mid: 155000, max: 186000 },
    L4: { min: 160000, mid: 200000, max: 240000 },
  },
  zones: [
    { name: 'low', below: 0.9 },
    { name: 'middle', below: 1.1 },
    { name: 'high', below: Infinity },
  ],
  // [minimum, target, maximum] raise, in percent of salary
  matrix: {
    outstanding: { low: [5, 8, 10], middle: [4, 6.5, 8], high: [2, 4, 5.5] },
    exceeds: { low: [4, 6.5, 8], middle: [3, 5, 6.5], high: [1, 3, 4] },
    meets: { low: [2.5, 4.5, 6], middle: [1.5, 3.5, 4.5], high: [0, 2, 3] },
    below: { low: [0, 0, 0], middle: [0, 0, 0], high: [0, 0, 0] },
  },
};

// Invented people. Listed from lowest to highest in their salary range.
export const TEAM = [
  { name: 'Tomás Eklund', level: 'L1', rating: 'meets', salary: 74000, hired: '2023-02-14' },
  { name: 'Farida Quist', level: 'L4', rating: 'exceeds', salary: 166000, hired: '2021-06-07' },
  { name: 'Dov Okafor', level: 'L3', rating: 'meets', salary: 131500, hired: '2020-12-18' },
  { name: 'Priya Raman', level: 'L2', rating: 'outstanding', salary: 103000, hired: '2023-09-23' },
  { name: 'Caleb Arroyo', level: 'L2', rating: 'meets', salary: 113500, hired: '2025-03-21' },
  { name: 'Wren Castellano', level: 'L3', rating: 'exceeds', salary: 149000, hired: '2024-09-26' },
  { name: 'Ines Takahashi', level: 'L4', rating: 'meets', salary: 196000, hired: '2025-11-10' },
  { name: 'Joss Whitlock', level: 'L3', rating: 'below', salary: 157000, hired: '2023-05-09' },
  { name: 'Rafael Stone', level: 'L1', rating: 'exceeds', salary: 95000, hired: '2021-01-15' },
  { name: 'Ngozi Lindqvist', level: 'L2', rating: 'meets', salary: 130500, hired: '2022-08-01' },
  { name: 'Anselm Brodie', level: 'L2', rating: 'meets', salary: 141000, hired: '2022-05-02' },
  { name: 'Mei-Lin Harte', level: 'L1', rating: 'outstanding', salary: 107000, hired: '2024-02-10' },
];

const days = (from, to) => (Date.parse(to) - Date.parse(from)) / 864e5;
const sum = (list) => list.reduce((a, b) => a + b, 0);
export const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');

/** The policy with every guaranteed minimum set to zero. */
export const withoutMinimums = (policy) => ({
  ...policy,
  matrix: Object.fromEntries(Object.entries(policy.matrix).map(([rating, row]) => [
    rating, Object.fromEntries(Object.entries(row).map(([zone, [, target, max]]) => [zone, [0, target, max]])),
  ])),
});

/** What policy allows one person: lo and hi in dollars, target in 1/scale dollars. */
export function boundsFor(person, policy) {
  const range = policy.ranges[person.level];
  const zone = policy.zones.find((z) => person.salary * 100 < Math.round(z.below * 100) * range.mid).name;
  const pcts = policy.matrix[person.rating][zone];
  const yearDays = days(policy.yearStart, policy.yearEnd) + 1;
  // shortcut: percentages keep two decimals, raise the 100s here if a policy needs more
  const scale = 100 * 100 * yearDays;
  const base = { zone, pcts, scale, yearDays, workedDays: yearDays, room: Math.max(range.max - person.salary, 0) };
  if (person.hired > policy.hireCutoff) return { ...base, eligible: false, capped: false, lo: 0, target: 0, hi: 0 };

  const workedDays = person.hired > policy.yearStart ? days(person.hired, policy.yearEnd) + 1 : yearDays;
  let [lo, target, hi] = pcts.map((p) => person.salary * Math.round(p * 100) * workedDays);
  const capped = hi > base.room * scale;
  // Round inward to whole dollars. The range maximum beats the policy minimum.
  hi = Math.min(Math.floor(hi / scale), base.room);
  lo = Math.min(Math.ceil(lo / scale), hi);
  target = Math.min(Math.max(target, lo * scale), hi * scale);
  return { ...base, workedDays, eligible: true, capped, lo, target, hi };
}

/**
 * Split the budget. Everyone moves the same fraction of the way from minimum to
 * target, or from target to maximum. status is refused, toTarget, toMaximum or unspent.
 */
export function allocate(bounds, budget) {
  const { scale } = bounds[0];
  const lows = bounds.map((b) => b.lo * scale);
  const targets = bounds.map((b) => b.target);
  const highs = bounds.map((b) => b.hi * scale);
  const minimums = sum(lows) / scale;
  const maximums = sum(highs) / scale;
  const totals = { budget, minimums, maximums };
  if (budget < minimums) return { ...totals, status: 'refused', awards: bounds.map(() => null) };
  if (budget >= maximums) return { ...totals, status: 'unspent', awards: bounds.map((b) => b.hi) };

  const short = budget * scale < sum(targets);
  const [from, to] = short ? [lows, targets] : [targets, highs];
  const over = BigInt(budget * scale - sum(from));
  const under = BigInt(sum(to) - sum(from));
  const whole = under * BigInt(scale); // one dollar, in the units of `exact`
  const exact = from.map((a, i) => BigInt(a) * under + BigInt(to[i] - a) * over);
  const awards = exact.map((x) => Number(x / whole));
  // Largest remainder: spare dollars go to whoever lost the most to rounding.
  const byRemainder = exact.map((x, i) => [x % whole, i]).sort(([a], [b]) => (a < b ? 1 : a > b ? -1 : 0));
  for (const [, i] of byRemainder.slice(0, budget - sum(awards))) awards[i] += 1;
  return { ...totals, status: short ? 'toTarget' : 'toMaximum', fraction: Number(over) / Number(under), awards };
}

/** Everything the page shows for one budget. */
export function plan(people, policy, budgetPct) {
  const bounds = people.map((p) => boundsFor(p, policy));
  const payroll = sum(people.filter((_, i) => bounds[i].eligible).map((p) => p.salary));
  return { bounds, payroll, ...allocate(bounds, Math.floor(payroll * Math.round(budgetPct * 100) / 10000)) };
}

/** Smallest budget, in steps of 0.1%, that covers a dollar amount. */
export const budgetToCover = (amount, payroll) => Math.ceil(amount * 1000 / payroll) / 10;

const pct = (n) => `${+n.toFixed(1)}%`;
const longDate = (iso) => new Date(iso).toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' });

/** The shared part of every explanation. */
export function budgetSentence({ status, fraction, minimums, budget }) {
  if (status === 'refused') return `The team’s minimums cost ${usd(minimums)} and the budget is ${usd(budget)}, so nobody gets an award.`;
  if (status === 'unspent') return 'The budget covers every maximum, so everyone gets their maximum.';
  return `The budget moves everyone ${(fraction * 100).toFixed(1)}% of the way from ${status === 'toTarget' ? 'minimum to target' : 'target to maximum'}.`;
}

/** Why this person got this amount, as [rule, sentence] pairs in the order the rules apply. */
export function explain(person, policy, result, i) {
  const b = result.bounds[i];
  const { mid, max } = policy.ranges[person.level];
  const [lo, target, hi] = b.pcts;
  // Rounded down, so 89.99% never reads as 90% while sitting in the low zone.
  const ofMid = Math.floor(person.salary * 1000 / mid) / 10;
  const steps = [['Merit matrix', `Rated “${person.rating}”, paid ${ofMid}% of the ${person.level} midpoint (${b.zone} zone). ` +
    (hi ? `Policy allows ${pct(lo)} to ${pct(hi)}, target ${pct(target)}.` : 'Policy allows no raise.')]];
  if (!b.eligible) {
    steps.push(['Eligibility', `Hired ${longDate(person.hired)}, after the ${longDate(policy.hireCutoff)} cutoff. No award this cycle, and this salary is not counted in the budget.`]);
    return steps;
  }
  if (!hi) return steps;
  if (b.workedDays < b.yearDays) {
    steps.push(['Proration', `Hired ${longDate(person.hired)}, so those amounts are scaled to ${b.workedDays} of ${b.yearDays} days.`]);
  }
  if (b.capped) {
    steps.push(['Range maximum', `Pay cannot pass ${usd(max)}, which leaves ${usd(b.room)} of room.` +
      (b.lo === b.hi && lo ? ' That overrides the policy minimum.' : '')]);
  }
  const goal = b.target / b.scale;
  const here = {
    toTarget: ` Here, that is from ${usd(b.lo)} toward ${usd(goal)}.`,
    toMaximum: ` Here, that is from ${usd(goal)} toward ${usd(b.hi)}.`,
  }[result.status] ?? '';
  steps.push(['Shared budget', result.status !== 'refused' && b.lo === b.hi
    ? 'No effect. Policy leaves one possible amount.' : budgetSentence(result) + here]);
  return steps;
}
