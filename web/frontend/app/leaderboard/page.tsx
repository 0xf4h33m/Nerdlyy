import type { Metadata } from 'next';
import LeaderboardPage from './LeaderboardPage';

export const metadata: Metadata = {
  title: 'Leaderboard — Nerdlyy',
  description: 'Privacy-first aggregate Physics and Computer Science learning rankings.',
};

export default function LeaderboardRoute() {
  return <LeaderboardPage />;
}
