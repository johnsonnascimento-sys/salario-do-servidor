import React, { useMemo, useState } from 'react';
import { AlertTriangle, Plus, RotateCcw, SlidersHorizontal, Trash2 } from 'lucide-react';
import type { CalculatorState, CourtConfig } from '../../../types';
import type { ConsignableLoanEntry, ConsignableLoanKind, ConsignableSliceUsage } from '../../../types/consignableMargin';
import { formatCurrency } from '../../../utils/calculations';
import { CONSIGNABLE_KIND_LABELS, createConsignableLoanEntry } from '../../../utils/consignableMarginState';
import {
  buildConsignableMarginComponentsFromState,
  computeConsignableMarginSummary,
  consignableMarginRateIssue,
  isConsignableMarginCustomized,
} from '../../../services/agency/engine/modules/consignableMarginCalculations';
import { consignableMarginAlerts, temporaryMarginAlert } from '../../../services/agency/engine/modules/consignableMarginAlerts';
import { DecimalField, MoneyField } from '../NumericTextField';
import { ConsignableMarginCustomizer } from './ConsignableMarginCustomizer';

interface ConsignableLoansCardProps {
  state: CalculatorState;
  update: (field: keyof CalculatorState, value: any) => void;
  courtConfig: CourtConfig;
  calculationReady?: boolean;
  styles: any;
}

const formatPercent = (rate: number) =>
  `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

const SliceTile: React.FC<{ label: string; slice: ConsignableSliceUsage; ready: boolean }> = ({ label, slice, ready }) => (
  <div className="rounded-lg bg-white p-2.5 ring-1 ring-neutral-200/80 dark:bg-neutral-950/60 dark:ring-neutral-800">
    <dt className="text-neutral-500 dark:text-neutral-400">{label} ({formatPercent(slice.rate)})</dt>
    <dd className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
      {ready ? formatCurrency(slice.limit) : '—'}
    </dd>
    <dd className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
      Utilizado: {ready ? formatCurrency(slice.used) : '—'} · Folga:{' '}
      <span className={slice.available < 0 ? 'font-semibold text-error-700 dark:text-error-400' : ''}>
        {ready ? formatCurrency(slice.available) : '—'}
      </span>
    </dd>
  </div>
);

export const ConsignableLoansCard: React.FC<ConsignableLoansCardProps> = ({
  state,
  update,
  courtConfig,
  calculationReady = false,
  styles,
}) => {
  const [customizing, setCustomizing] = useState<'general' | 'unclassified' | null>(null);
  const idPrefix = React.useId();

  const config = courtConfig.consignableMargin;
  const rateIssue = config && consignableMarginRateIssue(config, state.margemConsignavelPercentual);
  const loans: ConsignableLoanEntry[] = Array.isArray(state.emprestimosConsignadosLista)
    ? state.emprestimosConsignadosLista
    : [];

  const components = useMemo(
    () => buildConsignableMarginComponentsFromState(state),
    [state],
  );

  const defaultPercent = config ? Number((config.facultative_rate * 100).toFixed(2)) : undefined;
  const currentPercent =
    typeof state.margemConsignavelPercentual === 'number' &&
    Number.isFinite(state.margemConsignavelPercentual) &&
    state.margemConsignavelPercentual > 0 &&
    state.margemConsignavelPercentual <= 100
      ? state.margemConsignavelPercentual
      : defaultPercent;

  const summary = useMemo(() => {
    if (!config || rateIssue) return undefined;
    // Contracheque salvo antes das fatias não traz `loansSlice`: recalcula até o motor responder.
    if (state.consignableMarginMemory?.status === 'ready' && state.consignableMarginMemory.loansSlice &&
        currentPercent !== undefined && Math.abs(state.consignableMarginMemory.facultativeRate - currentPercent / 100) <= 1e-10) {
      return state.consignableMarginMemory;
    }
    return computeConsignableMarginSummary(
      components,
      state.margemConsignavelComposicao,
      state.rubricasExtras,
      loans,
      config,
      state.margemConsignavelPercentual,
    );
  }, [state.consignableMarginMemory, config, rateIssue, currentPercent, components, state.margemConsignavelComposicao, state.rubricasExtras, loans, state.margemConsignavelPercentual]);

  const isCustomized = isConsignableMarginCustomized(state.margemConsignavelComposicao, config);
  const isCustomPercent =
    defaultPercent !== undefined &&
    currentPercent !== undefined &&
    Math.abs(currentPercent - defaultPercent) > 1e-6;

  const handlePercentChange = (value: number | undefined) => {
    if (value === undefined || !Number.isFinite(value) || value <= 0) {
      update('margemConsignavelPercentual', undefined);
      return;
    }
    const clamped = Math.min(100, value);
    if (defaultPercent !== undefined && Math.abs(clamped - defaultPercent) <= 1e-6) {
      update('margemConsignavelPercentual', undefined);
    } else {
      update('margemConsignavelPercentual', clamped);
    }
  };

  const handleAddLoan = () => {
    update('emprestimosConsignadosAtivo', true);
    update('emprestimosConsignadosLista', [...loans, createConsignableLoanEntry('', 0)]);
  };

  const handleUpdateLoan = (id: string, patch: Partial<ConsignableLoanEntry>) => {
    update('emprestimosConsignadosAtivo', true);
    update(
      'emprestimosConsignadosLista',
      loans.map(entry => (entry.id === id ? { ...entry, ...patch } : entry)),
    );
  };

  const handleRemoveLoan = (id: string) => {
    update(
      'emprestimosConsignadosLista',
      loans.filter(entry => entry.id !== id),
    );
  };

  if (customizing && config && !rateIssue) {
    return (
      <ConsignableMarginCustomizer
        state={state}
        components={components}
        loans={loans}
        config={config}
        customFacultativePercent={state.margemConsignavelPercentual}
        initialComposition={state.margemConsignavelComposicao}
        calculationReady={calculationReady}
        styles={styles}
        focusUnclassifiedDebit={customizing === 'unclassified'}
        onCancel={() => setCustomizing(null)}
        onApply={composition => {
          update('margemConsignavelComposicao', composition);
          setCustomizing(null);
        }}
      />
    );
  }

  const slices = config?.slices;
  const temporary = summary && temporaryMarginAlert(state, summary);
  const alerts = summary ? [...consignableMarginAlerts(summary), ...(temporary ? [temporary] : [])] : [];
  const reservedRate = (slices?.credit_card ?? 0) + (slices?.benefit_card ?? 0);
  const available = summary?.effectiveAvailable ?? 0;
  const availabilityLabel = !calculationReady
    ? 'Margem disponível para empréstimo'
    : available > 0 ? 'Ainda cabe de parcela de empréstimo'
      : available < 0 ? 'Margem excedida' : 'Sem margem disponível';
  let limitingExplanation: string | undefined;
  if (summary && calculationReady && summary.base > 0) {
    const { limitingFactor, globalUsed, globalLimit, facultativeAvailable, loansSlice } = summary;
    if (limitingFactor === 'global') {
      limitingExplanation = `A trava global limita a margem. Os descontos obrigatórios e facultativos somam ${formatCurrency(globalUsed)} em relação ao limite de ${formatCurrency(globalLimit)}.`;
    } else if (facultativeAvailable < loansSlice.available) {
      limitingExplanation = 'O teto facultativo total limita a margem. Empréstimos, cartões e demais descontos facultativos contam nesse teto.';
    } else {
      limitingExplanation = slices
        ? 'O limite para empréstimos e demais facultativos determina a margem após as reservas dos cartões.'
        : 'O limite compartilhado por empréstimos, cartões e demais facultativos determina a margem.';
    }
  }
  const errors = alerts.filter(alert => alert.severity === 'error');
  const notices = alerts.filter(alert => alert.severity === 'warning');

  return (
    <div className="space-y-5">
      {!config && (
        <div
          role="alert"
          className="rounded-xl border border-warning-300 bg-warning-50 p-3.5 text-body-xs text-warning-900 dark:border-warning-700/60 dark:bg-warning-900/20 dark:text-warning-200"
        >
          Os parâmetros normativos da margem consignável não estão carregados na configuração global. Os empréstimos lançados abaixo continuarão sendo descontados na folha.
        </div>
      )}

      {config && (
        <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-900/50">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-[180px]">
              <label htmlFor={`${idPrefix}-percent`} className={styles.label}>
                Margem facultativa total (%)
              </label>
              <div className="flex items-center gap-2">
                <DecimalField
                  id={`${idPrefix}-percent`}
                  className={`${styles.input} w-28`}
                  value={currentPercent}
                  onValue={handlePercentChange}
                  aria-invalid={Boolean(rateIssue)}
                  aria-describedby={rateIssue ? `${idPrefix}-percent-error` : undefined}
                />
                {isCustomPercent && defaultPercent !== undefined && (
                  <button
                    type="button"
                    onClick={() => update('margemConsignavelPercentual', undefined)}
                    className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-neutral-300 px-2.5 text-body-xs font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Restaurar {defaultPercent.toLocaleString('pt-BR')}%
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              disabled={Boolean(rateIssue)}
              onClick={() => setCustomizing('general')}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-brand-blue/30 bg-white px-3.5 py-2 text-body-xs font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white dark:border-brand-sky/30 dark:bg-neutral-900 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Personalizar Cálculo
              {isCustomized && (
                <span className="ml-1 rounded-full bg-brand-blue/10 px-2 py-0.5 text-[11px] font-bold text-brand-blue dark:bg-brand-sky/20 dark:text-brand-sky">
                  Personalizado
                </span>
              )}
            </button>
          </div>

          {rateIssue && (
            <p id={`${idPrefix}-percent-error`} role="alert" className="rounded-lg border border-error-300 p-3 text-body-xs text-error-800 dark:border-error-800 dark:text-error-200">
              {rateIssue}
            </p>
          )}

          {summary && (
            <>
              {slices && summary.facultativeRate > reservedRate && (
                <p className="rounded-lg bg-brand-blue/5 p-2.5 text-body-xs text-neutral-800 dark:bg-brand-sky/10 dark:text-neutral-200">
                  <strong>{formatPercent(summary.facultativeRate)} no total</strong> = {formatPercent(summary.loansSlice.rate)} para
                  empréstimos e outros descontos facultativos + {formatPercent(slices.credit_card)} para cartão de crédito +{' '}
                  {formatPercent(slices.benefit_card)} para cartão de benefício.
                </p>
              )}
              <dl className="grid grid-cols-1 gap-2.5 pt-1 text-body-xs sm:grid-cols-2">
                <div className="rounded-lg bg-white p-2.5 ring-1 ring-neutral-200/80 dark:bg-neutral-950/60 dark:ring-neutral-800">
                  <dt className="text-neutral-500 dark:text-neutral-400">Base de cálculo</dt>
                  <dd className="font-mono text-body font-semibold text-neutral-900 dark:text-neutral-100">
                    {calculationReady ? formatCurrency(summary.base) : '—'}
                  </dd>
                </div>
                <div className="rounded-lg bg-white p-2.5 ring-1 ring-neutral-200/80 dark:bg-neutral-950/60 dark:ring-neutral-800">
                  <dt className="text-neutral-500 dark:text-neutral-400">
                    {availabilityLabel}
                    <span className="ml-1 text-[11px]">
                      (limite: {formatPercent(summary.limitingRate ?? summary.loansSlice.rate)})
                    </span>
                  </dt>
                  <dd
                    className={`font-mono text-body font-bold ${
                      calculationReady && available < 0
                        ? 'text-error-700 dark:text-error-400'
                        : calculationReady && available > 0
                          ? 'text-success-700 dark:text-success-400'
                          : 'text-neutral-500'
                    }`}
                  >
                    {calculationReady ? formatCurrency(Math.abs(available)) : '—'}
                  </dd>
                  {limitingExplanation && (
                    <dd className="mt-1 text-neutral-600 dark:text-neutral-400">{limitingExplanation}</dd>
                  )}
                </div>
                <SliceTile
                  label="Empréstimos e demais facultativos"
                  slice={summary.loansSlice}
                  ready={calculationReady}
                />
                <div className="rounded-lg bg-white p-2.5 ring-1 ring-neutral-200/80 dark:bg-neutral-950/60 dark:ring-neutral-800">
                  <dt className="text-neutral-500 dark:text-neutral-400">
                    Trava global ({formatPercent(summary.globalCapRate)})
                  </dt>
                  <dd className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                    {calculationReady ? formatCurrency(summary.globalLimit) : '—'}
                  </dd>
                  <dd className="mt-0.5 text-[11px] text-neutral-500 dark:text-neutral-400">
                    Obrigatórios + facultativos: {calculationReady ? formatCurrency(summary.globalUsed) : '—'} · Folga:{' '}
                    <span className={summary.globalAvailable < 0 ? 'font-semibold text-error-700 dark:text-error-400' : ''}>
                      {calculationReady ? formatCurrency(summary.globalAvailable) : '—'}
                    </span>
                  </dd>
                </div>
                {slices && (
                  <>
                    <SliceTile label="Cartão de crédito consignado" slice={summary.creditCardSlice} ready={calculationReady} />
                    <SliceTile label="Cartão consignado de benefício" slice={summary.benefitCardSlice} ready={calculationReady} />
                  </>
                )}
              </dl>

              {calculationReady && errors.length > 0 && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-error-300 bg-error-50 p-3 text-body-xs text-error-800 dark:border-error-800/70 dark:bg-error-950/40 dark:text-error-200"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <div className="space-y-1">
                    {errors.map(alert => (
                      <p key={alert.key}><strong>{alert.title}</strong> {alert.detail}</p>
                    ))}
                    <p className="text-[11px] opacity-90">
                      O cálculo da folha continua normalmente. A suspensão administrativa em folha não extingue o saldo devedor.
                    </p>
                  </div>
                </div>
              )}
              {calculationReady && notices.map(alert => (
                <div
                  key={alert.key}
                  className="rounded-lg border border-warning-300 bg-warning-50 p-3 text-body-xs text-warning-900 dark:border-warning-700/60 dark:bg-warning-900/20 dark:text-warning-200"
                >
                  <p role="status"><strong>{alert.title}</strong> {alert.detail}</p>
                  {alert.key === 'unclassified' && (
                    <button
                      type="button"
                      onClick={() => setCustomizing('unclassified')}
                      className="min-h-11 rounded px-1 font-semibold underline underline-offset-2"
                    >
                      Classificar descontos avulsos
                    </button>
                  )}
                </div>
              ))}
            </>
          )}

          {slices && (
            <p className="text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400">
              Base legal: Lei nº 14.509/2022, arts. 2º e 5º.
            </p>
          )}
        </div>
      )}

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h5 className="text-body font-semibold text-neutral-900 dark:text-neutral-100">
            Consignados lançados
          </h5>
          <span className="font-mono text-body-xs font-semibold text-error-700 dark:text-error-400">
            Total: {formatCurrency(loans.reduce((acc, item) => acc + (Number(item.valor) || 0), 0))}
          </span>
        </div>

        {loans.length === 0 && (
          <p className="rounded-lg border border-dashed border-neutral-300 p-3 text-body-xs text-neutral-600 dark:border-neutral-700 dark:text-neutral-400">
            Nenhum empréstimo lançado ainda. Clique em &ldquo;Adicionar empréstimo&rdquo; para simular parcelas e ver o impacto na margem e no líquido.
          </p>
        )}

        <div className="space-y-2.5">
          {loans.map((entry, index) => (
            <div
              key={entry.id}
              className="flex flex-col gap-2 rounded-xl border border-neutral-200 bg-white p-3 sm:flex-row sm:flex-wrap sm:items-end dark:border-neutral-800 dark:bg-neutral-950/50"
            >
              <div className="min-w-0 flex-1 sm:min-w-48">
                <label htmlFor={`${idPrefix}-desc-${entry.id}`} className={styles.label}>
                  Descrição do empréstimo {index + 1}
                </label>
                <input
                  id={`${idPrefix}-desc-${entry.id}`}
                  type="text"
                  className={styles.input}
                  value={entry.descricao}
                  placeholder="Ex.: Banco do Brasil"
                  onChange={event => handleUpdateLoan(entry.id, { descricao: event.target.value })}
                />
              </div>
              <div className="sm:w-52">
                <label htmlFor={`${idPrefix}-kind-${entry.id}`} className={styles.label}>
                  Tipo
                </label>
                <select
                  id={`${idPrefix}-kind-${entry.id}`}
                  className={styles.input}
                  value={entry.tipo ?? 'loan'}
                  onChange={event => handleUpdateLoan(entry.id, { tipo: event.target.value as ConsignableLoanKind })}
                >
                  {(Object.keys(CONSIGNABLE_KIND_LABELS) as ConsignableLoanKind[]).map(kind => (
                    <option key={kind} value={kind}>{CONSIGNABLE_KIND_LABELS[kind]}</option>
                  ))}
                </select>
              </div>
              <div className="sm:w-44">
                <label htmlFor={`${idPrefix}-val-${entry.id}`} className={styles.label}>
                  Valor da parcela (R$)
                </label>
                <MoneyField
                  id={`${idPrefix}-val-${entry.id}`}
                  className={styles.input}
                  value={entry.valor > 0 ? entry.valor : undefined}
                  placeholder="0,00"
                  onValue={value => handleUpdateLoan(entry.id, { valor: value ?? 0 })}
                />
              </div>
              <button
                type="button"
                aria-label={`Remover empréstimo ${entry.descricao.trim() || index + 1}`}
                onClick={() => handleRemoveLoan(entry.id)}
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 px-3 text-neutral-600 transition-colors hover:border-error-300 hover:bg-error-50 hover:text-error-700 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-error-800 dark:hover:bg-error-950/40 dark:hover:text-error-300"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleAddLoan}
          className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-brand-blue/30 bg-brand-blue/5 px-4 py-2 text-body-xs font-semibold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white sm:w-auto dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Adicionar empréstimo
        </button>
      </div>
    </div>
  );
};
