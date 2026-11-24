import type { Metadata } from 'next';
import { AuthPanel } from '../../src/components/auth/AuthPanel';
export const metadata: Metadata = { title: 'Choose a new password' };
export default function Page() { return <AuthPanel mode="set-password" />; }
