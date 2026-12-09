import { createSeoMetadata } from '../../../src/lib/seo';
import { PhysicsCatalogPage } from '../../../src/features/physics/components/PhysicsCatalogPage';
export const metadata = createSeoMetadata({ title: 'Physics Curriculum', description: 'Explore the complete Intermediate Physics curriculum with 12 chapters, 129 structured lessons, and practical experiments.', path: '/physics/curriculum' });
export default function PhysicsCurriculumPage() { return <PhysicsCatalogPage />; }
