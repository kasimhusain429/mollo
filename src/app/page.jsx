import Hero from '@/components/home/Hero';
import FlavourStudio from '@/components/home/FlavourStudio';
import Statement from '@/components/home/Statement';
import Moments from '@/components/home/Moments';
import Orbit from '@/components/home/Orbit';
import Process from '@/components/home/Process';
import Why from '@/components/home/Why';
import CounterRail from '@/components/home/CounterRail';
import Quiz from '@/components/home/Quiz';
import Seasonal from '@/components/home/Seasonal';
import Faq from '@/components/home/Faq';
import Kitchen from '@/components/home/Kitchen';
import Visit from '@/components/home/Visit';
import { FAQS } from '@/data/faq';

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <FlavourStudio />
      <Statement />
      <Moments />
      <Orbit />
      <Process />
      <Why />
      <CounterRail />
      <Quiz />
      <Seasonal />
      <Faq />
      <Kitchen />
      <Visit />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
    </>
  );
}
