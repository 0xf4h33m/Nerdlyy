import { createSeoMetadata } from '../../../src/lib/seo';
import { ComputerChallengeBank } from '../../../src/features/computer/components/ComputerChallengeBank';

export const metadata = createSeoMetadata({ title: 'Python Coding Challenges', description: 'Practice Python programming with a structured challenge bank, problem statements, and automatic test cases.', path: '/challenges' });

export default function ComputerLabsRoute() {
  return <ComputerChallengeBank />;
}
