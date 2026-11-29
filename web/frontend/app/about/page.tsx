import { createSeoMetadata } from '../../src/lib/seo';
import AboutPage from '../../src/features/about/pages/AboutPage';
export const metadata = createSeoMetadata({ title: 'About', description: 'Discover Nerdlyy, an interactive learning platform built to make Physics, Mathematics, and Computer Science easier to understand.', path: '/about' });
export default function Page() { return <AboutPage />; }
