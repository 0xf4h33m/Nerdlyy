import type { Metadata } from 'next';
import { LiveArena } from '../../src/features/arena/components/LiveArena';

export const metadata: Metadata = {
  title: 'Live Arena',
  description: 'Compete in Python coding rounds with multiple scoring modes.',
};

export default function ArenaRoute() {
  return <LiveArena />;
}
