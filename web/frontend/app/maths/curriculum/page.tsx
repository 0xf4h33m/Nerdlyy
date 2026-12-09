import { createSeoMetadata } from '../../../src/lib/seo';
import { MathsCatalogPage } from '../../../src/features/maths/components/MathsCatalogPage';
export const metadata = createSeoMetadata({ title: 'Mathematics Curriculum', description: 'Explore the complete Class 11 Mathematics curriculum with structured chapters, lessons, and interactive models.', path: '/maths/curriculum' });
export default function MathsCurriculumPage() { return <MathsCatalogPage />; }
