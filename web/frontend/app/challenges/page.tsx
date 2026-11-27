import type { Metadata } from 'next';
import { ComputerChallengeBank } from '../../src/features/computer/components/ComputerChallengeBank';

export const metadata: Metadata = {
  title: 'Coding Challenges — Nerdlyy',
  description: 'Browse the complete Python challenge bank.',
};

export default function ChallengesRoute() {
  return <ComputerChallengeBank />;
}
