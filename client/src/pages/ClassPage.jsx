import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { PageHead } from '../components/Ui.jsx';
import { api, friendlyError } from '../lib/api.js';
import { useStore } from '../lib/store.jsx';

export default function ClassPage() {
  const { user, isLoggedIn, guest, progress } = useStore();
  const isTeacher = user?.role === 'teacher';
  const [state, setState] = useState({ loading: true, membership: null, leaderboard: [] });
  const [code, setCode] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    if (!isLoggedIn || isTeacher) {
      setState({ loading: false, membership: null, leaderboard: [] });
      return;
    }
    try {
      const data = await api.myClass();
      setState({ loading: false, membership: data?.membership || null, leaderboard: data?.leaderboard || [] });
      if (data?.membership?.nickname) setNickname(data.membership.nickname);
    } catch (err) {
      setState({ loading: false, membership: null, leaderboard: [] });
      setError(friendlyError(err));
    }
  }, [isLoggedIn, isTeacher]);

  useEffect(() => {
    load();
  }, [load]);

  // Points change after the daily challenge; refresh the board when that happens.
  useEffect(() => {
    if (state.membership && isLoggedIn && !isTeacher) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress.points]);

  async function handleJoin(e) {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (clean.length < 3) {
      setError('Enter the class code your teacher gave you.');
      return;
    }
    setBusy('join');
    setError('');
    setNotice('');
    try {
      const data = await api.joinClass(clean);
      setState({ loading: false, membership: data.membership, leaderboard: data.leaderboard || [] });
      setNickname(data.membership.nickname || user?.name || '');
      setNotice(data.alreadyJoined ? 'You are already in this class.' : `You joined ${data.membership.className}.`);
      setCode('');
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy('');
    }
  }

  async function handleShare(share) {
    setBusy(share ? 'share' : 'unshare');
    setError('');
    setNotice('');
    try {
      const data = await api.optInClass(share, share ? nickname.trim() || user?.name || 'Student' : undefined);
      setState({ loading: false, membership: data.membership, leaderboard: data.leaderboard || [] });
      setNotice(
        share
          ? 'You are now sharing a summary with your class and teacher.'
          : 'You stopped sharing. Your scores are hidden from the class and teacher again.'
      );
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy('');
    }
  }

  async function handleLeave() {
    setBusy('leave');
    setError('');
    setNotice('');
    try {
      await api.leaveClass();
      setState({ loading: false, membership: null, leaderboard: [] });
      setNickname('');
      setNotice('You left the class.');
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy('');
    }
  }

  const head = (
    <PageHead
      kicker="Class"
      title="Your class"
      lede="Join your teacher’s class with the class code. Your results stay private until you choose to share them with the leaderboard."
    />
  );

  if (!isLoggedIn) {
    return (
      <div className="page-class">
        {head}
        <div className="card empty-card">
          <span className="empty-icon" aria-hidden="true">
            <Icon name="users" size={22} />
          </span>
          <h2>Log in to join a class</h2>
          <p className="muted">
            Class codes, sharing and the leaderboard need a student account so your points and progress can be saved to it.
            {guest ? ' You are browsing as a guest — your work is still saved in this browser.' : ''}
          </p>
          <div className="quiz-actions">
            <Link to="/login" className="btn btn-primary">
              <Icon name="arrowRight" size={15} /> Log in or register
            </Link>
            <Link to="/" className="btn btn-ghost">
              Keep writing as a guest
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (isTeacher) {
    return (
      <div className="page-class">
        {head}
        <div className="card empty-card">
          <span className="empty-icon" aria-hidden="true">
            <Icon name="school" size={22} />
          </span>
          <h2>Teacher accounts manage classes</h2>
          <p className="muted">
            You are logged in as a teacher. Create classes, share the class code with your students and see real class progress in the Teacher
            dashboard.
          </p>
          <Link to="/teacher" className="btn btn-primary">
            <Icon name="arrowRight" size={15} /> Open the Teacher dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (state.loading && !state.membership) {
    return (
      <div className="page-class">
        {head}
        <div className="card empty-card">
          <p className="muted">Loading your class…</p>
        </div>
      </div>
    );
  }

  const m = state.membership;
  const rows = state.leaderboard || [];

  return (
    <div className="page-class">
      {head}

      {error ? (
        <p className="notice-warn" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="notice-ok" role="status">
          {notice}
        </p>
      ) : null}

      <div className="class-grid">
        <section className="card class-join">
          {m ? (
            <>
              <span className="class-avatar" aria-hidden="true">
                <Icon name="users" size={22} />
              </span>
              <h2 className="card-title-lg">{m.className}</h2>
              <p className="muted">
                Class code <code className="code-chip">{m.classCode}</code> · signed in as <strong>{user?.name}</strong>
              </p>

              {m.optedIn ? (
                <>
                  <p className="class-status shared">
                    <Icon name="check" size={14} /> You are sharing your scores — nickname on the board: <strong>{m.nickname}</strong>
                  </p>
                  <p className="muted">
                    Your teacher and class can see your nickname, points, streaks, scores and the types of mistakes you make. Your full text is
                    never shared.
                  </p>
                  <div className="quiz-actions">
                    <Link to="/learn?tab=daily" className="btn btn-primary">
                      <Icon name="flame" size={16} /> Earn points in the daily challenge
                    </Link>
                    <button type="button" className="btn btn-outline" onClick={() => handleShare(false)} disabled={Boolean(busy)}>
                      {busy === 'unshare' ? <span className="spinner" aria-hidden="true" /> : <Icon name="lock" size={15} />} Stop sharing
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="class-status private">
                    <Icon name="lock" size={14} /> Your results are private. Nothing is shown to your teacher or class yet.
                  </p>
                  <p className="muted">
                    Choose a nickname and turn on sharing if you want your points on the class leaderboard and your mistake summary to appear in your
                    teacher’s dashboard. You can stop sharing at any time.
                  </p>
                  <div className="class-form">
                    <label className="sr-only" htmlFor="class-nickname">
                      Nickname for the leaderboard
                    </label>
                    <input
                      id="class-nickname"
                      type="text"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="Nickname for the leaderboard"
                      maxLength={28}
                    />
                    <button type="button" className="btn btn-primary" onClick={() => handleShare(true)} disabled={Boolean(busy)}>
                      {busy === 'share' ? <span className="spinner" aria-hidden="true" /> : <Icon name="check" size={15} />} Share my scores
                    </button>
                  </div>
                </>
              )}

              <div className="class-leave-row">
                <button type="button" className="btn btn-ghost btn-sm" onClick={handleLeave} disabled={Boolean(busy)}>
                  {busy === 'leave' ? <span className="spinner" aria-hidden="true" /> : <Icon name="trash" size={14} />} Leave class
                </button>
              </div>

              <ul className="check-list small">
                <li>
                  <Icon name="lock" size={14} /> Shared with your teacher: nickname, scores, streaks and mistake types from your saved checks.
                </li>
                <li>
                  <Icon name="info" size={14} /> Never shared: the full text you wrote. Your saved text stays on your account only.
                </li>
              </ul>
            </>
          ) : (
            <>
              <span className="class-avatar" aria-hidden="true">
                <Icon name="users" size={22} />
              </span>
              <h2 className="card-title-lg">Join your class</h2>
              <p className="muted">Enter the class code your teacher gave you. You will stay private until you choose to share.</p>
              <form className="class-form" onSubmit={handleJoin}>
                <label className="sr-only" htmlFor="class-code">
                  Class code
                </label>
                <input
                  id="class-code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Class code (e.g. DEMO24)"
                  maxLength={12}
                  autoCapitalize="characters"
                  autoComplete="off"
                />
                <button type="submit" className="btn btn-primary" disabled={busy === 'join'}>
                  {busy === 'join' ? <span className="spinner" aria-hidden="true" /> : <Icon name="arrowRight" size={15} />} Join class
                </button>
              </form>
              <ul className="check-list small">
                <li>
                  <Icon name="lock" size={14} /> Joining does not share anything — you choose that in the next step.
                </li>
                <li>
                  <Icon name="info" size={14} /> You can leave the class at any time.
                </li>
              </ul>
            </>
          )}
        </section>

        <section className="card leaderboard-card">
          <div className="card-head">
            <h2 className="card-title">Class leaderboard</h2>
            <span className="badge badge-soft">
              <Icon name="users" size={12} /> {rows.length} sharing
            </span>
          </div>
          <p className="muted small">
            Real points from students in this class who chose to share. Nobody is shown here unless they opted in.
          </p>

          {rows.length ? (
            <ol className="leaderboard">
              {rows.map((r) => (
                <li key={`${r.rank}-${r.name}`} className={`lb-row${r.you ? ' you' : ''}${r.rank <= 3 ? ' top' : ''}`}>
                  <span className="lb-rank" aria-label={`Rank ${r.rank}`}>
                    {r.rank}
                  </span>
                  <span className="lb-name">
                    {r.name}
                    {r.you ? <span className="lb-tag you-tag">You</span> : null}
                  </span>
                  <span className="lb-points">
                    {r.points} <em>pts</em>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <div className="empty-inline">
              <Icon name="chart" size={18} />
              <p className="muted">
                <strong>No student activity yet.</strong> Points appear here when students join the class, opt in to share and complete the daily
                challenge in Learn.
              </p>
            </div>
          )}

          <p className="field-note">
            <Icon name="info" size={12} /> Points come from completing the daily challenge in Learn (10 points, plus 2 for every correct answer).
          </p>
        </section>
      </div>
    </div>
  );
}
