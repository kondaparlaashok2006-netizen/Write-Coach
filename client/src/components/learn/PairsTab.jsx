import { useState } from 'react';
import Icon from '../Icon.jsx';
import { PAIR_QUESTIONS, WORD_PAIRS } from '../../lib/content.js';

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function newDeck() {
  return shuffle(PAIR_QUESTIONS).slice(0, 8);
}

export default function PairsTab() {
  const [deck, setDeck] = useState(newDeck);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const q = deck[idx];

  function choose(opt) {
    if (selected !== null) return;
    setSelected(opt);
    if (opt === q.answer) setScore((s) => s + 1);
  }

  function next() {
    if (idx + 1 >= deck.length) {
      setDone(true);
      return;
    }
    setIdx((i) => i + 1);
    setSelected(null);
  }

  function restart() {
    setDeck(newDeck());
    setIdx(0);
    setSelected(null);
    setScore(0);
    setDone(false);
  }

  return (
    <div className="tab-body">
      {!done ? (
        <div className="card quiz-card pair-card">
          <div className="quiz-top">
            <span className="change-num">Word-pair trainer</span>
            <div className="quiz-progress" aria-hidden="true">
              {deck.map((_, i) => (
                <span key={i} className={i < idx ? 'done' : i === idx ? 'now' : ''} />
              ))}
            </div>
            <span className="change-num">
              Question {idx + 1} of {deck.length}
            </span>
          </div>

          <h2 className="quiz-q">Choose the correct word</h2>
          <p className="hint-sentence pair-sentence">{q.prompt}</p>

          <ul className="option-list two-col">
            {q.options.map((opt, i) => {
              const isCorrect = opt === q.answer;
              const isChosen = selected === opt;
              let cls = '';
              if (selected !== null && isCorrect) cls = 'correct';
              else if (selected !== null && isChosen && !isCorrect) cls = 'wrong';
              return (
                <li key={opt}>
                  <button
                    type="button"
                    className={`option-btn ${cls}`.trim()}
                    onClick={() => choose(opt)}
                    disabled={selected !== null}
                    aria-pressed={isChosen}
                  >
                    <span className="option-letter">{String.fromCharCode(65 + i)}</span>
                    <span className="option-text">{opt}</span>
                    {selected !== null && isCorrect ? <Icon name="check" size={16} /> : null}
                    {selected !== null && isChosen && !isCorrect ? <Icon name="close" size={16} /> : null}
                  </button>
                </li>
              );
            })}
          </ul>

          {selected !== null ? (
            <div className={`answer-box ${selected === q.answer ? 'good' : 'bad'}`}>
              <p className="answer-verdict">
                {selected === q.answer ? `Correct — “${q.answer}”.` : `Not quite — it should be “${q.answer}”.`}
              </p>
              <p className="change-why">{q.explain}</p>
            </div>
          ) : null}

          <div className="quiz-actions">
            <button type="button" className="btn btn-primary" onClick={next} disabled={selected === null}>
              {idx + 1 >= deck.length ? 'See my score' : 'Next'} <Icon name="arrowRight" size={15} />
            </button>
          </div>
        </div>
      ) : (
        <div className="card pair-done">
          <p className="kicker">Word-pair trainer</p>
          <h2 className="card-title-lg">
            You got {score} of {deck.length} right
          </h2>
          <p className="muted">Keep the quick rules below handy — they cover the pairs people mix up most.</p>
          <div className="quiz-actions">
            <button type="button" className="btn btn-primary" onClick={restart}>
              <Icon name="refresh" size={15} /> Shuffle eight new questions
            </button>
          </div>
        </div>
      )}

      <section className="pairs-reference">
        <h2 className="section-title">Quick reference: pairs people mix up</h2>
        <ul className="pair-grid">
          {WORD_PAIRS.map((p) => (
            <li key={`${p.a}-${p.b}`} className="card pair-ref">
              <h3 className="pair-title">
                <span>{p.a}</span> <em>vs</em> <span>{p.b}</span>
              </h3>
              <p className="pair-rule">{p.rule}</p>
              <p className="pair-example">
                <strong>{p.a}:</strong> {p.exampleA}
              </p>
              <p className="pair-example">
                <strong>{p.b}:</strong> {p.exampleB}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
