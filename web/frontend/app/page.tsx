import { createSeoMetadata } from '../src/lib/seo';
import HomePage from '../src/features/home/pages/HomePage';
export const metadata = createSeoMetadata({ title: 'Nerdlyy | Interactive Learning Platform', description: 'Learn Physics, Mathematics, and Computer Science through visual lessons, interactive laboratories, and browser-based coding practice.', path: '/' });


export default function Page() { return <HomePage />; }
