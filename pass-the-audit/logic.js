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

/** Compare circled facts ("2.recorded_at") with the gaps trace() found. */
export function score(circled, gaps) {
  const hit = (g) => g.facts.some((f) => circled.has(f));
  const counted = new Set(gaps.flatMap((g) => g.facts));
  return {
    found: gaps.filter(hit),
    missed: gaps.filter((g) => !hit(g)),
    extra: [...circled].filter((f) => !counted.has(f)),
  };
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

// Corrections the visitor can try, one at a time. Each is a full replacement entry, as the ledger requires.
const correct = (seq, changes) => ({ ...RECORD[seq - 1], ...changes, seq: 5, supersedes: seq, recorded_at: '2026-12-14T09:00:00Z' });
export const FIXES = {
  notice: correct(4, { sent_at: '2026-12-14T08:30:00Z' }),
  review: correct(2, {}),
  action: correct(3, { decided_at: '2026-12-12T16:00:00Z' }),
};

// Facts that can look wrong and pass. `near` ones only make sense to someone who circled them.
export const PASSES = [
  { facts: ['2.reviewed_at'], near: true, text: 'Right entry, wrong date. December 1 is before the decision, so it passes. It is also the date a person typed in. The ledger’s own stamp is at the bottom of the entry.' },
  { facts: ['3.reviews'], near: true, text: 'The review it cites exists and covers the query. The trouble is when that review was entered.' },
  { facts: ['1.asked_by', '3.decided_by'], text: 'The same person asked the AI and made the decision. No rule against it: the ledger wants a review on record, and a different worker signed one. You could still ask how much was settled before that review.' },
  { facts: ['2.reliance'], text: '“Supporting” passes. The ledger objects when reliance is “primary” and no evidence is listed. Ask the company how it defines each word.' },
  { facts: ['3.recorded_at'], text: 'The action was entered two days after it was decided. The ledger has no rule about that. Its rule is about the review, which had to be in before the decision.' },
  { facts: ['1.output_ref'], text: 'A pointer is all the ledger keeps. Entries can’t be erased, so there is deliberately no place for the AI’s text. Ask to see the source, and check it still exists.' },
  { facts: ['1.output_sha256'], text: 'The fingerprint is optional. Without one, nobody can show that the saved output is the one the reviewer read. Worth asking about.' },
  { facts: ['1.version'], text: 'The ledger notes that this was preview software and stops there. Whether a preview tool belonged in a reorganization is a question for whoever approved it.' },
  { facts: ['2.evidence'], text: 'Two items are listed, which is all the ledger can see. It has not opened them. You should.' },
  { facts: ['3.queries'], text: 'The check covers the one query this action cites. If someone ran others and left them out, the ledger can’t know.' },
  { facts: ['4.basis'], text: 'The ledger wants a reason on file and doesn’t judge it. Ask for the determination itself.' },
];
