import { createSeoMetadata } from '../../src/lib/seo';
import { PhysicsCatalogPage } from '../../src/features/physics/components/PhysicsCatalogPage';
export const metadata = createSeoMetadata({ title: 'Intermediate Physics', description: 'Study Intermediate Physics with structured lessons, worked explanations, formula references, and interactive laboratory simulations.', path: '/physics' });
export default function PhysicsPage() { return <PhysicsCatalogPage />; }
