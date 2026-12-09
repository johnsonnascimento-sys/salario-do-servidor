import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { HomeHero } from '../components/Home/HomeHero';
import { OrgCatalogSection } from '../components/Home/OrgCatalogSection';
import { HowItWorksSection } from '../components/Home/HowItWorksSection';

export default function Home() {
  const location = useLocation();

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const targetId = id === 'simulators' ? 'simulators-section' : id;
      const timer = window.setTimeout(() => scrollToSection(targetId), 100);
      return () => window.clearTimeout(timer);
    }
  }, [location]);

  return (
    <div className="min-h-screen bg-white font-sans text-neutral-900 selection:bg-brand-blue/20 dark:bg-neutral-900 dark:text-white">
      <HomeHero
        onChooseOrg={() => scrollToSection('simulators-section')}
        onHowItWorks={() => scrollToSection('como-funciona')}
      />

      <OrgCatalogSection />

      <HowItWorksSection />
    </div>
  );
}
