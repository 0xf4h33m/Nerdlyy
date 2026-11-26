import { redirect } from 'next/navigation';

export default async function ComputerArenaAlias({ params }: { params: Promise<{ room: string }> }) {
  const { room } = await params;
  redirect('/arena?room=' + encodeURIComponent(room));
}
