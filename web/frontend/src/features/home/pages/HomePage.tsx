import { Approach } from '../components/Approach';
import { ClosingCta } from '../components/ClosingCta';
import { Hero } from '../components/Hero';
import { Explore } from '../components/Explore';
import { GoogleDataDisclosure } from '../components/GoogleDataDisclosure';
import { Principles } from '../components/Principles';

export default function HomePage() {
  return (
    <>
      <Hero />
      <Explore />
      <GoogleDataDisclosure />
      <Approach />
      <Principles />
      <ClosingCta />
    </>
  );
}
