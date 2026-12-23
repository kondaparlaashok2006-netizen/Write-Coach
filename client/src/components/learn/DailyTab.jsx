import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon.jsx';
import { getDailyChallenge } from '../../lib/content.js';
import { formatLongDate, shiftKey, todayKey } from '../../lib/utils.js';

export default function DailyTab({ progress, completeDaily }) {
  const today = todayKey();
  const challenge = useMemo(() => getDailyChallenge(today), [today]);
  const doneToday = progress?.dailyDone?.[today] || null;

  const streak =
    progress?.lastDaily === today || progress?.lastDaily === shiftKey(today, -1) ? progress?.streak || 0 : 0;

  const [phase, setPhase] = useState(doneToday ? 'done' : 'intro'); // intro | playing | done
  const [practice, setPractice] = useState(false);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [award, setAward] = useState(
    doneToday
      ? { awarded: doneToday.points, already: true, points: progress?.points || 0, streak: progress?.streak || 0 }
      : null
  );

  const total = challenge.length;

  function start() {
    setIdx(0);
    setSelected(null);
    setAnswers([]);
    setAward(null);
    setPractice(false);
    setPhase('playing');
  }

  function choose(option) {
    if (selected !== null) return;
    const q = challenge[idx];
    setSelected(option);
    setAnswers((prev) => [...prev, { chosen: option, correct: option === q.answer }]);
  }

  function next() {
    if (idx + 1 < total) {
      setIdx((i) => i + 1);
      setSelected(null);
      return;
    }
    const correctCount = answers.filter((a) => a.correct).length;
    if (practice || doneToday) {
      setAward({ awarded: 0, already: true, points: progress?.points || 0, streak });
    } else {
      setAward(completeDaily(correctCount, total));
    }
    setPhase('done');
  }

  const stats = (
    <div className="daily-stats">
      <div className="daily-stat">
        <span className="mini-label">Points</span>
        <strong>{progress?.points || 0}</strong>
      </div>
      <div className="daily-stat">
        <span className="mini-label">Streak</span>
        <strong>
          {streak} {streak === 1 ? 'day' : 'days'}
        </strong>
      </div>
      <div className="daily-stat">
        <span className="mini-label">Today</span>
        <strong>{doneToday || (phase === 'done' && award && !award.already) ? 'Completed' : 'Not done yet'}</strong>
      </div>
    </div>
  );

  if (phase === 'playing') {
    const q = challenge[idx];
    const isAnswered = selected !== null;
    return (
      <div className="tab-body daily-tab">
        {stats}
        <div className="card quiz-card daily-card">
          <div className="quiz-top">
            <span className="change-num">{formatLongDate()}</span>
            <div className="quiz-progress" aria-hidden="true">
              {challenge.map((_, i) => (
                <span key={i} className={i < idx ? 'done' : i === idx ? 'now' : ''} />
              ))}
            </div>
            <span className="change-num">
              Question {idx + 1} of {total}
            </span>
          </div>

          <h2 className="quiz-q">{q.q}</h2>

          <ul className="option-list">
            {q.options.map((opt, i) => {
              const isCorrect = opt === q.answer;
              const isChosen = selected === opt;
              let cls = '';
              if (isAnswered && isCorrect) cls = 'correct';
              else if (isAnswered && isChosen && !isCorrect) cls = 'wrong';
              return (
                <li key={opt}>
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
            <div className={`answer-box ${selected === q.answer ? 'good' : 'bad'}`}>
              <p className="answer-verdict">
                {selected === q.answer ? 'Correct.' : `Not quite — the answer is “${q.answer}”.`}
              </p>
              <p className="change-why">{q.explain}</p>
            </div>
          ) : null}

          <div className="quiz-actions">
            <button type="button" className="btn btn-primary" onClick={next} disabled={!isAnswered}>
              {idx + 1 >= total ? 'Finish challenge' : 'Next question'} <Icon name="arrowRight" size={15} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    const hasAnswers = answers.length === total;
    const correctCount = hasAnswers ? answers.filter((a) => a.correct).length : doneToday?.correct ?? 0;
    const awarded = award?.awarded ?? 0;
    const already = practice || award?.already || Boolean(doneToday && !hasAnswers);

    return (
      <div className="tab-body daily-tab">
        {stats}
        <div className="card daily-done">
          <div className="daily-hero">
            <span className="daily-badge" aria-hidden="true">
              <Icon name="flame" size={22} />
            </span>
            <div>
              <p className="kicker">{formatLongDate()}</p>
              <h2 className="card-title-lg">
                {practice ? 'Practice round complete' : already ? "Today's challenge is done" : 'Daily challenge complete'}
              </h2>
            </div>
          </div>

          <p className="daily-score">
            <strong>{correctCount}</strong> of {total} correct
          </p>

          <div className="daily-awards">
            {awarded > 0 && !practice ? (
              <span className="award-chip">
                <Icon name="award" size={15} /> +{awarded} points
              </span>
            ) : (
              <span className="award-chip muted">
                <Icon name="award" size={15} /> {practice ? 'Practice round — no extra points' : 'Points already earned today'}
              </span>
            )}
            <span className="award-chip">
              <Icon name="flame" size={15} /> {award?.streak ?? streak}-day streak
            </span>
          </div>

          {hasAnswers ? (
            <ul className="review-list compact">
              {challenge.map((q, i) => {
                const a = answers[i];
                return (
                  <li key={i} className={a.correct ? 'ok' : 'miss'}>
                    <div className="review-head">
                      <span className="review-mark">{a.correct ? 'Correct' : 'Review'}</span>
                    </div>
                    <p className="review-q">{q.q}</p>
                    {!a.correct ? (
                      <p className="change-diff">
                        <span className="diff-new">{q.answer}</span>
                      </p>
                    ) : null}
                    <p className="change-why">{q.explain}</p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted small">Come back tomorrow for a fresh set of five questions.</p>
          )}

          <div className="quiz-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                setPractice(true);
                setIdx(0);
                setSelected(null);
                setAnswers([]);
                setPhase('playing');
              }}
            >
              <Icon name="refresh" size={15} /> Play again for practice
            </button>
            <Link to="/learn?tab=quiz" className="btn btn-ghost">
              Quiz from my mistakes
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="tab-body daily-tab">
      {stats}
      <div className="card daily-intro">
        <div className="daily-hero">
          <span className="daily-badge" aria-hidden="true">
            <Icon name="flame" size={22} />
          </span>
          <div>
            <p className="kicker">{formatLongDate()}</p>
            <h2 className="card-title-lg">Today's challenge: 5 quick questions</h2>
            <p className="muted">
              A fresh set arrives each day. Finish it to earn 10 points plus 2 for every correct answer — and keep your streak alive.
            </p>
          </div>
        </div>

        <ul className="check-list">
          <li>
            <Icon name="check" size={15} /> One question at a time, with the reason shown right after you answer.
          </li>
          <li>
            <Icon name="check" size={15} /> A wrong answer does not break your streak — finishing the set does.
          </li>
          <li>
            <Icon name="check" size={15} /> Points and streaks are saved in this browser only.
          </li>
        </ul>

        <div className="quiz-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={start}>
            <Icon name="flame" size={17} /> Start today's challenge
          </button>
        </div>
      </div>
    </div>
  );
}
