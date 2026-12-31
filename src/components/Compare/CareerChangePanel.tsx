import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { CourtConfig } from '../../types';
import { resolveCareerProgression, type CareerTimelineRow } from '../../services/compare/careerChange';
import type { ComparableOrg } from '../../services/compare/comparisonOrgs';
import { loadQuickSimulationConfig } from '../../services/compare/quickComparison';
import { orgStatusLabel } from '../../services/config/orgStatusLabel';
import { formatCurrency } from '../../utils/calculations';
import { PENSION_REGIME_LABEL, pensionRegimeAssumption } from '../../utils/pensionRegimeStatus';
import { brazilianDate, formatBRL } from '../Content/formatters';
import { FIELD, HELP, LABEL } from './compareFields';

const MONTHS = [
  { value: '1', label: 'Janeiro' }, { value: '2', label: 'Fevereiro' }, { value: '3', label: 'Março' },
  { value: '4', label: 'Abril' }, { value: '5', label: 'Maio' }, { value: '6', label: 'Junho' },
  { value: '7', label: 'Julho' }, { value: '8', label: 'Agosto' }, { value: '9', label: 'Setembro' },
  { value: '10', label: 'Outubro' }, { value: '11', label: 'Novembro' }, { value: '12', label: 'Dezembro' },
];

const REGIMES = Object.entries(PENSION_REGIME_LABEL).map(([value, label]) => ({
  value, label: label[0].toUpperCase() + label.slice(1),
}));

const withAmount = ({ label, amount }: { label: string; amount?: number }) =>
  amount === undefined ? label : `${label} - ${formatCurrency(amount)}`;

function SelectField({ label, value, options, placeholder, onChange }: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className={`${LABEL} min-w-0`}>
      {label}
      <select
        className={FIELD}
        disabled={!options.length}
        value={options.some((item) => item.value === value) ? value : ''}
        onChange={(event) => onChange(event.target.value)}
      >
        {placeholder && <option value="" disabled>{placeholder}</option>}
        {options.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
    </label>
  );
}

export function CareerChangePanel({ orgs }: { orgs: ComparableOrg[] }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [params, setChoices] = useState(() => new URLSearchParams(searchParams));
  const [loaded, setLoaded] = useState<{ slug: string; config: CourtConfig | null }>();
  const [completed, setCompleted] = useState<{ key: string; rows?: CareerTimelineRow[]; message?: string }>();

  const defaultMonth = String(Number(brazilianDate().slice(5, 7)));
  const orgOptions = orgs.map((org) => ({
    value: org.slug,
    label: `${org.name} · ${orgStatusLabel(org.beta ? 'beta' : 'active', org.generalRule)}`,
  }));
  const slug = orgs.find((org) => org.slug === params.get('orgaoCarreira'))?.slug ?? orgs[0]?.slug ?? '';
  const progressionMonth = Number(params.get('mesProgressao') ?? defaultMonth);
  const regimePrev = params.get('regimeCarreira') === 'rpc' ? 'rpc' : 'antigo';
  const count = params.get('dependentesCarreira') ?? '0';
  const validDependents = /^\d{1,3}$/.test(count);
  const config = loaded?.slug === slug ? loaded.config : undefined;
  const rawGrat = params.get('gratCarreira') ?? '0';
  const rawGratPss = params.get('gratPssCarreira');
  const rawTitle = params.get('tituloCarreira');
  const rawTraining = params.get('treinoCarreira');

  const progression = useMemo(() => config && resolveCareerProgression(config, {
    cargo: params.get('cargoCarreira') ?? '',
    padrao: params.get('padraoCarreira') ?? '',
    progressionMonth,
    funcao: params.get('funcaoCarreira') ?? undefined,
    aqTitle: rawTitle !== null ? Number(rawTitle) : undefined,
    aqTraining: rawTraining !== null ? Number(rawTraining) : undefined,
    gratEspecificaTipo: rawGrat === 'gae' || rawGrat === 'gas' || rawGrat === 'gas_pesquisa' ? rawGrat : '0',
    incidirPSSGrat: rawGratPss === '1' ? true : rawGratPss === '0' ? false : undefined,
    regimePrev,
    dependentes: validDependents ? Number(count) : 0,
  }), [config, params, progressionMonth, rawTitle, rawTraining, rawGrat, rawGratPss, regimePrev, validDependents, count]);

  const calcKey = JSON.stringify([
    slug,
    progression?.selection,
    progressionMonth,
    regimePrev,
    validDependents ? Number(count) : 0,
    progression?.steps.length ?? 0,
  ]);
  const current = completed?.key === calcKey ? completed : undefined;

  useEffect(() => {
    if (params.toString() !== searchParams.toString()) setSearchParams(params, { replace: true });
  }, [params, searchParams, setSearchParams]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    loadQuickSimulationConfig(slug).then(
      (cfg) => { if (active) setLoaded({ slug, config: cfg }); },
      () => { if (active) setLoaded({ slug, config: null }); }
    );
    return () => { active = false; };
  }, [slug]);

  useEffect(() => {
    if (!validDependents || !progression?.calculateTimeline) return;
    let active = true;
    progression.calculateTimeline().then(
      (rows) => { if (active) setCompleted({ key: calcKey, rows }); },
      (error: unknown) => {
        if (active) setCompleted({ key: calcKey, message: error instanceof Error ? error.message : undefined });
      }
    );
    return () => { active = false; };
  }, [progression, calcKey, validDependents]);

  const update = (patch: Record<string, string | undefined>, reset: string[] = []) => setChoices((prev) => {
    const next = new URLSearchParams(prev);
    for (const field of reset) next.delete(field);
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined || value === '') next.delete(key);
      else next.set(key, value);
    }
    return next;
  });

  const opts = progression?.options;
  const sel = progression?.selection;
  const gratOpts = progression?.activityGratification;
  const rows = current?.rows;
  const firstRow = rows?.[0];
  const lastRow = rows?.[rows.length - 1];
  const hasFallback = Boolean(rows?.some((row) => row.usesFallbackTaxTables));

  const reason = !orgs.length ? 'Nenhum órgão disponível para esta simulação.'
    : !slug ? 'Escolha o órgão.'
    : config === undefined ? 'Carregando configuração do órgão…'
    : config === null ? 'Não foi possível carregar a configuração deste órgão.'
    : progression?.reason || (!validDependents && 'Informe de 0 a 999 dependentes.')
      || (!progression?.calculateTimeline && 'Complete as escolhas para ver a evolução da carreira.')
      || (!current && 'Calculando evolução ano a ano…')
      || (!rows && (current?.message || 'Não foi possível calcular a evolução da carreira.'));

  return (
    <section aria-labelledby="career-change" className="min-w-0 space-y-5 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-900">
      <div>
        <h2 id="career-change" className="text-h2 font-bold text-brand-ink dark:text-white">Progressão/Promoção</h2>
        <p className="mt-1 text-body-sm text-neutral-600 dark:text-neutral-400">
          Escolha o mês da sua progressão ou promoção anual e veja a evolução até o topo da carreira, já com os reajustes promulgados.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SelectField
          label="Órgão da carreira"
          value={slug}
          options={orgOptions}
          onChange={(value) => update({ orgaoCarreira: value }, ['cargoCarreira', 'padraoCarreira', 'funcaoCarreira', 'gratCarreira', 'gratPssCarreira', 'tituloCarreira', 'treinoCarreira'])}
        />
        <SelectField
          label="Cargo efetivo"
          placeholder="Escolha o cargo"
          value={sel?.cargo ?? ''}
          options={opts?.cargos ?? []}
          onChange={(value) => update({ cargoCarreira: value }, ['padraoCarreira', 'gratCarreira', 'gratPssCarreira', 'tituloCarreira', 'treinoCarreira'])}
        />
        <SelectField
          label="Classe e padrão atual"
          placeholder="Escolha o padrão"
          value={sel?.padrao ?? ''}
          options={(progression?.standards ?? []).map((item) => ({ value: item.value, label: withAmount(item) }))}
          onChange={(value) => update({ padraoCarreira: value })}
        />
        <SelectField
          label="Mês de progressão/promoção"
          value={String(progressionMonth)}
          options={MONTHS}
          onChange={(value) => update({ mesProgressao: value })}
        />
        <SelectField
          label="Função ou cargo em comissão"
          value={sel?.funcao ?? ''}
          options={opts ? [{ value: opts.noFunctionCode, label: opts.noFunctionLabel }, ...opts.funcoes.map((item) => ({ value: item.value, label: withAmount(item) }))] : []}
          onChange={(value) => update({ funcaoCarreira: value === opts?.noFunctionCode ? undefined : value })}
        />
        {gratOpts && gratOpts.options.length > 0 && (
          <div className="min-w-0 space-y-1.5">
            <SelectField
              label="Gratificação de atividade"
              value={sel?.gratEspecificaTipo ?? '0'}
              options={[{ value: '0', label: 'Nenhuma' }, ...gratOpts.options]}
              onChange={(value) => update({ gratCarreira: value === '0' ? undefined : value }, ['gratPssCarreira'])}
            />
            {sel?.gratEspecificaTipo && sel.gratEspecificaTipo !== '0' && gratOpts.pssAvailable && (
              <label className="flex items-start gap-2 text-caption text-neutral-700 dark:text-neutral-300">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 shrink-0 accent-brand-blue"
                  checked={Boolean(sel.incidirPSSGrat)}
                  onChange={(event) => update({ gratPssCarreira: event.target.checked ? '1' : '0' })}
                />
                <span>Incluir a gratificação no cálculo da previdência (PSS)</span>
              </label>
            )}
          </div>
        )}
        {opts?.qualification && (
          <>
            <SelectField
              label="Adicional de qualificação por título"
              value={String(sel?.aqTitle ?? 0)}
              options={opts.qualification.titles.map((item) => ({ value: String(item.value), label: item.value > 0 ? `${item.label} - ${formatCurrency(item.amount)}` : item.label }))}
              onChange={(value) => update({ tituloCarreira: Number(value) ? value : undefined })}
            />
            <SelectField
              label="Adicional de qualificação por treinamento"
              value={String(sel?.aqTraining ?? 0)}
              options={opts.qualification.training.map((item) => ({ value: String(item.value), label: item.value > 0 ? `${item.label} - ${formatCurrency(item.amount)}` : item.label }))}
              onChange={(value) => update({ treinoCarreira: Number(value) ? value : undefined })}
            />
          </>
        )}
        <SelectField
          label="Regime previdenciário da carreira"
          value={regimePrev}
          options={REGIMES}
          onChange={(value) => update({ regimeCarreira: value })}
        />
        <label className={`${LABEL} min-w-0`}>
          Dependentes para o Imposto de Renda
          <input
            type="number"
            min="0"
            max="999"
            step="1"
            className={FIELD}
            value={count}
            aria-invalid={!validDependents}
            onChange={(event) => update({ dependentesCarreira: event.target.value })}
          />
        </label>
      </div>

      <div role="status" aria-atomic="true" className="space-y-4">
        {rows && firstRow && lastRow ? (
          <>
            <dl className="grid gap-3 sm:grid-cols-3">
              {[
                { label: 'Líquido atual', value: formatBRL(firstRow.liquido), note: `${firstRow.label} · ${firstRow.padraoLabel}` },
                { label: 'Líquido no topo', value: formatBRL(lastRow.liquido), note: `${lastRow.label} · ${lastRow.padraoLabel}` },
                {
                  label: 'Ganho mensal acumulado',
                  value: lastRow.diffFromCurrent > 0
                    ? `${formatBRL(lastRow.diffFromCurrent)} a mais`
                    : formatBRL(Math.abs(lastRow.diffFromCurrent)),
                  note: `${rows.length - 1} ${rows.length - 1 === 1 ? 'evento futuro' : 'eventos futuros'} até o fim da tabela`,
                },
              ].map(({ label, value, note }) => (
                <div key={label} className="min-w-0 rounded-xl bg-neutral-100 p-4 last:bg-primary-50 dark:bg-neutral-800 dark:last:bg-neutral-700">
                  <dt className={LABEL}>{label}</dt>
                  <dd className="text-body-lg font-bold tabular-nums text-brand-ink dark:text-white">{value}</dd>
                  <dd className={HELP}>{note}</dd>
                </div>
              ))}
            </dl>

            <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-neutral-800">
              <table className="w-full min-w-[640px] text-left text-body-sm">
                <thead className="border-b border-neutral-200 bg-neutral-50 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
                  <tr>
                    <th className="px-4 py-3 font-bold">Mês/Ano</th>
                    <th className="px-4 py-3 font-bold">Evento</th>
                    <th className="px-4 py-3 font-bold">Padrão</th>
                    <th className="px-4 py-3 text-right font-bold">Bruto</th>
                    <th className="px-4 py-3 text-right font-bold">Descontos</th>
                    <th className="px-4 py-3 text-right font-bold">Líquido</th>
                    <th className="px-4 py-3 text-right font-bold">Ganho vs. atual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {rows.map((row, index) => (
                    <tr key={`${row.competence}-${row.padrao}`} className={index === 0 ? 'bg-neutral-50/70 dark:bg-neutral-950/40' : ''}>
                      <td className="px-4 py-3 font-mono font-semibold tabular-nums text-brand-ink dark:text-white">{row.label}</td>
                      <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">{row.eventLabel}</td>
                      <td className="px-4 py-3 text-neutral-700 dark:text-neutral-300">{row.padraoLabel}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-neutral-800 dark:text-neutral-200">{formatBRL(row.bruto)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-error-700 dark:text-error-300">−{formatBRL(row.descontos)}</td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums text-brand-ink dark:text-white">{formatBRL(row.liquido)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-success-700 dark:text-success-400">
                        {index === 0 ? '—' : row.diffFromCurrent > 0 ? `+${formatBRL(row.diffFromCurrent)}` : formatBRL(row.diffFromCurrent)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className={HELP}>
              Inclui auxílio-alimentação, função, gratificação de atividade e adicional de qualificação escolhidos; não inclui Funpresp nem lançamentos pessoais.{' '}
              {pensionRegimeAssumption({ regimePrev })}
              {hasFallback && ' Para meses futuros sem tabela própria, previdência, Imposto de Renda e auxílio-alimentação usam as últimas tabelas cadastradas.'}
            </p>
          </>
        ) : <p className={HELP}>{reason}</p>}
      </div>
    </section>
  );
}
