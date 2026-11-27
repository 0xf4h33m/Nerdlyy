import type { Metadata } from 'next';
import { PhysicsCatalogPage } from '../../src/features/physics/components/PhysicsCatalogPage';
export const metadata: Metadata = { title: 'Physics · Nerdlyy', description: 'The complete Intermediate Physics syllabus and interactive laboratories.' };
export default function PhysicsPage() { return <PhysicsCatalogPage />; }
