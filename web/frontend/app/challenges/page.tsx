import { redirect } from 'next/navigation';

export const metadata = { title: 'Coding Challenges', description: 'Practice Python with the complete Nerdlyy challenge collection.' };
export default function ChallengesRoute() { redirect('/legacy/cs-labs.html'); }
