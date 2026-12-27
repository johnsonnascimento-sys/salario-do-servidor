import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { configService } from '../../services/config/ConfigService';
import type { AdjustmentScheduleConfig, PowerConfig } from '../../services/config/types';
import { StateCivilPositionTable } from './StateCivilPositionTable';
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
  const [selectedScheduleDate, setSelectedScheduleDate] = useState<string>('');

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

  const {
    cargos,
    salarySource,
    activeFactor,
    activeValidFrom,
    futureEntries,
    selectedEntry,
    selectedFactor,
    selectedValidFrom,
    gratRate,
    gratLabel,
    benefits,
  } = useMemo(() => {
    if (!config) {
      return {
        cargos: [] as string[],
        salarySource: {} as Record<string, Record<string, number>>,
        activeFactor: 1,
        activeValidFrom: undefined as string | undefined,
        futureEntries: [] as Array<AdjustmentScheduleConfig[string] & { cumulativeFactor: number }>,
        selectedEntry: undefined as (AdjustmentScheduleConfig[string] & { cumulativeFactor: number }) | undefined,
        selectedFactor: 1,
        selectedValidFrom: undefined as string | undefined,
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
    const allSchedule = Object.values<AdjustmentScheduleConfig[string]>(config.adjustment_schedule ?? {})
      .filter(entry => entry.date && Number.isFinite(entry.percentage))
      .sort((a, b) => a.date.localeCompare(b.date));

    const activeSchedule = allSchedule.filter(
      entry =>
        entry.date <= today &&
        !entry.vetoed &&
        entry.status !== 'vetoed' &&
        entry.status !== 'projected'
    );
    const activeFactor = activeSchedule.reduce((value, entry) => value * (1 + entry.percentage), 1);
    const activeValidFrom =
      [...activeSchedule].reverse().find(entry => entry.percentage !== 0)?.date ?? activeSchedule[0]?.date;

    const latestActiveDate = activeSchedule[activeSchedule.length - 1]?.date ?? '';
    const futureEntries = allSchedule
      .filter(
        entry =>
          entry.date > latestActiveDate &&
          (entry.percentage !== 0 || entry.vetoed || entry.status === 'vetoed' || entry.status === 'projected')
      )
      .map(entry => {
        const cumulativeFactor = allSchedule
          .filter(item => item.date <= entry.date)
          .reduce((value, item) => value * (1 + item.percentage), 1);
        return { ...entry, cumulativeFactor };
      });

    const selectedEntry = selectedScheduleDate
      ? futureEntries.find(entry => entry.date === selectedScheduleDate)
      : undefined;
    const selectedFactor = selectedEntry ? selectedEntry.cumulativeFactor : activeFactor;
    const selectedValidFrom = selectedEntry ? selectedEntry.date : activeValidFrom;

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
      activeFactor,
      activeValidFrom,
      futureEntries,
      selectedEntry,
      selectedFactor,
      selectedValidFrom,
      gratRate: rate,
      gratLabel: label,
      benefits: {
        alim: currentBenefit(config.benefits?.auxilio_alimentacao, today),
        preEscolar: currentBenefit(config.benefits?.auxilio_preescolar, today),
      },
    };
  }, [config, powerName, selectedScheduleDate]);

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
  const isMilitary = Boolean(config.military_payroll_rules);
  // Na folha civil estadual a tabela traz só o padrão; as demais parcelas saem por cargo.
  const isStateCivil = Boolean(config.state_civil_payroll_rules);
  const showTotal = !isStateCivil;
  if (isStateCivil) cargos.sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }));
  const entries = Object.entries(salarySource[selectedCargo] ?? {});
  // O banco não preserva a ordem dos postos: na folha militar, do maior para o menor padrão.
  if (isMilitary) entries.sort(([, a], [, b]) => Number(b) - Number(a));

  const salaryTable = (
    <section className="my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 bg-neutral-50 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950/60">
        <div>
          {title && <h3 className="text-body-lg font-extrabold text-brand-ink dark:text-white">{title}</h3>}
          {selectedValidFrom && (
            <p className="mt-0.5 text-body-sm text-neutral-600 dark:text-neutral-400">
              Vencimentos a partir de {formatValidityDate(selectedValidFrom)}
              {selectedEntry && (selectedEntry.vetoed || selectedEntry.status === 'vetoed' || selectedEntry.status === 'projected') ? (
                <>
                  {' · '}
                  <span className="font-semibold text-brand-blue dark:text-brand-sky">
                    Parcela futura ({formatPercentRate(selectedEntry.percentage, 'ratio')})
                  </span>
                </>
              ) : null}
            </p>
          )}
          {selectedEntry && (selectedEntry.veto_reference || selectedEntry.status_source) && (
            <p className="mt-0.5 text-caption text-neutral-500 dark:text-neutral-400">
              {selectedEntry.veto_reference ? `${selectedEntry.veto_reference.split('—')[0].trim()} · ` : ''}
              {selectedEntry.status_source && /^https:\/\//i.test(selectedEntry.status_source) ? (
                <a
                  href={selectedEntry.status_source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-brand-blue dark:hover:text-brand-sky"
                >
                  Consultar fonte oficial
                </a>
              ) : (
                <a
                  href="https://www.congressonacional.leg.br/materias/vetos/-/veto/detalhe/17869"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-brand-blue dark:hover:text-brand-sky"
                >
                  Consultar Veto 45/2025 no Congresso Nacional
                </a>
              )}
            </p>
          )}
          {gratRate > 0 && (
            <p className="mt-0.5 text-body-sm text-neutral-600 dark:text-neutral-400">
              {gratLabel}: {formatPercentRate(gratRate, 'ratio')}
            </p>
          )}
        </div>
      </div>

      {futureEntries.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-neutral-100 bg-neutral-50/40 px-5 py-3 dark:border-neutral-800 dark:bg-neutral-900/40">
          <span className="mr-1 text-caption font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
            Vigência:
          </span>
          <button
            type="button"
            onClick={() => setSelectedScheduleDate('')}
            className={`rounded-full px-3.5 py-1.5 text-body-sm font-semibold transition-colors ${
              !selectedEntry
                ? 'bg-brand-ink text-white dark:bg-white dark:text-neutral-950'
                : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700'
            }`}
          >
            Vigente{activeValidFrom ? ` (${formatValidityDate(activeValidFrom).slice(3)})` : ''}
          </button>
          {futureEntries.map(entry => {
            const active = selectedEntry?.date === entry.date;
            const dateLabel = formatValidityDate(entry.date).slice(3);
            const pctLabel = entry.percentage ? ` (+${formatPercentRate(entry.percentage, 'ratio')})` : '';
            return (
              <button
                key={entry.date}
                type="button"
                onClick={() => setSelectedScheduleDate(entry.date)}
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
      )}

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
              <th className="px-5 py-3">{isMilitary ? 'Posto / graduação' : isStateCivil ? 'Grau ou nível' : 'Classe / Padrão'}</th>
              <th className="px-5 py-3 text-right">{isStateCivil ? 'Padrão' : 'Vencimento Básico'}</th>
              {gratRate > 0 && <th className="px-5 py-3 text-right">{gratLabel}</th>}
              {showTotal && <th className="px-5 py-3 text-right">Total Base</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {entries.map(([padrao, rawBase]) => {
              const vbCents = Math.round((Number(rawBase) * selectedFactor + Number.EPSILON) * 100);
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
                  {showTotal && (
                    <td className="px-5 py-2.5 text-right font-mono font-bold text-brand-ink dark:text-white">
                      {formatBRL((vbCents + gratCents) / 100)}
                    </td>
                  )}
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

  if (!isStateCivil) return salaryTable;
  return (
    <>
      <StateCivilPositionTable powerConfig={config} powerName={powerName} today={brazilianDate()} />
      {salaryTable}
    </>
  );
};
