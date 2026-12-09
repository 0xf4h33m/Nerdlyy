import { createSeoMetadata } from '../../src/lib/seo';
import { ComputerCatalogPage } from '../../src/features/computer/components/ComputerCatalogPage';

export const metadata = createSeoMetadata({
  title: 'Class 11 Computer Science',
  description: 'Learn PECTAA Grade 11 Computer Science and Entrepreneurship through structured lessons, Python examples, and coding practice.',
  path: '/computer-science',
});

export default function ComputerSciencePage() {
  return <ComputerCatalogPage />;
}
