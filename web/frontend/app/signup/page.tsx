import type { Metadata } from 'next';
import { AuthPanel } from '../../src/components/auth/AuthPanel';
export const metadata: Metadata = { title: 'Create account' };
export default function Page() { return <AuthPanel mode="signup" />; }
