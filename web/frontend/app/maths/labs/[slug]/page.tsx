import { createSeoMetadata, noIndexMetadata } from '../../../../src/lib/seo';
import { MATHS_LABS } from '../../../../src/features/maths/mathsData';
import type { Metadata } from 'next';
import { MathsLabPage } from '../../../../src/features/maths/components/MathsLabPage';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = MATHS_LABS[slug];
  if (!item) return noIndexMetadata('Mathematics Laboratory');
  return createSeoMetadata({
    title: item.name,
    description: item.summary || item.short,
    path: '/maths/labs/' + slug,
  });
}

export default async function MathsLabRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <MathsLabPage key={slug} labId={slug} />;
}
