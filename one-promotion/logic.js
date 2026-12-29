// One shared record, four roles. Every change goes through apply(); every screen reads through view().

export const PEOPLE = {
  manager: { role: 'Manager', name: 'Dana Whitlock', first: 'Dana' },
  feedback: { role: 'Colleague', name: 'Tomas Reyes', first: 'Tomas' },
  hr: { role: 'HR partner', name: 'Ruth Adeyemi', first: 'Ruth' },
  admin: { role: 'Admin', name: 'Sam Kerr', first: 'Sam' },
};
export const FIELDS = { work: 'What changed this year', level: 'Why the next level fits' };
export const RATINGS = ['Ready now', 'Ready with support', 'Not yet'];
export const COMMENT = 'We led the evening move together. Ines wrote the crew schedule, and I ran both shifts.';
export const TEMPTATION = { field: 'work', from: 'helped lead', to: 'led' };
export const MAX = 400;

const CAN = {
  manager: ['edit', 'request', 'submit'],
  feedback: ['respond'],
  hr: ['open'],
  admin: ['open'],
};

// What each person gets of each part of the record. null means hidden.
export const ACCESS = {
  manager: { Nomination: 'Writes it', Feedback: 'Knows it arrived', History: null },
  feedback: { Nomination: null, Feedback: 'Writes it', History: null },
  hr: { Nomination: 'Reads the locked copy', Feedback: 'Reads it', History: null },
  admin: { Nomination: null, Feedback: 'Knows it was sent', History: 'Reads every step' },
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
      return log(current ? 'Changed the draft after submitting. The locked copy stayed the same.' : 'Changed the draft.', { draft: { ...state.draft, [action.field]: value } });
    }
    case 'request':
      return state.requested ? state : log(`Asked ${PEOPLE.feedback.first} for feedback.`, { requested: true });
    case 'respond':
      if (!state.requested || state.feedback || !RATINGS.includes(action.rating)) return state;
      return log('Sent feedback.', { feedback: { rating: action.rating, comment: clean(action.comment) } });
    case 'submit': {
      const gaps = missing(state);
      if (gaps.length) return log(`Tried to submit. Blocked, missing: ${gaps.map((gap) => gap.label).join('; ')}.`, {}, 'blocked');
      if (current && !draftChanged(state)) return state;
      const n = state.versions.length + 1;
      const version = structuredClone({ n, at: action.at ?? 0, draft: state.draft, feedback: state.feedback });
      return log(current ? `Submitted again. Locked copy ${n} was saved, and the earlier ones were kept.` : 'Submitted to HR. A locked copy was saved.', { versions: [...state.versions, version] });
    }
    case 'open':
      if (by === 'hr') return hrBehind(state) ? log('Opened the locked copy.') : state;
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
      return { asked: state.requested, sent: state.feedback };
    case 'hr':
      return { checks: readiness(state), versions: state.versions };
    case 'admin':
      return { versions, changed: draftChanged(state), requested: state.requested, replied: Boolean(state.feedback), audit: state.audit };
  }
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
