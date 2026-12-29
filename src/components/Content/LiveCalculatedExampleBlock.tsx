import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calculator, Sparkles } from 'lucide-react';
import type { LiveExampleScenario } from '../../content/types';
import { configService, OrgComingSoonError } from '../../services/config/ConfigService';
import { stateCivilBaseState } from '../../services/compare/stateCivilComparison';
import { mapEffectiveConfigToCourtConfig } from '../../services/config/mapEffectiveConfig';
import { mapStateToAgencyParams } from '../../services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../../services/agency/engine/AgencyCalculationEngine';
import type { CalculatorState } from '../../types/calculatorState';
import type { CourtConfig } from '../../types/config';
import type { StateCivilPayrollMemory } from '../../types/stateCivilPayroll';
import { brazilianDate, formatBRL, formatPercentRate, formatValidityDate } from './formatters';
import { formatCompetence } from '../../services/agency/adapters/stateCivilStateToParams';
import { buildExampleCalculatorState } from './liveExampleState';
import { pensionRegimeAssumption } from '../../utils/pensionRegimeStatus';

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
  stateCivil?: StateCivilPayrollMemory;
}

export const LiveCalculatedExampleBlock: React.FC<LiveCalculatedExampleBlockProps> = ({ scenario }) => {
  const [courtConfig, setCourtConfig] = useState<CourtConfig | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<number | null>(null);
  const [summary, setSummary] = useState<ComputedSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [comingSoon, setComingSoon] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setComingSoon(false);
    setSelectedPeriod(null);

    configService
      .getEffectiveConfig(scenario.orgSlug)
      .then((effective) => {
        if (!active) return;
        setCourtConfig(mapEffectiveConfigToCourtConfig(effective));
      })
      .catch((reason) => {
        if (!active) return;
        if (reason instanceof OrgComingSoonError) setComingSoon(true);
        else setError('Não foi possível mostrar este exemplo no momento.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [scenario.orgSlug]);

  const { activeValidFrom, futureEntries, selectedEntry } = useMemo(() => {
    const today = brazilianDate();
    const allSchedule = (courtConfig?.adjustment_schedule ?? [])
      .filter((entry) => entry.date && Number.isFinite(entry.percentage))
      .sort((a, b) => a.date.localeCompare(b.date));

    const activeSchedule = allSchedule.filter(
      (entry) =>
        entry.date <= today &&
        !entry.vetoed &&
        entry.status !== 'vetoed' &&
        entry.status !== 'projected'
    );
    const activeValidFrom =
      [...activeSchedule].reverse().find((entry) => entry.percentage !== 0)?.date ?? activeSchedule[0]?.date;
    const latestActiveDate = activeSchedule[activeSchedule.length - 1]?.date ?? '';

    const futureEntries = allSchedule.filter(
      (entry) =>
        entry.date > latestActiveDate &&
        (entry.percentage !== 0 || entry.vetoed || entry.status === 'vetoed' || entry.status === 'projected')
    );

    const selectedEntry =
      selectedPeriod !== null ? futureEntries.find((entry) => entry.period === selectedPeriod) : undefined;

    return { activeValidFrom, futureEntries, selectedEntry };
  }, [courtConfig, selectedPeriod]);

  useEffect(() => {
    if (!courtConfig) return;
    let active = true;
    setError(null);

    (async () => {
      try {
        // A folha civil estadual só calcula o mês que tem todas as tabelas.
        const calculatorState = courtConfig.stateCivilPayroll
          ? { ...stateCivilBaseState(courtConfig, brazilianDate()), ...scenario.stateOverrides }
          : buildExampleCalculatorState(scenario, courtConfig, brazilianDate(), selectedEntry?.period);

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
          stateCivil: result.breakdown?.stateCivilPayrollMemory,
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
  }, [courtConfig, scenario, selectedEntry]);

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

  if (comingSoon) {
    return (
      <div className="my-6 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 text-body text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
        <p className="font-bold text-brand-ink dark:text-white">{scenario.title}</p>
        <p className="mt-1">O simulador deste órgão está em desenvolvimento. O exemplo calculado aparece aqui quando ele for liberado.</p>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="my-6 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 text-body text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
        <p>{error ?? 'Exemplo indisponível no momento.'}</p>
        <Link
          to="/#simulators"
          className="mt-3 inline-flex items-center gap-2 text-body-sm font-bold text-brand-blue hover:underline dark:text-brand-sky"
        >
          Abrir no simulador <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  // Na folha civil estadual os auxílios são parcelas, e a previdência e o IAMSPE vêm dos descontos.
  const civil = summary.stateCivil;
  const regimeText = pensionRegimeAssumption(summary.calculatorState);
  const discountOf = (...ids: string[]) =>
    (civil?.discounts ?? []).filter((item) => ids.includes(item.id)).reduce((total, item) => total + Math.round(item.amount * 100), 0) / 100;
  const civilAid = (civil?.parcels ?? [])
    .filter((item) => item.origin === 'auxilio').reduce((total, item) => total + Math.round(item.amount * 100), 0) / 100;
  const metrics = [
    { label: 'Bruto (com benefícios)', value: formatBRL(summary.grossSalary), tone: 'text-brand-ink dark:text-white' },
    { label: 'Benefícios', value: formatBRL(civil ? civilAid : summary.totalBenefits), tone: 'text-success-700 dark:text-success-400' },
    civil
      ? { label: 'Previdência', value: formatBRL(discountOf('spprev', 'inss', 'previdencia_complementar')), tone: 'text-error-700 dark:text-error-400' }
      : { label: summary.calculatorState.military ? 'SPPREV (Previdência)' : 'PSS (Previdência)', value: formatBRL(summary.pss), tone: 'text-error-700 dark:text-error-400' },
    ...(civil ? [{ label: 'IAMSPE (assistência médica)', value: formatBRL(discountOf('iamspe', 'iamspe_beneficiarios', 'iamspe_agregados')), tone: 'text-error-700 dark:text-error-400' }] : []),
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

      {futureEntries.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary-100 bg-white/50 px-5 py-3 dark:border-neutral-800 dark:bg-neutral-900/40">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-caption font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Vigência:
            </span>
            <button
              type="button"
              onClick={() => setSelectedPeriod(null)}
              className={`rounded-full px-3.5 py-1.5 text-body-sm font-semibold transition-colors ${
                !selectedEntry
                  ? 'bg-brand-ink text-white dark:bg-white dark:text-neutral-950'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
              }`}
            >
              Vigente{activeValidFrom ? ` (${formatValidityDate(activeValidFrom).slice(3)})` : ''}
            </button>
            {futureEntries.map((entry) => {
              const active = selectedEntry?.period === entry.period;
              const dateLabel = formatValidityDate(entry.date).slice(3);
              const pctLabel = entry.percentage ? ` (+${formatPercentRate(entry.percentage, 'ratio')})` : '';
              return (
                <button
                  key={entry.period}
                  type="button"
                  onClick={() => setSelectedPeriod(entry.period)}
                  className={`rounded-full px-3.5 py-1.5 text-body-sm font-semibold transition-colors ${
                    active
                      ? 'bg-brand-ink text-white dark:bg-white dark:text-neutral-950'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
                  }`}
                >
                  {dateLabel}{pctLabel}
                </button>
              );
            })}
          </div>
          {selectedEntry && (selectedEntry.veto_reference || selectedEntry.status_source) && (
            <p className="text-caption text-neutral-500 dark:text-neutral-400">
              {selectedEntry.veto_reference ? `${selectedEntry.veto_reference.split('—')[0].trim()} · ` : ''}
              <a
                href={
                  selectedEntry.status_source && /^https:\/\//i.test(selectedEntry.status_source)
                    ? selectedEntry.status_source
                    : 'https://www.congressonacional.leg.br/materias/vetos/-/veto/detalhe/17869'
                }
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-brand-blue dark:hover:text-brand-sky"
              >
                Fonte oficial
              </a>
            </p>
          )}
        </div>
      )}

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
            {metric.highlight && regimeText && <p className="mt-1 text-caption text-neutral-600 dark:text-neutral-400">{regimeText}</p>}
          </div>
        ))}
      </div>

      {civil && (
        <p className="px-5 pb-4 text-body-sm text-neutral-600 dark:text-neutral-400">
          Folha de {formatCompetence(civil.competence)}.
          {!civil.definitive && ' Há regras ainda não confirmadas: o líquido é uma estimativa.'}
          {civil.ceiling && civil.ceiling.amount > 0 && ' O abate-teto é só uma estimativa e não reduz o líquido.'}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary-100 bg-white/70 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950/40">
        <p className="text-caption text-neutral-500 dark:text-neutral-400">
          Use o simulador para informar seus adicionais, sua função e seus dependentes.
        </p>
        <Link
          to={scenario.ctaTo ?? '/#simulators'}
          state={scenario.ctaTo?.startsWith('/simulador/') ? { restoreSnapshot: { calculatorState: summary.calculatorState } } : undefined}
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
