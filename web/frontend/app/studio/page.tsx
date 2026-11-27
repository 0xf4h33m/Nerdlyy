import { redirect } from 'next/navigation';

export const metadata = { title: 'Python IDE — Nerdlyy' };

export default function StudioAlias() {
  redirect('/ide');
}
