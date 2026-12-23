import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import Icon from '../components/Icon.jsx';
import { PageHead } from '../components/Ui.jsx';
import { SAMPLE_CLASS } from '../lib/teacherData.js';
import { typeSlug } from '../lib/textTools.js';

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

function SampleBadge() {
  return (
    <span className="badge badge-sample">
      <Icon name="info" size={12} /> Sample data
    </span>
  );
}

export default function TeacherPage() {
  const c = SAMPLE_CLASS;
  const topType = c.types[0];
  const first = c.weeks[0];
  const last = c.weeks[c.weeks.length - 1];
  const gain = last.score - first.score;
  const focus = c.mistakes.slice(0, 3);

  return (
    <div className="page-teacher">
      <PageHead
        kicker="For teachers"
        title="Teacher dashboard"
        lede="See the mistakes a class repeats and where to focus the next lesson. This preview uses clearly labelled sample data — students’ real writing stays on their own devices."
      />

      <p className="sample-note" role="note">
        <Icon name="info" size={16} />
        <span>
          <strong>Sample data only.</strong> Every number on this page is made up for 24 fictional students so you can see how a class view
          would look. WriteCoach does not collect or upload students’ writing; each student’s history stays in their own browser.
        </span>
      </p>

      <div className="kpi-grid">
        <div className="card kpi-card">
          <span className="kpi-label">Students</span>
          <strong className="kpi-value">{c.students}</strong>
          <span className="kpi-sub">{c.name}</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Answers reviewed</span>
          <strong className="kpi-value">{c.answersReviewed}</strong>
          <span className="kpi-sub">sample · over six weeks</span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Class writing score</span>
          <strong className="kpi-value">
            {last.score}
            <span className="kpi-unit">/100</span>
          </strong>
          <span className="kpi-sub">
            sample · {gain >= 0 ? 'up' : 'down'} {Math.abs(gain)} since {first.week.toLowerCase()}
          </span>
        </div>
        <div className="card kpi-card">
          <span className="kpi-label">Most flagged type</span>
          <strong className="kpi-value">{topType.type}</strong>
          <span className="kpi-sub">sample · {topType.count} times</span>
        </div>
      </div>

      <div className="dash-grid">
        <section className="card chart-card">
          <div className="card-head">
            <h2 className="card-title">Class writing score</h2>
            <SampleBadge />
          </div>
          <p className="muted small">Average writing score out of 100, last six weeks.</p>
          <div className="chart-wrap" role="img" aria-label="Line chart of the sample class writing score rising from 56 to 68 over six weeks">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={c.weeks} margin={{ top: 10, right: 18, left: -14, bottom: 0 }}>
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
        </section>

        <section className="card type-card">
          <div className="card-head">
            <h2 className="card-title">Mistake types across the class</h2>
            <SampleBadge />
          </div>
          <div className="chart-wrap" role="img" aria-label="Bar chart of sample class mistake types; grammar is the most frequent">
            <ResponsiveContainer width="100%" height={Math.max(220, c.types.length * 40 + 30)}>
              <BarChart data={c.types} layout="vertical" margin={{ top: 4, right: 28, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E0F1" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="type" width={108} tick={{ fill: '#241F35', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: 'rgba(221,143,22,0.10)' }} contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" name="Times flagged" fill="#B23A55" radius={[0, 4, 4, 0]} barSize={15} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="teacher-grid">
        <section className="card teacher-table-card">
          <div className="card-head">
            <h2 className="card-title">Most repeated mistakes</h2>
            <SampleBadge />
          </div>
          <p className="muted small">The slips most students in the sample class made, and how often.</p>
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
                {c.mistakes.map((m) => (
                  <tr key={m.original}>
                    <td>
                      <span className="mistake-label">{m.label}</span>
                      <span className="mistake-fix">
                        <span className="diff-old">{m.original}</span>
                        <span aria-hidden="true"> → </span>
                        <span className="diff-new">{m.fix}</span>
                      </span>
                    </td>
                    <td>
                      <span className={`badge type-${typeSlug(m.type)}`}>{m.type}</span>
                    </td>
                    <td className="num">
                      {m.students} <span className="muted">/ {c.students}</span>
                    </td>
                    <td className="num">{m.times}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card focus-card">
          <div className="card-head">
            <h2 className="card-title">Where to focus next class</h2>
          </div>
          <p className="muted small">Built from the three most widely repeated mistakes in the sample class.</p>
          <ol className="focus-list">
            {focus.map((m, i) => {
              const link = FOCUS_LINKS[m.type];
              return (
                <li key={m.original} className="focus-item">
                  <span className="focus-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className="focus-body">
                    <h3>{m.label}</h3>
                    <p className="focus-meta">
                      {m.students} of {c.students} students · {m.times} times · <span className="diff-old">{m.original}</span> →{' '}
                      <span className="diff-new">{m.fix}</span>
                    </p>
                    <p className="focus-activity">{m.activity}</p>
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
          <p className="field-note">
            <Icon name="info" size={12} /> Sample activity ideas for a made-up class. Adjust them to your own students and syllabus.
          </p>
        </section>
      </div>

      <section className="card teacher-how">
        <h2 className="card-title">How a real class view would work</h2>
        <p className="muted">
          A real teacher dashboard would need two things this prototype does not have: a teacher account and students who choose to join a
          class. Students would share only a summary of their mistake types and scores — never the full text they wrote — and could leave the
          class at any time. Until then, this page stays a preview with sample data, and the opt-in class leaderboard is the only class feature
          that stores anything (a nickname and points, in this browser only).
        </p>
        <Link to="/class" className="btn btn-ghost btn-sm">
          <Icon name="users" size={14} /> Open the class leaderboard
        </Link>
      </section>
    </div>
  );
}
