import type { Metadata } from 'next';
import { TestYourself } from '../../src/features/test-yourself/TestYourself';

export const metadata: Metadata = {
  title: 'Test Yourself',
  description: 'Build confidence with personalized AI practice, verified question banks, quick quizzes and performance insights.',
};
export const dynamic = 'force-dynamic';

export default function TestYourselfPage() {
  return <TestYourself />;
}
