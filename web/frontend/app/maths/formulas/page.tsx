import { createSeoMetadata } from '../../../src/lib/seo';
import { MathsFormulaReference } from '../../../src/features/maths/components/MathsFormulaReference';

export const metadata = createSeoMetadata({ title: 'Mathematics Formula Sheet', description: 'Search important Class 11 Mathematics formulas, identities, and equations in one organized reference.', path: '/maths/formulas' });

export default function MathsFormulasRoute() {
  return <MathsFormulaReference />;
}
