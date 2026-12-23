import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { configService } from '../../services/config/ConfigService';
import type { AdjustmentScheduleConfig, PowerConfig } from '../../services/config/types';
import { brazilianDate, formatBRL, formatPercentRate, formatValidityDate } from './formatters';
import { MONTH_TOKEN_TO_INDEX } from '../../utils/referenceDateUtils';

function currentBenefit(values: Record<string, number> | undefined, today: string) {
  return Object.entries(values ?? {}).flatMap(([key, value]) => {
    const parts = key.match(/^(\d{4})_([a-z]+)(\d{2})?$/i);
    if (!parts) return [];
    const month = MONTH_TOKEN_TO_INDEX[parts[2].toLowerCase()];
    if (!month) return [];
    return [{ date: `${parts[1]}-${String(month).padStart(2, '0')}-${parts[3] ?? '01'}`, value }];
  }).filter(entry => entry.date <= today).sort((a, b) => b.date.localeCompare(a.date))[0]?.value;
}

interface LiveCareerTableBlockProps {
  powerName: string;
  title?: string;
  caption?: string;
  defaultCargo?: string;
}

export const LiveCareerTableBlock: React.FC<LiveCareerTableBlockProps> = ({
  powerName,
  title,
  caption,
  defaultCargo,
}) => {
  const [config, setConfig] = useState<PowerConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCargo, setSelectedCargo] = useState<string>(defaultCargo ?? '');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    configService
      .getPowerConfig(powerName)
      .then((data) => {
        if (active) setConfig(data);
      })
      .catch(() => {
        if (active) setError(`Não foi possível carregar a tabela remuneratória de ${powerName} no momento.`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [powerName]);

  const { cargos, salarySource, latestScheduleFactor, salaryValidFrom, gratRate, gratLabel, benefits } = useMemo(() => {
    if (!config) {
      return {
        cargos: [] as string[],
        salarySource: {} as Record<string, Record<string, number>>,
        latestScheduleFactor: 1,
        salaryValidFrom: undefined,
        gratRate: 0,
        gratLabel: 'Gratificação',
        benefits: { alim: undefined as number | undefined, preEscolar: undefined as number | undefined },
      };
    }

    const rawSalary = (config.salary_bases as Record<string, any> | undefined)?.salario ?? config.salary_bases ?? {};
    const normalized: Record<string, Record<string, number>> = {};
    Object.entries(rawSalary).forEach(([key, value]) => {
      const lower = key.toLowerCase();
      if (lower === 'funcoes' || lower === 'funcoes_by_period') return;
      if (!value || typeof value !== 'object') return;
      normalized[key] = value as Record<string, number>;
    });

    const today = brazilianDate();
    const schedule = Object.values<AdjustmentScheduleConfig[string]>(config.adjustment_schedule ?? {})
      .filter(entry => entry.date && entry.date <= today && !entry.vetoed &&
        entry.status !== 'vetoed' && entry.status !== 'projected' && Number.isFinite(entry.percentage))
      .sort((a, b) => a.date.localeCompare(b.date));
    const factor = schedule.reduce((value, entry) => value * (1 + entry.percentage), 1);
    const salaryValidFrom = [...schedule].reverse().find(entry => entry.percentage !== 0)?.date ?? schedule[0]?.date;
    const isSubsidy = config.remuneration_model?.type === 'subsidy';
    const rate = isSubsidy
      ? 0
      : Number(
          config.remuneration_model?.activity_gratification_rate ??
            config.payroll_rules?.gaj_rate ??
            config.gratification_percentages?.gaj ??
            0
        );
    const label = config.remuneration_model?.gratification_label ?? (powerName === 'PJU' ? 'GAJ' : 'Gratificação');


    return {
      cargos: Object.keys(normalized),
      salarySource: normalized,
      latestScheduleFactor: factor,
      salaryValidFrom,
      gratRate: rate,
      gratLabel: label,
      benefits: {
        alim: currentBenefit(config.benefits?.auxilio_alimentacao, today),
        preEscolar: currentBenefit(config.benefits?.auxilio_preescolar, today),
      },
    };
  }, [config, powerName]);

  useEffect(() => {
    if (cargos.length > 0 && (!selectedCargo || !cargos.includes(selectedCargo))) {
      setSelectedCargo(defaultCargo && cargos.includes(defaultCargo) ? defaultCargo : cargos[0]);
    }
  }, [cargos, selectedCargo, defaultCargo]);

  if (loading) {
    return (
      <div className="my-6 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="h-5 w-56 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="mt-4 space-y-2.5">
          {[1, 2, 3, 4, 5].map((row) => (
            <div key={row} className="h-9 w-full animate-pulse rounded bg-neutral-100 dark:bg-neutral-800/70" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !config || cargos.length === 0) {
    return (
      <div className="my-6 flex items-start gap-3 rounded-2xl border border-warning-200 bg-warning-50 p-5 text-warning-800 dark:border-warning-800/60 dark:bg-warning-900/20 dark:text-warning-200">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="text-body">{error ?? 'Tabela salarial indisponível no momento.'}</p>
      </div>
    );
  }

  const cargoLabels = config.career_catalog?.cargo_labels ?? {};
  const entries = Object.entries(salarySource[selectedCargo] ?? {});

  return (
    <section className="my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-neutral-50 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950/60">
        <div>
          {title && <h3 className="text-body-lg font-extrabold text-brand-ink dark:text-white">{title}</h3>}
          {salaryValidFrom && (
            <p className="mt-0.5 text-body-sm text-neutral-600 dark:text-neutral-400">
              Vencimentos a partir de {formatValidityDate(salaryValidFrom)}
            </p>
          )}
          {gratRate > 0 && (
            <p className="mt-0.5 text-body-sm text-neutral-600 dark:text-neutral-400">
              {gratLabel}: {formatPercentRate(gratRate, 'ratio')}
            </p>
          )}
        </div>
      </div>

      {cargos.length > 1 && (
        <div className="flex flex-wrap gap-2 border-b border-neutral-100 px-5 py-3 dark:border-neutral-800">
          {cargos.map((cargo) => {
            const active = cargo === selectedCargo;
            const label = cargoLabels[cargo] ?? cargo.charAt(0).toUpperCase() + cargo.slice(1);
            return (
              <button
                key={cargo}
                type="button"
                onClick={() => setSelectedCargo(cargo)}
                className={`rounded-full px-3.5 py-1.5 text-body-sm font-semibold transition-colors ${
                  active
                    ? 'bg-brand-blue text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[460px] text-left text-body">
          <thead className="border-b border-neutral-200 bg-neutral-50/70 text-body-sm font-bold text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
            <tr>
              <th className="px-5 py-3">Classe / Padrão</th>
              <th className="px-5 py-3 text-right">Vencimento Básico</th>
              {gratRate > 0 && <th className="px-5 py-3 text-right">{gratLabel}</th>}
              <th className="px-5 py-3 text-right">Total Base</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {entries.map(([padrao, rawBase]) => {
              const vbCents = Math.round((Number(rawBase) * latestScheduleFactor + Number.EPSILON) * 100);
              const gratCents = Math.round(vbCents * gratRate);
              return (
                <tr key={padrao} className="hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40">
                  <td className="px-5 py-2.5 font-semibold text-neutral-900 dark:text-neutral-100">{padrao}</td>
                  <td className="px-5 py-2.5 text-right font-mono text-neutral-700 dark:text-neutral-300">
                    {formatBRL(vbCents / 100)}
                  </td>
                  {gratRate > 0 && (
                    <td className="px-5 py-2.5 text-right font-mono text-neutral-700 dark:text-neutral-300">
                      {formatBRL(gratCents / 100)}
                    </td>
                  )}
                  <td className="px-5 py-2.5 text-right font-mono font-bold text-brand-ink dark:text-white">
                    {formatBRL((vbCents + gratCents) / 100)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {(benefits.alim !== undefined || benefits.preEscolar !== undefined) && (
        <div className="grid gap-3 border-t border-neutral-200 bg-neutral-50/60 px-5 py-4 text-body-sm sm:grid-cols-2 dark:border-neutral-800 dark:bg-neutral-950/40">
          {benefits.alim !== undefined && (
            <div>
              <span className="text-neutral-500 dark:text-neutral-400">Auxílio-alimentação:</span>{' '}
              <strong className="font-mono text-brand-ink dark:text-white">{formatBRL(benefits.alim)}</strong>
            </div>
          )}
          {benefits.preEscolar !== undefined && (
            <div>
              <span className="text-neutral-500 dark:text-neutral-400">Assistência pré-escolar:</span>{' '}
              <strong className="font-mono text-brand-ink dark:text-white">{formatBRL(benefits.preEscolar)}</strong>
            </div>
          )}
        </div>
      )}

      {caption && (
        <p className="border-t border-neutral-100 px-5 py-3 text-caption text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          {caption}
        </p>
      )}
    </section>
  );
};
