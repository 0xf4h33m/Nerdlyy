import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { NerdlyyIDE } from '../components/NerdlyyIDE';

export default function IdePage() {
  useDocumentTitle('Python IDE — Nerdlyy');
  return <NerdlyyIDE />;
}
