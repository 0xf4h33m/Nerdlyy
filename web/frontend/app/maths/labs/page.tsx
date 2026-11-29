import { createSeoMetadata } from '../../../src/lib/seo';
import { MathsLabsCatalog } from '../../../src/features/maths/components/MathsLabsCatalog';
export const metadata = createSeoMetadata({ title: 'Interactive Mathematics Labs', description: 'Explore interactive mathematical workbenches and visual models for algebra, functions, trigonometry, and more.', path: '/maths/labs' });
export default function MathsLabsPage() { return <MathsLabsCatalog />; }
