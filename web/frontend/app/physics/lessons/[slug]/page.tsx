import type { Metadata } from 'next';
import { PhysicsLessonPage } from '../../../../src/features/physics/components/PhysicsLessonPage';
export const metadata: Metadata = { title: 'Physics Lesson · Nerdlyy' };
export default async function PhysicsTopicRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PhysicsLessonPage key={slug} topicId={slug} />;
}
