import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import type { PublicOrgCatalogItem } from '../types';
import { listPublicOrgCatalog } from '../services/config/orgCatalogService';
import { HomeHero } from '../components/Home/HomeHero';
import { OrgCatalogSection } from '../components/Home/OrgCatalogSection';
import { PayslipCapabilitiesSection } from '../components/Home/PayslipCapabilitiesSection';
import { HowItWorksSection } from '../components/Home/HowItWorksSection';
import { HomeFaqSection } from '../components/Home/HomeFaqSection';
import { HomeClosingCta } from '../components/Home/HomeClosingCta';

const HOME_PAGE_TITLE = 'Salário do Servidor — Simulador de Holerites e Contracheques';

export default function Home() {
  const location = useLocation();
  const [catalogItems, setCatalogItems] = useState<PublicOrgCatalogItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const previousTitle = document.title;
    document.title = HOME_PAGE_TITLE;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    let active = true;
    listPublicOrgCatalog()
      .then((catalog) => {
        if (active) setCatalogItems(catalog);
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
        catalogItems={catalogItems}
        catalogLoading={catalogLoading}
      />

      <OrgCatalogSection items={catalogItems} loading={catalogLoading} />

      <PayslipCapabilitiesSection />

      <HowItWorksSection />

      <HomeFaqSection />

      <HomeClosingCta onChooseOrg={() => scrollToSection('simulators-section')} />
    </div>
  );
}
