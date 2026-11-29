import type { Metadata } from 'next';
import { createSeoMetadata, noIndexMetadata } from '../../../../src/lib/seo';
import { ComputerLessonPage } from '../../../../src/features/computer/components/ComputerLessonPage';
import { computerTopicById, COMPUTER_MODULES } from '../../../../src/features/computer/computerData';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const topic = computerTopicById(id);
  const module = topic ? COMPUTER_MODULES.find((item) => item.id === topic.module) : null;
  if (!topic) return noIndexMetadata('Computer Science Lesson');
  return createSeoMetadata({
    title: topic.name,
    description: topic.short,
    path: '/computer/lesson/' + id,
    keywords: ['Class 11 Computer Science', 'PECTAA', 'Python programming', module?.name ?? 'Computer Science'],
  });
}
export default async function ComputerLessonRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ComputerLessonPage key={id} topicId={id} />;
}
