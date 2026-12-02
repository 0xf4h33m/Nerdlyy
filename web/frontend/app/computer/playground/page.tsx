import { redirect } from 'next/navigation';

export const metadata = { title: 'Python IDE' };

export default function ComputerPlaygroundAlias() {
  redirect('/computer/ide');
}
