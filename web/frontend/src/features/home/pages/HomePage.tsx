import { Approach } from '../components/Approach';
import { ClosingCta } from '../components/ClosingCta';
import { Hero } from '../components/Hero';
import { Principles } from '../components/Principles';

export default function HomePage() {
  return (
    <>
      <Hero />
      <Approach />
      <Principles />
      <ClosingCta />
    </>
  );
}
