import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import LogoMark from '../components/Logo.jsx';
import Icon from '../components/Icon.jsx';
import { api, friendlyError } from '../lib/api.js';
import { useStore } from '../lib/store.jsx';

const FALLBACK_DEMO = [
  { role: 'student', label: 'Student demo', email: 'student@writecoach.demo', password: 'Student@123' },
  { role: 'teacher', label: 'Teacher demo', email: 'teacher@writecoach.demo', password: 'Teacher@123' },
];

const HIGHLIGHTS = [
  { icon: 'edit', text: 'Check grammar, spelling and clarity — and learn why each change helps.' },
  { icon: 'languages', text: 'Translate directly between 19 languages, with auto-detect.' },
  { icon: 'book', text: 'Practise your own mistakes with hints, quizzes and daily challenges.' },
  { icon: 'school', text: 'Teachers see real class progress from students who choose to share.' },
];

export default function Login() {
  const { isLoggedIn, login, register, continueAsGuest } = useStore();
  const navigate = useNavigate();
  const [tab, setTab] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [demo, setDemo] = useState(FALLBACK_DEMO);

  useEffect(() => {
    if (isLoggedIn) navigate('/', { replace: true });
  }, [isLoggedIn, navigate]);

  useEffect(() => {
    let alive = true;
    api
      .demoAccounts()
      .then((d) => {
        if (alive && Array.isArray(d?.accounts) && d.accounts.length) setDemo(d.accounts);
      })
      .catch(() => {
        /* the built-in list above is shown instead */
      });
    return () => {
      alive = false;
    };
  }, []);

  function switchTab(next) {
    setTab(next);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    if (tab === 'register' && !name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setError('');
    setBusy('form');
    try {
      if (tab === 'login') await login(email.trim(), password);
      else await register(name.trim(), email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy('');
    }
  }

  async function quickLogin(account) {
    if (busy) return;
    setError('');
    setBusy(account.email);
    try {
      await login(account.email, account.password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy('');
    }
  }

  function handleGuest() {
    continueAsGuest();
    navigate('/', { replace: true });
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <div className="login-hero-brand">
          <LogoMark size={52} className="brand-logo" />
          <span className="brand-name">
            Write<span className="brand-name-accent">Coach</span>
          </span>
        </div>
        <h1>Don’t just fix mistakes, learn from them.</h1>
        <p className="login-hero-lede">
          An English grammar checker, writing improver and translator built for students — explanations in English, Telugu, Hindi or Tamil.
        </p>
        <ul className="login-highlights">
          {HIGHLIGHTS.map((h) => (
            <li key={h.text}>
              <span className="login-highlight-icon" aria-hidden="true">
                <Icon name={h.icon} size={16} />
              </span>
              <span>{h.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="login-panel" aria-label="Log in or continue as guest">
        <div className="card login-card">
          <div className="login-tabs" role="tablist" aria-label="Account options">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'login'}
              className={`login-tab${tab === 'login' ? ' active' : ''}`}
              onClick={() => switchTab('login')}
            >
              Log in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'register'}
              className={`login-tab${tab === 'register' ? ' active' : ''}`}
              onClick={() => switchTab('register')}
            >
              Register
            </button>
          </div>

          {error ? (
            <p className="notice-warn" role="alert">
              {error}
            </p>
          ) : null}

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {tab === 'register' ? (
              <label className="login-field">
                <span>Your name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Asha Reddy"
                  autoComplete="name"
                  maxLength={60}
                />
              </label>
            ) : null}
            <label className="login-field">
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                autoComplete="email"
                maxLength={200}
              />
            </label>
            <label className="login-field">
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={tab === 'register' ? 'At least 6 characters' : 'Your password'}
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                maxLength={72}
              />
            </label>
            <button type="submit" className="btn btn-primary btn-lg login-submit" disabled={busy === 'form'}>
              {busy === 'form' ? (
                <span className="spinner" aria-hidden="true" />
              ) : (
                <Icon name="arrowRight" size={16} />
              )}
              {tab === 'login' ? 'Log in' : 'Create my account'}
            </button>
          </form>

          <div className="login-divider">
            <span>or</span>
          </div>

          <button type="button" className="btn btn-outline login-guest" onClick={handleGuest}>
            <Icon name="sparkle" size={16} /> Continue without login
          </button>
          <p className="field-note login-guest-note">
            <Icon name="info" size={12} /> As a guest you can use the editor, translator, tools and quizzes; your data stays in this browser.
          </p>

          <div className="login-demo">
            <h2 className="login-demo-title">Demo accounts</h2>
            <p className="muted small">Created on first run. Use one to look around, or register your own account.</p>
            <ul className="demo-list">
              {demo.map((acc) => (
                <li key={acc.email} className="demo-account">
                  <div className="demo-account-info">
                    <span className={`badge ${acc.role === 'teacher' ? 'badge-navy' : 'badge-soft'}`}>
                      {acc.role === 'teacher' ? 'Teacher' : 'Student'}
                    </span>
                    <code className="demo-cred">{acc.email}</code>
                    <code className="demo-cred">{acc.password}</code>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => quickLogin(acc)}
                    disabled={Boolean(busy)}
                  >
                    {busy === acc.email ? <span className="spinner" aria-hidden="true" /> : <Icon name="arrowRight" size={14} />}
                    Use
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="login-foot">
          <Icon name="lock" size={12} /> Your account keeps your checks, progress and class sharing. Only the text you check is sent to the AI
          service.
        </p>
      </section>
    </div>
  );
}
