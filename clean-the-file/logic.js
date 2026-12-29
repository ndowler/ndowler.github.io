// The rules are ported from hr_pii_gate.py: https://github.com/ndowler/hr-pii-gate
// tests/clean-the-file.test.mjs compares the two when that repo sits next to this one.

const RED = new RegExp(
  String.raw`\bssn\b|social ?security` +
  String.raw`|salar|compensation|\bcomp\b|\bcompa\b|\bpay|\bwages?\b|bonus|commission|hourly ?rate` +
  String.raw`|health|medical|dental|insurance|diagnos|disabilit|dependent` +
  String.raw`|benefits? ?(tier|election|level)|coverage ?(tier|level)|\belections?\b` +
  String.raw`|disciplin|\bpip\b|written ?warning|corrective ?action` +
  String.raw`|\bvisa|immigra|citizenship|work ?auth|\bi ?9\b` +
  String.raw`|background ?check|criminal` +
  String.raw`|sexual ?orientation` +
  String.raw`|\bunion`,
);
export const SSN_VALUE = /(?<!\d)\d{3}[- ]\d{2}[- ]\d{4}(?!\d)/;

const GREEN = new Set(['benefits plan name', 'benefit plan name', 'headcount', 'job title count', 'hires']);

export const DEFAULT_NEED = new Set([
  'employee id', 'emp id', 'department', 'dept', 'title', 'job title',
  'start date', 'hire date', 'location', 'work location', 'manager id',
  'employment status',
]);
const YELLOW = new Set([
  ...DEFAULT_NEED,
  'name', 'full name', 'employee name', 'first name', 'last name', 'preferred name',
  'email', 'work email', 'email address', 'manager', 'manager name',
]);

export const normalize = (header) =>
  header.replace(/(?<=[a-z0-9])(?=[A-Z])/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().toLowerCase();

/** One { tier, keep, label } per column. Unrecognized columns count as yellow. */
export function scan(rows, need) {
  const width = Math.max(0, ...rows.map((row) => row.length));
  return Array.from({ length: width }, (_, i) => {
    const name = normalize(rows[0][i] ?? '');
    let tier = 'yellow';
    let label = YELLOW.has(name) ? name : `column ${i + 1} (unrecognized header)`;
    if (GREEN.has(name)) [tier, label] = ['green', name];
    else if (RED.test(name)) [tier, label] = ['red', name];
    if (rows.some((row) => SSN_VALUE.test(row[i] ?? ''))) {
      [tier, label] = ['red', `column ${i + 1} (SSN pattern in values)`];
    }
    return { tier, keep: tier === 'green' || (tier === 'yellow' && need.has(name)), label };
  });
}

// Invented people. The two planted numbers start with 900, which is never issued as an SSN,
// and their middle digits are below 50, so they can't be taxpayer IDs either.
export const ROWS = `Employee ID,Legacy ID,Full Name,Work Email,Department,Job Title,Start Date,Location,Employment Status,Benefits Plan Name,Annual Salary,Visa Status
E101,417-20931,Mara Ellison,mara@example.com,Engineering,Engineer,2022-03-14,Austin,Active,PPO Basic,118000,None
E102,388-10427,Theo Renn,theo@example.com,Sales,Sales Rep,2022-09-06,Denver,Active,HMO Plus,81000,None
E103,900-41-7726,Lena Oduya,lena@example.com,Engineering,Engineer,2023-02-20,Austin,Active,PPO Basic,124000,None
E104,417-33580,Arjun Vale,arjun@example.com,Operations,Analyst,2023-08-01,Seattle,On leave,HMO Plus,76000,H-1B
E105,402-19764,Signe Marlow,signe@example.com,Legal,Counsel,2024-03-18,Denver,Active,PPO Basic,142000,None
E106,388-27015,Hugo Pires,hugo@example.com,Engineering,Designer,2024-05-06,Austin,Active,PPO Basic,109000,TN
E107,900-17-3048,Noor Castell,noor@example.com,Sales,Sales Rep,2024-10-14,Seattle,Active,HMO Plus,84000,None
E108,402-88126,Wes Tamura,wes@example.com,Operations,Manager,2025-01-13,Denver,Active,PPO Basic,97000,None`
  .split('\n').map((line) => line.split(','));

export const NEED = new Set(['department', 'start date']);
export const COLUMNS = scan(ROWS, NEED).map((column, i) => ({
  ...column,
  i,
  name: ROWS[0][i],
  needed: NEED.has(normalize(ROWS[0][i])),
  disguised: column.label.includes('SSN pattern'),
}));

export const cleanRows = ROWS.map((row) => row.filter((_, i) => COLUMNS[i].keep));
// shortcut: no quoting, because no demo value holds a comma or a quote (tested); add it if that changes
export const toCsv = (rows) => rows.map((row) => row.join(',')).join('\r\n') + '\r\n';

/** Hires per year for each department, busiest first: [name, [count per year]]. */
export function hiresByYear() {
  const at = (name) => ROWS[0].indexOf(name);
  const hires = ROWS.slice(1).map((row) => [row[at('Department')], row[at('Start Date')].slice(0, 4)]);
  const years = [...new Set(hires.map(([, year]) => year))].sort();
  const departments = [...new Set(hires.map(([name]) => name))]
    .map((name) => [name, years.map((y) => hires.filter(([d, year]) => d === name && year === y).length)])
    .sort(([, a], [, b]) => b.filter(Boolean).length - a.filter(Boolean).length);
  return { years, departments };
}

/** What the visitor's picks (a Set of column indexes) got right and wrong, and whether the file can go. */
export function judge(sent) {
  const names = (test) => COLUMNS.filter(test).map((c) => c.name);
  const isExtra = (c) => c.tier === 'green' || DEFAULT_NEED.has(normalize(c.name));
  const optional = (c) => c.tier !== 'red' && !c.needed && sent.has(c.i);

  const leaked = names((c) => c.tier === 'red' && sent.has(c.i));
  const missing = names((c) => c.needed && !sent.has(c.i));
  const personal = names((c) => optional(c) && !isExtra(c));
  const extra = names((c) => optional(c) && isExtra(c));
  const fooled = COLUMNS.some((c) => c.disguised && sent.has(c.i));

  const secret = [...leaked, ...personal];
  const alone = secret.length === 1;
  const lost = missing.join(' and ');

  let headline = '';
  let next = `Black out ${alone ? secret[0] : 'everything marked Private'}${lost && `, bring back ${lost}`}, then send again.${extra.length ? ' Extras are optional.' : ''}`;
  if (alone) headline = fooled ? 'Stopped. Legacy ID is hiding two Social Security numbers.' : `Stopped. ${secret[0]} is private.`;
  else if (secret.length) {
    headline = `Stopped. ${['Two', 'Three', 'Four', 'Five'][secret.length - 2]} of these columns are private.`;
    if (fooled) next = `One is in disguise: Legacy ID is hiding two Social Security numbers. ${next}`;
  } else if (lost) {
    headline = `Claude can’t answer without ${lost}.`;
    next = `Tap ${lost} to bring ${missing.length > 1 ? 'them' : 'it'} back, then send again.`;
  }
  return { headline, next, passes: !headline, fooled, leaked, missing, personal, extra };
}
