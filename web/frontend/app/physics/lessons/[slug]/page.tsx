import { createSeoMetadata, noIndexMetadata } from '../../../../src/lib/seo';
import { PHYSICS_TOPICS } from '../../../../src/features/physics/physicsData';
import type { Metadata } from 'next';
import { PhysicsLessonPage } from '../../../../src/features/physics/components/PhysicsLessonPage';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = PHYSICS_TOPICS[slug];
  if (!item) return noIndexMetadata('Physics Lesson');
  return createSeoMetadata({
    title: item.name,
    description: item.short,
    path: '/physics/lessons/' + slug,
    keywords: item.keywords,
  });
}

export default async function PhysicsTopicRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PhysicsLessonPage key={slug} topicId={slug} />;
}
