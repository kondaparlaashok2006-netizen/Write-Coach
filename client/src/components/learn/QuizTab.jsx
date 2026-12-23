import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon.jsx';
import { buildQuizFromHistory, splitAround } from '../../lib/content.js';
import { typeSlug } from '../../lib/textTools.js';

export default function QuizTab({ history }) {
  const mistakeCount = useMemo(() => {
    const seen = new Set();
    for (const r of history || []) {
      for (const e of r.errors || []) seen.add(`${e.original}→${e.fix}`);
    }
    return seen.size;
  }, [history]);

  const [phase, setPhase] = useState('intro'); // intro | playing | done
  const [questions, setQuestions] = useState([]);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [results, setResults] = useState([]);
  const [reason, setReason] = useState('');

  function startQuiz() {
    const { questions: qs, reason: why } = buildQuizFromHistory(history);
    if (!qs.length) {
      setReason(why);
      setPhase('intro');
      return;
    }
    setQuestions(qs);
    setIdx(0);
    setSelected(null);
    setResults([]);
    setReason('');
    setPhase('playing');
  }

  function choose(option) {
    if (selected !== null) return;
    const q = questions[idx];
    setSelected(option);
    setResults((prev) => [...prev, { question: q, chosen: option, correct: option === q.correct }]);
  }

  function next() {
    if (idx + 1 >= questions.length) {
      setPhase('done');
      return;
    }
    setIdx((i) => i + 1);
    setSelected(null);
  }

  if (phase === 'playing') {
    const q = questions[idx];
    const isAnswered = selected !== null;
    const parts = q.sentence ? splitAround(q.sentence, q.original) : [];

    return (
      <div className="card quiz-card">
        <div className="quiz-top">
          <span className="change-num">
            Question {idx + 1} of {questions.length}
          </span>
          <div className="quiz-progress" aria-hidden="true">
            {questions.map((_, i) => (
              <span key={i} className={i < idx ? 'done' : i === idx ? 'now' : ''} />
            ))}
          </div>
          <span className="change-num">{results.filter((r) => r.correct).length} correct</span>
        </div>

        <h2 className="quiz-q">What should the highlighted part say?</h2>
        <p className="hint-sentence">
          {parts.length === 3 ? (
            <>
              {parts[0]}
              <mark className="hl-flag">{parts[1]}</mark>
              {parts[2]}
            </>
          ) : q.sentence ? (
            <>
              {q.sentence} — <mark className="hl-flag">{q.original}</mark>
            </>
          ) : (
            <mark className="hl-flag">{q.original}</mark>
          )}
        </p>

        <div className="type-note">
          <span className={`badge type-${typeSlug(q.type)}`}>{q.type}</span>
        </div>

        <ul className="option-list">
          {q.options.map((opt, i) => {
            const isCorrect = opt === q.correct;
            const isChosen = selected === opt;
            let cls = '';
            if (isAnswered && isCorrect) cls = 'correct';
            else if (isAnswered && isChosen && !isCorrect) cls = 'wrong';
            return (
              <li key={`${opt}-${i}`}>
                <button
                  type="button"
                  className={`option-btn ${cls}`.trim()}
                  onClick={() => choose(opt)}
                  disabled={isAnswered}
                  aria-pressed={isChosen}
                >
                  <span className="option-letter">{String.fromCharCode(65 + i)}</span>
                  <span className="option-text">{opt}</span>
                  {isAnswered && isCorrect ? <Icon name="check" size={16} /> : null}
                  {isAnswered && isChosen && !isCorrect ? <Icon name="close" size={16} /> : null}
                </button>
              </li>
            );
          })}
        </ul>

        {isAnswered ? (
          <div className={`answer-box ${selected === q.correct ? 'good' : 'bad'}`}>
            <p className="answer-verdict">
              {selected === q.correct ? 'Correct.' : `Not quite — the right answer is “${q.correct}”.`}
            </p>
            <p className="change-why">{q.explanation}</p>
          </div>
        ) : null}

        <div className="quiz-actions">
          <button type="button" className="btn btn-primary" onClick={next} disabled={!isAnswered}>
            {idx + 1 >= questions.length ? 'See my score' : 'Next question'} <Icon name="arrowRight" size={15} />
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    const score = results.filter((r) => r.correct).length;
    const total = results.length;
    const pct = total ? Math.round((score / total) * 100) : 0;
    return (
      <div className="card quiz-done">
        <p className="kicker">Quiz complete</p>
        <h2 className="card-title-lg">
          You got {score} of {total} right
        </h2>
        <div className="score-bar big" aria-hidden="true">
          <span className="score-fill gold" style={{ width: `${pct}%` }} />
        </div>
        <p className="muted">The ones you missed are marked “Review” below. Read the explanation once more — that is where the learning happens.</p>

        <ul className="review-list">
          {results.map((r, i) => (
            <li key={i} className={r.correct ? 'ok' : 'miss'}>
              <div className="review-head">
                <span className={`badge type-${typeSlug(r.question.type)}`}>{r.question.type}</span>
                <span className="review-mark">{r.correct ? 'Correct' : 'Review'}</span>
              </div>
              <p className="change-diff">
                <span className="diff-old">{r.question.original}</span> <span aria-hidden="true">→</span>{' '}
                <span className="diff-new">{r.question.correct}</span>
              </p>
              <p className="change-why">{r.question.explanation}</p>
            </li>
          ))}
        </ul>

        <div className="quiz-actions">
          <button type="button" className="btn btn-primary" onClick={startQuiz}>
            <Icon name="refresh" size={15} /> Build a new quiz
          </button>
          <Link to="/" className="btn btn-outline">
            Check more writing
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card quiz-intro">
      <div className="quiz-intro-top">
        <span className="empty-icon" aria-hidden="true">
          <Icon name="target" size={22} />
        </span>
        <div>
          <h2 className="card-title-lg">A quiz made from your own mistakes</h2>
          <p className="muted">
            Every question comes from a correction in your history. Pick the version that fixes the highlighted mistake — the answer is
            explained straight away.
          </p>
        </div>
      </div>

      {reason ? <p className="notice-warn">{reason}</p> : null}

      <div className="quiz-intro-foot">
        <p className="small">
          <strong>{mistakeCount}</strong> {mistakeCount === 1 ? 'mistake' : 'mistakes'} in your history so far. A quiz needs at least two
          different mistakes to build good answer choices.
        </p>
        <div className="quiz-actions">
          <button type="button" className="btn btn-primary" onClick={startQuiz}>
            <Icon name="target" size={16} /> Build my quiz
          </button>
          <Link to="/" className="btn btn-ghost">
            Check more writing
          </Link>
        </div>
      </div>
    </div>
  );
}
