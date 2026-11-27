import type { Metadata } from 'next';
import { NerdlyyIDE } from '../../src/features/ide/components/NerdlyyIDE';

export const metadata: Metadata = {
  title: 'Python IDE — Nerdlyy',
  description: 'A full browser-based Python IDE with files, terminal, debugging and package support.',
};

export default function IdeRoute() {
  return <NerdlyyIDE />;
}
