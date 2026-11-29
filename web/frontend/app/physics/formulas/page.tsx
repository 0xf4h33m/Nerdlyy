import { createSeoMetadata } from '../../../src/lib/seo';
import { PhysicsFormulaReference } from '../../../src/features/physics/components/PhysicsFormulaReference';

export const metadata = createSeoMetadata({ title: 'Physics Formula Sheet', description: 'Find and understand equations from the Intermediate Physics syllabus, with a searchable formula reference.', path: '/physics/formulas' });

export default function PhysicsFormulasRoute() {
  return <PhysicsFormulaReference />;
}
