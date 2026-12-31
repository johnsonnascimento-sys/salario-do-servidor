import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { CourtConfig } from '../../types';
import { resolveCareerChange } from '../../services/compare/careerChange';
import type { ComparableOrg } from '../../services/compare/comparisonOrgs';
import { loadQuickSimulationConfig } from '../../services/compare/quickComparison';
import { PENSION_REGIME_LABEL, pensionRegimeAssumption } from '../../utils/pensionRegimeStatus';
import { brazilianDate, formatBRL, formatPercentRate, formatValidityDate } from '../Content/formatters';
import { FIELD, HELP, LABEL } from './compareFields';

type CareerChange = NonNullable<ReturnType<typeof resolveCareerChange>['change']>;
type Result = Awaited<ReturnType<CareerChange['calculate']>>;

function CareerSelect({ label, value, options, placeholder, onChange }: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={`${LABEL} min-w-0`}>
      {label}
      <select className={FIELD} disabled={!options.length} value={options.some(option => option.value === value) ? value : ''}
        onChange={event => onChange(event.target.value)}>
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}

const modes = [{ value: 'progressao', label: 'Progressão' }, { value: 'reajuste', label: 'Reajuste cadastrado' }];
const regimes = Object.entries(PENSION_REGIME_LABEL).map(([value, label]) => ({
  value, label: label[0].toUpperCase() + label.slice(1),
}));

export function CareerChangePanel({ orgs }: { orgs: ComparableOrg[] }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [params, setChoices] = useState(() => new URLSearchParams(searchParams));
  const [loaded, setLoaded] = useState<{ slug: string; config: CourtConfig | null }>();
  const [completed, setCompleted] = useState<{ change: CareerChange; result?: Result; message?: string }>();
  const slugs = orgs.map(org => ({ value: org.slug, label: org.name }));
  const slug = slugs.find(org => org.value === params.get('orgaoCarreira'))?.value ?? '';
  const month = params.get('mesCarreira') ?? brazilianDate().slice(0, 7);
  const regimePrev = params.get('regimeCarreira') === 'rpc' ? 'rpc' : 'antigo';
  const mode = params.get('mudanca') === 'reajuste' ? 'adjustment' : 'progression';
  const count = params.get('dependentesCarreira') ?? '0';
  const validDependents = /^\d{1,3}$/.test(count);
  const config = loaded?.slug === slug ? loaded.config : undefined;

  const selection = useMemo(() => config && resolveCareerChange(config, {
    competence: month,
    mode,
    cargo: params.get('cargoCarreira') ?? '',
    origin: params.get('padraoOrigem') ?? '',
    destination: params.get('padraoDestino') ?? '',
    adjustmentDate: params.get('reajusteCarreira') ?? '',
    regimePrev,
    dependentes: validDependents ? Number(count) : 0,
  }), [config, month, mode, params, regimePrev, validDependents, count]);
  const change = validDependents ? selection?.change : undefined;
  const current = completed?.change === change ? completed : undefined;

  useEffect(() => {
    if (params.toString() !== searchParams.toString()) setSearchParams(params, { replace: true });
  }, [params, searchParams, setSearchParams]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    loadQuickSimulationConfig(slug).then(
      config => { if (active) setLoaded({ slug, config }); },
      () => { if (active) setLoaded({ slug, config: null }); },
    );
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!change) return;
    let active = true;
    change.calculate().then(
      result => { if (active) setCompleted({ change, result }); },
      (error: unknown) => {
        if (active) setCompleted({ change, message: error instanceof Error ? error.message : undefined });
      },
    );
    return () => { active = false; };
  }, [change]);

  const update = (name: string, value: string, reset: string[] = []) => setChoices(previous => {
    const next = new URLSearchParams(previous);
    if (!next.has('mesCarreira')) next.set('mesCarreira', month);
    next.set(name, value);
    for (const field of reset) next.delete(field);
    return next;
  });

  const reason = !orgs.length ? 'Nenhum órgão disponível para esta simulação.'
    : !slug ? 'Escolha o órgão.'
    : config === undefined ? 'Carregando configuração do órgão…'
    : config === null ? 'Não foi possível carregar a configuração deste órgão.'
    : selection?.reason || (!validDependents && 'Informe de 0 a 999 dependentes.')
      || (mode === 'adjustment' && !selection?.adjustments.length && 'Não há reajuste confirmado com tabela anterior disponível.')
      || (mode === 'progression' && selection?.standards.at(-1)?.value === params.get('padraoOrigem') && 'Este já é o último padrão cadastrado para o cargo.')
      || (!change && 'Complete as escolhas para ver os dois líquidos.')
      || (!current && 'Calculando…')
      || (!current?.result && (current?.message || 'Não foi possível concluir os dois cálculos com as tabelas deste mês.'));

  return (
    <section aria-labelledby="career-change" className="min-w-0 space-y-5 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <h2 id="career-change" className="text-h2 font-bold text-brand-ink dark:text-white">Simular progressão ou reajuste</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <CareerSelect label="O que simular" value={mode === 'adjustment' ? 'reajuste' : 'progressao'} options={modes}
          onChange={value => update('mudanca', value)} />
        <CareerSelect label="Órgão da carreira" placeholder="Escolha o órgão" value={slug} options={slugs}
          onChange={value => update('orgaoCarreira', value, ['cargoCarreira', 'padraoOrigem', 'padraoDestino', 'reajusteCarreira'])} />
        <label className={`${LABEL} min-w-0`}>
          Mês de referência dos dois cálculos
          <input type="month" className={FIELD} placeholder="AAAA-MM" value={month}
            onChange={event => update('mesCarreira', event.target.value)} />
        </label>
        <CareerSelect label="Cargo efetivo" placeholder="Escolha o cargo" value={params.get('cargoCarreira') ?? ''}
          options={selection?.cargos ?? []} onChange={value => update('cargoCarreira', value, ['padraoOrigem', 'padraoDestino'])} />
        <CareerSelect label={mode === 'adjustment' ? 'Classe e padrão' : 'Classe e padrão de origem'}
          placeholder="Escolha o padrão" value={params.get('padraoOrigem') ?? ''} options={selection?.standards ?? []}
          onChange={value => update('padraoOrigem', value, ['padraoDestino'])} />
        {mode === 'adjustment' ? (
          <CareerSelect label="Parcela de reajuste" placeholder="Escolha a parcela" value={params.get('reajusteCarreira') ?? ''}
            options={(selection?.adjustments ?? []).map(({ after }) => ({
              value: after.date, label: `${formatValidityDate(after.date)} (${formatPercentRate(after.percentage, 'ratio')})`,
            }))} onChange={value => update('reajusteCarreira', value)} />
        ) : (
          <CareerSelect label="Classe e padrão de destino" placeholder="Escolha o padrão superior" value={params.get('padraoDestino') ?? ''}
            options={selection?.destinations ?? []} onChange={value => update('padraoDestino', value)} />
        )}
        <CareerSelect label="Regime previdenciário da carreira" value={regimePrev} options={regimes}
          onChange={value => update('regimeCarreira', value)} />
        <label className={`${LABEL} min-w-0`}>
          Dependentes para o Imposto de Renda
          <input type="number" min="0" max="999" step="1" className={FIELD} value={count} aria-invalid={!validDependents}
            onChange={event => update('dependentesCarreira', event.target.value)} />
        </label>
      </div>
      <p className={HELP}>
        Estimativa para cargo efetivo, com auxílio-alimentação, sem função, adicional de qualificação, Funpresp ou lançamentos pessoais.
        {mode === 'adjustment' && ' O mês de referência define o Imposto de Renda, a previdência e os benefícios dos dois cálculos. Só a tabela salarial muda.'}
      </p>
      <div role="status" aria-atomic="true">
        {current?.result && change ? (
          <>
            <dl className="grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Líquido antes', value: formatBRL(current.result.before), note: mode === 'adjustment'
                  ? `Tabela de ${formatValidityDate(change.before.date)}` : change.origin.label },
                { label: 'Líquido depois', value: formatBRL(current.result.after), note: mode === 'adjustment'
                  ? `Tabela de ${formatValidityDate(change.after.date)}` : change.destination.label },
                { label: 'Diferença mensal', value: current.result.difference
                  ? `${formatBRL(Math.abs(current.result.difference))} a ${current.result.difference > 0 ? 'mais' : 'menos'}`
                  : formatBRL(0) },
              ].map(({ label, value, note }) => (
                <div key={label} className="min-w-0 rounded-xl bg-neutral-100 p-4 last:bg-primary-50 dark:bg-neutral-800 dark:last:bg-neutral-700">
                  <dt className={LABEL}>{label}</dt>
                  <dd className="text-body-lg font-bold tabular-nums text-brand-ink dark:text-white">{value}</dd>
                  {note && <dd className={HELP}>{note}</dd>}
                </div>
              ))}
            </dl>
            <p className={`${HELP} mt-3`}>
              Mês de referência dos dois cálculos {month.split('-').reverse().join('/')}. {pensionRegimeAssumption({ regimePrev })}
              {selection?.usesFallbackTaxTables && ' Para este mês futuro, previdência, Imposto de Renda e auxílio-alimentação usam as últimas tabelas cadastradas.'}
            </p>
          </>
        ) : <p className={HELP}>{reason}</p>}
      </div>
    </section>
  );
}
