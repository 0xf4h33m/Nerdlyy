import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { PythonTrack } from '../components/PythonTrack';

export default function PythonTrackPage() {
  useDocumentTitle('Python Track');
  return <PythonTrack />;
}
