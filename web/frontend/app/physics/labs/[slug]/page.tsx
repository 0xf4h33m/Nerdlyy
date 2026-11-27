import type { Metadata } from 'next';
import { PhysicsLabPage } from '../../../../src/features/physics/components/PhysicsLabPage';
export const metadata: Metadata = { title: 'Physics Laboratory · Nerdlyy' };
export default async function PhysicsLabRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <PhysicsLabPage key={slug} labId={slug} />;
}
