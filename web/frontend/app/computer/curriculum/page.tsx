import { createSeoMetadata } from '../../../src/lib/seo';
import { ComputerCatalogPage } from '../../../src/features/computer/components/ComputerCatalogPage';
export const metadata = createSeoMetadata({ title: 'Computer Science Curriculum', description: 'Explore the PECTAA Grade 11 Computer Science and Entrepreneurship curriculum, with nine units and structured lessons.', path: '/computer/curriculum' });
export default function ComputerCurriculumPage() { return <ComputerCatalogPage />; }
