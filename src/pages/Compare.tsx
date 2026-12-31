import React, { useEffect, useRef, useState } from 'react';
import { Plus, Scale } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { CareerChangePanel } from '../components/Compare/CareerChangePanel';
import { CompareColumnPicker } from '../components/Compare/CompareColumnPicker';
import { ComparePremises } from '../components/Compare/ComparePremises';
import { CompareHighlight, CompareResultBar, useSiteHeaderHeight } from '../components/Compare/CompareHighlight';
import { CompareResultTable, type CompareResultColumn } from '../components/Compare/CompareResultTable';
import { CompareReferenceTable, type CompareReferenceColumn } from '../components/Compare/CompareReferenceTable';
import { useDocumentSeo } from '../hooks/useDocumentSeo';
import pagesSeo from '../content/page-seo.json';
import { configService } from '../services/config/ConfigService';
import { mapEffectiveConfigToCourtConfig } from '../services/config/mapEffectiveConfig';
import { listRawPublicOrgCatalog } from '../services/config/orgCatalogService';
import {
  buildComparisonState,
  calculateComparison,
  hasPendingAdjustment,
  lacksFutureAdjustment,
  listComparisonVigencias,
  resolveComparisonSelection,
  type ComparisonFigures,
  type ComparisonPremises,
  type ComparisonSelection,
} from '../services/compare/careerComparison';
import { buildComparisonUrl, parseComparisonUrl } from '../services/compare/comparisonUrl';
import { listComparableOrgs, resolveComparableSlug, type ComparableOrg } from '../services/compare/comparisonOrgs';
import { calculateComparisonReference, type ComparisonReferenceValues } from '../services/compare/comparisonReference';
import { shortColumnLines } from '../services/compare/comparisonLabels';
import { isQuickSimulationOrg } from '../services/compare/quickComparison';
import { FIELD, LABEL } from '../components/Compare/compareFields';
import type { CourtConfig } from '../types';
import { pensionRegimeAssumption } from '../utils/pensionRegimeStatus';

const MAX_COLUMNS = 3;

interface Column {
  id: number;
  orgSlug: string;
  wanted: Partial<ComparisonSelection>;
}

interface Computed {
  figures: ComparisonFigures | null;
  reference: ComparisonReferenceValues | null;
  message?: string;
}

export default function Compare() {
  useDocumentSeo({ ...pagesSeo.comparar, path: '/comparar' });

  const [orgs, setOrgs] = useState<ComparableOrg[]>([]);
  const [careerOrgs, setCareerOrgs] = useState<ComparableOrg[]>([]);
  const [catalogLoaded, setCatalogLoaded] = useState(false);
  const [columns, setColumns] = useState<Column[]>([]);
  const [configs, setConfigs] = useState<Record<string, CourtConfig | null>>({});
  const [results, setResults] = useState<Record<number, Computed>>({});
  const [premises, setPremises] = useState<ComparisonPremises>({ regimePrev: 'antigo', dependentes: 0 });
  const [searchParams, setSearchParams] = useSearchParams();
  const careerMode = searchParams.get('modo') === 'carreira';
  const openingCareer = useRef(false);
  const initialParams = useRef(searchParams);
  const nextId = useRef(MAX_COLUMNS + 1);
  const requested = useRef(new Set<string>());
  const highlight = useRef<HTMLElement>(null);
  const headerHeight = useSiteHeaderHeight();

  useEffect(() => {
    let active = true;
    listRawPublicOrgCatalog().then((items) => {
      if (!active) return;
      const available = listComparableOrgs(items);
      setOrgs(available);
      setCareerOrgs(listComparableOrgs(items.filter(item => isQuickSimulationOrg(item.branch, item.status)), { collapseGeneralRule: true }));
      setCatalogLoaded(true);
      const first = available[0]?.slug;
      if (!first) return;
      const saved = parseComparisonUrl(initialParams.current, (slug) => resolveComparableSlug(slug, items), MAX_COLUMNS);
      const initial = [...saved.columns];
      if (initial.length === 0) initial.push({ orgSlug: first, wanted: {} });
      if (initial.length === 1) initial.push({ orgSlug: available[1]?.slug ?? first, wanted: {} });
      setColumns(initial.map((column, index) => ({ id: index + 1, ...column })));
      setPremises(saved.premises);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (careerMode) return;
    for (const { orgSlug } of columns) {
      if (requested.current.has(orgSlug)) continue;
      requested.current.add(orgSlug);
      configService
        .getEffectiveConfig(orgSlug)
        .then((effective) => setConfigs((prev) => ({ ...prev, [orgSlug]: mapEffectiveConfigToCourtConfig(effective) })))
        .catch(() => setConfigs((prev) => ({ ...prev, [orgSlug]: null })));
    }
  }, [columns, careerMode]);

  const resolved = columns.map((column) => {
    const config = configs[column.orgSlug];
    return { column, config, ...(config ? resolveComparisonSelection(config, column.wanted, undefined, premises.vigencia) : {}) };
  });
  const vigencias = listComparisonVigencias(
    columns.map((column) => configs[column.orgSlug]).filter((config): config is CourtConfig => Boolean(config))
  );

  useEffect(() => {
    if (careerMode) return;
    let active = true;
    setResults({});
    for (const { id, orgSlug, wanted } of columns) {
      const config = configs[orgSlug];
      if (!config) continue;
      const { selection } = resolveComparisonSelection(config, wanted);
      const generalRule = Boolean(orgs.find((org) => org.slug === orgSlug)?.generalRule);
      calculateComparison(orgSlug, config, selection, premises)
        .then(async (figures): Promise<Computed> => {
          const reference = await calculateComparisonReference(orgSlug, config, selection, premises, {
            generalRule,
            monthlyNet: figures?.liquido ?? null,
          }).catch(() => null);
          return {
            figures,
            reference,
            message: figures ? undefined : 'Este caso exige dados adicionais: use o simulador.',
          };
        })
        .catch((): Computed => ({ figures: null, reference: null, message: 'Não foi possível calcular esta opção.' }))
        .then((computed) => { if (active) setResults((prev) => ({ ...prev, [id]: computed })); });
    }
    return () => { active = false; };
  }, [columns, configs, premises, careerMode, orgs]);

  // O endereço guarda a comparação: serve para voltar do simulador e para compartilhar.
  const comparisonUrl = columns.length === 0 ? '' : buildComparisonUrl(
    resolved.map(({ column, selection }) => ({ orgSlug: column.orgSlug, wanted: selection ?? column.wanted })), premises
  ).toString();
  useEffect(() => {
    if (careerMode) {
      openingCareer.current = false;
      return;
    }
    if (!openingCareer.current && comparisonUrl && comparisonUrl !== searchParams.toString()) {
      setSearchParams(comparisonUrl, { replace: true });
    }
  }, [careerMode, comparisonUrl, searchParams, setSearchParams]);

  const orgName = (slug: string) => orgs.find((org) => org.slug === slug)?.name ?? slug;
  const loadedOrgs = resolved.filter(({ config }) => config);
  const militaryOrgs = [...new Set(loadedOrgs.filter(({ config }) => config?.militaryPayroll).map(({ column }) => orgName(column.orgSlug)))];
  const stateCivilOrgs = [...new Set(loadedOrgs.filter(({ config }) => config?.stateCivilPayroll).map(({ column }) => orgName(column.orgSlug)))];
  const hasFederal = loadedOrgs.some(({ config }) => !config?.militaryPayroll && !config?.stateCivilPayroll);

  const columnMessage = (id: number, config: CourtConfig | null | undefined) => {
    if (config === null) return 'Não foi possível carregar este órgão.';
    if (!config || !results[id]) return 'Calculando…';
    if (results[id].message) return results[id].message;
    if (results[id].figures?.alert) return results[id].figures!.alert;
    if (hasPendingAdjustment(config, premises.vigencia)) return 'Reajuste aguardando promulgação';
    if (lacksFutureAdjustment(config, premises.vigencia)) return 'Sem reajuste cadastrado até esta data: valores atuais';
    return undefined;
  };

  const resultColumns: CompareResultColumn[] = resolved.map(({ column, config, options, selection }, index) => {
    const org = orgs.find((item) => item.slug === column.orgSlug);
    const cargo = options?.cargos.find((item) => item.value === selection?.cargo)?.label;
    const padrao = options?.padroes.find((item) => item.value === selection?.padrao)?.label;
    const funcao = options?.funcoes.find((item) => item.value === selection?.funcao)?.label;
    return {
      id: column.id,
      title: `Opção ${index + 1}`,
      orgName: orgName(column.orgSlug),
      subtitle: [cargo, padrao, funcao].filter(Boolean).join(' · '),
      shortLines: shortColumnLines(cargo, padrao, funcao, org?.shortName),
      figures: results[column.id]?.figures ?? null,
      regime: config?.militaryPayroll || config?.stateCivilPayroll ? undefined : pensionRegimeAssumption(premises),
      message: columnMessage(column.id, config),
    };
  });

  const referenceColumns: CompareReferenceColumn[] = resultColumns.map((column, index) => ({
    id: column.id,
    title: column.title,
    orgName: column.orgName,
    subtitle: column.subtitle,
    shortLines: column.shortLines,
    generalRule: orgs.find((item) => item.slug === resolved[index].column.orgSlug)?.generalRule,
    reference: results[column.id]?.reference ?? null,
  }));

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
          <h1 className="mt-4 text-h1 font-extrabold tracking-tight sm:text-display-lg">Comparar cargos</h1>
          <p className="mt-3 max-w-2xl text-body-lg text-neutral-300">
            {careerMode ? 'Veja o efeito de uma progressão ou de um reajuste cadastrado no líquido mensal.'
              : 'Coloque lado a lado cargos do PJU e do MPU e veja a diferença no bruto e no líquido.'}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        {careerOrgs.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <label className={`${LABEL} block w-full sm:max-w-xs`}>
              Modo do comparador
              <select className={FIELD} value={careerMode ? 'carreira' : 'cargos'} onChange={event => {
                const next = new URLSearchParams(comparisonUrl);
                // O carregamento das colunas pode atualizar o endereço durante a troca de modo.
                openingCareer.current = event.target.value === 'carreira';
                if (openingCareer.current) next.set('modo', 'carreira');
                setSearchParams(next);
              }}>
                <option value="cargos">Comparar cargos</option>
                <option value="carreira">Simular progressão ou reajuste</option>
              </select>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className={`rounded-xl border p-3.5 text-body-sm ${!careerMode
                ? 'border-brand-blue/40 bg-primary-50/60 dark:border-brand-sky/40 dark:bg-neutral-800'
                : 'border-neutral-200 bg-neutral-50/60 dark:border-neutral-800 dark:bg-neutral-950/50'}`}>
                <p className="font-bold text-brand-ink dark:text-white">Comparar cargos</p>
                <p className="mt-1 text-neutral-600 dark:text-neutral-300">
                  Coloca lado a lado 2 ou 3 opções de órgãos, cargos, padrões, funções e adicional de qualificação,
                  comparando bruto, líquido e regras locais de cada tribunal (hora extra, diárias, saúde, GAACTA e mais).
                </p>
              </div>
              <div className={`rounded-xl border p-3.5 text-body-sm ${careerMode
                ? 'border-brand-blue/40 bg-primary-50/60 dark:border-brand-sky/40 dark:bg-neutral-800'
                : 'border-neutral-200 bg-neutral-50/60 dark:border-neutral-800 dark:bg-neutral-950/50'}`}>
                <p className="font-bold text-brand-ink dark:text-white">Simular progressão ou reajuste</p>
                <p className="mt-1 text-neutral-600 dark:text-neutral-300">
                  Calcula a diferença no líquido mensal ao avançar para um padrão superior do mesmo cargo ou ao aplicar
                  uma parcela de reajuste já promulgada em lei.
                </p>
              </div>
            </div>
          </div>
        )}
        {!catalogLoaded && <p role="status" className="text-body text-neutral-600 dark:text-neutral-400">Carregando órgãos…</p>}
        {catalogLoaded && orgs.length === 0 && (
          <p role="status" className="text-body text-neutral-600 dark:text-neutral-400">Nenhum órgão disponível para comparação no momento.</p>
        )}

        {careerMode && catalogLoaded && <CareerChangePanel orgs={careerOrgs} />}

        {!careerMode && columns.length > 0 && (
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

            <ComparePremises
              premises={premises}
              vigencias={vigencias}
              militaryOrgs={militaryOrgs}
              hasFederal={hasFederal}
              stateCivilOrgs={stateCivilOrgs}
              onChange={(patch) => setPremises((prev) => ({ ...prev, ...patch }))}
            />

            <CompareHighlight ref={highlight} columns={resultColumns} top={headerHeight} />

            <CompareResultTable columns={resultColumns} top={headerHeight} />

            <CompareReferenceTable columns={referenceColumns} top={headerHeight} />

            <div className="space-y-2 text-body-sm text-neutral-600 dark:text-neutral-400">
              <p>
                Estimativa mensal da competência atual, com as regras vigentes de cada órgão.
                {premises.vigencia && ' Na vigência futura, só vencimentos, funções e o que deles decorre são reajustados; Imposto de Renda, previdência e benefícios são os atuais.'}
              </p>
              {columns.some((column) => orgs.find((org) => org.slug === column.orgSlug)?.generalRule) && (
                <p>
                  <strong>Regra geral:</strong> a carreira básica é a mesma em todos os tribunais do Judiciário da União. Esta opção
                  não inclui normas locais próprias; para comparar diárias, divisor de hora extra, assistência à saúde e GAACTA, selecione um tribunal específico.
                </p>
              )}
              {hasFederal && (
                <p>
                  <strong>Órgãos federais:</strong> inclui sempre o auxílio-alimentação e o adicional de qualificação escolhido na opção. Não inclui vantagens pessoais,
                  gratificações específicas, outros benefícios nem descontos pessoais.
                </p>
              )}
              {militaryOrgs.length > 0 && (
                <p>
                  <strong>{militaryOrgs.join(', ')}:</strong> inclui os quinquênios, a sexta-parte, a insalubridade, a função e as verbas de alimentação
                  informados na opção, e desconta a contribuição para a assistência médica. Não inclui jornadas extras, outras gratificações
                  e descontos pessoais.
                  {hasFederal && ' A alimentação só entra quando os dias ou turnos são preenchidos.'}
                </p>
              )}
              {stateCivilOrgs.length > 0 && (
                <p>
                  <strong>{stateCivilOrgs.join(', ')}:</strong> inclui a tabela do cargo, o cargo em comissão, o adicional de qualificação,
                  os quinquênios, a sexta-parte e os auxílios de alimentação, transporte e saúde informados na opção, e desconta o
                  Instituto de Assistência Médica ao Servidor Público Estadual (IAMSPE) do titular. Não inclui gratificações específicas,
                  insalubridade, substituição, 13º, férias, auxílios por filho, diligências, previdência complementar nem descontos pessoais.
                  O abate-teto é só uma estimativa e não reduz o líquido.
                </p>
              )}
              <p>Confira sempre o contracheque.</p>
            </div>
            <CompareResultBar columns={resultColumns} target={highlight} top={headerHeight} />
          </>
        )}
      </div>
    </div>
  );
}
