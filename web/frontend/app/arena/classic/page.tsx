import type { Metadata } from 'next';
import { LiveArena } from '../../../src/features/arena/components/LiveArena';

export const metadata: Metadata = {
  title: 'Classic Arena — Nerdlyy',
  description: 'The classic Nerdlyy Python Arena modes in the current Nerdlyy interface.',
};

export default function ClassicArenaRoute() {
  return <LiveArena />;
}
