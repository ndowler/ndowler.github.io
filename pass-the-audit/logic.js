// Port of trace() from https://github.com/ndowler/agent-decision-ledger (ledger.py).
// Entry fields, gap rules, their order and their wording match the original.

const at = (time) => Date.parse(time);

/** Everything behind the one action in the record, plus what is missing. */
export function trace(entries) {
  const bySeq = new Map(entries.map((e) => [e.seq, e]));
  const newer = new Map(entries.filter((e) => e.supersedes).map((e) => [e.supersedes, e.seq]));
  const current = (seq) => {
    while (newer.has(seq)) seq = newer.get(seq);
    return seq;
  };
  const resolve = (ids) => [...new Set(ids.map(current))].sort((a, b) => a - b).map((s) => bySeq.get(s));

  const action = bySeq.get(current(entries.find((e) => e.kind === 'action').seq));
  const queries = resolve(action.queries);
  const reviews = resolve(action.reviews);
  const notices = entries.filter((e) => e.kind === 'notice' && !newer.has(e.seq) && current(e.action) === action.seq);
  const reviewed = new Set(reviews.flatMap((r) => resolve(r.queries)).map((q) => q.seq));
  const decided = at(action.decided_at);

  // `facts` are the entry facts the gap rests on. The first one is where it shows.
  const gaps = [];
  const gap = (rule, text, ...facts) => gaps.push({ rule, text, facts });
  const decidedAt = `${action.seq}.decided_at`;

  for (const q of queries) {
    if (!reviewed.has(q.seq)) gap('unreviewed', `query ${q.seq} has no human review`, `${action.seq}.reviews`);
    if (at(q.asked_at) > decided) gap('query-after', `query ${q.seq} is dated after the action`, `${q.seq}.asked_at`, decidedAt);
  }
  for (const r of reviews) {
    if (r.reliance === 'primary' && !r.evidence.length)
      gap('no-evidence', `review ${r.seq} reports primary reliance with no corroborating evidence`, `${r.seq}.evidence`, `${r.seq}.reliance`);
    if (at(r.reviewed_at) > decided) gap('review-after', `review ${r.seq} is dated after the action`, `${r.seq}.reviewed_at`, decidedAt);
    else if (at(r.recorded_at) > decided)
      gap('entered-late', `review ${r.seq} was entered in the ledger after the action`, `${r.seq}.recorded_at`, decidedAt);
  }
  if (queries.length && !notices.length) gap('no-notice', 'no notice determination recorded');
  for (const n of notices)
    if (n.required && n.sent_at === null) gap('not-sent', `notice ${n.seq} is required but not sent`, `${n.seq}.sent_at`, `${n.seq}.required`);

  const shown = new Set([action, ...queries, ...reviews, ...notices].map((e) => e.seq));
  const superseded = entries.filter((e) => newer.has(e.seq) && shown.has(current(e.seq)));
  return { action, queries, reviews, notices, superseded, gaps };
}

// Fictional. The ledger stamps recorded_at itself, and an entry can only cite earlier entries.
export const RECORD = [
  {
    seq: 1, kind: 'query', recorded_at: '2026-11-24T09:15:00Z',
    system: 'orgsketch/team-planner', version: 'preview', audit_id: 'os-audit-7731', asked_by: 'worker:1001',
    asked_at: '2026-11-24T09:14:00Z', output_ref: 'archive:dispatch-reorg/item-1', output_sha256: null,
  },
  {
    seq: 2, kind: 'review', recorded_at: '2026-12-10T09:41:00Z',
    queries: [1], reviewer: 'worker:2002', authority: 'HR business partner', reviewed_at: '2026-12-01T10:00:00Z',
    reliance: 'supporting', evidence: ['hris:org-chart/2026-11-30', 'doc:manager-review-0412'],
  },
  {
    seq: 3, kind: 'action', recorded_at: '2026-12-10T10:05:00Z',
    hris_ref: 'REORG-0088', action_type: 'reorganization', decided_by: 'worker:1001', decided_at: '2026-12-08T16:00:00Z',
    queries: [1], reviews: [2],
  },
  {
    seq: 4, kind: 'notice', recorded_at: '2026-12-11T11:20:00Z',
    action: 3, required: true, basis: 'counsel determination 12', sent_at: null,
  },
];

// Corrections the visitor can add, in any mix. Each is a full replacement entry, as the ledger requires.
const correct = (old, seq, time, changes) => ({ ...RECORD[old - 1], ...changes, seq, supersedes: old, recorded_at: `2026-12-14T${time}:00Z` });
export const FIXES = {
  notice: correct(4, 5, '08:45', { sent_at: '2026-12-14T08:30:00Z' }),
  review: correct(2, 6, '09:00'),
  action: correct(3, 7, '09:45', { decided_at: '2026-12-14T09:30:00Z' }),
};

// Facts that can look wrong and pass, and why. Keyed by entry and field.
export const PASSES = {
  '1.asked_by': 'The manager asked the AI and also decided. The rules allow that, as long as someone else checks.',
  '1.asked_at': 'Asked and written down the same day, as it should be.',
  '1.recorded_at': 'Asked and written down the same day, as it should be.',
  '2.authority': 'Someone other than the manager checked it. Good.',
  '2.evidence': 'Two documents are listed. Nothing here breaks a rule.',
  '2.reviewed_at': 'December 1 is before the decision, so this date is fine. Now look at when it was written down.',
  '3.decided_by': 'The manager asked the AI and also decided. The rules allow that, as long as someone else checks.',
  '3.recorded_at': 'Slow, but the rule is about when the check gets written down, not the decision.',
  '4.basis': 'This says why a notice was needed. Nothing wrong here.',
  '4.recorded_at': 'The rule is about whether the notice went out, not when this was written down.',
};
