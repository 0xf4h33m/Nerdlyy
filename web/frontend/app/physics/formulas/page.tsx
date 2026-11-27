import type { Metadata } from 'next';
import { PhysicsFormulaReference } from '../../../src/features/physics/components/PhysicsFormulaReference';

export const metadata: Metadata = {
  title: 'Physics Formula Sheet — Nerdlyy',
  description: 'Search equations from the complete Intermediate Physics syllabus.',
};

export default function PhysicsFormulasRoute() {
  return <PhysicsFormulaReference />;
}
