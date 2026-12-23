import React, { useEffect, useState } from 'react';
import { AlertCircle, Database } from 'lucide-react';
import { configService } from '../../services/config/ConfigService';
import type { GlobalConfig } from '../../services/config/types';
import { formatBRL, formatPercentRate, formatValidityDate, pickLatestRecordKey } from './formatters';

interface LiveTaxTableBlockProps {
  table: 'irrf' | 'pss';
  title?: string;
  caption?: string;
}

export const LiveTaxTableBlock: React.FC<LiveTaxTableBlockProps> = ({ table, title, caption }) => {
  const [config, setConfig] = useState<GlobalConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    configService
      .getGlobalConfig()
      .then((data) => {
        if (active) setConfig(data);
      })
      .catch(() => {
        if (active) setError('Não foi possível carregar a tabela vigente agora. Tente novamente em instantes.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="my-6 rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="h-5 w-48 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        <div className="mt-4 space-y-2.5">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-9 w-full animate-pulse rounded bg-neutral-100 dark:bg-neutral-800/70" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !config) {
    return (
      <div className="my-6 flex items-start gap-3 rounded-2xl border border-warning-200 bg-warning-50 p-5 text-warning-800 dark:border-warning-800/60 dark:bg-warning-900/20 dark:text-warning-200">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p className="text-body">{error ?? 'Tabela indisponível no momento.'}</p>
      </div>
    );
  }

  if (table === 'irrf') {
    const irKey = pickLatestRecordKey(Object.keys(config.ir_deduction ?? {}));
    const irEntry = irKey ? config.ir_deduction[irKey] : undefined;
    if (!irEntry) {
      return null;
    }
    const simplifiedDiscount = (irEntry.payroll as { simplifiedMonthlyDiscount?: number } | undefined)
      ?.simplifiedMonthlyDiscount;

    return (
      <section className="my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-neutral-50 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950/60">
          <div>
            {title && <h3 className="text-body-lg font-extrabold text-brand-ink dark:text-white">{title}</h3>}
            <p className="mt-0.5 text-body-sm text-neutral-600 dark:text-neutral-400">
              Tabela ativa: <strong>{irKey}</strong>
              {irEntry.valid_from ? ` · Vigência desde ${formatValidityDate(irEntry.valid_from)}` : ''}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-caption font-semibold text-primary-800 dark:bg-primary-900/30 dark:text-primary-300">
            <Database className="h-3.5 w-3.5" aria-hidden="true" />
            Dados vivos
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-body">
            <thead className="border-b border-neutral-200 bg-neutral-50/70 text-body-sm font-bold text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
              <tr>
                <th className="px-5 py-3">Base de cálculo mensal</th>
                <th className="px-5 py-3 text-right">Alíquota</th>
                <th className="px-5 py-3 text-right">Parcela a deduzir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {(irEntry.brackets ?? []).map((bracket, idx) => {
                const isFirst = idx === 0 && bracket.min <= 0.01;
                const rangeLabel =
                  bracket.max === null || !Number.isFinite(bracket.max)
                    ? `Acima de ${formatBRL(bracket.min)}`
                    : isFirst
                      ? `Até ${formatBRL(bracket.max)}`
                      : `De ${formatBRL(bracket.min)} até ${formatBRL(bracket.max)}`;
                return (
                  <tr key={idx} className="hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40">
                    <td className="px-5 py-3 font-medium text-neutral-900 dark:text-neutral-100">{rangeLabel}</td>
                    <td className="px-5 py-3 text-right font-mono font-semibold text-brand-ink dark:text-white">
                      {bracket.rate === 0 ? 'Isento' : formatPercentRate(bracket.rate)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-neutral-700 dark:text-neutral-300">
                      {bracket.deduction === 0 ? '—' : formatBRL(bracket.deduction)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 border-t border-neutral-200 bg-neutral-50/60 px-5 py-4 text-body-sm sm:grid-cols-2 dark:border-neutral-800 dark:bg-neutral-950/40">
          <div>
            <span className="text-neutral-500 dark:text-neutral-400">Dedução por dependente:</span>{' '}
            <strong className="font-mono text-brand-ink dark:text-white">
              {formatBRL(config.dependent_deduction)}
            </strong>
          </div>
          {typeof simplifiedDiscount === 'number' && simplifiedDiscount > 0 && (
            <div>
              <span className="text-neutral-500 dark:text-neutral-400">Desconto simplificado mensal:</span>{' '}
              <strong className="font-mono text-brand-ink dark:text-white">
                {formatBRL(simplifiedDiscount)}
              </strong>
            </div>
          )}
        </div>

        {(caption || irEntry.reference) && (
          <p className="border-t border-neutral-100 px-5 py-3 text-caption text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
            {[caption, irEntry.reference].filter(Boolean).join(' · ')}
          </p>
        )}
      </section>
    );
  }

  const pssKey = pickLatestRecordKey(Object.keys(config.pss_tables ?? {}));
  const pssEntry = pssKey ? config.pss_tables[pssKey] : undefined;
  if (!pssEntry) {
    return null;
  }
  const latestRgps = config.rgps_tables?.versions
    ?.slice()
    .sort((a, b) => b.valid_from.localeCompare(a.valid_from))[0];
  const rgpsCeiling = latestRgps?.teto ?? pssEntry.ceiling;

  return (
    <section className="my-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-neutral-50 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-950/60">
        <div>
          {title && <h3 className="text-body-lg font-extrabold text-brand-ink dark:text-white">{title}</h3>}
          <p className="mt-0.5 text-body-sm text-neutral-600 dark:text-neutral-400">
            Tabela ativa: <strong>{pssKey}</strong>
            {latestRgps?.valid_from ? ` · RGPS desde ${formatValidityDate(latestRgps.valid_from)}` : ''}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-caption font-semibold text-primary-800 dark:bg-primary-900/30 dark:text-primary-300">
          <Database className="h-3.5 w-3.5" aria-hidden="true" />
          Dados vivos
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-body">
          <thead className="border-b border-neutral-200 bg-neutral-50/70 text-body-sm font-bold text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
            <tr>
              <th className="px-5 py-3">Faixa da base de contribuição</th>
              <th className="px-5 py-3 text-right">Alíquota nominal da faixa</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {(pssEntry.rates ?? []).map((tier, idx) => {
              const isFirst = idx === 0 && tier.min <= 0.01;
              const rangeLabel =
                tier.max === null || !Number.isFinite(tier.max)
                  ? `Acima de ${formatBRL(tier.min)}`
                  : isFirst
                    ? `Até ${formatBRL(tier.max)}`
                    : `De ${formatBRL(tier.min)} até ${formatBRL(tier.max)}`;
              return (
                <tr key={idx} className="hover:bg-neutral-50/80 dark:hover:bg-neutral-800/40">
                  <td className="px-5 py-3 font-medium text-neutral-900 dark:text-neutral-100">{rangeLabel}</td>
                  <td className="px-5 py-3 text-right font-mono font-semibold text-brand-ink dark:text-white">
                    {formatPercentRate(tier.rate)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="border-t border-neutral-200 bg-neutral-50/60 px-5 py-4 text-body-sm dark:border-neutral-800 dark:bg-neutral-950/40">
        <span className="text-neutral-500 dark:text-neutral-400">Teto do RGPS (limite do RPPS no regime RPC):</span>{' '}
        <strong className="font-mono text-brand-ink dark:text-white">{formatBRL(rgpsCeiling)}</strong>
      </div>

      {(caption || latestRgps?.source) && (
        <p className="border-t border-neutral-100 px-5 py-3 text-caption text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          {[caption, latestRgps?.source].filter(Boolean).join(' · ')}
        </p>
      )}
    </section>
  );
};
