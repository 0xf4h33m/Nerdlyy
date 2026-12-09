export const subjectOptions = [
  { id: 'physics', label: 'Physics', shortLabel: 'Phy', fullLabel: 'Physics', href: '/physics' },
  { id: 'maths', label: 'Maths', shortLabel: 'Maths', fullLabel: 'Mathematics', href: '/maths' },
  { id: 'computer', label: 'Computer', shortLabel: 'CS', fullLabel: 'Computer Science', href: '/computer-science' },
] as const;

export type SubjectId = (typeof subjectOptions)[number]['id'];

const subjectRoots: Record<SubjectId, string> = {
  physics: '/physics',
  maths: '/maths',
  computer: '/computer-science',
};

function normalizePath(pathname: string | null | undefined): string {
  if (!pathname) return '';
  const path = pathname.split(/[?#]/, 1)[0] || '';
  if (path === '/') return path;
  return path.replace(/\/+$/, '');
}

function isWithin(pathname: string, root: string): boolean {
  return pathname === root || pathname.startsWith(`${root}/`);
}

function isStandaloneExperience(pathname: string): boolean {
  const excludedRoots = ['/arena', '/classroom', '/room', '/dashboard'];
  if (excludedRoots.some((root) => isWithin(pathname, root))) return true;

  // Computer Arena is nested under the Computer route tree but is still an
  // Arena experience, not a subject-learning surface.
  return isWithin(pathname, '/computer/arena');
}

/** Returns a subject only for its learning area, never for Arena/classroom. */
export function getSubjectForPath(pathname: string | null | undefined): SubjectId | null {
  const path = normalizePath(pathname);
  if (!path || isStandaloneExperience(path)) return null;

  if (isWithin(path, subjectRoots.physics)) return 'physics';
  if (isWithin(path, subjectRoots.maths)) return 'maths';
  if (isWithin(path, subjectRoots.computer)) return 'computer';
  return null;
}

/**
 * Keep the learner in the equivalent top-level section when one exists.
 * Individual lesson/lab slugs are deliberately not copied across subjects:
 * each curriculum has its own identifiers and content model.
 */
export function getSubjectSwitchHref(
  pathname: string | null | undefined,
  target: SubjectId,
): string | null {
  const path = normalizePath(pathname);
  const current = getSubjectForPath(path);
  if (!current || current === target) return null;

  const currentRoot = subjectRoots[current];
  const targetRoot = subjectRoots[target];
  const relativePath = path.slice(currentRoot.length);
  const [section] = relativePath.split('/').filter(Boolean);

  switch (section) {
    case 'curriculum':
      return `${targetRoot}/curriculum`;
    case 'labs':
      return `${targetRoot}/labs`;
    case 'practice':
      return `${targetRoot}/practice`;
    case 'formulas':
      return target === 'computer' ? targetRoot : `${targetRoot}/formulas`;
    case 'lessons':
    case 'lesson':
      return `${targetRoot}/curriculum`;
    case 'playground':
      return target === 'computer' ? `${targetRoot}/playground` : targetRoot;
    default:
      // IDE and subject-specific deep pages have no equivalent elsewhere.
      return targetRoot;
  }
}
