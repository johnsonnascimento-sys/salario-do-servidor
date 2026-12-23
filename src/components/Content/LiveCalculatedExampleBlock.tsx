import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, Sparkles } from 'lucide-react';
import type { LiveExampleScenario } from '../../content/types';
import { configService } from '../../services/config/ConfigService';
import { mapEffectiveConfigToCourtConfig } from '../../services/config/mapEffectiveConfig';
import { mapStateToAgencyParams } from '../../services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../../services/agency/engine/AgencyCalculationEngine';
import { INITIAL_STATE } from '../../types/initialState';
import type { CalculatorState } from '../../types/calculatorState';
import { brazilianDate, formatBRL } from './formatters';

interface LiveCalculatedExampleBlockProps {
  scenario: LiveExampleScenario;
}

interface ComputedSummary {
  grossSalary: number;
  totalBenefits: number;
  pss: number;
  irrf: number;
  totalDeductions: number;
  netSalary: number;
  calculatorState: CalculatorState;
}

export const LiveCalculatedExampleBlock: React.FC<LiveCalculatedExampleBlockProps> = ({ scenario }) => {
  const [summary, setSummary] = useState<ComputedSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const effective = await configService.getEffectiveConfig(scenario.orgSlug);
        const courtConfig = mapEffectiveConfigToCourtConfig(effective);
        const today = brazilianDate();
        const validPeriods = (courtConfig.adjustment_schedule ?? [])
          .filter((entry) => entry.date && entry.date <= today && !entry.vetoed &&
            entry.status !== 'vetoed' && entry.status !== 'projected')
          .map((entry) => entry.period);
        const latestPeriod = validPeriods.length > 0 ? Math.max(...validPeriods) : 0;

        const calculatorState: CalculatorState = {
          ...INITIAL_STATE,
          periodo: latestPeriod,
          ...scenario.stateOverrides,
        };

        const params = mapStateToAgencyParams(calculatorState, scenario.orgSlug, courtConfig);
        const engine = new AgencyCalculationEngine();
        const result = await engine.calculateTotal(params);

        if (!active) return;
        setSummary({
          grossSalary: Number(result.totalGross ?? result.breakdown?.baseTotal ?? 0),
          totalBenefits: Number(result.totalBenefits ?? 0),
          pss: Number(result.breakdown?.pss ?? 0),
          irrf: Number(result.breakdown?.irrf ?? 0),
          totalDeductions: Number(result.totalDeductions ?? 0),
          netSalary: Number(result.netSalary ?? 0),
          calculatorState,
        });
      } catch {
        if (active) setError('Não foi possível mostrar este exemplo no momento.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [scenario]);

  if (loading) {
    return (
      <div className="my-6 rounded-2xl border border-primary-200 bg-primary-50/40 p-6 dark:border-primary-900/50 dark:bg-primary-950/20">
        <div className="h-5 w-64 animate-pulse rounded bg-primary-200/60 dark:bg-primary-900/40" />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-white/80 dark:bg-neutral-900/60" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="my-6 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 text-body text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
        <p>{error ?? 'Exemplo indisponível no momento.'}</p>
        <Link
          to={`/simulador/${scenario.orgSlug}`}
          className="mt-3 inline-flex items-center gap-2 text-body-sm font-bold text-brand-blue hover:underline dark:text-brand-sky"
        >
          Abrir no simulador <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const metrics = [
    { label: 'Bruto (com benefícios)', value: formatBRL(summary.grossSalary), tone: 'text-brand-ink dark:text-white' },
    { label: 'Benefícios', value: formatBRL(summary.totalBenefits), tone: 'text-success-700 dark:text-success-400' },
    { label: 'PSS (Previdência)', value: formatBRL(summary.pss), tone: 'text-error-700 dark:text-error-400' },
    { label: 'IRRF', value: formatBRL(summary.irrf), tone: 'text-error-700 dark:text-error-400' },
    { label: 'Total de descontos', value: formatBRL(summary.totalDeductions), tone: 'text-error-700 dark:text-error-400' },
    { label: 'Salário líquido estimado', value: formatBRL(summary.netSalary), tone: 'text-primary-800 dark:text-primary-300', highlight: true },
  ];

  return (
    <section className="my-6 overflow-hidden rounded-2xl border border-primary-200 bg-gradient-to-br from-primary-50/70 via-white to-secondary-50/50 shadow-sm dark:border-primary-900/60 dark:from-neutral-900 dark:via-neutral-900 dark:to-primary-950/30">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-primary-100 px-5 py-4 dark:border-neutral-800">
        <div>
          <span className="inline-flex items-center gap-1.5 text-caption font-bold uppercase tracking-wider text-primary-700 dark:text-primary-300">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Exemplo de contracheque
          </span>
          <h3 className="mt-1 text-h4 font-extrabold text-brand-ink dark:text-white">{scenario.title}</h3>
          <p className="mt-1 text-body-sm text-neutral-600 dark:text-neutral-400">{scenario.subtitle}</p>
        </div>
        <span className="rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 text-caption font-semibold text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
          Beta
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className={`rounded-xl border p-3.5 ${
              metric.highlight
                ? 'border-primary-300 bg-primary-50 dark:border-primary-700 dark:bg-primary-900/30'
                : 'border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950/60'
            }`}
          >
            <p className="text-caption font-semibold text-neutral-500 dark:text-neutral-400">{metric.label}</p>
            <p className={`mt-1 font-mono text-body-lg font-extrabold ${metric.tone}`}>{metric.value}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary-100 bg-white/70 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950/40">
        <p className="text-caption text-neutral-500 dark:text-neutral-400">
          Use o simulador para informar seus adicionais, sua função e seus dependentes.
        </p>
        <Link
          to={`/simulador/${scenario.orgSlug}`}
          state={{ restoreSnapshot: { calculatorState: summary.calculatorState } }}
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-blue px-5 py-2.5 text-body-sm font-bold text-white transition-colors hover:bg-secondary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
        >
          <Calculator className="h-4 w-4" aria-hidden="true" />
          <span>{scenario.ctaLabel ?? 'Abrir este cenário no Simulador'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
};
