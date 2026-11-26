import { redirect } from 'next/navigation';

export default async function ComputerLessonAlias({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect('/legacy/cs-lesson.html?id=' + encodeURIComponent(id));
}
