import { Hero } from '@/components/home/Hero';
import {
  FaqSection,
  FinalCta,
  ProcessSection,
  ProjectsSection,
  ServicesSection,
  TechSection,
  WhyUsSection,
} from '@/components/home/sections';

export default function HomePage() {
  return (
    <>
      <Hero />
      <ServicesSection />
      <ProjectsSection />
      <WhyUsSection />
      <ProcessSection />
      <TechSection />
      <FaqSection />
      <FinalCta />
    </>
  );
}
