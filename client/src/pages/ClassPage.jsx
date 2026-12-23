import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { PageHead } from '../components/Ui.jsx';
import { useStore } from '../lib/store.jsx';
import { shiftKey, todayKey } from '../lib/utils.js';

const SAMPLE_STUDENTS = [
  { name: 'Sample student A', points: 240 },
  { name: 'Sample student B', points: 215 },
  { name: 'Sample student C', points: 190 },
  { name: 'Sample student D', points: 165 },
  { name: 'Sample student E', points: 140 },
  { name: 'Sample student F', points: 115 },
  { name: 'Sample student G', points: 90 },
  { name: 'Sample student H', points: 65 },
];

export default function ClassPage() {
  const { classInfo, joinClass, leaveClass, progress } = useStore();
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const today = todayKey();
  const streak =
    progress.lastDaily === today || progress.lastDaily === shiftKey(today, -1) ? progress.streak || 0 : 0;
  const points = progress.points || 0;

  const rows = useMemo(() => {
    const list = SAMPLE_STUDENTS.map((s) => ({ ...s, sample: true }));
    if (classInfo.joined) list.push({ name: `${classInfo.name} (you)`, points, isYou: true, sample: false });
    list.sort((a, b) => b.points - a.points || (a.isYou ? 1 : 0) - (b.isYou ? 1 : 0));
    return list.map((r, i) => ({ ...r, rank: i + 1 }));
  }, [classInfo.joined, classInfo.name, points]);

  function submit(e) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Enter a name or nickname for the leaderboard.');
      return;
    }
    setError('');
    joinClass(name);
  }

  const yourRank = rows.find((r) => r.isYou)?.rank;

  return (
    <div className="page-class">
      <PageHead
        kicker="Class"
        title="Class leaderboard"
        lede="A little friendly competition, completely optional. Join with a nickname to see how your daily-challenge points compare — everything stays on this device."
      />

      <div className="class-grid">
        <section className="card class-join">
          {classInfo.joined ? (
            <>
              <span className="class-avatar" aria-hidden="true">
                <Icon name="users" size={22} />
              </span>
              <h2 className="card-title-lg">You’re on the board, {classInfo.name}</h2>
              <p className="muted">
                Your place updates whenever you earn points in the daily challenge. Your rank today: <strong>#{yourRank}</strong> with{' '}
                <strong>
                  {points} {points === 1 ? 'point' : 'points'}
                </strong>
                {streak > 0 ? ` and a ${streak}-day streak` : ''}.
              </p>
              <div className="quiz-actions">
                <Link to="/learn?tab=daily" className="btn btn-primary">
                  <Icon name="flame" size={16} /> Earn points in the daily challenge
                </Link>
                <button type="button" className="btn btn-outline" onClick={leaveClass}>
                  Leave leaderboard
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="class-avatar" aria-hidden="true">
                <Icon name="users" size={22} />
              </span>
              <h2 className="card-title-lg">Join the class leaderboard</h2>
              <p className="muted">
                You have <strong>{points} {points === 1 ? 'point' : 'points'}</strong> from the daily challenge. Add a name or nickname and
                your points appear next to the sample entries on the right.
              </p>
              {error ? (
                <p className="notice-warn" role="alert">
                  {error}
                </p>
              ) : null}
              <form className="class-form" onSubmit={submit}>
                <label className="sr-only" htmlFor="class-name">
                  Name or nickname for the leaderboard
                </label>
                <input
                  id="class-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Name or nickname"
                  maxLength={28}
                />
                <button type="submit" className="btn btn-primary">
                  <Icon name="check" size={15} /> Join with my points
                </button>
              </form>
              <ul className="check-list small">
                <li>
                  <Icon name="lock" size={14} /> Joining is stored only in this browser — nothing is uploaded.
                </li>
                <li>
                  <Icon name="info" size={14} /> You can leave at any time; your points stay yours.
                </li>
              </ul>
            </>
          )}
        </section>

        <section className="card leaderboard-card">
          <div className="card-head">
            <h2 className="card-title">Class leaderboard</h2>
            <span className="badge badge-sample">
              <Icon name="info" size={12} /> Sample data
            </span>
          </div>
          <p className="muted small">
            The other entries are clearly labelled sample data for preview. No other students’ real scores are shown or collected.
          </p>

          <ol className="leaderboard">
            {rows.map((r) => (
              <li key={`${r.rank}-${r.name}`} className={`lb-row${r.isYou ? ' you' : ''}${r.rank <= 3 ? ' top' : ''}`}>
                <span className="lb-rank" aria-label={`Rank ${r.rank}`}>
                  {r.rank}
                </span>
                <span className="lb-name">
                  {r.name}
                  {r.isYou ? <span className="lb-tag you-tag">You</span> : null}
                  {r.sample ? <span className="lb-tag">Sample</span> : null}
                </span>
                <span className="lb-points">
                  {r.points} <em>pts</em>
                </span>
              </li>
            ))}
          </ol>

          <p className="field-note">
            <Icon name="info" size={12} /> Points come from completing the daily challenge in Learn (10 points, plus 2 for every correct
            answer).
          </p>
        </section>
      </div>
    </div>
  );
}
