import { AuthPanel } from '../../../components/auth/AuthPanel';
export default function SignInPage({ nextPath }: { nextPath?: string }) {
  return <AuthPanel mode="signin" nextPath={nextPath} />;
}
