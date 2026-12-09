import type { ReactNode, SVGProps } from 'react';

export type NerdlyyGlyphName =
  | 'home'
  | 'subjects'
  | 'ide'
  | 'arena'
  | 'paths'
  | 'focus'
  | 'practice'
  | 'connect'
  | 'leaderboard'
  | 'dashboard'
  | 'classroom'
  | 'about'
  | 'physics'
  | 'maths'
  | 'computer'
  | 'python'
  | 'labs'
  | 'voice'
  | 'board'
  | 'pace'
  | 'results'
  | 'progress'
  | 'planner'
  | 'achievement'
  | 'learner'
  | 'language';

type NerdlyyGlyphProps = Omit<SVGProps<SVGSVGElement>, 'name' | 'width' | 'height'> & {
  name: NerdlyyGlyphName;
  size?: number;
  title?: string;
};

/**
 * Nerdlyy's small, purpose-drawn feature glyph set.
 * Use these for product destinations and learning concepts; keep Lucide for
 * universal controls (search, close, arrows, play/pause, and form actions).
 */
export function NerdlyyGlyph({
  name,
  size = 20,
  title,
  strokeWidth = 1.7,
  ...props
}: NerdlyyGlyphProps) {
  let shape: ReactNode;

  switch (name) {
    case 'home':
      shape = (
        <>
          <path d="m3.5 10.4 8.5-6.7 8.5 6.7" />
          <path d="M5.5 9.2V20h13V9.2M9.2 20v-6.1h5.6V20" />
        </>
      );
      break;
    case 'subjects':
      shape = (
        <>
          <path d="M4 5.2a2 2 0 0 1 2-2h12v16H6a2 2 0 0 1-2-2z" />
          <path d="M8 3.2v16M11 7h4.5M11 10.5h4.5M11 14h3" />
          <path d="M6 19.2v1.6h12" />
        </>
      );
      break;
    case 'ide':
    case 'computer':
      shape = (
        <>
          <rect x="3" y="3.8" width="18" height="13.6" rx="2" />
          <path d="m8 8 3 2.7L8 13.4M13.4 13.4h3.2M8 21h8M12 17.4V21" />
        </>
      );
      break;
    case 'arena':
      shape = (
        <>
          <path d="m5 5 5.1 5.1M14 14l5 5M5 19l5.1-5.1M14 10l5-5" />
          <path d="M3.5 3.5 8 4l.5 4.5M20.5 20.5 16 20l-.5-4.5M3.5 20.5 8 20l.5-4.5M20.5 3.5 16 4l-.5 4.5" />
          <circle cx="12" cy="12" r="1.8" />
        </>
      );
      break;
    case 'paths':
      shape = (
        <>
          <path d="M5.2 18.5c3.8 0 2.6-6.4 6.7-6.4s3.1-6.6 6.9-6.6" />
          <circle cx="5.2" cy="18.5" r="2.2" />
          <circle cx="18.8" cy="5.5" r="2.2" />
          <circle cx="11.9" cy="12.1" r="1.5" />
        </>
      );
      break;
    case 'focus':
      shape = (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3" />
          <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
        </>
      );
      break;
    case 'practice':
      shape = (
        <>
          <rect x="5" y="3.5" width="14" height="17" rx="2" />
          <path d="M9 3.5v-1h6v1M8.1 9.2l1.2 1.2 2-2.2M13.5 9.3h2.8M8.1 15l1.2 1.2 2-2.2M13.5 15.1h2.8" />
        </>
      );
      break;
    case 'connect':
      shape = (
        <>
          <path d="M4 5.2h10.2a3 3 0 0 1 3 3v4.1a3 3 0 0 1-3 3H9l-4.8 3v-3.5A3 3 0 0 1 1.8 12V8.2a3 3 0 0 1 2.2-3z" />
          <path d="M17.2 9h2a3 3 0 0 1 3 3v3.1a3 3 0 0 1-2.2 2.9v2.2l-3.1-2.1" />
          <path d="M6.5 9.5h5.2M6.5 12h3.5" />
        </>
      );
      break;
    case 'leaderboard':
      shape = (
        <>
          <path d="M3.5 20.5h17" />
          <path d="M4.8 20.5v-5.2h4.2v5.2M9.9 20.5V9.7h4.2v10.8M15 20.5v-8h4.2v8" />
          <path d="m12 3.5.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z" />
        </>
      );
      break;
    case 'dashboard':
      shape = (
        <>
          <rect x="3" y="3" width="8" height="8" rx="1.5" />
          <rect x="13" y="3" width="8" height="5" rx="1.5" />
          <rect x="13" y="10" width="8" height="11" rx="1.5" />
          <rect x="3" y="13" width="8" height="8" rx="1.5" />
        </>
      );
      break;
    case 'classroom':
    case 'board':
      shape = (
        <>
          <rect x="3" y="3.5" width="18" height="13" rx="1.4" />
          <path d="M8 20.5h8M12 16.5v4M6.5 7.5h5M6.5 10.5h8M6.5 13.5h3.5M16.5 7.5h1" />
        </>
      );
      break;
    case 'about':
      shape = (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 10.8v5.1M12 7.5h.01" />
        </>
      );
      break;
    case 'physics':
      shape = (
        <>
          <ellipse cx="12" cy="12" rx="9" ry="3.8" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(120 12 12)" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
          <circle cx="20.2" cy="12" r="1" fill="currentColor" stroke="none" />
        </>
      );
      break;
    case 'maths':
      shape = (
        <>
          <path d="M2.8 12.6h3l2.1 5.1 4.1-11.2h9.2" />
          <path d="M13.5 11.2h6.8M16.9 8v6.4" />
        </>
      );
      break;
    case 'python':
      shape = (
        <>
          <path d="m8.7 7-4.2 5 4.2 5M15.3 7l4.2 5-4.2 5" />
          <path d="M12.9 5.2 10.8 18.8" />
          <circle cx="12.3" cy="3.5" r=".8" fill="currentColor" stroke="none" />
        </>
      );
      break;
    case 'labs':
      shape = (
        <>
          <path d="M9 3.2h6M10 3.2v6.1l-5.2 9.1a1.8 1.8 0 0 0 1.6 2.7h11.2a1.8 1.8 0 0 0 1.6-2.7L14 9.3V3.2" />
          <path d="M7.3 16.2h9.4M9.1 13.2h5.8" />
          <circle cx="11" cy="18" r=".65" fill="currentColor" stroke="none" />
          <circle cx="15.2" cy="17.9" r=".65" fill="currentColor" stroke="none" />
        </>
      );
      break;
    case 'voice':
      shape = (
        <>
          <path d="M4 4.5h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9l-5.5 3v-3.2A2 2 0 0 1 2 15.3V6.5a2 2 0 0 1 2-2z" />
          <path d="M7 11.5h1.2l1.2-2.7 2.1 5.4 1.7-4 1.1 1.3H17" />
        </>
      );
      break;
    case 'pace':
      shape = (
        <>
          <path d="M4 18a9 9 0 1 1 16 0" />
          <path d="m12 13 4.6-4.2M6.7 17h10.6" />
          <circle cx="12" cy="13" r="1.5" fill="currentColor" stroke="none" />
        </>
      );
      break;
    case 'results':
      shape = (
        <>
          <path d="M6 3.5h8l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20z" />
          <path d="M14 3.8v4h4M9 12h6M9 15.5h3M9 18.5h6" />
          <path d="m14.5 14.2 1.1 1.1 2-2.2" />
        </>
      );
      break;
    case 'progress':
      shape = (
        <>
          <path d="M3.5 20.5h17" />
          <path d="M5.5 17v-4M10 17V8.5M14.5 17v-6M19 17V4.5" />
          <path d="m4.5 9 4-3 4 2 6-4" />
        </>
      );
      break;
    case 'planner':
      shape = (
        <>
          <path d="M5 19c4.2 0 2.5-8 7-8s3-6 7-6" />
          <circle cx="5" cy="19" r="2" />
          <circle cx="19" cy="5" r="2" />
          <path d="M11 11h2" />
        </>
      );
      break;
    case 'achievement':
      shape = (
        <>
          <circle cx="12" cy="9.2" r="5.5" />
          <path d="m8.8 14-1.3 7 4.5-2.6 4.5 2.6-1.3-7" />
          <path d="m12 6.5.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.2 1.8-.3z" />
        </>
      );
      break;
    case 'learner':
      shape = (
        <>
          <circle cx="12" cy="8" r="3.1" />
          <path d="M4.2 20c.6-3.6 3.3-5.8 7.8-5.8s7.2 2.2 7.8 5.8" />
          <path d="M3 20.5h18" />
        </>
      );
      break;
    case 'language':
      shape = (
        <>
          <circle cx="10.5" cy="12" r="8.5" />
          <path d="M2 12h17M10.5 3.5c2.4 2.2 3.6 5 3.6 8.5s-1.2 6.3-3.6 8.5M10.5 3.5c-2.4 2.2-3.6 5-3.6 8.5s1.2 6.3 3.6 8.5" />
          <path d="M17 16.5h4M19 14.5v4" />
        </>
      );
      break;
    default:
      shape = null;
  }

  return (
    <svg
      data-nerdlyy-glyph={name}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      aria-label={title}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      {shape}
    </svg>
  );
}
