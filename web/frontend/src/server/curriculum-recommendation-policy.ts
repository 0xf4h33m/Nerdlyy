export type SyllabusRecommendationStatus =
  | 'included'
  | 'reduced'
  | 'excluded'
  | 'optional'
  | 'prerequisite'
  | undefined;

/** Do not promote excluded or optional content as normal next-step exam preparation. */
export function mayRecommendTopic(
  status: SyllabusRecommendationStatus,
  explicitlyRequested: boolean,
): boolean {
  if (status === 'excluded' || status === 'optional') return explicitlyRequested;
  return true;
}

/** An excluded practical may still be opened from its catalogue, but is not a default recommendation. */
export function mayRecommendLab(status: SyllabusRecommendationStatus): boolean {
  return status !== 'excluded';
}

export function recommendationLabel(subjectName: string, status: SyllabusRecommendationStatus): string {
  if (status === 'excluded') return subjectName + ' · additional learning, excluded from 2027 exam';
  if (status === 'optional') return subjectName + ' · optional additional learning';
  return subjectName + ' curriculum';
}
