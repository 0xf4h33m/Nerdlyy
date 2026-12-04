import type { Metadata } from 'next';
import { ImmersiveRoom } from '../../src/features/room/ImmersiveRoom';

export const metadata: Metadata = {
  title: 'The teaching room',
  description: 'Step into the nerdlyy.tech teaching studio and learn with Teacher.',
};

export default function Page() {
  return <ImmersiveRoom />;
}
