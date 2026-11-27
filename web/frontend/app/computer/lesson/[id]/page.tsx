import type { Metadata } from 'next';
import { ComputerLessonPage } from '../../../../src/features/computer/components/ComputerLessonPage';
export const metadata: Metadata = { title: 'Python Lesson · Nerdlyy' };
export default async function ComputerLessonRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ComputerLessonPage key={id} topicId={id} />;
}
