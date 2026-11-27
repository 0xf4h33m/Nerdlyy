import type { Metadata } from 'next';
import { ComputerCatalogPage } from '../../../src/features/computer/components/ComputerCatalogPage';
export const metadata: Metadata = { title: 'Computer Science Curriculum · Nerdlyy', description: '10 modules and 35 detailed Python lessons.' };
export default function ComputerCurriculumPage() { return <ComputerCatalogPage />; }
