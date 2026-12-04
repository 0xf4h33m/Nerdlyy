import { createSeoMetadata } from '../../src/lib/seo';
import AboutPage from '../../src/features/about/pages/AboutPage';
export const metadata = createSeoMetadata({ title: 'About', description: 'Discover Nerdlyy, an AI-powered learning platform for Physics, Mathematics, and Computer Science, with virtual classrooms, interactive experiments, and coding practice.', path: '/about' });
export default function Page() { return <AboutPage />; }
