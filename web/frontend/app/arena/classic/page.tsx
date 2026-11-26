import { redirect } from 'next/navigation';

export const metadata = { title: 'Classic Arena — Nerdlyy', description: 'Open the preserved classic Nerdlyy multiplayer Arena experience.' };
export default function ClassicArenaRoute() { redirect('/legacy/multiplayer-legacy.html'); }
