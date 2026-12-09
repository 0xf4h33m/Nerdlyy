import { createSeoMetadata } from '../../src/lib/seo';
import { PythonTrack } from '../../src/features/python/components/PythonTrack';

export const metadata = createSeoMetadata({
  title: 'Learn Python',
  description: 'Build Python programming skills through structured modules, worked examples, and concept checks for beginners.',
  path: '/python-track',
});

export default function PythonTrackPage() {
  return <PythonTrack />;
}
