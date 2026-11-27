import type { Metadata } from 'next';
import { PhysicsCatalogPage } from '../../../src/features/physics/components/PhysicsCatalogPage';
export const metadata: Metadata = { title: 'Physics Curriculum · Nerdlyy', description: '12 chapters and 129 Physics lessons.' };
export default function PhysicsCurriculumPage() { return <PhysicsCatalogPage />; }
