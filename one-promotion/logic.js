// One shared record, four roles. Every change goes through apply(); every screen reads through view().

export const PEOPLE = {
  manager: { role: 'Manager', name: 'Dana Whitlock', first: 'Dana' },
  feedback: { role: 'Feedback provider', name: 'Tomas Reyes', first: 'Tomas' },
  hr: { role: 'HR partner', name: 'Ruth Adeyemi', first: 'Ruth' },
  admin: { role: 'Administrator', name: 'Sam Kerr', first: 'Sam' },
};
export const FIELDS = { work: 'What changed this year', level: 'Why the next level fits' };
export const QUESTION = 'You worked with Ines on the move to evening sorting. How ready is Ines to run the depot?';
export const RATINGS = ['Ready now', 'Ready with support', 'Not yet'];
export const COMMENT = 'We led the evening move together. Ines wrote the crew schedule and trained both shifts.';
export const TEMPTATION = { field: 'work', from: 'helped lead', to: 'led' };
export const MAX = 400;

const CAN = {
  manager: ['edit', 'request', 'submit'],
  feedback: ['respond'],
  hr: ['open'],
  admin: ['open'],
};

// What each seat gets of each part of the record. null means hidden.
export const ACCESS = {
  manager: { Nomination: 'Can edit', Feedback: 'Sees it arrive', Submission: 'Can submit', History: null },
  feedback: { Nomination: null, Feedback: 'Writes their own', Submission: null, History: null },
  hr: { Nomination: 'Once submitted', Feedback: 'Once submitted', Submission: 'Can review', History: null },
  admin: { Nomination: null, Feedback: 'Status only', Submission: 'Status only', History: 'Can read' },
};

const freeze = (value) => {
  if (value && typeof value === 'object') Object.values(Object.freeze(value)).forEach(freeze);
  return value;
};
const clean = (text) => String(text ?? '').slice(0, MAX).trim().replace(/\s+/g, ' ');

export const start = () => freeze({
  draft: {
    work: 'Ines helped lead the move to evening sorting and kept the depot open throughout. Fewer parcels went out late by the end.',
    level: 'Ines already runs the Monday planning meeting and covers for the depot manager during leave.',
  },
  requested: false,
  feedback: null,
  versions: [],
  audit: [],
});

export const latest = (state) => state.versions.at(-1);
export const draftChanged = (state) => Boolean(latest(state))
  && Object.keys(FIELDS).some((field) => state.draft[field] !== latest(state).draft[field]);

export const readiness = (state) => [
  ...Object.entries(FIELDS).map(([field, label]) => ({ label, ok: state.draft[field] !== '', detail: state.draft[field] ? 'Filled in' : 'Empty' })),
  {
    label: `Feedback from ${PEOPLE.feedback.name}`,
    ok: Boolean(state.feedback),
    detail: state.feedback ? 'Received' : state.requested ? 'Asked, no reply yet' : 'Not asked yet',
  },
];
export const missing = (state) => readiness(state).filter((check) => !check.ok);

const lastIndex = (state, test) => state.audit.findLastIndex(test);
// True when HR has not looked since the last edit or submission.
const hrBehind = (state) => Boolean(latest(state))
  && lastIndex(state, (e) => e.by === 'hr') < lastIndex(state, (e) => e.type === 'edit' || e.type === 'submit');

// state + who is acting + action -> new state. Anything not allowed returns the same state.
export function apply(state, by, action) {
  if (!CAN[by]?.includes(action.type)) return state;
  const log = (text, change = {}, type = action.type) =>
    freeze({ ...state, ...change, audit: [...state.audit, { at: action.at ?? 0, by, type, text }] });
  const current = latest(state);

  switch (action.type) {
    case 'edit': {
      const value = clean(action.value);
      if (!Object.hasOwn(FIELDS, action.field) || value === state.draft[action.field]) return state;
      const untouched = current ? ` Version ${current.n} was not touched.` : '';
      return log(`Edited the draft, “${FIELDS[action.field]}”.${untouched}`, { draft: { ...state.draft, [action.field]: value } });
    }
    case 'request':
      return state.requested ? state : log(`Asked ${PEOPLE.feedback.name} for feedback.`, { requested: true });
    case 'respond':
      if (!state.requested || state.feedback || !RATINGS.includes(action.rating)) return state;
      return log('Sent feedback.', { feedback: { rating: action.rating, comment: clean(action.comment) } });
    case 'submit': {
      const gaps = missing(state);
      if (gaps.length) return log(`Tried to submit. Blocked, missing: ${gaps.map((gap) => gap.label).join('; ')}.`, {}, 'blocked');
      if (current && !draftChanged(state)) return state;
      const n = state.versions.length + 1;
      const version = structuredClone({ n, at: action.at ?? 0, draft: state.draft, feedback: state.feedback });
      return log(`Submitted version ${n}.${current ? ` Version ${current.n} was kept.` : ''}`, { versions: [...state.versions, version] });
    }
    case 'open':
      if (by === 'hr') return hrBehind(state) ? log(`Opened version ${current.n}.`) : state;
      return state.audit.at(-1)?.by === 'admin' ? state : log('Opened the history.');
  }
}

// The only parts of the record a seat's screen is given.
export function view(state, seat) {
  const versions = state.versions.map(({ n, at }) => ({ n, at }));
  switch (seat) {
    case 'manager':
      return { draft: state.draft, requested: state.requested, replied: Boolean(state.feedback), versions, changed: draftChanged(state), checks: readiness(state) };
    case 'feedback':
      return { question: state.requested ? QUESTION : null, sent: state.feedback };
    case 'hr':
      return { checks: readiness(state), versions: state.versions, draft: latest(state) ? state.draft : null };
    case 'admin':
      return { versions, changed: draftChanged(state), requested: state.requested, replied: Boolean(state.feedback), audit: state.audit };
  }
}

export function waiting(state, seat) {
  const version = latest(state);
  if (seat === 'manager' && state.feedback && !version) return 'Feedback is in';
  if (seat === 'feedback' && state.requested && !state.feedback) return 'Request waiting';
  if (seat === 'hr' && version && lastIndex(state, (e) => e.by === 'hr') < lastIndex(state, (e) => e.type === 'submit')) return `Version ${version.n} waiting`;
  return '';
}

// The suggested next move: whose seat it belongs to, and what to say from there or from elsewhere.
export function nextStep(state) {
  const version = latest(state);
  if (!state.requested) return { seat: 'manager', here: 'Start by asking a colleague, Tomas, for feedback.', away: 'Dana still has to ask for feedback.' };
  if (!state.feedback) return { seat: 'feedback', here: 'Pick a rating and send it.', away: 'Tomas has a request waiting.' };
  if (!version) {
    return missing(state).length
      ? { seat: 'manager', here: 'Fill in the empty field.', away: 'Dana left a field empty.' }
      : { seat: 'manager', here: 'Everything needed is in. Submit it to HR.', away: 'The feedback is in, so Dana can submit.' };
  }
  if (state.versions.length === 1 && !draftChanged(state)) return { seat: 'manager', here: 'Version 1 is with HR. Now change the draft.', away: 'Go back to Dana and change the draft.' };
  if (hrBehind(state)) return { seat: 'hr', here: '', away: version.n === 1 ? 'You changed the draft. See what Ruth is reviewing.' : `See what Ruth has now that version ${version.n} is in.` };
  if (lastIndex(state, (e) => e.by === 'admin') < state.audit.findIndex((e) => e.type === 'submit')) return { seat: 'admin', here: '', away: 'Sam has a record of everything you just did.' };
  if (state.versions.length === 1) return { seat: 'manager', here: 'Submit the new wording as version 2.', away: 'Dana can submit the new wording as version 2.' };
  return { seat: null, here: '', away: 'That’s the whole workflow. Look around, or start over.' };
}

// Word-level diff: runs of { kind: 'same' | 'old' | 'new', text }.
export function diff(before, after) {
  const a = before.split(' ').filter(Boolean);
  const b = after.split(' ').filter(Boolean);
  const common = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      common[i][j] = a[i] === b[j] ? common[i + 1][j + 1] + 1 : Math.max(common[i + 1][j], common[i][j + 1]);
    }
  }
  const runs = [];
  const push = (kind, word) => {
    if (runs.at(-1)?.kind === kind) runs.at(-1).text += ` ${word}`;
    else runs.push({ kind, text: word });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { push('same', a[i]); i++; j++; }
    else if (i < a.length && (j === b.length || common[i + 1][j] >= common[i][j + 1])) push('old', a[i++]);
    else push('new', b[j++]);
  }
  return runs;
}
