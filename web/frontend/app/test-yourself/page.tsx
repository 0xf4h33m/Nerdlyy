import { noIndexMetadata } from '../../src/lib/seo';
import { TestYourself } from '../../src/features/test-yourself/TestYourself';

export const metadata = noIndexMetadata('Test Yourself');
export const dynamic = 'force-dynamic';

export default function TestYourselfPage() {
  return <TestYourself />;
}
