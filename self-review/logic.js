// The evidence. [[double brackets]] mark the passage a sentence rests on.
export const SOURCES = { email: 'Email', chat: 'Chat', notes: 'Meeting notes', weekly: 'Weekly update' };

export const ITEMS = [
  { id: 'invoice1', source: 'weekly', date: 'Feb 9', lines: [
    ['', '[[Started a Tuesday reminder for managers with invoices waiting on approval.]]'],
    ['', 'Ordered the good tape.']] },
  { id: 'setup1', source: 'weekly', date: 'Mar 8', lines: [
    ['', '[[New hire setup now takes 5 days. It was 9 in January.]]'],
    ['', 'Still chasing the badge printer.']] },
  { id: 'setup2', source: 'chat', date: 'Apr 15', lines: [
    ['Theo', '[[Laptop, badge and logins all worked on my first morning.]] Suspicious.'],
    ['Ines', '[[Same here. Robin, whatever you changed about setup, keep it.]]']] },
  { id: 'invoice2', source: 'email', date: 'May 20', title: 'Lena Ortiz, finance: Overdue invoices', lines: [
    ['', '[[We have 6 overdue vendor invoices this month. January had 41.]] I’d like to credit my charm, but [[it’s your Tuesday reminder.]]']] },
  { id: 'move1', source: 'notes', date: 'Jun 12', title: 'Warehouse move, planning', lines: [
    ['', '[[Marcus Bell owns the move. Robin is helping with the floor plan and rack labels.]]'],
    ['', 'Nobody owns the vending machine. Discuss.']] },
  { id: 'kofi1', source: 'notes', date: 'Jul 10', title: 'One-to-one with Joan', lines: [
    ['', '[[Robin runs Thursday practice for Kofi before the inventory exam.]]'],
    ['', 'Joan to find a room that isn’t the lunch room.']] },
  { id: 'move2', source: 'chat', date: 'Aug 26', lines: [
    ['Marcus Bell', '[[The new warehouse opened this morning with no late orders.]] First move I’ve ever run, and I’d like it to be the last.'],
    ['Marcus Bell', '[[Robin’s rack labels saved us a lot of wandering.]]']] },
  { id: 'damage1', source: 'notes', date: 'Sep 5', title: 'Shipping damage', lines: [
    ['', '[[Robin went through the damage photos. Most of it comes down to one corner foam.]] New foam ordered.'],
    ['', 'Someone is still writing FRAGILE in pencil.']] },
  { id: 'kofi2', source: 'chat', date: 'Oct 9', lines: [
    ['Kofi', '[[Passed the inventory exam! Thursdays with Robin did it.]]'],
    ['Kofi', 'I know what a cycle count is now and I can’t unknow it.']] },
  { id: 'damage2', source: 'email', date: 'Oct 22', title: 'Priya Nair, customer service: Quiet phones', lines: [
    ['', '[[Nobody has called about a crushed table leg in three weeks.]] I checked that the phone was plugged in.']] },
  { id: 'damage3', source: 'weekly', date: 'Nov 1', lines: [
    ['', '[[4 damage claims in October. July had 19.]]'],
    ['', 'Out Friday. Please don’t move the tape.']] },
];

// One sentence per claim. `says` has a version for every combination of its items that can be kept.
// `over` holds the versions that overclaim, each with the reason; they are used until the visitor fixes them.
export const CLAIMS = [
  { id: 'setup', items: ['setup1', 'setup2'], says: {
    'setup1+setup2': 'I cut new hire setup from 9 days to 5, and Theo and Ines both had everything working on their first morning.',
    setup1: 'I cut new hire setup from 9 days to 5.',
    setup2: 'I changed new hire setup, and Theo and Ines both had everything working on their first morning.' } },
  { id: 'invoice', items: ['invoice1', 'invoice2'], says: {
    'invoice1+invoice2': 'I started a Tuesday reminder for invoice approvals, and overdue vendor invoices fell from 41 in January to 6 in May.',
    invoice1: 'I started a Tuesday reminder for invoice approvals.',
    invoice2: 'Finance credits my Tuesday reminder: overdue vendor invoices fell from 41 in January to 6 in May.' } },
  { id: 'move', items: ['move1', 'move2'], says: {
    'move1+move2': 'I helped with the floor plan and rack labels for the warehouse move Marcus Bell ran, and it opened in August with no late orders.',
    move1: 'I helped with the floor plan and rack labels for the warehouse move, which Marcus Bell owned.',
    move2: 'I made rack labels for the warehouse move Marcus Bell ran, and it opened in August with no late orders.' },
    over: {
    'move1+move2': ['I led the warehouse move, from the floor plan to opening in August with no late orders.',
      'The June notes say Marcus Bell owns the move and you’re helping. In August, Marcus thanks you for the labels.'],
    move1: ['I led the warehouse move, starting with the floor plan.',
      'The June notes say Marcus Bell owns the move and you’re helping.'],
    move2: ['I led the warehouse move, and it opened in August with no late orders.',
      'In that chat, Marcus Bell says it’s the first move they’ve run, and thanks you for the labels.'] } },
  { id: 'damage', items: ['damage1', 'damage2', 'damage3'], says: {
    'damage1+damage2+damage3': 'I traced most of our shipping damage to one corner foam, claims fell from 19 in July to 4 in October, and customer service went three weeks without a call about a crushed table leg.',
    'damage1+damage3': 'I traced most of our shipping damage to one corner foam, and claims fell from 19 in July to 4 in October.',
    'damage1+damage2': 'I traced most of our shipping damage to one corner foam, and customer service went three weeks without a call about a crushed table leg.',
    'damage2+damage3': 'Damage claims fell from 19 in July to 4 in October, and customer service went three weeks without a call about a crushed table leg.',
    damage1: 'I traced most of our shipping damage to one corner foam.',
    damage2: 'Customer service went three weeks without a call about a crushed table leg.',
    damage3: 'Damage claims fell from 19 in July to 4 in October.' } },
  { id: 'kofi', items: ['kofi1', 'kofi2'], says: {
    'kofi1+kofi2': 'I ran Thursday practice for Kofi, who passed the inventory exam in October.',
    kofi1: 'I ran Thursday practice for Kofi before the inventory exam.',
    kofi2: 'Kofi passed the inventory exam in October and credited our Thursdays.' } },
];

// kept: Set of item ids. fix: null, 'reword' or 'cut', for the sentence that overclaims.
// status: 'ok', 'over' (says more than its evidence), 'cut' (visitor removed it), 'empty' (no evidence kept).
// For 'cut' and 'empty', text is what the sentence said or would have said.
export function draft(kept, fix = null) {
  return CLAIMS.map(({ id, items, says, over }) => {
    const cites = items.filter((item) => kept.has(item));
    const version = (cites.length ? cites : items).join('+');
    const [overText, why] = (fix !== 'reword' && over?.[version]) || [];
    const text = overText ?? says[version];
    if (!cites.length) return { id, status: 'empty', text, cites };
    if (over && fix === 'cut') return { id, status: 'cut', text, cites: [] };
    return { id, status: overText ? 'over' : 'ok', text, cites, why };
  });
}

// Splits a rewrite into [kept start, removed, added, kept end], on whole words.
export function diff(before, after) {
  const a = before.split(' '), b = after.split(' ');
  let start = 0, end = 0;
  while (start < Math.min(a.length, b.length) && a[start] === b[start]) start++;
  while (end < Math.min(a.length, b.length) - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  return [b.slice(0, start), a.slice(start, a.length - end), b.slice(start, b.length - end), b.slice(b.length - end)]
    .map((words) => words.join(' '));
}
