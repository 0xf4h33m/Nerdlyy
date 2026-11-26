import type { Metadata } from 'next';
import { PythonTrack } from '../../src/features/python/components/PythonTrack';

export const metadata: Metadata = {
  title: 'Python Track',
  description: 'Build Python knowledge through structured modules, worked examples, and concept checks.',
};

export default function PythonRoute() {
  return <PythonTrack />;
}
