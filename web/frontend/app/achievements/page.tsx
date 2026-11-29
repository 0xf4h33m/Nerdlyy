import { createSeoMetadata } from '../../src/lib/seo';
import { AchievementsPage } from '../../src/features/achievements/components/AchievementsPage';

export const metadata = createSeoMetadata({
  title: 'Achievements',
  description: 'Track your Nerdlyy lessons, experiments, study streaks, XP and achievements.',
  path: '/achievements',
});

export default function Page() {
  return <AchievementsPage />;
}
