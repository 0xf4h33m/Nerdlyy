import { noIndexMetadata } from '../../src/lib/seo';
import { AchievementsPage } from '../../src/features/achievements/components/AchievementsPage';

export const metadata = noIndexMetadata('Achievements');

export default function Page() {
  return <AchievementsPage />;
}
