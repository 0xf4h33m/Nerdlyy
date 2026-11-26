import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { CodeStudio } from '../components/CodeStudio';

export default function StudioPage() {
  useDocumentTitle('Code Studio — Nerdlyy');
  return <CodeStudio />;
}
