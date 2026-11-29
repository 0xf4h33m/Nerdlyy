import { createSeoMetadata } from '../../src/lib/seo';
import { PracticeLabs } from '../../src/features/labs/components/PracticeLabs';

export const metadata = createSeoMetadata({ title: 'Python Practice Labs', description: 'Build practical Python problem-solving skills with guided exercises, coding tasks, and test cases.', path: '/labs' });

export default function LabsRoute() {
  return <PracticeLabs />;
}
