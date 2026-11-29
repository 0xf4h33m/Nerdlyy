import { createSeoMetadata, noIndexMetadata } from '../../../../src/lib/seo';
import { PHYSICS_LABS } from '../../../../src/features/physics/physicsData';
import type { Metadata } from 'next';
import { PhysicsLabPage } from '../../../../src/features/physics/components/PhysicsLabPage';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const item = PHYSICS_LABS[slug];
  if (!item) return noIndexMetadata('Physics Laboratory');
  return createSeoMetadata({
    title: item.name,
    description: item.summary || item.short,
    path: '/physics/labs/' + slug,
  });
}

export default async function PhysicsLabRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PhysicsLabPage key={slug} labId={slug} />;
}
