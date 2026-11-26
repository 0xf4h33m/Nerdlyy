import { redirect } from 'next/navigation';

export default async function PhysicsLessonAlias({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  redirect('/legacy/topics/' + encodeURIComponent(slug) + '.html');
}
