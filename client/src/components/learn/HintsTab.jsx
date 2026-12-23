import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../Icon.jsx';
import { hintFor, splitAround } from '../../lib/content.js';
import { typeSlug } from '../../lib/textTools.js';

function HintsItem({ item, index }) {
  const [hint, setHint] = useState(false);
  const [answer, setAnswer] = useState(false);
  const sentence = item.sentence || '';
  const parts = splitAround(sentence, item.original);

  return (
    <li className="card hint-card">
      <div className="change-top">
        <span className={`badge type-${typeSlug(item.type)}`}>{item.type}</span>
        <span className="change-num">Mistake {index + 1}</span>
      </div>

      <p className="hint-sentence">
        {parts.length === 3 ? (
          <>
            {parts[0]}
            <mark className="hl-flag">{parts[1]}</mark>
            {parts[2]}
          </>
        ) : (
          <>
            {sentence ? `${sentence} ` : ''}
            <mark className="hl-flag">{item.original}</mark>
          </>
        )}
      </p>

      <div className="hint-actions">
        <button type="button" className="btn btn-outline btn-sm" onClick={() => setHint(true)} disabled={hint}>
          <Icon name="sparkle" size={14} /> {hint ? 'Hint shown' : 'Try it yourself — show a hint'}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            setAnswer((a) => !a);
            setHint(true);
          }}
        >
          {answer ? 'Hide answer' : 'Show answer'}
        </button>
      </div>

      {hint ? (
        <p className="hint-text" role="note">
          <strong>Hint:</strong> {item.hint}
        </p>
      ) : null}

      {answer ? (
        <div className="answer-box">
          <p className="change-diff">
            <span className="diff-old">{item.original}</span>
            <span className="diff-arrow" aria-hidden="true">
              →
            </span>
            <span className="diff-new">{item.fix || '(remove this word)'}</span>
          </p>
          <p className="change-why">{item.explanation}</p>
        </div>
      ) : null}
    </li>
  );
}

export default function HintsTab({ history }) {
  const items = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const record of history || []) {
      for (const e of record.errors || []) {
        const key = `${e.original}→${e.fix}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ ...e, hint: hintFor(e) });
        if (out.length >= 10) break;
      }
      if (out.length >= 10) break;
    }
    return out;
  }, [history]);

  if (!items.length) {
    return (
      <div className="card empty-card">
        <span className="empty-icon" aria-hidden="true">
          <Icon name="sparkle" size={22} />
        </span>
        <h2>No hints to practise yet</h2>
        <p className="muted">
          Hints come from mistakes found in your own writing. Check a paragraph in the Editor and every mistake becomes a hint card
          here — think first, then reveal.
        </p>
        <Link to="/" className="btn btn-primary">
          <Icon name="edit" size={16} /> Go to the Editor
        </Link>
      </div>
    );
  }

  return (
    <div className="tab-body">
      <div className="panel-intro">
        <Icon name="info" size={16} />
        <p>
          <strong>How to use it:</strong> read the sentence, try to fix the highlighted part in your head, and only then open the hint. The
          answer tells you why.
        </p>
      </div>
      <ol className="hint-list">
        {items.map((item, i) => (
          <HintsItem key={`${item.original}-${item.fix}-${i}`} item={item} index={i} />
        ))}
      </ol>
    </div>
  );
}
