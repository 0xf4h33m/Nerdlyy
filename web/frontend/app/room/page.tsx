import type { Metadata } from 'next';
import { ImmersiveRoom } from '../../src/features/room/ImmersiveRoom';

export const metadata: Metadata = {
  title: 'The teaching room',
  description: 'Step into the Nerdlyy teaching studio and learn with NOVA.',
};

export default function Page() {
  return <ImmersiveRoom />;
}
