import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FALLBACK_PUBLIC_ORG_CATALOG, listRawPublicOrgCatalog } from '../services/config/orgCatalogService';
import { buildWorkplaces } from '../services/config/workplaceDirectory';
import { HomeSimulationModes } from '../components/Home/HomeSimulationModes';
import { HomeHero } from '../components/Home/HomeHero';
import { OrgBranchList } from '../components/Home/OrgBranchList';
import { HomeOverview } from '../components/Home/HomeOverview';
import { HomeFaqSection } from '../components/Home/HomeFaqSection';
import { HomeClosingCta } from '../components/Home/HomeClosingCta';

const HOME_PAGE_TITLE = 'Simulador de salário do PJU e do MPU | Salário do Servidor';

export default function Home() {
  const location = useLocation();
  // A lista de reserva abre a página completa; o catálogo do banco a substitui em seguida.
  const [catalogItems, setCatalogItems] = useState(FALLBACK_PUBLIC_ORG_CATALOG);
  const workplaces = useMemo(() => buildWorkplaces(catalogItems), [catalogItems]);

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
    listRawPublicOrgCatalog().then((catalog) => {
      if (active) setCatalogItems(catalog);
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
      <HomeHero workplaces={workplaces} onShowAll={() => scrollToSection('simulators-section')} />

      <HomeSimulationModes />

      <OrgBranchList workplaces={workplaces} />

      <HomeOverview />

      <HomeFaqSection />

      <HomeClosingCta onChooseOrg={() => scrollToSection('simulators-section')} />
    </div>
  );
}
