import type { Metadata } from 'next';
import { ComputerCatalogPage } from '../../src/features/computer/components/ComputerCatalogPage';
export const metadata: Metadata = { title: 'Computer Science · Nerdlyy', description: 'The complete ICS Part-I Python curriculum.' };
export default function ComputerPage() { return <ComputerCatalogPage />; }
