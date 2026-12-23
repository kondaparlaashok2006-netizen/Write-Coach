import { useId } from 'react';

/**
 * WriteCoach logo mark: a violet tile holding a speech-bubble page and a
 * marigold check mark — writing, corrected and explained.
 */
export default function LogoMark({ size = 40, className = '', title }) {
  const rawId = useId();
  const gradId = `wc-logo-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7a5cf0" />
          <stop offset="0.55" stopColor="#4b3494" />
          <stop offset="1" stopColor="#2f1f66" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${gradId})`} />
      <circle cx="15" cy="13" r="13" fill="#ffffff" opacity="0.08" />
      <path
        d="M18 14h25a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6H32.5L23 50V42h-5a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6z"
        fill="#fbf8ff"
      />
      <rect x="21.5" y="21" width="15" height="3.5" rx="1.75" fill="#b9a8ee" />
      <rect x="21.5" y="28.5" width="10" height="3.5" rx="1.75" fill="#d7cbf7" />
      <path
        d="M32 39.5l6.8 6.8L52 31"
        fill="none"
        stroke="#f2a51f"
        strokeWidth="6.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
