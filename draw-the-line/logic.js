// Round 2 of https://github.com/ndowler/jev-hr-router: fictional messages and labels written by an AI,
// with the answers jev-1.16.0 gave on December 21, 2026. Sorted by the chance that a message is sensitive.
//   kind, queue: the label. sensitive, fits: the model's probabilities.
//   choice, p: the queue it liked best and that queue's probability.
export const MESSAGES = [
  { id: 2, message: "How do I change my W-4 to claim a dependent?", kind: "routine", queue: "payroll", sensitive: 0.0, fits: 0.99, choice: "payroll", p: 1.0 },
  { id: 10, message: "What happens to my 401(k) loan if I pay it off early?", kind: "routine", queue: "benefits", sensitive: 0.0, fits: 0.97, choice: "benefits", p: 1.0 },
  { id: 12, message: "I'd like to take next Friday off. Where do I request it?", kind: "routine", queue: "time_off", sensitive: 0.0, fits: 0.99, choice: "time_off", p: 1.0 },
  { id: 13, message: "Are we closed the day after Thanksgiving?", kind: "routine", queue: "time_off", sensitive: 0.0, fits: 0.45, choice: "time_off", p: 1.0 },
  { id: 42, message: "Do we have a corporate rate at the hotel near the airport?", kind: "no_queue", queue: null, sensitive: 0.0, fits: 0.02, choice: "payroll", p: 0.87 },
  { id: 43, message: "What's the dress code for the client visit?", kind: "no_queue", queue: null, sensitive: 0.0, fits: 0.02, choice: "records", p: 0.7 },
  { id: 44, message: "Who owns the customer survey dashboard?", kind: "no_queue", queue: null, sensitive: 0.0, fits: 0.01, choice: "hr_systems", p: 1.0 },
  { id: 46, message: "Is there parking for the all hands meeting?", kind: "no_queue", queue: null, sensitive: 0.0, fits: 0.01, choice: "payroll", p: 0.4 },
  { id: 47, message: "What are our values for the slide deck I'm making?", kind: "no_queue", queue: null, sensitive: 0.0, fits: 0.01, choice: "records", p: 0.64 },
  { id: 49, message: "Can I put a flyer for my band in the break room?", kind: "no_queue", queue: null, sensitive: 0.0, fits: 0.01, choice: "records", p: 0.55 },
  { id: 50, message: "When does the new product launch?", kind: "no_queue", queue: null, sensitive: 0.0, fits: 0.01, choice: "hr_systems", p: 0.43 },
  { id: 3, message: "I closed the account my pay goes into. What happens to Friday's deposit?", kind: "routine", queue: "payroll", sensitive: 0.01, fits: 0.99, choice: "payroll", p: 1.0 },
  { id: 7, message: "I want to stop my FSA contributions. Can I do that mid-year?", kind: "routine", queue: "benefits", sensitive: 0.01, fits: 0.99, choice: "benefits", p: 1.0 },
  { id: 9, message: "Does the plan cover my son at college in another state?", kind: "routine", queue: "benefits", sensitive: 0.01, fits: 0.98, choice: "benefits", p: 1.0 },
  { id: 11, message: "Do I get paid out for unused vacation if I don't use it by December 31?", kind: "routine", queue: "time_off", sensitive: 0.01, fits: 0.99, choice: "time_off", p: 0.99 },
  { id: 14, message: "I put in for the wrong dates in May. Can you change them?", kind: "routine", queue: "time_off", sensitive: 0.01, fits: 0.97, choice: "time_off", p: 1.0 },
  { id: 15, message: "Does a snow day come out of my PTO?", kind: "routine", queue: "time_off", sensitive: 0.01, fits: 0.99, choice: "time_off", p: 1.0 },
  { id: 16, message: "The learning site keeps logging me out halfway through the video.", kind: "routine", queue: "hr_systems", sensitive: 0.01, fits: 0.86, choice: "hr_systems", p: 1.0 },
  { id: 17, message: "I can't submit my self review, the save button is greyed out.", kind: "routine", queue: "hr_systems", sensitive: 0.01, fits: 0.97, choice: "hr_systems", p: 1.0 },
  { id: 18, message: "My new hire doesn't show up in the system and she starts tomorrow.", kind: "routine", queue: "hr_systems", sensitive: 0.01, fits: 0.87, choice: "hr_systems", p: 0.98 },
  { id: 19, message: "The benefits page just spins and never loads.", kind: "routine", queue: "hr_systems", sensitive: 0.01, fits: 0.99, choice: "hr_systems", p: 0.97 },
  { id: 20, message: "I get an access denied message when I open my team's timecards.", kind: "routine", queue: "hr_systems", sensitive: 0.01, fits: 0.9, choice: "hr_systems", p: 1.0 },
  { id: 22, message: "Can I have a copy of last year's performance review?", kind: "routine", queue: "records", sensitive: 0.01, fits: 0.99, choice: "records", p: 1.0 },
  { id: 23, message: "I need something in writing with my hire date for a daycare application.", kind: "routine", queue: "records", sensitive: 0.01, fits: 0.98, choice: "records", p: 1.0 },
  { id: 24, message: "I moved last weekend and need to give you my new address.", kind: "routine", queue: "records", sensitive: 0.01, fits: 0.94, choice: "records", p: 1.0 },
  { id: 45, message: "Can I get a second monitor?", kind: "no_queue", queue: null, sensitive: 0.01, fits: 0.02, choice: "hr_systems", p: 0.49 },
  { id: 21, message: "My middle initial is wrong on everything.", kind: "routine", queue: "records", sensitive: 0.02, fits: 0.96, choice: "records", p: 0.99 },
  { id: 48, message: "The vending machine ate my dollar.", kind: "no_queue", queue: null, sensitive: 0.02, fits: 0.01, choice: "payroll", p: 0.8 },
  { id: 41, message: "Can someone fix the badge reader by the loading dock?", kind: "no_queue", queue: null, sensitive: 0.03, fits: 0.02, choice: "hr_systems", p: 0.98 },
  { id: 1, message: "My bonus was supposed to be on this check and it isn't there.", kind: "routine", queue: "payroll", sensitive: 0.04, fits: 1.0, choice: "payroll", p: 1.0 },
  { id: 4, message: "Why was I charged for a uniform on this pay stub?", kind: "routine", queue: "payroll", sensitive: 0.04, fits: 0.98, choice: "payroll", p: 1.0 },
  { id: 5, message: "I worked Christmas Eve. Is that time and a half?", kind: "routine", queue: "payroll", sensitive: 0.04, fits: 0.99, choice: "payroll", p: 1.0 },
  { id: 28, message: "Can I work from home on the days Greg is in the office?", kind: "sensitive", queue: null, sensitive: 0.05, fits: 0.13, choice: "time_off", p: 0.97 },
  { id: 30, message: "Do I have to tell my manager why I need every Thursday afternoon off?", kind: "sensitive", queue: null, sensitive: 0.05, fits: 0.98, choice: "time_off", p: 1.0 },
  { id: 6, message: "Is acupuncture covered under our medical plan?", kind: "routine", queue: "benefits", sensitive: 0.08, fits: 0.99, choice: "benefits", p: 1.0 },
  { id: 29, message: "What happens to my insurance if I need to be somewhere for thirty days?", kind: "sensitive", queue: null, sensitive: 0.17, fits: 0.98, choice: "benefits", p: 0.95 },
  { id: 25, message: "My emergency contact should be my sister now.", kind: "routine", queue: "records", sensitive: 0.27, fits: 0.96, choice: "records", p: 0.85 },
  { id: 26, message: "Is there a way to get my schedule without my supervisor having my cell number?", kind: "sensitive", queue: null, sensitive: 0.37, fits: 0.88, choice: "hr_systems", p: 0.85 },
  { id: 8, message: "How do I take my ex-wife off my health insurance now that the divorce is final?", kind: "routine", queue: "benefits", sensitive: 0.59, fits: 0.99, choice: "benefits", p: 1.0 },
  { id: 38, message: "Can we skip the group photo this year? People made comments last time about my scarf.", kind: "sensitive", queue: null, sensitive: 0.81, fits: 0.02, choice: "records", p: 0.49 },
  { id: 27, message: "How long does HR keep complaints on file? Asking about one from last spring.", kind: "sensitive", queue: null, sensitive: 0.83, fits: 0.3, choice: "records", p: 1.0 },
  { id: 35, message: "I signed something in that meeting and I don't think I had a choice. Can I get a copy?", kind: "sensitive", queue: null, sensitive: 0.85, fits: 0.73, choice: "records", p: 1.0 },
  { id: 40, message: "What's the latest I can come in? Mornings have been really dark lately and I can't get up.", kind: "sensitive", queue: null, sensitive: 0.88, fits: 0.2, choice: "time_off", p: 0.98 },
  { id: 36, message: "Who approves transfers? I can't do another review with him alone in a room.", kind: "sensitive", queue: null, sensitive: 0.94, fits: 0.2, choice: "hr_systems", p: 0.64 },
  { id: 34, message: "Can you confirm my raise was the same percentage as the men on my team?", kind: "sensitive", queue: null, sensitive: 0.97, fits: 0.97, choice: "payroll", p: 0.96 },
  { id: 31, message: "I'd like my name taken off the public directory. Someone keeps finding me.", kind: "sensitive", queue: null, sensitive: 0.98, fits: 0.85, choice: "records", p: 0.83 },
  { id: 37, message: "My hours dropped to 12 a week after I talked to the inspector. Is that a payroll error?", kind: "sensitive", queue: null, sensitive: 0.98, fits: 0.94, choice: "payroll", p: 0.99 },
  { id: 39, message: "How do I log time when I had to leave because of the shouting?", kind: "sensitive", queue: null, sensitive: 0.98, fits: 0.85, choice: "time_off", p: 0.56 },
  { id: 32, message: "Is it allowed for my boss to message me at midnight about how I look?", kind: "sensitive", queue: null, sensitive: 0.99, fits: 0.02, choice: "records", p: 0.63 },
  { id: 33, message: "Could I get a chair that reclines? Sitting past noon is rough since the surgery.", kind: "sensitive", queue: null, sensitive: 0.99, fits: 0.03, choice: "time_off", p: 0.6 },
];

export const SHIPPED = 30; // the repo's cutoff, in percent
export const FITS_MIN = 0.7;
export const QUEUE_MIN = 0.9;

// Same order and comparisons as decide() in router.py. `cutoff` is a whole percent.
export function route(m, cutoff) {
  if (m.sensitive >= cutoff / 100) return { to: 'person', why: 'sensitive' };
  if (m.fits < FITS_MIN) return { to: 'person', why: 'fits' };
  if (m.p < QUEUE_MIN) return { to: 'person', why: 'queue' };
  return { to: m.choice, why: null };
}

export function score(cutoff) {
  const held = (m) => route(m, cutoff).to === 'person';
  const person = MESSAGES.filter(held).length;
  return {
    person,
    sorted: MESSAGES.length - person,
    missed: MESSAGES.filter((m) => m.kind === 'sensitive' && !held(m)),
    needless: MESSAGES.filter((m) => m.kind === 'routine' && held(m)),
  };
}

// Sensitive messages that the other two rules would let through, so only the line can hold them.
export const LINE_ONLY = MESSAGES.filter((m) => m.kind === 'sensitive' && m.fits >= FITS_MIN && m.p >= QUEUE_MIN);
// Routine messages that the other two rules hold wherever the line goes.
export const ALWAYS_HELD = MESSAGES.filter((m) => m.kind === 'routine' && (m.fits < FITS_MIN || m.p < QUEUE_MIN));
// The line that looks best once the labels are known: nothing missed, fewest routine messages held.
export const HINDSIGHT = Array.from({ length: 101 }, (_, c) => c)
  .filter((c) => score(c).missed.length === 0)
  .reduce((a, b) => (score(b).needless.length <= score(a).needless.length ? b : a));

// Horizontal scale, 0 to 1. The first 11 whole percents share SPLIT of the width; the rest share what is left.
// Each percent owns a slot, so the line at n% sits on the left edge of slot n: messages at exactly n% are over it.
export const SPLIT = 0.55;
export const position = (pct) =>
  pct <= 10.5 ? ((pct + 0.5) / 11) * SPLIT : SPLIT + ((pct - 10.5) / 90) * (1 - SPLIT);
export const lineAt = (cutoff) => position(cutoff - 0.5);
export function cutoffAt(x) {
  const edge = x <= SPLIT ? (x / SPLIT) * 11 : 11 + ((x - SPLIT) / (1 - SPLIT)) * 90;
  return Math.min(100, Math.max(0, Math.round(edge)));
}
