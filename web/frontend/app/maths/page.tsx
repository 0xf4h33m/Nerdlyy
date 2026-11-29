import { createSeoMetadata } from '../../src/lib/seo';
import { MathsCatalogPage } from '../../src/features/maths/components/MathsCatalogPage';
export const metadata = createSeoMetadata({ title: 'Intermediate Mathematics', description: 'Study Class 11 Mathematics with structured lessons, worked examples, formula references, and interactive mathematical models.', path: '/maths' });
export default function MathsPage() { return <MathsCatalogPage />; }
