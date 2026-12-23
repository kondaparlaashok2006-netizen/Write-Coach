/**
 * Sample class data for the Teacher dashboard preview.
 *
 * Every number here is made up for a fictional class so the page can be shown
 * without a real roster. WriteCoach does not collect or upload students'
 * writing — each student's history stays in their own browser — so this
 * preview is clearly labelled as sample data everywhere it appears.
 */
export const SAMPLE_CLASS = {
  name: 'Sample class — II CSE, Section A',
  students: 24,
  answersReviewed: 148,
  weeks: [
    { week: 'Week 1', score: 56 },
    { week: 'Week 2', score: 59 },
    { week: 'Week 3', score: 61 },
    { week: 'Week 4', score: 60 },
    { week: 'Week 5', score: 64 },
    { week: 'Week 6', score: 68 },
  ],
  types: [
    { type: 'Grammar', count: 84 },
    { type: 'Word choice', count: 47 },
    { type: 'Punctuation', count: 36 },
    { type: 'Indian English', count: 31 },
    { type: 'Spelling', count: 29 },
    { type: 'Clarity', count: 17 },
    { type: 'Tone', count: 6 },
  ],
  // Most repeated mistakes, already ordered by how many students made them.
  mistakes: [
    {
      original: 'He go',
      fix: 'He goes',
      type: 'Grammar',
      label: 'Subject–verb agreement',
      students: 17,
      times: 41,
      activity:
        'Five-minute warm-up: rewrite five present-simple sentences in the Editor, then let students try the quiz built from their own mistakes.',
    },
    {
      original: 'very good',
      fix: 'excellent',
      type: 'Word choice',
      label: 'Vague intensifiers',
      students: 12,
      times: 29,
      activity:
        'Two-minute board race: the class upgrades “very good”, “very bad” and “big” with precise words, then checks them in the Vocabulary booster.',
    },
    {
      original: 'discuss about',
      fix: 'discuss',
      type: 'Indian English',
      label: 'Extra preposition after “discuss”',
      students: 11,
      times: 24,
      activity:
        'Show the pattern “discuss something / talk about something”, then ask students to correct four example sentences aloud.',
    },
    {
      original: 'return back',
      fix: 'return',
      type: 'Indian English',
      label: 'Redundant “back”',
      students: 9,
      times: 19,
      activity: 'Pair task: find the repeated meaning in five sentences with “return back” and “revert back”.',
    },
    {
      original: 'more better',
      fix: 'better',
      type: 'Grammar',
      label: 'Double comparative',
      students: 8,
      times: 15,
      activity: 'Quick true-or-false recap of comparatives: better, worse and bigger never take “more”.',
    },
    {
      original: '..., however ...',
      fix: '...; however, ...',
      type: 'Punctuation',
      label: 'Comma splice with “however”',
      students: 7,
      times: 12,
      activity: 'Model the semicolon (“…; however, …”) and ask students to combine three sentence pairs.',
    },
    {
      original: 'alot',
      fix: 'a lot',
      type: 'Spelling',
      label: 'Everyday misspellings',
      students: 5,
      times: 9,
      activity: 'Spelling sprint — alot, untill, recieve, seperate — and students add their own tricky words to the personal dictionary.',
    },
  ],
};
