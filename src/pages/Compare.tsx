import React, { useEffect, useRef, useState } from 'react';
import { Plus, Scale } from 'lucide-react';
import { CompareColumnPicker } from '../components/Compare/CompareColumnPicker';
import { CompareResultTable } from '../components/Compare/CompareResultTable';
import { useDocumentSeo } from '../hooks/useDocumentSeo';
import { configService } from '../services/config/ConfigService';
import { mapEffectiveConfigToCourtConfig } from '../services/config/mapEffectiveConfig';
import { listRawPublicOrgCatalog } from '../services/config/orgCatalogService';
import {
  buildComparisonState,
  calculateComparison,
  hasPendingAdjustment,
  listComparisonVigencias,
  resolveComparisonSelection,
  type ComparisonFigures,
  type ComparisonPremises,
  type ComparisonSelection,
} from '../services/compare/careerComparison';
import { formatValidityDate } from '../components/Content/formatters';
import type { CourtConfig, PublicOrgCatalogItem } from '../types';

const MAX_COLUMNS = 3;

interface Column {
  id: number;
  orgSlug: string;
  wanted: Partial<ComparisonSelection>;
}

interface Computed {
  figures: ComparisonFigures | null;
  message?: string;
}

const FIELD =
  'mt-1 min-h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-body text-neutral-900 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100';

export default function Compare() {
  useDocumentSeo({
    title: 'Comparar cargos | Salário do Servidor',
    description: 'Compare a remuneração estimada de cargos do mesmo órgão ou de órgãos diferentes.',
    path: '/comparar',
  });

  const [orgs, setOrgs] = useState<PublicOrgCatalogItem[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [columns, setColumns] = useState<Column[]>([]);
  const [configs, setConfigs] = useState<Record<string, CourtConfig | null>>({});
  const [results, setResults] = useState<Record<number, Computed>>({});
  const [premises, setPremises] = useState<ComparisonPremises>({ regimePrev: 'antigo', dependentes: 0 });
  const nextId = useRef(3);
  const requested = useRef(new Set<string>());

  useEffect(() => {
    let active = true;
    listRawPublicOrgCatalog().then((items) => {
      if (!active) return;
      const available = items.filter((item) => item.status !== 'coming_soon');
      setOrgs(available);
      setCatalogLoaded(true);
      const first = available[0]?.org_slug;
      if (!first) return;
      setColumns([
        { id: 1, orgSlug: first, wanted: {} },
        { id: 2, orgSlug: available[1]?.org_slug ?? first, wanted: {} },
      ]);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    for (const { orgSlug } of columns) {
      if (requested.current.has(orgSlug)) continue;
      requested.current.add(orgSlug);
      configService
        .getEffectiveConfig(orgSlug)
        .then((effective) => setConfigs((prev) => ({ ...prev, [orgSlug]: mapEffectiveConfigToCourtConfig(effective) })))
        .catch(() => setConfigs((prev) => ({ ...prev, [orgSlug]: null })));
    }
  }, [columns]);

  const resolved = columns.map((column) => {
    const config = configs[column.orgSlug];
    return { column, config, ...(config ? resolveComparisonSelection(config, column.wanted, undefined, premises.vigencia) : {}) };
  });
  const vigencias = listComparisonVigencias(
    columns.map((column) => configs[column.orgSlug]).filter((config): config is CourtConfig => Boolean(config))
  );

  useEffect(() => {
    let active = true;
    setResults({});
    for (const { id, orgSlug, wanted } of columns) {
      const config = configs[orgSlug];
      if (!config) continue;
      const { selection } = resolveComparisonSelection(config, wanted);
      calculateComparison(orgSlug, config, selection, premises)
        .then((figures): Computed => ({
          figures,
          message: figures ? undefined : 'Este caso exige dados adicionais: use o simulador.',
        }))
        .catch((): Computed => ({ figures: null, message: 'Não foi possível calcular esta opção.' }))
        .then((computed) => { if (active) setResults((prev) => ({ ...prev, [id]: computed })); });
    }
    return () => { active = false; };
  }, [columns, configs, premises]);

  const updateColumn = (id: number, patch: (column: Column) => Column) =>
    setColumns((prev) => prev.map((column) => (column.id === id ? patch(column) : column)));

  const addColumn = () => {
    const id = nextId.current++;
    setColumns((prev) => [...prev, { ...prev[prev.length - 1], id }]);
  };

  return (
    <div className="bg-neutral-50 dark:bg-neutral-950">
      <section className="bg-brand-ink text-white dark:bg-neutral-950">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-caption font-semibold text-primary-300">
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            Comparador
          </span>
          <h1 className="mt-4 text-display-md font-extrabold tracking-tight sm:text-display-lg">Comparar cargos</h1>
          <p className="mt-3 max-w-2xl text-body-lg text-neutral-300">
            Coloque lado a lado cargos do mesmo órgão ou de órgãos diferentes e veja a diferença no bruto e no líquido.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        {!catalogLoaded && <p role="status" className="text-body text-neutral-600 dark:text-neutral-400">Carregando órgãos…</p>}
        {catalogLoaded && orgs.length === 0 && (
          <p role="status" className="text-body text-neutral-600 dark:text-neutral-400">Nenhum órgão disponível para comparação no momento.</p>
        )}

        {columns.length > 0 && (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {resolved.map(({ column, config, options, selection }, index) => (
                <CompareColumnPicker
                  key={column.id}
                  title={`Opção ${index + 1}`}
                  orgs={orgs}
                  orgSlug={column.orgSlug}
                  options={options}
                  selection={selection}
                  simulatorState={config && selection ? buildComparisonState(config, selection, premises) : undefined}
                  onOrgChange={(orgSlug) => updateColumn(column.id, (current) => ({ ...current, orgSlug }))}
                  onChange={(patch) => updateColumn(column.id, (current) => ({ ...current, wanted: { ...selection, ...patch } }))}
                  onRemove={columns.length > 2 ? () => setColumns((prev) => prev.filter((item) => item.id !== column.id)) : undefined}
                />
              ))}
              {columns.length < MAX_COLUMNS && (
                <button
                  type="button"
                  onClick={addColumn}
                  className="flex min-h-24 items-center justify-center gap-2 rounded-2xl border border-dashed border-neutral-300 text-body font-bold text-brand-blue hover:border-brand-blue dark:border-neutral-700 dark:text-brand-sky"
                >
                  <Plus className="h-5 w-5" aria-hidden="true" />
                  Adicionar opção
                </button>
              )}
            </div>

            <div className="grid gap-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:grid-cols-3 dark:border-neutral-800 dark:bg-neutral-900">
              <label className="text-body-sm font-semibold text-neutral-700 dark:text-neutral-300">
                Vigência da tabela salarial
                <select
                  className={FIELD}
                  value={premises.vigencia ?? ''}
                  onChange={(e) => setPremises((prev) => ({ ...prev, vigencia: e.target.value || undefined }))}
                >
                  <option value="">Atual</option>
                  {vigencias.map((date) => (
                    <option key={date} value={date}>A partir de {formatValidityDate(date)}</option>
                  ))}
                </select>
              </label>
              <label className="text-body-sm font-semibold text-neutral-700 dark:text-neutral-300">
                Regime previdenciário (todas as opções)
                <select
                  className={FIELD}
                  value={premises.regimePrev}
                  onChange={(e) => setPremises((prev) => ({ ...prev, regimePrev: e.target.value as ComparisonPremises['regimePrev'] }))}
                >
                  <option value="antigo">RPPS sobre toda a base (sem limite do teto do RGPS)</option>
                  <option value="rpc">RPC: PSS limitado ao teto do RGPS, sem Funpresp</option>
                </select>
              </label>
              <label className="text-body-sm font-semibold text-neutral-700 dark:text-neutral-300">
                Dependentes para o IR
                <input
                  type="number"
                  min={0}
                  step={1}
                  className={FIELD}
                  value={premises.dependentes}
                  onChange={(e) => setPremises((prev) => ({ ...prev, dependentes: Math.max(0, Math.floor(e.target.valueAsNumber) || 0) }))}
                />
              </label>
            </div>

            <CompareResultTable
              columns={resolved.map(({ column, config, options, selection }, index) => ({
                id: column.id,
                title: `Opção ${index + 1} · ${orgs.find((org) => org.org_slug === column.orgSlug)?.short_name ?? column.orgSlug}`,
                subtitle: options && selection
                  ? [
                      options.cargos.find((cargo) => cargo.value === selection.cargo)?.label,
                      selection.padrao,
                      selection.funcao === options.noFunctionCode ? null : selection.funcao.toUpperCase(),
                    ].filter(Boolean).join(' · ')
                  : '',
                figures: results[column.id]?.figures ?? null,
                message: config === null
                  ? 'Não foi possível carregar este órgão.'
                  : !results[column.id] ? 'Calculando…'
                  : results[column.id].message ?? (config && hasPendingAdjustment(config, premises.vigencia)
                    ? 'Reajuste aguardando promulgação'
                    : undefined),
              }))}
            />

            <p className="text-body-sm text-neutral-600 dark:text-neutral-400">
              Estimativa mensal da competência atual, com as regras vigentes de cada órgão e o auxílio-alimentação.
              {premises.vigencia && ' Na vigência futura, só vencimentos, funções e o que deles decorre são reajustados; IR, PSS e benefícios são os atuais.'} Não inclui
              adicional de qualificação, vantagens pessoais, gratificações específicas, outros benefícios nem descontos pessoais.
              Confira sempre o contracheque.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
