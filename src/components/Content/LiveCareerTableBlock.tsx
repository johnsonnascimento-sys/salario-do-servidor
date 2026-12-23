import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Database } from 'lucide-react';
import { configService } from '../../services/config/ConfigService';
import type { PowerConfig } from '../../services/config/types';
import { formatBRL, formatPercentRate, pickLatestRecordKey } from './formatters';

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

  const { cargos, salarySource, latestScheduleFactor, gratRate, gratLabel, benefits } = useMemo(() => {
    if (!config) {
      return {
        cargos: [] as string[],
        salarySource: {} as Record<string, Record<string, number>>,
        latestScheduleFactor: 1,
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

    const scheduleEntries = Object.values(config.adjustment_schedule ?? {}) as Array<{
      vetoed?: boolean;
      status?: string;
      percentage?: number;
    }>;
    const validScheduleEntries = scheduleEntries.filter(
      (entry) => !entry.vetoed && entry.status !== 'vetoed' && typeof entry.percentage === 'number'
    );
    const maxFactor = validScheduleEntries.reduce(
      (acc, entry) => Math.max(acc, 1 + (entry.percentage ?? 0)),
      1
    );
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

    const alimKey = pickLatestRecordKey(Object.keys(config.benefits?.auxilio_alimentacao ?? {}));
    const preKey = pickLatestRecordKey(Object.keys(config.benefits?.auxilio_preescolar ?? {}));

    return {
      cargos: Object.keys(normalized),
      salarySource: normalized,
      latestScheduleFactor: validScheduleEntries.length > 0 ? maxFactor : 1,
      gratRate: rate,
      gratLabel: label,
      benefits: {
        alim: alimKey ? config.benefits?.auxilio_alimentacao?.[alimKey] : undefined,
        preEscolar: preKey ? config.benefits?.auxilio_preescolar?.[preKey] : undefined,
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
          <p className="mt-0.5 text-body-sm text-neutral-600 dark:text-neutral-400">
            Poder: <strong>{powerName}</strong>
            {gratRate > 0 ? ` · ${gratLabel}: ${formatPercentRate(gratRate)}` : ''}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-caption font-semibold text-primary-800 dark:bg-primary-900/30 dark:text-primary-300">
          <Database className="h-3.5 w-3.5" aria-hidden="true" />
          Dados vivos
        </span>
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
              const vb = Number(rawBase) * latestScheduleFactor;
              const grat = gratRate > 0 ? vb * gratRate : 0;
              return (
                <tr key={padrao} className="hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40">
                  <td className="px-5 py-2.5 font-semibold text-neutral-900 dark:text-neutral-100">{padrao}</td>
                  <td className="px-5 py-2.5 text-right font-mono text-neutral-700 dark:text-neutral-300">
                    {formatBRL(vb)}
                  </td>
                  {gratRate > 0 && (
                    <td className="px-5 py-2.5 text-right font-mono text-neutral-700 dark:text-neutral-300">
                      {formatBRL(grat)}
                    </td>
                  )}
                  <td className="px-5 py-2.5 text-right font-mono font-bold text-brand-ink dark:text-white">
                    {formatBRL(vb + grat)}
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
