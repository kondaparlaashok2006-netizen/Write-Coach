import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { PageHead, DemoBanner, ErrorBanner, Spinner, CopyButton } from '../components/Ui.jsx';
import { api, friendlyError } from '../lib/api.js';
import { useStore } from '../lib/store.jsx';

const TOOL_DEFS = [
  { id: 'email', name: 'Email & letter builder', desc: 'A clear email or formal letter from a few points.', icon: 'send' },
  { id: 'resume', name: 'Resume line improver', desc: 'Stronger resume lines using only the facts you give.', icon: 'briefcase' },
  { id: 'interview', name: 'Interview answer polisher', desc: 'Turn a rough answer into a clear, confident reply.', icon: 'mic' },
  { id: 'telugu', name: 'Telugu → English', desc: 'Write in Telugu, get natural English with notes on each choice.', icon: 'languages' },
  { id: 'exam', name: 'Exam practice', desc: 'Timed writing practice with feedback marked as an estimate.', icon: 'edit' },
  { id: 'vocab', name: 'Vocabulary booster', desc: 'Learn new words and save them to your personal dictionary.', icon: 'bookmark' },
  { id: 'paraphrase', name: 'Paraphrase with citation reminders', desc: 'Original wording, with reminders to cite your sources.', icon: 'quote' },
  { id: 'chat', name: 'Conversation practice', desc: 'Chat in English and get one gentle tip at a time.', icon: 'message' },
];
const TOOL_IDS = TOOL_DEFS.map((t) => t.id);

function useTool(tool) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function run(payload) {
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await api.tool(tool, payload);
      setResult(data);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }

  return { loading, error, result, run };
}

function Field({ label, htmlFor, hint, children }) {
  return (
    <div className="field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

function ToolForm({ title, desc, onSubmit, loading, submitLabel, children }) {
  return (
    <form
      className="card tool-form"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
    >
      <div className="tool-form-head">
        <h2 className="card-title-lg">{title}</h2>
        <p className="muted">{desc}</p>
      </div>
      <div className="tool-fields">{children}</div>
      <div className="tool-form-actions">
        <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
          {loading ? (
            <>
              <Spinner /> Working…
            </>
          ) : (
            <>
              <Icon name="sparkle" size={16} /> {submitLabel}
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function ToolOutput({ loading, error, result, loadingText = 'Working on it…', children }) {
  if (loading) {
    return (
      <div className="card loading-card" role="status" aria-live="polite">
        <Spinner />
        <div>
          <strong>{loadingText}</strong>
          <p className="muted small">The AI service is reading your input. This usually takes a few seconds.</p>
        </div>
      </div>
    );
  }
  if (error) return <ErrorBanner message={error} />;
  if (!result) return null;
  return (
    <div className="tool-output">
      {result.mock ? <DemoBanner /> : null}
      {children(result)}
    </div>
  );
}

/* ------------------------------------------------------------------ Email */

function EmailTool() {
  const { loading, error, result, run } = useTool('email');
  const [kind, setKind] = useState('email');
  const [recipient, setRecipient] = useState('');
  const [purpose, setPurpose] = useState('');
  const [points, setPoints] = useState('');
  const [tone, setTone] = useState('formal');
  const [localError, setLocalError] = useState('');

  function submit() {
    if (!purpose.trim()) {
      setLocalError('Tell WriteCoach what the email or letter is about.');
      return;
    }
    setLocalError('');
    run({ kind, recipient, purpose, points, tone });
  }

  const fullText = result ? [result.subject ? `Subject: ${result.subject}` : '', result.body].filter(Boolean).join('\n\n') : '';

  return (
    <>
      <ToolForm
        title="Email & letter builder"
        desc="Give the recipient, why you are writing and the points you want to make. You get a ready-to-send draft."
        onSubmit={submit}
        loading={loading}
        submitLabel={kind === 'letter' ? 'Draft my letter' : 'Draft my email'}
      >
        {localError ? (
          <p className="notice-warn" role="alert">
            {localError}
          </p>
        ) : null}

        <div className="field">
          <span className="field-label">What are you writing?</span>
          <div className="segmented" role="group" aria-label="Email or letter">
            <button type="button" aria-pressed={kind === 'email'} className={kind === 'email' ? 'active' : ''} onClick={() => setKind('email')}>
              Email
            </button>
            <button type="button" aria-pressed={kind === 'letter'} className={kind === 'letter' ? 'active' : ''} onClick={() => setKind('letter')}>
              Letter
            </button>
          </div>
        </div>

        <div className="field-row">
          <Field label="Recipient" htmlFor="email-recipient" hint="Leave blank for “Dear Sir/Madam”.">
            <input
              id="email-recipient"
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="e.g. The Placement Officer"
              maxLength={120}
            />
          </Field>
          <Field label="Tone" htmlFor="email-tone">
            <select id="email-tone" value={tone} onChange={(e) => setTone(e.target.value)}>
              <option value="formal">Formal</option>
              <option value="neutral">Neutral</option>
              <option value="warm">Warm</option>
            </select>
          </Field>
        </div>

        <Field label="Purpose" htmlFor="email-purpose" hint="One line: what do you want the reader to know or do?">
          <input
            id="email-purpose"
            type="text"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="e.g. request a bonafide certificate for a scholarship"
            maxLength={300}
          />
        </Field>

        <Field label="Key points (optional)" htmlFor="email-points" hint="One point per line. WriteCoach will organise them.">
          <textarea
            id="email-points"
            rows={4}
            value={points}
            onChange={(e) => setPoints(e.target.value)}
            placeholder={'e.g.\nStudying in III year, CSE\nNeed the certificate by Friday\nEnclosing a copy of my admission receipt'}
            maxLength={1500}
          />
        </Field>

        <p className="field-note">
          <Icon name="info" size={13} /> Drafts use only the details you type — names, dates and promises are never invented.
        </p>
      </ToolForm>

      <ToolOutput loading={loading} error={error} result={result} loadingText="Writing your draft…">
        {(data) => (
          <section className="card result-doc">
            <div className="card-head">
              <h2 className="card-title">{kind === 'letter' ? 'Your letter draft' : 'Your email draft'}</h2>
              <CopyButton text={fullText} label="Copy draft" />
            </div>
            {data.subject ? (
              <div className="tool-subject">
                <span className="mini-label">Subject</span>
                <p>{data.subject}</p>
              </div>
            ) : null}
            <pre className="tool-body">{data.body}</pre>
            {data.tips?.length ? (
              <ul className="tips-list">
                {data.tips.map((tip, i) => (
                  <li key={i}>
                    <Icon name="info" size={14} /> {tip}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        )}
      </ToolOutput>
    </>
  );
}

/* ----------------------------------------------------------------- Resume */

function ResumeTool() {
  const { loading, error, result, run } = useTool('resume');
  const [line, setLine] = useState('');
  const [role, setRole] = useState('');
  const [localError, setLocalError] = useState('');

  function submit() {
    if (!line.trim()) {
      setLocalError('Paste the resume line you want to improve.');
      return;
    }
    setLocalError('');
    run({ line, role });
  }

  return (
    <>
      <ToolForm
        title="Resume line improver"
        desc="Paste one bullet point from your resume. You get one to three stronger versions with the reason for each change."
        onSubmit={submit}
        loading={loading}
        submitLabel="Improve my line"
      >
        {localError ? (
          <p className="notice-warn" role="alert">
            {localError}
          </p>
        ) : null}

        <Field label="Role you are applying for (optional)" htmlFor="resume-role">
          <input
            id="resume-role"
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="e.g. Software development intern"
            maxLength={120}
          />
        </Field>

        <Field label="Your resume line" htmlFor="resume-line" hint="Keep any real numbers in it — they make the line stronger.">
          <textarea
            id="resume-line"
            rows={3}
            value={line}
            onChange={(e) => setLine(e.target.value)}
            placeholder="e.g. worked on college fest website with my team and helped to complete it on time"
            maxLength={600}
          />
        </Field>

        <p className="field-note">
          <Icon name="info" size={13} /> WriteCoach rewrites only what you give it: no invented achievements, numbers or tools.
        </p>
      </ToolForm>

      <ToolOutput loading={loading} error={error} result={result} loadingText="Polishing your line…">
        {(data) => (
          <section className="card result-doc">
            <h2 className="card-title">Improved versions</h2>
            <ul className="resume-list">
              {data.improved.map((item, i) => (
                <li key={i} className="resume-item">
                  <p className="resume-text">{item.text}</p>
                  {item.why ? <p className="change-why">{item.why}</p> : null}
                  <CopyButton text={item.text} label="Copy line" />
                </li>
              ))}
            </ul>
            {data.note ? (
              <p className="field-note">
                <Icon name="info" size={13} /> {data.note}
              </p>
            ) : null}
          </section>
        )}
      </ToolOutput>
    </>
  );
}

/* -------------------------------------------------------------- Interview */

function InterviewTool() {
  const { loading, error, result, run } = useTool('interview');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [localError, setLocalError] = useState('');

  function submit() {
    if (!question.trim() || !answer.trim()) {
      setLocalError('Add both the interview question and your rough answer.');
      return;
    }
    setLocalError('');
    run({ question, answer });
  }

  return (
    <>
      <ToolForm
        title="Interview answer polisher"
        desc="Type the question you were asked and your rough answer. You get a polished version that still sounds like you."
        onSubmit={submit}
        loading={loading}
        submitLabel="Polish my answer"
      >
        {localError ? (
          <p className="notice-warn" role="alert">
            {localError}
          </p>
        ) : null}

        <Field label="Interview question" htmlFor="interview-question">
          <input
            id="interview-question"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Tell me about a time you worked in a team."
            maxLength={300}
          />
        </Field>

        <Field label="Your rough answer" htmlFor="interview-answer" hint="Write it the way you would say it. Rough is fine.">
          <textarea
            id="interview-answer"
            rows={6}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="e.g. In my second year me and my friends did a college fest website. I was doing the frontend and we finished one day before the deadline."
            maxLength={3000}
          />
        </Field>

        <p className="field-note">
          <Icon name="info" size={13} /> Your real experience is kept; only the language and structure are improved.
        </p>
      </ToolForm>

      <ToolOutput loading={loading} error={error} result={result} loadingText="Polishing your answer…">
        {(data) => (
          <section className="card result-doc">
            <div className="card-head">
              <h2 className="card-title">Your polished answer</h2>
              <CopyButton text={data.polished} label="Copy answer" />
            </div>
            <pre className="tool-body">{data.polished}</pre>
            {data.tips?.length ? (
              <div className="tips-block">
                <h3 className="mini-title">Delivery tips</h3>
                <ul className="tips-list">
                  {data.tips.map((tip, i) => (
                    <li key={i}>
                      <Icon name="info" size={14} /> {tip}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        )}
      </ToolOutput>
    </>
  );
}

/* ----------------------------------------------------------------- Telugu */

function TeluguTool() {
  const { loading, error, result, run } = useTool('telugu');
  const [text, setText] = useState('');
  const [localError, setLocalError] = useState('');

  function submit() {
    if (!text.trim()) {
      setLocalError('Type or paste some Telugu text first.');
      return;
    }
    setLocalError('');
    run({ text });
  }

  return (
    <>
      <ToolForm
        title="Telugu → English"
        desc="Write in Telugu and get natural, correct English that keeps your meaning — not a word-for-word translation. Each key choice is explained so you learn from it."
        onSubmit={submit}
        loading={loading}
        submitLabel="Translate to English"
      >
        {localError ? (
          <p className="notice-warn" role="alert">
            {localError}
          </p>
        ) : null}

        <Field label="Your text in Telugu" htmlFor="telugu-text" hint="Names, numbers and places are kept as you wrote them.">
          <textarea
            id="telugu-text"
            lang="te"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="ఉదాహరణ: నేను రేపు కాలేజీకి వెళ్తాను మరియు ప్రాజెక్ట్ పని పూర్తి చేస్తాను."
            maxLength={3000}
          />
        </Field>
      </ToolForm>

      <ToolOutput loading={loading} error={error} result={result} loadingText="Translating…">
        {(data) => (
          <section className="card result-doc">
            <div className="card-head">
              <h2 className="card-title">In English</h2>
              <CopyButton text={data.english} label="Copy English" />
            </div>
            <pre className="tool-body">{data.english}</pre>
            {data.notes?.length ? (
              <div className="tips-block">
                <h3 className="mini-title">How it was translated</h3>
                <ul className="tips-list translation-notes">
                  {data.notes.map((note, i) => (
                    <li key={i}>
                      <Icon name="info" size={14} /> {note}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        )}
      </ToolOutput>
    </>
  );
}

/* ------------------------------------------------------------------- Exam */

const TIMER_OPTIONS = [
  { value: 0, label: 'No timer' },
  { value: 10, label: '10 minutes' },
  { value: 15, label: '15 minutes' },
  { value: 20, label: '20 minutes' },
  { value: 30, label: '30 minutes' },
  { value: 45, label: '45 minutes' },
];

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

const IDLE_TIMER = { status: 'idle', remaining: 0, endsAt: 0, limitSec: 0, usedSec: 0 };

function ExamTool() {
  const { loading, error, result, run } = useTool('exam');
  const [examType, setExamType] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [localError, setLocalError] = useState('');
  const [limitMin, setLimitMin] = useState(15);
  const [timer, setTimer] = useState(IDLE_TIMER);
  const [submitted, setSubmitted] = useState(null);

  const running = timer.status === 'running';
  const locked = timer.status === 'expired' || timer.status === 'done';

  // Count down once a second against a fixed end time, so the clock never drifts.
  useEffect(() => {
    if (timer.status !== 'running') return undefined;
    const tick = () => {
      setTimer((prev) => {
        if (prev.status !== 'running') return prev;
        const left = Math.max(0, Math.round((prev.endsAt - Date.now()) / 1000));
        if (left <= 0) return { ...prev, status: 'expired', remaining: 0, usedSec: prev.limitSec };
        return { ...prev, remaining: left };
      });
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [timer.status]);

  function startTimer() {
    if (limitMin <= 0) return;
    const sec = limitMin * 60;
    setTimer({ status: 'running', remaining: sec, endsAt: Date.now() + sec * 1000, limitSec: sec, usedSec: 0 });
    setSubmitted(null);
  }

  function resetTimer() {
    setTimer(IDLE_TIMER);
    setSubmitted(null);
  }

  function changeLimit(e) {
    const value = Number(e.target.value);
    setLimitMin(value);
    if (!running) {
      setTimer(IDLE_TIMER);
      setSubmitted(null);
    }
  }

  function submit() {
    if (!question.trim() || !answer.trim()) {
      setLocalError('Add the question and your answer to get feedback.');
      return;
    }
    setLocalError('');
    let timing = { timeLimit: 0, timeUsed: 0 };
    if (timer.status === 'running') {
      const usedSec = Math.min(timer.limitSec, Math.max(1, Math.round((Date.now() - (timer.endsAt - timer.limitSec * 1000)) / 1000)));
      setTimer((prev) => ({ ...prev, status: 'done', usedSec }));
      setSubmitted({ timeUsed: usedSec, timeLimit: timer.limitSec });
      timing = { timeLimit: Math.round(timer.limitSec / 60), timeUsed: Math.max(1, Math.round(usedSec / 60)) };
    } else if (timer.status === 'expired') {
      setTimer((prev) => ({ ...prev, status: 'done', usedSec: prev.limitSec }));
      setSubmitted({ timeUsed: timer.limitSec, timeLimit: timer.limitSec });
      timing = { timeLimit: Math.round(timer.limitSec / 60), timeUsed: Math.round(timer.limitSec / 60) };
    }
    run({ examType, question, answer, ...timing });
  }

  const timerClass = timer.status === 'idle' ? (limitMin > 0 ? 'ready' : 'off') : timer.status;
  let timerLabel = 'Untimed practice';
  let timerClock = '';
  if (timer.status === 'idle' && limitMin > 0) {
    timerLabel = 'Time limit';
    timerClock = formatClock(limitMin * 60);
  } else if (running) {
    timerLabel = 'Time remaining';
    timerClock = formatClock(timer.remaining);
  } else if (timer.status === 'expired') {
    timerLabel = 'Time’s up';
    timerClock = '00:00';
  } else if (timer.status === 'done') {
    timerLabel = 'Time used';
    timerClock = formatClock(timer.usedSec);
  }

  const progressPct = timer.limitSec > 0 ? Math.max(0, Math.min(100, (timer.remaining / timer.limitSec) * 100)) : 0;

  return (
    <>
      <ToolForm
        title="Exam practice"
        desc="Answer a past-paper or practice question under a timer. You get feedback on structure, clarity and grammar, with an estimate that is never an official score."
        onSubmit={submit}
        loading={loading}
        submitLabel="Get practice feedback"
      >
        {localError ? (
          <p className="notice-warn" role="alert">
            {localError}
          </p>
        ) : null}

        <Field label="Exam or task (optional)" htmlFor="exam-type" hint="Different exams expect different styles of answer.">
          <input
            id="exam-type"
            type="text"
            value={examType}
            onChange={(e) => setExamType(e.target.value)}
            placeholder="e.g. ICET, Bank PO, campus placement, general academic exam"
            maxLength={120}
          />
        </Field>

        <Field label="Question or prompt" htmlFor="exam-question">
          <textarea
            id="exam-question"
            rows={2}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g. Write a short note on the importance of time management for students (150 words)."
            maxLength={1200}
          />
        </Field>

        <div className="exam-timer-row">
          <div className="field exam-limit-field">
            <label htmlFor="exam-limit">Time limit</label>
            <select id="exam-limit" value={limitMin} onChange={changeLimit} disabled={running || loading}>
              {TIMER_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className={`exam-timer ${timerClass}`}>
            <Icon name="clock" size={20} />
            <div className="exam-timer-text">
              <span className="exam-timer-label">{timerLabel}</span>
              {timerClock ? (
                <strong className="exam-timer-clock" role="timer" aria-label={`${timerLabel}: ${timerClock}`}>
                  {timerClock}
                </strong>
              ) : (
                <strong className="exam-timer-clock muted-clock">Off</strong>
              )}
            </div>
            {running ? (
              <div className="exam-timer-bar" aria-hidden="true">
                <span style={{ width: `${progressPct}%` }} />
              </div>
            ) : null}
          </div>

          <div className="exam-timer-actions">
            {timer.status === 'idle' && limitMin > 0 ? (
              <button type="button" className="btn btn-outline" onClick={startTimer} disabled={loading}>
                <Icon name="clock" size={15} /> Start timer
              </button>
            ) : null}
            {timer.status !== 'idle' ? (
              <button type="button" className="btn btn-ghost btn-sm" onClick={resetTimer} disabled={loading}>
                <Icon name="refresh" size={14} /> Reset timer
              </button>
            ) : null}
          </div>
        </div>

        {timer.status === 'expired' ? (
          <p className="notice-warn exam-timeup" role="status">
            <Icon name="clock" size={14} /> Time’s up — your answer is locked. Press “Get practice feedback” to see your estimated feedback, or
            reset the timer to try again.
          </p>
        ) : null}

        <Field
          label="Your answer"
          htmlFor="exam-answer"
          hint={
            running
              ? 'The timer is running. Your answer locks when it reaches 00:00.'
              : locked
                ? 'The answer is locked because this timed attempt is finished. Reset the timer or choose “No timer” to write again.'
                : 'Start the timer when you begin writing to practise under exam conditions.'
          }
        >
          <textarea
            id="exam-answer"
            rows={7}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Write your answer here…"
            maxLength={6000}
            disabled={locked || loading}
          />
        </Field>

        <p className="field-note">
          <Icon name="info" size={13} />
          <span>
            Exam practice gives <strong>estimated</strong> feedback for learning. It is not an official score, and the timer is a study aid —
            not an exam invigilator.
          </span>
        </p>
      </ToolForm>

      <ToolOutput loading={loading} error={error} result={result} loadingText="Reading your answer…">
        {(data) => (
          <section className="card result-doc exam-result">
            <div className="exam-estimate">
              <span className="estimate-badge">{data.estimate?.band || 'Estimated feedback'}</span>
              <p className="muted small">
                <Icon name="info" size={13} /> {data.estimate?.note || 'This is only an estimate for practice — it is not an actual exam score.'}
              </p>
            </div>

            {submitted ? (
              <p className="exam-time-used">
                <Icon name="clock" size={14} /> Time used: <strong>{formatClock(submitted.timeUsed)}</strong> of{' '}
                {formatClock(submitted.timeLimit)}.
              </p>
            ) : null}

            <h2 className="card-title">Feedback</h2>
            <p className="exam-feedback">{data.feedback}</p>

            <div className="exam-columns">
              <div>
                <h3 className="mini-title">
                  <Icon name="check" size={14} /> What works
                </h3>
                <ul className="tips-list">
                  {data.strengths?.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="mini-title">
                  <Icon name="arrowRight" size={14} /> What to improve next
                </h3>
                <ul className="tips-list">
                  {data.improvements?.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}
      </ToolOutput>
    </>
  );
}

/* ------------------------------------------------------------ Vocabulary */

const VOCAB_LEVELS = [
  { value: 'simple', label: 'Simple — school level' },
  { value: 'college', label: 'College — exams and assignments' },
  { value: 'advanced', label: 'Advanced — interviews and competitive exams' },
];

function VocabTool() {
  const { dictionary, addDictionary, removeDictionary } = useStore();
  const { loading, error, result, run } = useTool('vocab');
  const [topic, setTopic] = useState('');
  const [context, setContext] = useState('');
  const [level, setLevel] = useState('college');
  const [localError, setLocalError] = useState('');
  const [notice, setNotice] = useState('');

  function submit() {
    if (!topic.trim()) {
      setLocalError('Type a word, phrase or topic you want to learn words for.');
      return;
    }
    setLocalError('');
    setNotice('');
    run({ topic, context, level });
  }

  function save(word) {
    const added = addDictionary(word);
    setNotice(
      added
        ? `Saved “${word}” to your personal dictionary. WriteCoach will not flag it in the Editor.`
        : `“${word}” is already in your personal dictionary.`
    );
  }

  const inDictionary = (word) => dictionary.some((w) => w.toLowerCase() === word.toLowerCase());

  return (
    <>
      <ToolForm
        title="Vocabulary booster"
        desc="Type a word you keep repeating or a topic you are writing about. You get five useful words to learn, each with a meaning, an example and a tip — and you can save any of them to your personal dictionary."
        onSubmit={submit}
        loading={loading}
        submitLabel="Give me five words"
      >
        {localError ? (
          <p className="notice-warn" role="alert">
            {localError}
          </p>
        ) : null}

        <div className="field-row">
          <Field label="Word, phrase or topic" htmlFor="vocab-topic" hint="For example “very good”, “environment” or “job interview”.">
            <input
              id="vocab-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. very good"
              maxLength={120}
            />
          </Field>
          <Field label="Level" htmlFor="vocab-level">
            <select id="vocab-level" value={level} onChange={(e) => setLevel(e.target.value)}>
              {VOCAB_LEVELS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Where will you use it? (optional)" htmlFor="vocab-context">
          <input
            id="vocab-context"
            type="text"
            value={context}
            onChange={(e) => setContext(e.target.value)}
            placeholder="e.g. exam answers, emails, group discussion"
            maxLength={120}
          />
        </Field>

        <p className="field-note">
          <Icon name="info" size={13} /> Words you save go to your personal dictionary, so WriteCoach leaves them alone when you check your
          writing.
        </p>
      </ToolForm>

      <ToolOutput loading={loading} error={error} result={result} loadingText="Choosing five words for you…">
        {(data) => (
          <>
            <section className="card result-doc">
              <div className="card-head">
                <h2 className="card-title">Five words to learn</h2>
                <span className="badge badge-soft">{data.words.length} words</span>
              </div>
              <ul className="vocab-list">
                {data.words.map((w, i) => {
                  const saved = inDictionary(w.word);
                  return (
                    <li key={w.word} className="vocab-item">
                      <div className="vocab-item-head">
                        <div className="vocab-title">
                          <span className="vocab-index" aria-hidden="true">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <h3 className="vocab-word">{w.word}</h3>
                        </div>
                        <button
                          type="button"
                          className={`btn btn-sm ${saved ? 'btn-accept-on' : 'btn-outline'}`}
                          onClick={() => save(w.word)}
                          disabled={saved}
                          aria-label={saved ? `${w.word} is in your personal dictionary` : `Save ${w.word} to your personal dictionary`}
                        >
                          <Icon name={saved ? 'check' : 'bookmark'} size={14} /> {saved ? 'In dictionary' : 'Save to dictionary'}
                        </button>
                      </div>
                      <p className="vocab-meaning">{w.meaning}</p>
                      {w.example ? (
                        <p className="vocab-example">
                          <span className="mini-label">Example</span> “{w.example}”
                        </p>
                      ) : null}
                      {w.tip ? (
                        <p className="vocab-tip">
                          <Icon name="sparkle" size={13} /> {w.tip}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
              {notice ? (
                <p className="field-note vocab-notice" role="status">
                  {notice}
                </p>
              ) : null}
              {data.note ? (
                <p className="field-note">
                  <Icon name="info" size={13} /> {data.note}
                </p>
              ) : null}
            </section>

            <section className="card dict-card">
              <div className="card-head">
                <h2 className="card-title">Your personal dictionary</h2>
                <span className="muted small">
                  {dictionary.length} {dictionary.length === 1 ? 'word' : 'words'}
                </span>
              </div>
              <p className="muted small">Words saved here are protected in the Editor: WriteCoach will not flag or change them.</p>
              {dictionary.length ? (
                <ul className="dict-list">
                  {dictionary.map((w) => (
                    <li key={w}>
                      <span>{w}</span>
                      <button type="button" onClick={() => removeDictionary(w)} aria-label={`Remove ${w} from personal dictionary`}>
                        <Icon name="close" size={12} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted small">Nothing saved yet — use “Save to dictionary” on a word above.</p>
              )}
            </section>
          </>
        )}
      </ToolOutput>
    </>
  );
}

/* ------------------------------------------------------------- Paraphrase */

function ParaphraseTool() {
  const { loading, error, result, run } = useTool('paraphrase');
  const [text, setText] = useState('');
  const [localError, setLocalError] = useState('');

  function submit() {
    if (!text.trim()) {
      setLocalError('Paste the passage you want to rewrite in your own words.');
      return;
    }
    setLocalError('');
    run({ text });
  }

  return (
    <>
      <ToolForm
        title="Paraphrase with citation reminders"
        desc="Rewrite a passage in your own words — and get reminded to cite the source. Paraphrasing is for understanding and original writing, never for hiding where an idea came from."
        onSubmit={submit}
        loading={loading}
        submitLabel="Paraphrase this passage"
      >
        {localError ? (
          <p className="notice-warn" role="alert">
            {localError}
          </p>
        ) : null}

        <Field label="Passage to paraphrase" htmlFor="paraphrase-text" hint="Facts, names and numbers are kept; the wording and sentence structure change.">
          <textarea
            id="paraphrase-text"
            rows={6}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste a paragraph from a textbook, article or notes…"
            maxLength={3000}
          />
        </Field>
      </ToolForm>

      <ToolOutput loading={loading} error={error} result={result} loadingText="Paraphrasing…">
        {(data) => (
          <section className="card result-doc">
            <div className="card-head">
              <h2 className="card-title">In your own words</h2>
              <CopyButton text={data.paraphrased} label="Copy passage" />
            </div>
            <pre className="tool-body">{data.paraphrased}</pre>
            {data.reminders?.length ? (
              <div className="reminder-box">
                <h3 className="mini-title">
                  <Icon name="info" size={14} /> Citation reminders
                </h3>
                <ul className="tips-list">
                  {data.reminders.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        )}
      </ToolOutput>
    </>
  );
}

/* ------------------------------------------------------------------- Chat */

function ChatTool() {
  const { chat, setChat } = useStore();
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chat, thinking]);

  async function requestReply(messages) {
    setThinking(true);
    setError('');
    try {
      const data = await api.chat(messages.map((m) => ({ role: m.role, content: m.content })));
      setChat([
        ...messages,
        { role: 'assistant', content: data.reply, tip: data.tip || '', mock: Boolean(data.mock) },
      ]);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setThinking(false);
    }
  }

  function handleSend(e) {
    e.preventDefault();
    const value = input.trim();
    if (!value || thinking) return;
    const next = [...chat, { role: 'user', content: value.slice(0, 1200) }];
    setChat(next);
    setInput('');
    requestReply(next);
  }

  function retry() {
    if (chat.length && chat[chat.length - 1].role === 'user') requestReply(chat);
  }

  function clearChat() {
    if (thinking) return;
    setChat([]);
    setError('');
  }

  const hasMock = chat.some((m) => m.mock);

  return (
    <section className="card chat-card">
      <div className="chat-head">
        <div>
          <h2 className="card-title-lg">Conversation practice chat</h2>
          <p className="muted">
            Practise everyday, campus or interview English. Reply naturally — you get one gentle tip after each message, never a lecture.
          </p>
        </div>
        {chat.length > 0 ? (
          <button type="button" className="btn btn-ghost btn-sm" onClick={clearChat} disabled={thinking}>
            <Icon name="trash" size={14} /> Clear chat
          </button>
        ) : null}
      </div>

      {hasMock ? <DemoBanner /> : null}

      <div className="chat-messages" ref={scrollRef} aria-live="polite" aria-label="Conversation">
        {chat.length === 0 ? (
          <div className="chat-bubble coach">
            <p>
              Hi! I’m your conversation coach. Tell me how your day went, or ask to practise something — an introduction, a viva
              answer, small talk before an interview. I’ll reply in English and add one gentle tip.
            </p>
          </div>
        ) : null}

        {chat.map((m, i) => (
          <div key={i} className={`chat-bubble ${m.role === 'user' ? 'user' : 'coach'}`}>
            <p>{m.content}</p>
            {m.tip ? (
              <p className="chat-tip">
                <Icon name="sparkle" size={13} /> {m.tip}
              </p>
            ) : null}
          </div>
        ))}

        {thinking ? (
          <div className="chat-bubble coach chat-thinking" role="status">
            <Spinner /> <span>WriteCoach is typing…</span>
          </div>
        ) : null}
      </div>

      <ErrorBanner message={error} onRetry={retry} retryLabel="Try again" />

      <form className="chat-form" onSubmit={handleSend}>
        <label className="sr-only" htmlFor="chat-input">
          Your message
        </label>
        <input
          id="chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Write your reply in English…"
          maxLength={1200}
          disabled={thinking}
          autoComplete="off"
        />
        <button type="submit" className="btn btn-primary" disabled={!input.trim() || thinking}>
          <Icon name="send" size={15} /> Send
        </button>
      </form>
      <p className="field-note">
        <Icon name="lock" size={12} /> This conversation is saved only in this browser. Say “clear chat” any time.
      </p>
    </section>
  );
}

/* ------------------------------------------------------------------- Page */

export default function Tools() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('tool');
  const active = TOOL_IDS.includes(requested) ? requested : 'email';

  function selectTool(id) {
    setParams(id === 'email' ? {} : { tool: id }, { replace: true });
  }

  return (
    <div className="page-tools">
      <PageHead
        kicker="Tools"
        title="Practical tools for everyday student writing"
        lede="Eight helpers built on the same careful correction engine. Each one keeps your facts and your meaning — it only changes the words."
      />

      <div className="tools-layout">
        <nav className="tool-nav" aria-label="Writing tools">
          {TOOL_DEFS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tool-tab${active === t.id ? ' active' : ''}`}
              aria-current={active === t.id ? 'true' : undefined}
              onClick={() => selectTool(t.id)}
            >
              <span className="tool-tab-icon" aria-hidden="true">
                <Icon name={t.icon} size={17} />
              </span>
              <span className="tool-tab-text">
                <strong>{t.name}</strong>
                <span>{t.desc}</span>
              </span>
            </button>
          ))}
        </nav>

        <div className="tool-stage">
          {active === 'email' ? <EmailTool /> : null}
          {active === 'resume' ? <ResumeTool /> : null}
          {active === 'interview' ? <InterviewTool /> : null}
          {active === 'telugu' ? <TeluguTool /> : null}
          {active === 'exam' ? <ExamTool /> : null}
          {active === 'vocab' ? <VocabTool /> : null}
          {active === 'paraphrase' ? <ParaphraseTool /> : null}
          {active === 'chat' ? <ChatTool /> : null}
        </div>
      </div>
    </div>
  );
}
