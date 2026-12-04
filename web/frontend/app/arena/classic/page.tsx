import type { Metadata } from 'next';
import { LiveArena } from '../../../src/features/arena/components/LiveArena';

export const metadata: Metadata = {
  title: 'Classic Arena',
  description: 'The classic nerdlyy.tech Python Arena modes in the current nerdlyy.tech interface.',
};

export default function ClassicArenaRoute() {
  return <LiveArena />;
}
