import { redirect } from 'next/navigation';

export default async function PhysicsLabAlias({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect('/legacy/labs/' + encodeURIComponent(slug) + '.html');
}
