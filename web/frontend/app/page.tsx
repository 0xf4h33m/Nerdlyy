import { createSeoMetadata } from '../src/lib/seo';
import HomePage from '../src/features/home/pages/HomePage';
export const metadata = createSeoMetadata({ title: 'Nerdlyy | Interactive Learning Platform', description: 'Learn, create, compete, and connect with Nerdlyy through interactive lessons, hands-on experiments, coding, Arena challenges, and a community for curious minds.', path: '/' });


export default function Page() { return <HomePage />; }
