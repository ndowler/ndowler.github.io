// The evidence. [[double brackets]] mark the passage a sentence rests on.
export const SOURCES = { email: 'Email', chat: 'Chat', notes: 'Meeting notes', weekly: 'Weekly update' };

export const ITEMS = [
  { id: 'invoice1', source: 'weekly', date: 'Feb 9', lines: [
    ['', '[[Started a Tuesday reminder for managers with invoices waiting on approval.]]'],
    ['', 'Ordered the good tape.']] },
  { id: 'setup1', source: 'weekly', date: 'Mar 8', lines: [
    ['', '[[New hire setup now takes 5 days. It was 9 in January.]]']] },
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

// One sentence per claim, each true to its items.
export const CLAIMS = [
  { id: 'setup', items: ['setup1', 'setup2'], text: 'I cut new hire setup from 9 days to 5, and Theo and Ines both had everything working on their first morning.' },
  { id: 'invoice', items: ['invoice1', 'invoice2'], text: 'I started a Tuesday reminder for invoice approvals, and overdue vendor invoices fell from 41 in January to 6 in May.' },
  { id: 'move', items: ['move1', 'move2'], text: 'I helped with the floor plan and rack labels for the warehouse move Marcus Bell ran, and it opened in August with no late orders.' },
  { id: 'damage', items: ['damage1', 'damage2', 'damage3'], text: 'I traced most of our shipping damage to one corner foam, and damage claims fell from 19 in July to 4 in October.' },
  { id: 'kofi', items: ['kofi1', 'kofi2'], text: 'I ran Thursday practice for Kofi, who passed the inventory exam in October.' },
];
// What the draft says instead of the true version, until the visitor deals with it.
export const OVER = {
  id: 'move',
  text: 'I led the warehouse move, from the floor plan to opening in August with no late orders.',
  why: 'Marcus Bell owned the move, and you helped. In August, Marcus thanked you for the labels.',
};

/** The review as it stands. fix: null, 'reword' or 'cut', for the sentence that overclaims. */
export const draft = (fix) => CLAIMS.map((claim) => (claim.id !== OVER.id || fix === 'reword' ? claim : { ...claim, text: OVER.text, cut: fix === 'cut' }));

// Splits a rewrite into [kept start, removed, added, kept end], on whole words.
export function diff(before, after) {
  const a = before.split(' '), b = after.split(' ');
  let start = 0, end = 0;
  while (start < Math.min(a.length, b.length) && a[start] === b[start]) start++;
  while (end < Math.min(a.length, b.length) - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  return [b.slice(0, start), a.slice(start, a.length - end), b.slice(start, b.length - end), b.slice(b.length - end)]
    .map((words) => words.join(' '));
}
