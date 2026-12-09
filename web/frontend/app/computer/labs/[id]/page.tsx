import type { Metadata } from 'next';
import { createSeoMetadata, noIndexMetadata } from '../../../../src/lib/seo';
import { ComputerChallengeBank } from '../../../../src/features/computer/components/ComputerChallengeBank';
import { challengeBank } from '../../../../src/features/arena/challengeBank';
import { getComputerPracticeChallenge } from '../../../../src/features/computer/computerPracticeSeo';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const challenge = getComputerPracticeChallenge(id, challengeBank.byId);
  if (!challenge) return noIndexMetadata('Python Challenge');
  return createSeoMetadata({
    title: challenge.title,
    description: challenge.brief,
    path: '/computer/labs/' + id,
    keywords: ['Python coding challenge', 'Python practice', 'programming exercises'],
  });
}

export default async function ComputerChallengeRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ComputerChallengeBank key={id} initialChallengeId={id} />;
}
