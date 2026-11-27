import type { Metadata } from 'next';
import { ComputerChallengeBank } from '../../../../src/features/computer/components/ComputerChallengeBank';
import { challengeBank } from '../../../../src/features/arena/challengeBank';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const challenge = challengeBank.byId[id];
  return {
    title: challenge ? challenge.title + ' — Python Challenge — Nerdlyy' : 'Python challenge — Nerdlyy',
    description: challenge?.brief ?? 'Python coding challenge with automatic test cases.',
  };
}

export default async function ComputerChallengeRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ComputerChallengeBank key={id} initialChallengeId={id} />;
}
