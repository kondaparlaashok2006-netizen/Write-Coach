import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Icon from './Icon.jsx';
import LogoMark from './Logo.jsx';
import { useStore } from '../lib/store.jsx';

const NAV = [
  { to: '/', label: 'Editor', icon: 'edit', end: true },
  { to: '/learn', label: 'Learn', icon: 'book' },
  { to: '/tools', label: 'Tools', icon: 'tool' },
  { to: '/dashboard', label: 'Dashboard', icon: 'chart' },
  { to: '/class', label: 'Class', icon: 'users' },
  { to: '/teacher', label: 'Teacher', icon: 'school' },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [installEvent, setInstallEvent] = useState(null);
  const { deleteAllData } = useStore();
  const location = useLocation();

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  // The browser fires this when WriteCoach can be installed as an app
  // (the PWA manifest + service worker make that possible in production).
  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setInstallEvent(e);
    };
    const onInstalled = () => setInstallEvent(null);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function installApp() {
    if (!installEvent) return;
    installEvent.prompt();
    try {
      await installEvent.userChoice;
    } catch {
      /* the prompt can only be dismissed; nothing else to do */
    }
    setInstallEvent(null);
  }

  return (
    <div className={`app-shell${open ? ' nav-open' : ''}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <aside className="sidebar" id="site-nav" aria-label="Main navigation">
        <div className="sidebar-top">
          <NavLink to="/" className="brand" onClick={() => setOpen(false)}>
            <span className="brand-row">
              <LogoMark size={44} className="brand-logo" />
              <span className="brand-name">
                Write<span className="brand-name-accent">Coach</span>
              </span>
            </span>
            <span className="brand-tag">Don't just fix mistakes, learn from them.</span>
          </NavLink>
          <button className="icon-btn sidebar-close" onClick={() => setOpen(false)} aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>

        <nav className="nav">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <Icon name={item.icon} size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <p className="privacy-note">
            <Icon name="lock" size={13} />
            <span>Your drafts, history and scores stay in this browser. Only the text you check is sent to the AI service.</span>
          </p>

          {installEvent ? (
            <button type="button" className="btn-install" onClick={installApp}>
              <Icon name="download" size={15} />
              <span>Install app</span>
            </button>
          ) : null}

          {confirming ? (
            <div className="confirm-box" role="alertdialog" aria-label="Delete all data">
              <p>Delete your history, dictionary, points and settings from this device?</p>
              <div className="confirm-actions">
                <button type="button" className="btn btn-danger btn-sm" onClick={deleteAllData}>
                  Yes, delete everything
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirming(false)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="btn-delete" onClick={() => setConfirming(true)}>
              <Icon name="trash" size={15} />
              <span>Delete my data</span>
            </button>
          )}
        </div>
      </aside>

      <button type="button" className="scrim" aria-label="Close menu" tabIndex={-1} onClick={() => setOpen(false)} />

      <div className="main-col">
        <header className="mobile-topbar">
          <button type="button" className="icon-btn" onClick={() => setOpen(true)} aria-label="Open menu" aria-controls="site-nav">
            <Icon name="menu" />
          </button>
          <span className="brand-inline">
            <LogoMark size={30} />
            <span>
              Write<span className="brand-name-accent">Coach</span>
            </span>
          </span>
        </header>

        <main className="page" id="main">
          <Outlet />
        </main>

        <footer className="app-footer">
          WriteCoach is a hackathon prototype for SRKIT HackForge 2026. AI suggestions can be wrong — review them before you submit.
        </footer>
      </div>
    </div>
  );
}
