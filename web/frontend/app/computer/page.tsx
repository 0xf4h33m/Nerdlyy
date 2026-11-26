import { redirect } from 'next/navigation';

export const metadata = { title: 'Computer Science', description: 'The complete Nerdlyy Computer Science and Python learning environment.' };
export default function ComputerRoute() { redirect('/legacy/cs-home.html'); }
