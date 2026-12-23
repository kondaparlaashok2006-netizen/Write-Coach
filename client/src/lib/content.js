/* Practice content for the Learn page. All static, clearly written by hand. */

export const DAILY_BANK = [
  {
    q: 'She has worked at this college ___ 2019.',
    options: ['since', 'for', 'from', 'at'],
    answer: 'since',
    explain: 'Use "since" with a point in time; "for" goes with a length of time (for five years).',
  },
  {
    q: 'Neither of the answers ___ correct.',
    options: ['is', 'are', 'were', 'have'],
    answer: 'is',
    explain: '"Neither of" takes a singular verb.',
  },
  {
    q: 'He is taller ___ his brother.',
    options: ['than', 'then', 'from', 'to'],
    answer: 'than',
    explain: '"Than" is used for comparisons; "then" means "after that".',
  },
  {
    q: 'I look forward to ___ you at the interview.',
    options: ['meeting', 'meet', 'met', 'will meet'],
    answer: 'meeting',
    explain: 'In "look forward to", "to" is a preposition, so the -ing form follows.',
  },
  {
    q: 'The news ___ surprising.',
    options: ['was', 'were', 'have', 'are'],
    answer: 'was',
    explain: '"News" is uncountable and takes a singular verb.',
  },
  {
    q: 'If I ___ you, I would apply for the internship.',
    options: ['were', 'was', 'am', 'be'],
    answer: 'were',
    explain: 'Use "were" in the unreal condition "If I were you".',
  },
  {
    q: 'She insisted ___ paying the bill.',
    options: ['on', 'for', 'to', 'at'],
    answer: 'on',
    explain: 'The correct pair is "insist on".',
  },
  {
    q: 'Each of the students ___ a book.',
    options: ['has', 'have', 'having', 'are having'],
    answer: 'has',
    explain: '"Each" is singular, so it takes "has".',
  },
  {
    q: 'He apologised ___ being late.',
    options: ['for', 'of', 'to', 'with'],
    answer: 'for',
    explain: 'You "apologise for" something.',
  },
  {
    q: 'This is the man ___ helped me.',
    options: ['who', 'which', 'whom', 'whose'],
    answer: 'who',
    explain: 'Use "who" for a person who is the subject of the clause.',
  },
  {
    q: 'No sooner had he arrived ___ it started raining.',
    options: ['than', 'then', 'when', 'that'],
    answer: 'than',
    explain: '"No sooner … than" is the fixed pair.',
  },
  {
    q: 'The number of applicants ___ increasing.',
    options: ['is', 'are', 'were', 'have'],
    answer: 'is',
    explain: 'The subject is "the number" (singular), not "applicants".',
  },
  {
    q: 'I would rather ___ at home tonight.',
    options: ['stay', 'to stay', 'staying', 'stayed'],
    answer: 'stay',
    explain: '"Would rather" is followed by the bare verb.',
  },
  {
    q: 'She is used to ___ up early.',
    options: ['getting', 'get', 'got', 'gets'],
    answer: 'getting',
    explain: 'Here "to" is a preposition, so the -ing form follows.',
  },
  {
    q: 'Hardly had the bell rung ___ the students rushed out.',
    options: ['when', 'than', 'then', 'that'],
    answer: 'when',
    explain: '"Hardly … when" is the fixed pair (unlike "no sooner … than").',
  },
  {
    q: 'This is the book ___ I told you about.',
    options: ['that', 'what', 'who', 'whose'],
    answer: 'that',
    explain: 'Use "that" in this relative clause, not "what".',
  },
  {
    q: 'Ten kilometres ___ a long walk.',
    options: ['is', 'are', 'were', 'have'],
    answer: 'is',
    explain: 'Distances, sums of money and periods of time take a singular verb.',
  },
  {
    q: 'She suggested ___ a short break.',
    options: ['taking', 'to take', 'take', 'took'],
    answer: 'taking',
    explain: '"Suggest" is followed by the -ing form, not "to".',
  },
  {
    q: 'He was accused ___ theft.',
    options: ['of', 'for', 'with', 'about'],
    answer: 'of',
    explain: 'The correct pair is "accused of".',
  },
  {
    q: 'We discussed the plan ___ detail.',
    options: ['in', 'on', 'at', 'with'],
    answer: 'in',
    explain: 'The phrase is "in detail".',
  },
  {
    q: 'I have ___ finished my assignment, so I can relax.',
    options: ['already', 'yet', 'ever', 'still'],
    answer: 'already',
    explain: '"Already" is usual in positive statements; "yet" is usual in negatives and questions.',
  },
  {
    q: 'The meeting was postponed ___ next Monday.',
    options: ['to', 'for', 'on', 'at'],
    answer: 'to',
    explain: 'You "postpone" something "to" a new time or date.',
  },
];

function dateSeed(key) {
  let h = 7;
  for (let i = 0; i < key.length; i += 1) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h || 1;
}

/** Five questions chosen deterministically from the date, so everyone gets the same daily set. */
export function getDailyChallenge(key) {
  const pool = [...DAILY_BANK];
  let seed = dateSeed(key);
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 5);
}

export const WORD_PAIRS = [
  { a: 'affect', b: 'effect', rule: '"Affect" is usually a verb (to influence). "Effect" is usually a noun (a result).', exampleA: 'The rain affected our plans.', exampleB: 'The new rule had a good effect.' },
  { a: 'then', b: 'than', rule: '"Then" means at that time or next. "Than" is used for comparisons.', exampleA: 'We ate, then we left.', exampleB: 'She is taller than me.' },
  { a: 'their', b: 'there', rule: '"Their" shows possession. "There" points to a place. "They\'re" means "they are".', exampleA: 'Their project won.', exampleB: 'Put the books there.' },
  { a: 'its', b: "it's", rule: '"Its" shows possession (belonging to it). "It\'s" is short for "it is" or "it has".', exampleA: 'The college changed its logo.', exampleB: "It's a good day to start." },
  { a: 'your', b: "you're", rule: '"Your" shows possession. "You\'re" is short for "you are".', exampleA: 'Bring your notes.', exampleB: "You're welcome." },
  { a: 'lose', b: 'loose', rule: '"Lose" is a verb (not win, misplace). "Loose" is an adjective (not tight).', exampleA: 'Do not lose your hall ticket.', exampleB: 'This shirt is too loose.' },
  { a: 'advice', b: 'advise', rule: '"Advice" is a noun. "Advise" is a verb.', exampleA: 'Thank you for your advice.', exampleB: 'I advise you to start early.' },
  { a: 'accept', b: 'except', rule: '"Accept" means to receive willingly. "Except" means not including.', exampleA: 'She accepted the offer.', exampleB: 'Everyone except Rahul came.' },
  { a: 'principal', b: 'principle', rule: '"Principal" = head of a school, or main. "Principle" = a rule or belief.', exampleA: 'The principal addressed the class.', exampleB: 'Honesty is a principle.' },
  { a: 'stationary', b: 'stationery', rule: '"Stationary" means not moving. "Stationery" means paper, pens and similar supplies.', exampleA: 'The bus was stationary.', exampleB: 'Buy stationery for the exam.' },
  { a: 'farther', b: 'further', rule: '"Farther" is for physical distance. "Further" means additional or to a greater extent.', exampleA: 'The library is farther than I thought.', exampleB: 'Can we discuss this further?' },
  { a: 'fewer', b: 'less', rule: '"Fewer" is for countable things. "Less" is for uncountable things.', exampleA: 'Fewer students came today.', exampleB: 'I have less time than I thought.' },
  { a: 'beside', b: 'besides', rule: '"Beside" means next to. "Besides" means in addition to.', exampleA: 'Sit beside me.', exampleB: 'Besides maths, she likes English.' },
  { a: 'practice', b: 'practise', rule: 'In British English, "practice" is the noun and "practise" is the verb. (American English uses "practice" for both.)', exampleA: 'Football practice starts at five.', exampleB: 'You should practise speaking daily.' },
];

export const PAIR_QUESTIONS = [
  { prompt: 'The weather will ___ our travel plans.', options: ['affect', 'effect'], answer: 'affect', explain: 'Use "affect" as a verb meaning to influence.' },
  { prompt: 'The new rule had a good ___ on attendance.', options: ['affect', 'effect'], answer: 'effect', explain: '"Effect" is a noun meaning a result.' },
  { prompt: 'She is taller ___ me.', options: ['then', 'than'], answer: 'than', explain: '"Than" is used for comparisons.' },
  { prompt: 'We ate dinner and ___ went home.', options: ['then', 'than'], answer: 'then', explain: '"Then" means "next" or "at that time".' },
  { prompt: '___ going to the library after class.', options: ['Their', 'There', "They're"], answer: "They're", explain: '"They\'re" is short for "they are".' },
  { prompt: 'The books are over ___ on the table.', options: ['their', 'there', "they're"], answer: 'there', explain: '"There" refers to a place.' },
  { prompt: '___ project won the first prize.', options: ['Their', 'There', "They're"], answer: 'Their', explain: '"Their" shows possession.' },
  { prompt: 'The company changed ___ logo.', options: ['its', "it's"], answer: 'its', explain: '"Its" shows possession; "it\'s" means "it is".' },
  { prompt: '___ welcome to join us for lunch.', options: ['Your', "You're"], answer: "You're", explain: '"You\'re" is short for "you are".' },
  { prompt: "Don't forget ___ notebook.", options: ['your', "you're"], answer: 'your', explain: '"Your" shows possession.' },
  { prompt: 'Did you ___ your keys again?', options: ['lose', 'loose'], answer: 'lose', explain: '"Lose" is the verb; "loose" means not tight.' },
  { prompt: 'These trousers are too ___ for me.', options: ['lose', 'loose'], answer: 'loose', explain: '"Loose" means not tight.' },
  { prompt: 'My teacher gave me some useful ___.', options: ['advice', 'advise'], answer: 'advice', explain: '"Advice" is a noun; "advise" is a verb.' },
  { prompt: 'Could you ___ me on which course to choose?', options: ['advice', 'advise'], answer: 'advise', explain: '"Advise" is the verb.' },
  { prompt: 'Everyone ___ Ravi was present.', options: ['accept', 'except'], answer: 'except', explain: '"Except" means not including.' },
  { prompt: 'Please ___ this gift as a token of thanks.', options: ['accept', 'except'], answer: 'accept', explain: '"Accept" means to receive willingly.' },
  { prompt: 'The ___ asked us to keep our phones away.', options: ['principal', 'principle'], answer: 'principal', explain: '"Principal" can mean the head of a school; "principle" is a rule or belief.' },
  { prompt: 'Honesty is an important ___.', options: ['principal', 'principle'], answer: 'principle', explain: '"Principle" means a rule or belief.' },
  { prompt: 'The train is ___ at platform three.', options: ['stationary', 'stationery'], answer: 'stationary', explain: '"Stationary" means not moving.' },
  { prompt: 'Buy your ___ at the campus store.', options: ['stationary', 'stationery'], answer: 'stationery', explain: '"Stationery" means paper, pens and other writing materials.' },
  { prompt: 'The library is ___ from the hostel than the canteen.', options: ['farther', 'further'], answer: 'farther', explain: '"Farther" is used for physical distance.' },
  { prompt: 'Can we discuss this ___ tomorrow?', options: ['farther', 'further'], answer: 'further', explain: '"Further" means additional or to a greater extent.' },
  { prompt: 'There were ___ students in the hall today.', options: ['fewer', 'less'], answer: 'fewer', explain: '"Fewer" is used with countable nouns like students.' },
  { prompt: 'I have ___ time than I thought.', options: ['fewer', 'less'], answer: 'less', explain: '"Less" is used with uncountable nouns like time.' },
  { prompt: 'Sit ___ me.', options: ['beside', 'besides'], answer: 'beside', explain: '"Beside" means next to.' },
  { prompt: '___ maths, she is good at English.', options: ['Beside', 'Besides'], answer: 'Besides', explain: '"Besides" means in addition to.' },
  { prompt: 'Football ___ starts at five.', options: ['practice', 'practise'], answer: 'practice', explain: 'In British English "practice" is the noun; "practise" is the verb.' },
  { prompt: 'You should ___ speaking aloud every day.', options: ['practice', 'practise'], answer: 'practise', explain: '"Practise" (British English) is the verb.' },
];

const TYPE_HINTS = {
  Grammar: 'Check the verb form or word order around “{original}”.',
  Spelling: 'Look at the spelling of “{original}” — does it look right?',
  Punctuation: 'Look at the punctuation around “{original}”.',
  'Word choice': 'Is “{original}” the most precise word for this idea?',
  Clarity: 'Could “{original}” be said more simply?',
  Tone: 'Does “{original}” fit the tone you want?',
  'Indian English': 'Is “{original}” a common Indian English habit? What would standard English use?',
};

export function hintFor(error) {
  const template = TYPE_HINTS[error.type] || 'Look again at “{original}” in this sentence.';
  return template.replace('{original}', error.original);
}

/**
 * Build quiz questions from the student's own past mistakes.
 * Returns { questions } or { questions: [], reason }.
 */
export function buildQuizFromHistory(history) {
  const seen = new Set();
  const items = [];
  for (const record of history || []) {
    for (const e of record.errors || []) {
      const key = `${e.original}→${e.fix}`;
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        original: e.original,
        fix: e.fix,
        type: e.type,
        explanation: e.explanation,
        sentence: e.sentence || '',
      });
    }
  }
  const usable = items.filter((i) => i.original && typeof i.fix === 'string' && i.original.trim().toLowerCase() !== i.fix.trim().toLowerCase());
  if (usable.length < 2) {
    return {
      questions: [],
      reason:
        usable.length === 0
          ? 'Your quiz is built from mistakes WriteCoach has found for you. Check a piece of writing in the Editor first.'
          : 'Check one more piece of writing to unlock a quiz — two different mistakes are needed to build answer choices.',
    };
  }

  const unique = [];
  const seenItems = new Set();
  for (const item of usable) {
    const key = `${item.original}→${item.fix}`;
    if (seenItems.has(key)) continue;
    seenItems.add(key);
    unique.push(item);
  }

  const questions = unique.slice(0, 8).map((item, idx) => {
    const correct = item.fix || '(remove the word)';
    const options = [correct, item.original];
    const add = (value) => {
      if (!value || options.length >= 4) return;
      if (options.some((o) => o.toLowerCase() === value.toLowerCase())) return;
      options.push(value);
    };
    // Prefer distractors from other mistakes the student made, then from the shared word-pair trainer.
    for (let step = 1; step < unique.length && options.length < 4; step += 1) {
      const other = unique[(idx + step) % unique.length];
      add(other.fix || other.original);
      add(other.original);
    }
    for (let step = 0; step < PAIR_QUESTIONS.length && options.length < 4; step += 1) {
      const q = PAIR_QUESTIONS[(idx * 3 + step) % PAIR_QUESTIONS.length];
      add(q.options.find((o) => o !== q.answer));
    }
    // Shuffle options
    for (let i = options.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [options[i], options[j]] = [options[j], options[i]];
    }
    return {
      id: `q${idx}`,
      sentence: item.sentence,
      original: item.original,
      correct,
      originalChoice: item.original,
      options,
      type: item.type,
      explanation: item.explanation,
    };
  });

  return { questions, reason: '' };
}

/** Split a sentence around one occurrence of `fragment` so it can be highlighted. */
export function splitAround(sentence, fragment) {
  const s = String(sentence || '');
  const f = String(fragment || '');
  if (!f) return [s];
  const at = s.toLowerCase().indexOf(f.toLowerCase());
  if (at === -1) return [s];
  return [s.slice(0, at), s.slice(at, at + f.length), s.slice(at + f.length)];
}
