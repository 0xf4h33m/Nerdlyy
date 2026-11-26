import { redirect } from 'next/navigation';

export const metadata = { title: 'Physics Playground', description: 'Explore and build in the interactive 3D Physics Playground.' };
export default function PlaygroundRoute() { redirect('/legacy/playground.html'); }
