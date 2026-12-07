import React from 'react';
import { ArrowRight, Calculator } from 'lucide-react';

interface HomeHeroProps {
  onStartSimulation: () => void;
  onExploreFeatures: () => void;
}

export const HomeHero: React.FC<HomeHeroProps> = ({
  onStartSimulation,
  onExploreFeatures,
}) => (
  <main className="relative overflow-hidden bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 min-h-[82vh] flex items-center">
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute top-20 left-10 w-72 h-72 bg-secondary/30 rounded-full blur-3xl animate-pulse" />
      <div
        className="absolute bottom-20 right-10 w-96 h-96 bg-secondary-500/20 rounded-full blur-3xl animate-pulse"
        style={{ animationDelay: '1s' }}
      />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-secondary-500/10 rounded-full blur-3xl" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:60px_60px]" />
    </div>

    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        <div className="text-left">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 dark:bg-neutral-900/40 backdrop-blur-sm border border-white/10 text-body-xs font-semibold uppercase tracking-widest mb-8 text-success-400">
            <span className="w-2 h-2 rounded-full bg-success-400 animate-pulse" />
            Atualizado: Tabelas 2025/2026
          </div>

          <h1 className="text-display-lg md:text-7xl font-black text-white tracking-tight mb-6 leading-[1.05]">
            Simule seu
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-secondary via-secondary-400 to-secondary-400">
              salário real.
            </span>
          </h1>

          <p className="text-body-xl md:text-h4 text-neutral-300 mb-10 leading-relaxed max-w-xl">
            Cálculos precisos baseados na legislação vigente. Progressões, benefícios, descontos e projeções futuras em um só lugar.
          </p>

          <div className="flex flex-col sm:flex-row gap-4">
            <button
              type="button"
              onClick={onStartSimulation}
              className="group relative bg-gradient-to-r from-secondary to-secondary-500 text-white px-8 py-4 rounded-2xl font-bold text-body-xl transition-all shadow-2xl shadow-secondary/25 flex items-center justify-center gap-3 hover:shadow-secondary/40 hover:scale-[1.02]"
            >
              <span className="relative z-10 flex items-center gap-3">
                Começar Simulação <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </span>
            </button>
            <button
              type="button"
              onClick={onExploreFeatures}
              className="bg-white/5 backdrop-blur-sm border border-white/10 text-white px-8 py-4 rounded-2xl font-bold text-body-xl transition-all hover:bg-white/10 dark:bg-neutral-900/40 dark:hover:bg-neutral-900/60 flex items-center justify-center gap-3"
            >
              Recursos Exclusivos
            </button>
          </div>

          <div className="flex gap-8 mt-12 pt-8 border-t border-white/10">
            <div>
              <div className="text-h3 font-black text-white">100%</div>
              <div className="text-body-xs text-neutral-400 uppercase tracking-wider">Gratuito</div>
            </div>
            <div>
              <div className="text-h3 font-black text-white">2026</div>
              <div className="text-body-xs text-neutral-400 uppercase tracking-wider">Tabelas Atualizadas</div>
            </div>
            <div>
              <div className="text-h3 font-black text-white">Real</div>
              <div className="text-body-xs text-neutral-400 uppercase tracking-wider">Precisão</div>
            </div>
          </div>
        </div>

        <div className="relative hidden lg:block">
          <div className="absolute -inset-4 bg-gradient-to-r from-secondary/40 to-secondary-500/40 rounded-3xl blur-2xl opacity-40" />
          <div className="relative bg-white/5 dark:bg-neutral-900/40 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-secondary to-secondary-500 flex items-center justify-center">
                  <Calculator className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="text-white font-bold">Simulação de Salário</div>
                  <div className="text-body-xs text-neutral-400">Janeiro/2026</div>
                </div>
              </div>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex justify-between items-center py-2">
                <span className="text-neutral-300 text-body">Vencimento Básico</span>
                <span className="text-white font-semibold">R$ 8.529,65</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-neutral-300 text-body">Gratificação (GAJ)</span>
                <span className="text-success-400 font-semibold">+ R$ 5.117,79</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-neutral-300 text-body">Adicional de Qualificação</span>
                <span className="text-success-400 font-semibold">+ R$ 1.364,74</span>
              </div>
              <div className="flex justify-between items-center py-2 border-t border-white/10 pt-4">
                <span className="text-neutral-300 text-body">PSS (Previdência)</span>
                <span className="text-error-400 font-semibold">- R$ 1.650,44</span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-neutral-300 text-body">Imposto de Renda</span>
                <span className="text-error-400 font-semibold">- R$ 2.411,42</span>
              </div>
            </div>

            <div className="bg-gradient-to-r from-secondary/20 to-secondary-500/20 rounded-2xl p-6 border border-secondary/30">
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-body-xs font-bold text-neutral-300 uppercase tracking-wider block mb-1">Líquido Estimado</span>
                  <span className="text-body text-neutral-300">Valor a receber</span>
                </div>
                <span className="text-h2 font-black text-transparent bg-clip-text bg-gradient-to-r from-secondary to-secondary-400">R$ 10.950,32</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>
);
