import { createSeoMetadata } from '../../../src/lib/seo';
import { PhysicsLabsCatalog } from '../../../src/features/physics/components/PhysicsLabsCatalog';
export const metadata = createSeoMetadata({ title: 'Interactive Physics Labs', description: 'Explore interactive Physics experiments and simulations that connect equations to observable results.', path: '/physics/labs' });
export default function PhysicsLabsPage() { return <PhysicsLabsCatalog />; }
