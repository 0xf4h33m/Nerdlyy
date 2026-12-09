import type { Metadata } from 'next';
import { ImmersiveRoom } from '../../src/features/room/ImmersiveRoom';

export const metadata: Metadata = {
  title: 'The teaching room',
  description: 'Step into the Nerdlyy teaching studio and learn with Teacher.',
};

export default function Page() {
  // Stays open to guests: the guest pipeline (/api/ai-teacher with the
  // admin-managed quota) is the documented path in. /classroom now gates
  // identically — both doors behave the same for the same studio.
  return <ImmersiveRoom />;
}
