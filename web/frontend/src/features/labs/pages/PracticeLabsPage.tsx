import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { PracticeLabs } from '../components/PracticeLabs';

export default function PracticeLabsPage() {
  useDocumentTitle('Practice Labs — Nerdlyy');
  return <PracticeLabs />;
}
