import { redirect } from 'next/navigation';

export const metadata = {
  title: 'Leaderboard',
  description: 'A consent-first view of aggregate Physics and Computer Science learning activity.',
};

export default function LeaderboardRoute() {
  redirect('/legacy/leaderboard.html');
}
