import type { Metadata } from 'next';
import { ComputerChallengeBank } from '../../../src/features/computer/components/ComputerChallengeBank';

export const metadata: Metadata = {
  title: 'Python Challenges — Nerdlyy',
  description: 'Practice with all 219 ICS Python coding challenges.',
};

export default function ComputerLabsRoute() {
  return <ComputerChallengeBank />;
}
