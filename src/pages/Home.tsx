import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FileText, ShieldCheck, TrendingUp } from 'lucide-react';
import { HomeHero } from '../components/Home/HomeHero';
import { OrgCatalogSection } from '../components/Home/OrgCatalogSection';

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
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-900 font-sans text-neutral-900 dark:text-white selection:bg-secondary/20">
      <HomeHero
        onStartSimulation={() => scrollToSection('simulators-section')}
        onExploreFeatures={() => scrollToSection('features')}
      />

      <OrgCatalogSection />

      <section id="features" className="bg-neutral-50 dark:bg-neutral-900 py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-h2 font-black text-neutral-900 dark:text-white mb-4">Recursos Exclusivos</h2>
            <p className="text-neutral-600 dark:text-neutral-300">Algumas ferramentas avançadas disponíveis para assinantes.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white dark:bg-neutral-900 p-8 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
              <div className="w-14 h-14 bg-secondary-50 dark:bg-secondary-950/40 rounded-2xl flex items-center justify-center text-secondary mb-6">
                <TrendingUp className="w-7 h-7" />
              </div>
              <h3 className="text-h4 font-bold text-neutral-900 dark:text-white mb-3">Projeção de Carreira</h3>
              <p className="text-neutral-600 dark:text-neutral-300 leading-relaxed text-body">Visualize sua evolução salarial.</p>
            </div>

            <div className="bg-white dark:bg-neutral-900 p-8 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
              <div className="w-14 h-14 bg-success-50 dark:bg-success-950/40 rounded-2xl flex items-center justify-center text-success-600 mb-6">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h3 className="text-h4 font-bold text-neutral-900 dark:text-white mb-3">Cálculo Exato</h3>
              <p className="text-neutral-600 dark:text-neutral-300 leading-relaxed text-body">Algoritmos validados com tabelas oficiais.</p>
            </div>

            <div className="bg-white dark:bg-neutral-900 p-8 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
              <div className="w-14 h-14 bg-error-50 dark:bg-error-950/40 rounded-2xl flex items-center justify-center text-error-500 mb-6">
                <FileText className="w-7 h-7" />
              </div>
              <h3 className="text-h4 font-bold text-neutral-900 dark:text-white mb-3">Exportação PDF e Excel</h3>
              <p className="text-neutral-600 dark:text-neutral-300 leading-relaxed text-body">Gere holerites simulados em formatos profissionais.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
