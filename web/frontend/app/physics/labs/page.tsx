import type { Metadata } from 'next';
import { PhysicsLabsCatalog } from '../../../src/features/physics/components/PhysicsLabsCatalog';
export const metadata: Metadata = { title: 'Physics Laboratories · Nerdlyy', description: '139 interactive Physics experiments.' };
export default function PhysicsLabsPage() { return <PhysicsLabsCatalog />; }
