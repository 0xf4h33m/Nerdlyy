import type { Metadata } from 'next';
import { PracticeLabs } from '../../src/features/labs/components/PracticeLabs';

export const metadata: Metadata = {
  title: 'Practice Labs',
  description: 'Practice Python problem solving with guided challenges and test cases.',
};

export default function LabsRoute() {
  return <PracticeLabs />;
}
