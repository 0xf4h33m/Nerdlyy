import { redirect } from 'next/navigation';

export default async function ComputerChallengeAlias({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect('/legacy/cs-challenge.html?id=' + encodeURIComponent(id));
}
