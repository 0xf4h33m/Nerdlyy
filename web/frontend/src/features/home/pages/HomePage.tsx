import { Approach } from '../components/Approach';
import { ClosingCta } from '../components/ClosingCta';
import { Hero } from '../components/Hero';
import { Principles } from '../components/Principles';
import { RoomSection } from '../components/RoomSection';

export default function HomePage() {

  return (
    <>
      <Hero />
      <Approach />
      <RoomSection />
      <Principles />
      <ClosingCta />
    </>
  );
}
