import { createSeoMetadata, noIndexMetadata } from '../../../../src/lib/seo';
import { MATHS_TOPICS } from '../../../../src/features/maths/mathsData';
import type { Metadata } from 'next';
import { MathsLessonPage } from '../../../../src/features/maths/components/MathsLessonPage';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = MATHS_TOPICS[slug];
  if (!item) return noIndexMetadata('Mathematics Lesson');
  return createSeoMetadata({
    title: item.name,
    description: item.short,
    path: '/maths/lessons/' + slug,
    keywords: item.keywords,
  });
}

export default async function MathsTopicRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <MathsLessonPage key={slug} topicId={slug} />;
}
