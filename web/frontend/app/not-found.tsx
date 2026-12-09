import type { Metadata } from 'next';
import NotFoundPage from '../src/features/not-found/pages/NotFoundPage';

export const metadata: Metadata = {
  title: 'Page not found',
  description: 'The Nerdlyy page you requested could not be found. Return to the learning hub to continue.',
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

export default function NotFound() { return <NotFoundPage />; }
