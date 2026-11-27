import type { Metadata } from 'next';
import { NerdlyyIDE } from '../../../src/features/ide/components/NerdlyyIDE';

export const metadata: Metadata = {
  title: 'Python IDE — Nerdlyy',
  description: 'Write and run Python in the browser with the Nerdlyy Python IDE.',
};

export default function ComputerIdeAlias() {
  return <NerdlyyIDE />;
}
