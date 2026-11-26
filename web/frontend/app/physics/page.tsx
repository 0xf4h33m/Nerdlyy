import { redirect } from 'next/navigation';

export const metadata = { title: 'Physics', description: 'The complete Nerdlyy Physics learning environment.' };
export default function PhysicsRoute() { redirect('/legacy/physics.html'); }
