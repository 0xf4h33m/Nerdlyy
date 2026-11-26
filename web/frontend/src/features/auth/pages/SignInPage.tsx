import { AuthPanel } from '../../../components/auth/AuthPanel';
export default function SignInPage({ nextPath, initialMessage }: { nextPath?: string; initialMessage?: string }) {
  return <AuthPanel mode="signin" nextPath={nextPath} initialMessage={initialMessage} />;
}
