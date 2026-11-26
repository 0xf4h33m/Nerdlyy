import type { Metadata } from 'next';
import { CodeStudio } from '../../src/features/studio/components/CodeStudio';

export const metadata: Metadata = {
  title: 'Code Studio',
  description: 'Write, run, and manage Python scripts in the Nerdlyy browser workspace.',
};

export default function StudioRoute() {
  return <CodeStudio />;
}
