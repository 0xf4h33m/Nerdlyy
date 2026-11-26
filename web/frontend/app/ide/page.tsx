import { redirect } from 'next/navigation';

export const metadata = { title: 'Python IDE', description: 'A full browser-based Python IDE with files, terminal, debugging and package support.' };
export default function IdeRoute() { redirect('/legacy/cs-playground.html'); }
