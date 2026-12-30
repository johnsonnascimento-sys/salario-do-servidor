import { useEffect, useMemo, useState } from 'react';
import { QuickSimulationFields } from '../components/QuickSimulation/QuickSimulationFields';
import { QuickNet, QuickSimulationResult } from '../components/QuickSimulation/QuickSimulationResult';
import { brazilianDate } from '../components/Content/formatters';
import pagesSeo from '../content/page-seo.json';
import { useDocumentSeo } from '../hooks/useDocumentSeo';
import type { CalculatorState, CourtConfig } from '../types';
import {
  buildQuickSimulationState, calculateQuickSimulation, listQuickSimulationOrgs, loadQuickSimulationConfig,
  resolveQuickMonth, resolveQuickSimulationSelection, type QuickSelection, type QuickSimulationOrg,
  type QuickSimulationResult as Result,
} from '../services/compare/quickComparison';
import type { PensionRegimeAnswer, PensionRegimeGroup } from '../utils/pensionRegimeStatus';

interface Calculation {
  input: CalculatorState;
  result?: Result;
  other?: Result;
  message?: string;
  otherUnavailable?: boolean;
}

const defaultError = 'Não foi possível calcular o salário para este mês. Confira os dados informados.';

export default function QuickSimulation() {
  useDocumentSeo({ ...pagesSeo['simulacao-rapida'], path: '/simulacao-rapida' });

  const [orgs, setOrgs] = useState<QuickSimulationOrg[]>();
  const [slug, setSlug] = useState('');
  const [loaded, setLoaded] = useState<{ slug: string; config?: CourtConfig }>();
  const [wanted, setWanted] = useState<Partial<QuickSelection>>({});
  const [reference, setReference] = useState(() => {
    const [year, month] = brazilianDate().split('-');
    return { year, month };
  });
  const [dependents, setDependents] = useState('0');
  const [regimePrev, setRegime] = useState<PensionRegimeGroup>('antigo');
  const [confirmation, setConfirmation] = useState<CalculatorState['regimePrevConfirmacao']>();
  const [completed, setCompleted] = useState<Calculation>();

  useEffect(() => {
    let active = true;
    listQuickSimulationOrgs().then(items => { if (active) setOrgs(items); })
      .catch(() => { if (active) setOrgs([]); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    loadQuickSimulationConfig(slug).then(config => { if (active) setLoaded({ slug, config }); })
      .catch(() => { if (active) setLoaded({ slug }); });
    return () => { active = false; };
  }, [slug]);

  const competence = `${reference.year}-${reference.month}`;
  const config = loaded?.slug === slug ? loaded.config : undefined;
  const validDependents = dependents !== '' && Number.isSafeInteger(Number(dependents)) && Number(dependents) >= 0;
  const month = useMemo(() => config && resolveQuickMonth(config, competence), [config, competence]);
  const fields = useMemo(() =>
    config && month?.date ? resolveQuickSimulationSelection(config, wanted, month) : undefined,
  [config, month, wanted]);
  const hasCareer = Boolean(wanted.cargo && fields?.selection.cargo === wanted.cargo);
  const input = useMemo(() => {
    if (!config || !month?.date || !hasCareer || !fields?.selection.padrao || !validDependents) return undefined;
    return buildQuickSimulationState(config, fields.selection, {
      regimePrev, regimePrevConfirmacao: confirmation, dependentes: Number(dependents),
    }, month);
  }, [config, month, hasCareer, fields, validDependents, regimePrev, confirmation, dependents]);

  useEffect(() => {
    if (!config || !input) return;
    let active = true;
    calculateQuickSimulation(slug, config, input).then(result => {
      if (!active) return;
      setCompleted({ input, result });
      if (input.regimePrevConfirmacao !== 'nao_sei') return;
      const alternative = { ...input, regimePrev: input.regimePrev === 'antigo' ? 'rpc' as const : 'antigo' as const };
      calculateQuickSimulation(slug, config, alternative)
        .then(other => { if (active) setCompleted({ input, result, other }); })
        .catch(() => { if (active) setCompleted({ input, result, otherUnavailable: true }); });
    }).catch(error => {
      if (active) setCompleted({ input, message: error instanceof Error && error.message ? error.message : defaultError });
    });
    return () => { active = false; };
  }, [slug, config, input]);

  const answerRegime = (answer: PensionRegimeAnswer) => {
    if (answer !== 'nao_sei') setRegime(answer);
    setConfirmation(answer === 'nao_sei' ? answer : 'confirmado');
  };

  const current = completed?.input === input ? completed : undefined;
  const message = current?.message ?? month?.message ??
    (loaded?.slug === slug && !config ? 'Não foi possível carregar as tabelas deste órgão.' : undefined) ??
    (fields && !fields.options.cargos.length ? 'Não há cargos cadastrados na tabela salarial deste mês.' : undefined) ??
    (hasCareer && fields && !fields.selection.padrao ? 'Não há padrões cadastrados para este cargo e mês.' : undefined) ??
    (orgs?.length === 0 ? 'Nenhum órgão disponível para a simulação rápida.' : undefined);
  const regime = { regimePrev, regimePrevConfirmacao: confirmation };
  const status = message ?? (!orgs ? 'Carregando órgãos…'
      : !slug ? 'Escolha seu órgão para começar.'
        : !config ? 'Carregando as tabelas do órgão…'
          : !hasCareer ? 'Escolha o cargo para calcular.'
            : !validDependents ? 'Confira o número de dependentes.'
              : 'Calculando…');
  const net = { regime, status, result: current?.result, other: current?.other, otherUnavailable: current?.otherUnavailable };

  return (
    <div className="flex h-full min-h-0 flex-col bg-neutral-50 dark:bg-neutral-950 lg:block">
      <section className="min-h-0 flex-1 overflow-y-auto lg:overflow-visible" aria-labelledby="quick-heading"
        tabIndex={0} data-quick-scroll>
        <header className="border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
          <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-7 lg:px-8">
            <h1 id="quick-heading" className="text-h1 font-extrabold tracking-tight text-brand-ink dark:text-white">Simulação rápida</h1>
            <p className="mt-1.5 max-w-2xl text-body-sm text-neutral-700 sm:text-body dark:text-neutral-300">
              Estime seu salário como servidor efetivo do Poder Judiciário da União ou do Ministério Público da União.
            </p>
          </div>
        </header>
        <div className="mx-auto grid max-w-6xl items-start gap-4 px-4 py-4 sm:px-6 sm:py-6 lg:grid-cols-[1.15fr_1fr] lg:gap-6 lg:px-8">
          <QuickSimulationFields
            orgs={orgs ?? []} slug={slug} {...reference} dependents={dependents} dependentsInvalid={!validDependents}
            hasCareer={hasCareer} options={fields?.options} selection={fields?.selection} regime={regime}
            activityGratification={fields?.activityGratification}
            onOrg={value => { setSlug(value); setWanted({}); }}
            onMonth={month => setReference(value => ({ ...value, month }))} onYear={year => setReference(value => ({ ...value, year }))}
            onSelection={patch => setWanted({ ...(fields?.selection ?? wanted), ...patch })}
            onDependents={setDependents} onRegime={answerRegime}
          />
          <QuickSimulationResult {...net} orgSlug={slug} competence={competence} state={input} />
        </div>
      </section>
      <div className="shrink-0 border-t border-white/15 bg-brand-ink px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-lg lg:hidden" data-quick-bar>
        <QuickNet {...net} />
      </div>
    </div>
  );
}
