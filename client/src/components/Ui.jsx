import { useState } from 'react';
import Icon from './Icon.jsx';

export function PageHead({ kicker, title, lede, actions }) {
  return (
    <header className="page-head">
      <div className="page-head-text">
        {kicker ? <p className="kicker">{kicker}</p> : null}
        <h1>{title}</h1>
        {lede ? <p className="lede">{lede}</p> : null}
      </div>
      {actions ? <div className="page-head-actions">{actions}</div> : null}
    </header>
  );
}

export function DemoBanner() {
  return (
    <div className="banner banner-demo" role="status">
      <Icon name="info" size={16} />
      <span>
        <strong>Demo mode.</strong> The server is returning sample answers (LLM_MOCK) — this is not real AI output. Add an API key
        in <code>server/.env</code> to switch it on.
      </span>
    </div>
  );
}

export function ErrorBanner({ message, onRetry, retryLabel = 'Try again' }) {
  if (!message) return null;
  return (
    <div className="banner banner-error" role="alert">
      <Icon name="alert" size={16} />
      <span className="banner-text">{message}</span>
      {onRetry ? (
        <button type="button" className="btn btn-sm btn-outline" onClick={onRetry}>
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

export function CopyButton({ text, label = 'Copy' }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }
  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={copy} disabled={!text}>
      <Icon name={copied ? 'check' : 'copy'} size={15} />
      {copied ? 'Copied' : label}
    </button>
  );
}

export function Spinner() {
  return <span className="spinner" aria-hidden="true" />;
}

export function Badge({ children, tone = 'navy' }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}
