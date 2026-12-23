import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import Icon from '../components/Icon.jsx';
import { PageHead } from '../components/Ui.jsx';
import { useStore, MODES } from '../lib/store.jsx';
import { average, dateKey, formatDateTime, formatDayShort, lastNDays, shiftKey, todayKey, writingScore } from '../lib/utils.js';
import { truncate, typeSlug } from '../lib/textTools.js';

const AXIS_TICK = { fill: '#655F7A', fontSize: 12 };
const TOOLTIP_STYLE = {
  borderRadius: 8,
  border: '1px solid #E2DBEE',
  background: '#FFFFFF',
  fontFamily: 'inherit',
  fontSize: 12.5,
  color: '#241F35',
};

/** Where "Practise next" sends the student, depending on their most frequent mistake type. */
const PRACTISE_NEXT = {
  Grammar: {
    to: '/learn?tab=quiz',
    cta: 'Build a quiz from my mistakes',
    text: 'Short, repeated practice on your own sentences works best for grammar.',
  },
  Spelling: {
    to: '/learn?tab=daily',
    cta: 'Try the daily challenge',
    text: 'Five quick questions a day build the spelling habit.',
  },
  Punctuation: {
    to: '/learn?tab=quiz',
    cta: 'Build a quiz from my mistakes',
    text: 'Punctuation rules stick when you fix your own sentences.',
  },
  'Word choice': {
    to: '/learn?tab=pairs',
    cta: 'Train confusing word pairs',
    text: 'Practise the pairs that trip you up most.',
  },
  Clarity: {
    to: '/tools?tool=paraphrase',
    cta: 'Try paraphrasing practice',
    text: 'Rewriting the same idea in your own words sharpens clarity.',
  },
  Tone: {
    to: '/tools?tool=email',
    cta: 'Draft an email or letter',
    text: 'Matching your tone to the reader is easiest to practise with a real email.',
  },
  'Indian English': {
    to: '/learn?tab=hints',
    cta: 'Review your hint cards',
    text: 'Indian English habits fade once you have seen the standard form a few times.',
  },
};

export default function Dashboard() {
  const { history, progress, isLoggedIn, guest } = useStore();

  const stats = useMemo(() => {
    const list = history || [];
    const totalErrors = list.reduce((sum, r) => sum + (r.errors?.length || 0), 0);

    const sessions = [...list]
      .slice(0, 12)
      .reverse()
      .map((r) => ({
        name: formatDayShort(dateKey(new Date(r.createdAt))),
        Writing: writingScore(r.scores),
        Grammar: r.scores?.grammar ?? null,
        Clarity: r.scores?.clarity ?? null,
        Vocabulary: r.scores?.vocabulary ?? null,
      }));

    const typeMap = new Map();
    const mistakeMap = new Map();
    for (const r of list) {
      for (const e of r.errors || []) {
        typeMap.set(e.type, (typeMap.get(e.type) || 0) + 1);
        const key = `${e.type}|${e.original}|${e.fix || ''}`;
        const seen = mistakeMap.get(key);
        if (seen) seen.count += 1;
        else mistakeMap.set(key, { key, original: e.original, fix: e.fix, type: e.type, count: 1, lastSeen: r.createdAt });
      }
    }
    const types = [...typeMap.entries()]
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);
    const mistakes = [...mistakeMap.values()]
      .sort((a, b) => b.count - a.count || String(b.lastSeen).localeCompare(String(a.lastSeen)))
      .slice(0, 8);

    const today = todayKey();
    const weekKeys = new Set(lastNDays(7, today));
    const prevKeys = new Set(lastNDays(7, shiftKey(today, -7)));
    const thisWeek = list.filter((r) => weekKeys.has(dateKey(new Date(r.createdAt))));
    const prevWeek = list.filter((r) => prevKeys.has(dateKey(new Date(r.createdAt))));

    const avgThisGrammar = average(thisWeek.map((r) => r.scores?.grammar));
    const avgPrevGrammar = average(prevWeek.map((r) => r.scores?.grammar));
    const delta = avgThisGrammar !== null && avgPrevGrammar !== null ? avgThisGrammar - avgPrevGrammar : null;

    const avgThisOverall = average(thisWeek.map((r) => writingScore(r.scores)));
    const avgPrevOverall = average(prevWeek.map((r) => writingScore(r.scores)));
    const overallDelta = avgThisOverall !== null && avgPrevOverall !== null ? avgThisOverall - avgPrevOverall : null;

    // Which sub-scores went up compared with the 7 days before? (Needs checks in both weeks.)
    const improved = [];
    if (thisWeek.length && prevWeek.length) {
      for (const [key, label] of [
        ['grammar', 'Grammar'],
        ['clarity', 'Clarity'],
        ['vocabulary', 'Vocabulary'],
      ]) {
        const now = average(thisWeek.map((r) => r.scores?.[key]));
        const before = average(prevWeek.map((r) => r.scores?.[key]));
        if (now !== null && before !== null && now > before) improved.push({ label, delta: now - before });
      }
      improved.sort((a, b) => b.delta - a.delta);
    }

    const weekTypes = new Map();
    for (const r of thisWeek) {
      for (const e of r.errors || []) weekTypes.set(e.type, (weekTypes.get(e.type) || 0) + 1);
    }
    const weeklyTop = [...weekTypes.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count)[0] || null;

    const nextType = (weeklyTop || types[0])?.type || null;
    const practise = nextType && PRACTISE_NEXT[nextType] ? { type: nextType, ...PRACTISE_NEXT[nextType] } : null;

    return {
      list,
      totalErrors,
      sessions,
      types,
      mistakes,
      thisWeek,
      prevWeekCount: prevWeek.length,
      avgThisGrammar,
      delta,
      avgThisOverall,
      overallDelta,
      improved,
      weeklyTop,
      practise,
    };
  }, [history]);

  const streak =
    progress.lastDaily === todayKey() || progress.lastDaily === shiftKey(todayKey(), -1) ? progress.streak || 0 : 0;
  const doneToday = Boolean(progress.dailyDone?.[todayKey()]);
  const hasMock = (history || []).some((r) => r.mock);

  if (!isLoggedIn) {
    return (
      <div className="page-dashboard">
        <PageHead
          kicker="Dashboard"
          title="Your progress, one check at a time"
          lede="Saved history, progress charts and streaks are part of your WriteCoach account."
        />
        <div className="card empty-card">
          <span className="empty-icon" aria-hidden="true">
            <Icon name="lock" size={22} />
          </span>
          <h2>Log in to see your progress</h2>
          <p className="muted">
            The dashboard, saved history and streaks are saved to your account. Log in or register to keep your checks and watch your scores
            move.
            {guest ? ' You are browsing as a guest — your checks stay in this browser only.' : ''}
          </p>
          <div className="quiz-actions">
            <Link to="/login" className="btn btn-primary">
              <Icon name="arrowRight" size={15} /> Log in or register
            </Link>
            <Link to="/" className="btn btn-ghost">
              Back to the Editor
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!stats.list.length) {
    return (
      <div className="page-dashboard">
        <PageHead
          kicker="Dashboard"
          title="Your progress, one check at a time"
          lede="Scores, common mistakes and a weekly summary appear here once you check your first piece of writing."
        />
        <div className="card empty-card">
          <span className="empty-icon" aria-hidden="true">
            <Icon name="chart" size={22} />
          </span>
          <h2>Nothing to show yet</h2>
          <p className="muted">
            Head to the Editor and check a paragraph. Every check is saved to your account and becomes a point on your progress chart.
          </p>
          <div className="quiz-actions">
            <Link to="/" className="btn btn-primary">
              <Icon name="edit" size={16} /> Check my first text
            </Link>
            <Link to="/learn?tab=daily" className="btn btn-outline">
              Try the daily challenge
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const latest = stats.list[0];
  const scoreFmt = (v) => (v === undefined || v === null ? '–' : v);

  return (
    <div className="page-dashboard">
      <PageHead
        kicker="Dashboard"
        title="Your progress, one check at a time"
        lede="A simple picture of your writing: how your scores move, which mistakes keep coming back, and what to focus on this week."
      />

      {hasMock ? (
        <p className="notice-warn">
          Some checks in this history are demo-mode sample results (LLM_MOCK), so the numbers below include sample data.
        </p>
      ) : null}

      <div className="kpi-grid">
        <div className="card kpi-card">
          <span className="kpi-label">Checks done</span>
          <strong className="kpi-value">{stats.list.length}</strong>
          <span className="kpi-sub">all time, saved to your account</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Writing score</span>
          <strong className="kpi-value">
            {scoreFmt(writingScore(latest.scores))}
            <span className="kpi-unit">/100</span>
          </strong>
          <span className="kpi-sub">latest check · {formatDateTime(latest.createdAt)}</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Mistakes found</span>
          <strong className="kpi-value">{stats.totalErrors}</strong>
          <span className="kpi-sub">across all checks</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Practice points</span>
          <strong className="kpi-value">{progress.points || 0}</strong>
          <span className="kpi-sub">{streak > 0 ? `${streak}-day streak` : 'daily challenge'}</span>
        </div>
      </div>

      <div className="dash-grid">
        <section className="card chart-card">
          <div className="card-head">
            <h2 className="card-title">Score progress</h2>
            <span className="muted small">Last {stats.sessions.length} {stats.sessions.length === 1 ? 'check' : 'checks'}</span>
          </div>
          <div
            className="chart-wrap"
            role="img"
            aria-label="Line chart showing your writing score plus grammar, clarity and vocabulary scores out of 100 across your recent checks"
          >
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={stats.sessions} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E0F1" vertical={false} />
                <XAxis dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis domain={[0, 100]} tick={AXIS_TICK} axisLine={false} tickLine={false} width={44} />
                <Tooltip contentStyle={TOOLTIP_STYLE} labelStyle={{ color: '#3D2B7A', fontWeight: 600 }} />
                <Legend wrapperStyle={{ fontSize: 12.5, paddingTop: 8 }} />
                <Line
                  type="monotone"
                  dataKey="Writing"
                  stroke="#241F35"
                  strokeWidth={2.6}
                  strokeDasharray="6 4"
                  dot={{ r: 3.2 }}
                  activeDot={{ r: 5 }}
                  connectNulls
                />
                <Line type="monotone" dataKey="Grammar" stroke="#3D2B7A" strokeWidth={1.8} dot={{ r: 3 }} activeDot={{ r: 4.5 }} connectNulls />
                <Line type="monotone" dataKey="Clarity" stroke="#DD8F16" strokeWidth={2.4} dot={{ r: 3.5 }} activeDot={{ r: 5 }} connectNulls />
                <Line type="monotone" dataKey="Vocabulary" stroke="#B23A55" strokeWidth={2.4} dot={{ r: 3.5 }} activeDot={{ r: 5 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card type-card">
          <div className="card-head">
            <h2 className="card-title">Common mistake types</h2>
            <span className="muted small">All checks</span>
          </div>
          {stats.types.length ? (
            <div
              className="chart-wrap"
              role="img"
              aria-label="Bar chart showing how often each mistake type was found"
            >
              <ResponsiveContainer width="100%" height={Math.max(200, stats.types.length * 42 + 30)}>
                <BarChart data={stats.types} layout="vertical" margin={{ top: 4, right: 28, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E0F1" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="type" width={108} tick={{ fill: '#241F35', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: 'rgba(221,143,22,0.10)' }} contentStyle={TOOLTIP_STYLE} />
                  <Bar dataKey="count" name="Times found" fill="#B23A55" radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="muted">No mistakes recorded yet — your checks were clean.</p>
          )}
        </section>
      </div>

      <section className="card tracker-card">
        <div className="card-head">
          <h2 className="card-title">Mistake tracker</h2>
          <span className="muted small">Mistakes you have repeated · all checks</span>
        </div>
        {stats.mistakes.length ? (
          <ul className="tracker-list">
            {stats.mistakes.map((m) => (
              <li key={m.key} className={`tracker-row${m.count > 1 ? ' repeated' : ''}`}>
                <span className={`badge type-${typeSlug(m.type)}`}>{m.type}</span>
                <p className="tracker-diff">
                  <span className="diff-old">{m.original}</span>
                  <span className="diff-arrow" aria-hidden="true">
                    →
                  </span>
                  <span className="diff-new">{m.fix || '(remove)'}</span>
                </p>
                <span className="tracker-count">{m.count > 1 ? `${m.count} times` : 'once'}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">
            No mistakes saved yet. Once a check finds something, it is tracked here so you can see which slips keep coming back.
          </p>
        )}
        <p className="field-note">
          <Icon name="info" size={12} /> Grouped from your saved checks. Mistakes marked “2 times” or more are the ones worth
          practising first.
        </p>
      </section>

      <div className="dash-grid">
        <section className="card weekly-card">
          <div className="card-head">
            <h2 className="card-title">Weekly summary</h2>
            <span className="muted small">Last 7 days</span>
          </div>
          <ul className="summary-list">
            <li>
              <Icon name="check" size={15} />
              <span>
                {stats.thisWeek.length
                  ? `You checked ${stats.thisWeek.length} ${stats.thisWeek.length === 1 ? 'piece' : 'pieces'} of writing in the last 7 days.`
                  : 'No checks in the last 7 days yet — one short paragraph is enough to start.'}
              </span>
            </li>
            {stats.avgThisOverall !== null ? (
              <li>
                <Icon name="check" size={15} />
                <span>
                  Writing score this week: <strong>{stats.avgThisOverall}/100</strong>
                  {stats.overallDelta !== null
                    ? ` — ${stats.overallDelta > 0 ? 'up' : stats.overallDelta < 0 ? 'down' : 'the same'}${
                        stats.overallDelta !== 0
                          ? ` ${Math.abs(stats.overallDelta)} ${Math.abs(stats.overallDelta) === 1 ? 'point' : 'points'}`
                          : ''
                      } on the week before.`
                    : '.'}
                </span>
              </li>
            ) : null}
            {stats.avgThisGrammar !== null ? (
              <li>
                <Icon name="check" size={15} />
                <span>
                  Average grammar score this week: <strong>{stats.avgThisGrammar}/100</strong>
                  {stats.delta !== null
                    ? ` — ${stats.delta > 0 ? 'up' : stats.delta < 0 ? 'down' : 'the same'}${stats.delta !== 0 ? ` ${Math.abs(stats.delta)} ${Math.abs(stats.delta) === 1 ? 'point' : 'points'}` : ''} on the week before.`
                    : '.'}
                </span>
              </li>
            ) : null}
            <li>
              <Icon name="check" size={15} />
              <span>
                {stats.improved.length
                  ? `What improved: ${stats.improved
                      .map((m) => `${m.label} (+${m.delta})`)
                      .join(', ')} compared with the week before.`
                  : stats.thisWeek.length && stats.prevWeekCount
                    ? 'What improved: no score went up on last week yet — the practice idea below is a good place to start.'
                    : 'Check a few texts this week and next week to see what improved.'}
              </span>
            </li>
            <li>
              <Icon name="check" size={15} />
              <span>
                {stats.weeklyTop
                  ? `Most frequent mistake this week: ${stats.weeklyTop.type} (${stats.weeklyTop.count} ${stats.weeklyTop.count === 1 ? 'time' : 'times'}).`
                  : stats.thisWeek.length
                    ? 'No mistakes were flagged this week — keep it up.'
                    : 'Common mistakes for the week will appear after your next check.'}
              </span>
            </li>
            <li>
              <Icon name="check" size={15} />
              <span>
                {progress.points || 0} practice points{streak > 0 ? ` · ${streak}-day streak` : ''} · daily challenge{' '}
                {doneToday ? 'done today' : 'not done yet today'}.
              </span>
            </li>
          </ul>
          {stats.practise ? (
            <div className="practise-next">
              <div>
                <span className="mini-label">Practise next</span>
                <p>
                  <strong>{stats.practise.type}</strong> is the mistake to work on first. {stats.practise.text}
                </p>
              </div>
              <Link to={stats.practise.to} className="btn btn-primary btn-sm">
                <Icon name="arrowRight" size={14} /> {stats.practise.cta}
              </Link>
            </div>
          ) : null}
        </section>

        <section className="card recent-card">
          <div className="card-head">
            <h2 className="card-title">Recent checks</h2>
            <Link to="/" className="btn btn-ghost btn-sm">
              <Icon name="plus" size={14} /> New check
            </Link>
          </div>
          <ul className="recent-list">
            {stats.list.slice(0, 5).map((r) => (
              <li key={r.id} className="recent-item">
                <div className="recent-top">
                  <span className="recent-date">{formatDateTime(r.createdAt)}</span>
                  <span className="badge badge-soft">{MODES[r.mode] || 'Formal'}</span>
                </div>
                <p className="recent-text">{truncate(r.text, 100)}</p>
                <div className="recent-scores">
                  <span>
                    Grammar <strong>{scoreFmt(r.scores?.grammar)}</strong>
                  </span>
                  <span>
                    Clarity <strong>{scoreFmt(r.scores?.clarity)}</strong>
                  </span>
                  <span>
                    Vocabulary <strong>{scoreFmt(r.scores?.vocabulary)}</strong>
                  </span>
                  <span className="recent-err">
                    {(r.errors?.length || 0)} {(r.errors?.length || 0) === 1 ? 'change' : 'changes'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <p className="field-note dashboard-foot">
        <Icon name="lock" size={12} /> Your checks and progress are saved to your account (and a browser copy keeps the page fast). Delete them any time with “Delete my data” in the sidebar.
      </p>
    </div>
  );
}
