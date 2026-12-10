export function getAgentDisabledReason(pathname: string | null): string | null {
  if (!pathname) return null;
  const isArenaRoute = pathname === '/arena'
    || pathname.startsWith('/arena/')
    || pathname === '/computer/arena'
    || pathname.startsWith('/computer/arena/');

  return isArenaRoute
    ? 'Why: AI assistance is turned off in Arena to keep competitive matches fair and independent.'
    : null;
}
