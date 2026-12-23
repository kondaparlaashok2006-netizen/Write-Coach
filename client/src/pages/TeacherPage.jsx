import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Icon from '../components/Icon.jsx';
import { PageHead } from '../components/Ui.jsx';
import { api, friendlyError } from '../lib/api.js';
import { useStore } from '../lib/store.jsx';
import { typeSlug } from '../lib/textTools.js';
import { formatDateTime } from '../lib/utils.js';

const AXIS_TICK = { fill: '#655F7A', fontSize: 12 };
const TOOLTIP_STYLE = {
  borderRadius: 8,
  border: '1px solid #E2DBEE',
  background: '#FFFFFF',
  fontFamily: 'inherit',
  fontSize: 12.5,
  color: '#241F35',
};

/** Where a teacher can send students for each kind of mistake. */
const FOCUS_LINKS = {
  Grammar: { to: '/learn?tab=quiz', label: 'Quiz from mistakes' },
  'Word choice': { to: '/learn?tab=pairs', label: 'Word pairs trainer' },
  'Indian English': { to: '/learn?tab=hints', label: 'Try-it-yourself hints' },
  Punctuation: { to: '/learn?tab=daily', label: 'Daily challenge' },
  Spelling: { to: '/learn?tab=daily', label: 'Daily challenge' },
  Clarity: { to: '/tools?tool=paraphrase', label: 'Paraphrasing practice' },
  Tone: { to: '/tools?tool=email', label: 'Email builder' },
};

/** A follow-up activity for each mistake type, written for a real class. */
const ACTIVITY = {
  Grammar: 'Five-minute warm-up: put the most repeated sentence on the board, fix it together, then let students try three more from this list.',
  Spelling: 'Quick spelling relay with the most-missed words, followed by a short dictation.',
  Punctuation: 'Show the same sentence with and without punctuation and ask the class which one is easier to read and why.',
  'Word choice': 'Word-choice swap: students replace the flagged words with precise alternatives, then try the word pairs trainer.',
  Clarity: 'Ask students to rewrite the longest sentence here as two shorter sentences, then compare versions.',
  Tone: 'Read the sentence aloud in two tones and discuss which one fits an exam, an email or an interview.',
  'Indian English': 'Standard-English corner: match each habit here with its standard form and ask students for one fresh example.',
};

export default function TeacherPage() {
  const { user, isLoggedIn, guest } = useStore();
  const isTeacher = user?.role === 'teacher';
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [className, setClassName] = useState('');
  const [busy, setBusy] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  const load = useCallback(async () => {
    if (!isTeacher) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.teacherOverview();
      setData(res);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [isTeacher]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!className.trim()) {
      setError('Give the class a name first.');
      return;
    }
    setBusy('create');
    setError('');
    try {
      await api.createClass(className.trim());
      setClassName('');
      await load();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy('');
    }
  }

  async function copyCode(code) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(''), 1600);
    } catch {
      /* the code is visible on screen anyway */
    }
  }

  const head = (
    <PageHead
      kicker="For teachers"
      title="Teacher dashboard"
      lede="Real class progress from students who joined your class and chose to share."
    />
  );

  if (!isLoggedIn) {
    return (
      <div className="page-teacher">
        {head}
        <div className="card empty-card">
          <span className="empty-icon" aria-hidden="true">
            <Icon name="school" size={22} />
          </span>
          <h2>Teacher accounts only</h2>
          <p className="muted">
            Log in with a teacher account to see your classes and student progress. The demo teacher account on the login page works for a quick
            look.
          </p>
          <Link to="/login" className="btn btn-primary">
            <Icon name="arrowRight" size={15} /> Go to login
          </Link>
        </div>
      </div>
    );
  }

  if (!isTeacher) {
    return (
      <div className="page-teacher">
        {head}
        <div className="card empty-card">
          <span className="empty-icon" aria-hidden="true">
            <Icon name="lock" size={22} />
          </span>
          <h2>This page is for teacher accounts</h2>
          <p className="muted">
            You are logged in as a student. The teacher dashboard is protected by the server, so it only opens for teacher accounts — for example{' '}
            <code className="code-chip">teacher@writecoach.demo</code>.
          </p>
          <Link to="/class" className="btn btn-primary">
            <Icon name="users" size={15} /> Go to your class
          </Link>
        </div>
      </div>
    );
  }

  const classes = data?.classes || [];
  const empty = !data || data.empty;
  const weeks = data?.weeks || [];
  const types = data?.types || [];
  const focus = data?.focus || [];
  const mistakes = data?.mistakes || [];
  const recent = data?.recent || [];
  const topType = data?.topType;

  return (
    <div className="page-teacher">
      {head}

      {error ? (
        <p className="notice-warn" role="alert">
          {error}{' '}
          <button type="button" className="btn btn-ghost btn-sm" onClick={load}>
            Try again
          </button>
        </p>
      ) : null}

      {data ? (
        <section className="card teacher-flow" aria-label="How your class numbers connect">
          <div className="teacher-flow-node">
            <span className="teacher-flow-label">Classes</span>
            <strong className="teacher-flow-value">{classes.length}</strong>
          </div>
          <span className="teacher-flow-arrow" aria-hidden="true">
            →
          </span>
          <div className="teacher-flow-node">
            <span className="teacher-flow-label">Students joined</span>
            <strong className="teacher-flow-value">{data.joined}</strong>
          </div>
          <span className="teacher-flow-arrow" aria-hidden="true">
            →
          </span>
          <div className={`teacher-flow-node${data.shared > 0 ? ' is-shared' : ''}`}>
            <span className="teacher-flow-label">Sharing scores</span>
            <strong className="teacher-flow-value">{data.shared}</strong>
          </div>
          <span className="teacher-flow-arrow" aria-hidden="true">
            →
          </span>
          <div className="teacher-flow-node">
            <span className="teacher-flow-label">Checks reviewed</span>
            <strong className="teacher-flow-value">{data.checks}</strong>
          </div>
        </section>
      ) : null}

      <section className="card teacher-classes-card">
        <div className="card-head">
          <h2 className="card-title">Your classes</h2>
          <button type="button" className="btn btn-ghost btn-sm" onClick={load} disabled={loading}>
            <Icon name="refresh" size={14} /> {loading ? 'Refreshing…' : 'Refresh'}
          </button>
        </div>
        <p className="muted small">Students join with the class code from their Class page. Share the code with your class.</p>

        {classes.length ? (
          <ul className="teacher-class-list">
            {classes.map((c) => (
              <li key={c.id} className="teacher-class-item">
                <div className="teacher-class-info">
                  <strong>{c.name}</strong>
                  <span className="teacher-class-stats">
                    <span className="teacher-class-stat">
                      <Icon name="users" size={13} /> {c.students} {c.students === 1 ? 'student' : 'students'} joined
                    </span>
                    <span className="teacher-class-arrow" aria-hidden="true">
                      →
                    </span>
                    <span className={`teacher-class-stat${c.shared > 0 ? ' is-shared' : ''}`}>
                      <Icon name="chart" size={13} /> {c.shared} sharing scores
                    </span>
                  </span>
                </div>
                <div className="teacher-class-code">
                  <code className="code-chip code-chip-lg">{c.code}</code>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => copyCode(c.code)}>
                    <Icon name={copiedCode === c.code ? 'check' : 'copy'} size={14} /> {copiedCode === c.code ? 'Copied' : 'Copy code'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No classes yet. Create one below to get a code you can give to your students.</p>
        )}

        <form className="class-form teacher-create-form" onSubmit={handleCreate}>
          <label className="sr-only" htmlFor="new-class-name">
            New class name
          </label>
          <input
            id="new-class-name"
            type="text"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="New class name (e.g. I B.Tech — English Lab)"
            maxLength={60}
          />
          <button type="submit" className="btn btn-primary" disabled={busy === 'create'}>
            {busy === 'create' ? <span className="spinner" aria-hidden="true" /> : <Icon name="plus" size={15} />} Create class
          </button>
        </form>
      </section>

      {!data && loading ? (
        <div className="card empty-card">
          <p className="muted">Loading class activity…</p>
        </div>
      ) : null}

      {data && empty ? (
        <div className="card empty-card teacher-empty">
          <span className="empty-icon" aria-hidden="true">
            <Icon name="chart" size={22} />
          </span>
          <h2>No student activity yet</h2>
          <p className="muted">
            {data.joined > 0
              ? `${data.joined} student${data.joined === 1 ? ' has' : 's have'} joined your class, but nobody has chosen to share their scores yet.`
              : 'Once students join your class with the code and turn on sharing, their checks will appear here.'}{' '}
            Students join from the <strong>Class</strong> page and switch on <strong>Share my scores</strong> there.
          </p>
          {classes.length ? (
            <p className="teacher-empty-code">
              Class code{classes.length > 1 ? 's' : ''}:{' '}
              {classes.map((c) => (
                <code key={c.id} className="code-chip code-chip-lg">
                  {c.code}
                </code>
              ))}
            </p>
          ) : null}
          <Link to="/class" className="btn btn-ghost btn-sm">
            <Icon name="users" size={14} /> See the student Class page
          </Link>
        </div>
      ) : null}

      {data && !empty ? (
        <>
          <div className="kpi-grid">
            <div className="card kpi-card">
              <span className="kpi-label">Students sharing</span>
              <strong className="kpi-value">{data.students}</strong>
              <span className="kpi-sub">{data.joined} joined your classes</span>
            </div>
            <div className="card kpi-card">
              <span className="kpi-label">Checks reviewed</span>
              <strong className="kpi-value">{data.checks}</strong>
              <span className="kpi-sub">from shared student accounts</span>
            </div>
            <div className="card kpi-card">
              <span className="kpi-label">Class writing score</span>
              <strong className="kpi-value">
                {data.avgScore}
                <span className="kpi-unit">/100</span>
              </strong>
              <span className="kpi-sub">average across shared checks</span>
            </div>
            <div className="card kpi-card">
              <span className="kpi-label">Most flagged type</span>
              <strong className="kpi-value">{topType ? topType.type : '—'}</strong>
              <span className="kpi-sub">{topType ? `${topType.count} ${topType.count === 1 ? 'time' : 'times'}` : 'no mistakes flagged yet'}</span>
            </div>
          </div>

          <div className="dash-grid">
            <section className="card chart-card">
              <div className="card-head">
                <h2 className="card-title">Class writing score</h2>
              </div>
              <p className="muted small">Average writing score out of 100 per week, last six weeks (weeks with checks only).</p>
              {weeks.length ? (
                <div className="chart-wrap" role="img" aria-label="Line chart of the class writing score by week, built from real shared checks">
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={weeks} margin={{ top: 10, right: 18, left: -14, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E0F1" vertical={false} />
                      <XAxis dataKey="week" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                      <YAxis domain={[40, 100]} tick={AXIS_TICK} axisLine={false} tickLine={false} width={44} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ color: '#3D2B7A', fontWeight: 600 }} />
                      <Line
                        type="monotone"
                        dataKey="score"
                        name="Class average"
                        stroke="#3D2B7A"
                        strokeWidth={2.6}
                        dot={{ r: 4, fill: '#DD8F16', stroke: '#3D2B7A', strokeWidth: 1.5 }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="muted">No weekly scores yet.</p>
              )}
            </section>

            <section className="card type-card">
              <div className="card-head">
                <h2 className="card-title">Mistake types across the class</h2>
              </div>
              {types.length ? (
                <div className="chart-wrap" role="img" aria-label="Bar chart of mistake types flagged in shared student checks">
                  <ResponsiveContainer width="100%" height={Math.max(220, types.length * 40 + 30)}>
                    <BarChart data={types} layout="vertical" margin={{ top: 4, right: 28, left: 4, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E0F1" horizontal={false} />
                      <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                      <YAxis
                        type="category"
                        dataKey="type"
                        width={108}
                        tick={{ fill: '#241F35', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip cursor={{ fill: 'rgba(221,143,22,0.10)' }} contentStyle={TOOLTIP_STYLE} />
                      <Bar dataKey="count" name="Times flagged" fill="#B23A55" radius={[0, 4, 4, 0]} barSize={15} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="muted">No mistakes flagged in the shared checks yet — a good sign.</p>
              )}
            </section>
          </div>

          <div className="teacher-grid">
            <section className="card teacher-table-card">
              <div className="card-head">
                <h2 className="card-title">Most repeated mistakes</h2>
              </div>
              <p className="muted small">The slips shared students made most often, and how many students made each one.</p>
              {mistakes.length ? (
                <div className="table-wrap">
                  <table className="mistake-table">
                    <thead>
                      <tr>
                        <th scope="col">Mistake</th>
                        <th scope="col">Type</th>
                        <th scope="col" className="num">
                          Students
                        </th>
                        <th scope="col" className="num">
                          Times
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {mistakes.map((mk) => (
                        <tr key={`${mk.type}-${mk.original}-${mk.fix}`}>
                          <td>
                            <span className="mistake-fix">
                              <span className="diff-old">{mk.original}</span>
                              {mk.fix ? (
                                <>
                                  <span aria-hidden="true"> → </span>
                                  <span className="diff-new">{mk.fix}</span>
                                </>
                              ) : null}
                            </span>
                          </td>
                          <td>
                            <span className={`badge type-${typeSlug(mk.type)}`}>{mk.type}</span>
                          </td>
                          <td className="num">
                            {mk.students} <span className="muted">/ {data.students}</span>
                          </td>
                          <td className="num">{mk.times}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="muted">No repeated mistakes yet.</p>
              )}
            </section>

            <section className="card focus-card">
              <div className="card-head">
                <h2 className="card-title">Where to focus next class</h2>
              </div>
              <p className="muted small">Built from the three most widely repeated mistakes among students who share.</p>
              {focus.length ? (
                <ol className="focus-list">
                  {focus.map((mk, i) => {
                    const link = FOCUS_LINKS[mk.type];
                    return (
                      <li key={`${mk.type}-${mk.original}-${mk.fix}`} className="focus-item">
                        <span className="focus-num" aria-hidden="true">
                          {i + 1}
                        </span>
                        <div className="focus-body">
                          <h3>
                            <span className="diff-old">{mk.original}</span>
                            {mk.fix ? (
                              <>
                                {' '}
                                → <span className="diff-new">{mk.fix}</span>
                              </>
                            ) : null}
                          </h3>
                          <p className="focus-meta">
                            {mk.type} · {mk.students} of {data.students} students · {mk.times} times
                          </p>
                          <p className="focus-activity">{ACTIVITY[mk.type] || 'Review this mistake together and practise it with a short exercise.'}</p>
                          {link ? (
                            <Link to={link.to} className="btn btn-outline btn-sm">
                              <Icon name="arrowRight" size={14} /> {link.label}
                            </Link>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="muted">No mistakes to focus on yet.</p>
              )}
            </section>
          </div>

          {recent.length ? (
            <section className="card teacher-recent-card">
              <div className="card-head">
                <h2 className="card-title">Recent shared checks</h2>
              </div>
              <ul className="teacher-recent-list">
                {recent.map((r, i) => (
                  <li key={`${r.at}-${r.name}-${i}`}>
                    <span className="teacher-recent-name">{r.name}</span>
                    <span className="muted small">{formatDateTime(r.at)}</span>
                    <span className="teacher-recent-score">{r.score}/100</span>
                  </li>
                ))}
              </ul>
              <p className="field-note">
                <Icon name="lock" size={12} /> Only nicknames, timestamps and scores are shown — never the text students wrote.
              </p>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
