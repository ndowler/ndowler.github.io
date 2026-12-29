import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ROWS, COLUMNS, NEED, SSN_VALUE, DEFAULT_NEED, normalize, scan, cleanRows, hiresByYear, toCsv, judge } from '../clean-the-file/logic.js';

const at = (...names) => new Set(names.map((n) => ROWS[0].indexOf(n)));
const all = new Set(COLUMNS.map((c) => c.i));
const tier = (name) => COLUMNS.find((c) => c.name === name).tier;

test('the sheet has 12 columns, 8 people and no value that needs CSV quoting', () => {
  assert.equal(ROWS.length, 9);
  assert.ok(ROWS.every((row) => row.length === 12 && row.every((v) => v && !/[",\r\n]/.test(v))));
});

test('tiers and the clean copy', () => {
  assert.deepEqual(COLUMNS.filter((c) => c.tier === 'red').map((c) => c.name), ['Legacy ID', 'Annual Salary', 'Visa Status']);
  assert.equal(tier('Benefits Plan Name'), 'green');
  assert.deepEqual(cleanRows[0], ['Department', 'Start Date', 'Benefits Plan Name']);
  assert.ok(!SSN_VALUE.test(toCsv(cleanRows)));
  assert.equal(cleanRows.filter((row) => row[0] === 'Legal').length, 1); // the page says so
});

test('Legacy ID is caught by its values only, in spreadsheet rows 4 and 8', () => {
  const i = ROWS[0].indexOf('Legacy ID');
  assert.deepEqual(ROWS.flatMap((row, r) => (SSN_VALUE.test(row[i]) ? [r + 1] : [])), [4, 8]);
  assert.ok(ROWS.flat().filter((v) => SSN_VALUE.test(v)).every((v) => /^900-[0-4]/.test(v)));
  assert.equal(scan([['Legacy ID'], ['417-20931']], NEED)[0].tier, 'yellow');
});

test('normalize splits camelCase and separators', () => {
  assert.equal(normalize(' AnnualSalary_USD '), 'annual salary usd');
  assert.equal(scan([['basePay']], NEED)[0].tier, 'red');
});

test('verdicts follow the picks', () => {
  const says = (...names) => judge(at(...names)).headline;
  assert.match(judge(all).headline, /^Stopped. Five/);
  assert.match(judge(all).next, /disguise/);
  assert.deepEqual(judge(all).personal, ['Full Name', 'Work Email']);
  assert.match(says('Department', 'Start Date', 'Legacy ID'), /Legacy ID is hiding two/);
  assert.match(says('Annual Salary', 'Legacy ID'), /Two of these/);
  assert.match(says('Annual Salary'), /Annual Salary is private/);
  assert.match(judge(at('Annual Salary', 'Start Date')).next, /^Black out Annual Salary, bring back Department, then send/);
  assert.match(says('Annual Salary', 'Full Name'), /Two of these/);
  assert.match(says('Department', 'Start Date', 'Full Name'), /Full Name is private/);
  assert.match(says('Department'), /without Start Date\./);
  assert.match(says(), /without Department and Start Date\./);
  assert.ok(judge(at('Department', 'Start Date')).passes);
  assert.ok(judge(at('Department', 'Start Date', 'Location')).passes);
});

test('the answer on the page matches the sheet', () => {
  const { years, departments } = hiresByYear();
  assert.deepEqual(years, ['2022', '2023', '2024', '2025']);
  assert.deepEqual(departments[0], ['Engineering', [1, 1, 1, 0]]);
  assert.equal(departments.flatMap(([, n]) => n).reduce((a, b) => a + b), ROWS.length - 1);
});

const repo = fileURLToPath(new URL('../../hr-pii-gate/', import.meta.url));
const skip = !existsSync(`${repo}hr_pii_gate.py`) || spawnSync('python', ['--version']).status !== 0;
test('same answer as hr_pii_gate.py', { skip }, () => {
  const extra = [['BenefitsTier', 'Compass', 'I-9', 'Union', 'dept', '', 'Email', 'Hires'], ['1', '2', '3', '4', '5', 'x 123 45 6789', '7', '8', 'overflow']];
  const input = JSON.stringify([ROWS, extra].flatMap((rows) => [[rows, [...NEED]], [rows, [...DEFAULT_NEED]]]));
  const script = 'import json,sys; import hr_pii_gate as g; print(json.dumps([g.scan(r, set(n)) for r, n in json.load(sys.stdin)]))';
  const run = spawnSync('python', ['-B', '-c', script], { cwd: repo, input, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const js = JSON.parse(input).map(([rows, need]) => scan(rows, new Set(need)).map((c) => [c.tier, c.keep, c.label]));
  assert.deepEqual(js, JSON.parse(run.stdout));
});
