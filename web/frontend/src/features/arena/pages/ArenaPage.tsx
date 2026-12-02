import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { LiveArena } from '../components/LiveArena';

export default function ArenaPage() {
  useDocumentTitle('Live Arena');
  return <LiveArena />;
}
