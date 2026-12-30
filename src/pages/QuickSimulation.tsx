import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { CalculatorHeader } from '../components/Calculator/CalculatorHeader';
import { QuickSimulationFields } from '../components/QuickSimulation/QuickSimulationFields';
import { QuickNet, QuickSimulationResult } from '../components/QuickSimulation/QuickSimulationResult';
import { useQuickSimulationSession } from '../components/QuickSimulation/useQuickSimulationSession';
import pagesSeo from '../content/page-seo.json';
import { useDocumentSeo } from '../hooks/useDocumentSeo';
import type { CalculatorState, CourtConfig } from '../types';
import {
  buildQuickSimulationState, calculateQuickSimulation, listQuickSimulationOrgs, loadQuickSimulationConfig,
  resolveQuickMonth, resolveQuickSimulationSelection, type QuickSimulationOrg,
  type QuickSimulationResult as Result,
} from '../services/compare/quickComparison';
import { buildAdvancedModeNavigation } from '../services/compare/simulationMode';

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

  const location = useLocation();
  const orgRef = useRef<HTMLSelectElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [orgs, setOrgs] = useState<QuickSimulationOrg[]>();
  const [loaded, setLoaded] = useState<{ slug: string; config?: CourtConfig }>();
  const [completed, setCompleted] = useState<Calculation>();
  const session = useQuickSimulationSession(loaded);
  const {
    slug, wanted, reference, dependents, regimePrev, confirmation,
    returnVisit, waitingAccount, draftBlocked, resetCount,
  } = session;

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    if (location.state?.fromAdvanced) headingRef.current?.focus({ preventScroll: true });
  }, [location.key, location.state]);

  useEffect(() => {
    if (resetCount > 0) setCompleted(undefined);
  }, [resetCount]);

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
  const transferableState = useMemo(() => {
    if (!config || !month?.date || !fields || !validDependents) return undefined;
    const selection = hasCareer ? fields.selection : { ...fields.selection, cargo: '', padrao: '' };
    return buildQuickSimulationState(config, selection, {
      regimePrev, regimePrevConfirmacao: confirmation, dependentes: Number(dependents),
    }, month);
  }, [config, month, hasCareer, fields, validDependents, regimePrev, confirmation, dependents]);
  const input = hasCareer && transferableState?.padrao ? transferableState : undefined;
  const advanceState = useMemo(() => buildAdvancedModeNavigation(config, transferableState, returnVisit),
    [config, transferableState, returnVisit]);
  const selectedOrg = orgs?.find(org => org.slug === slug);
  const advancedTo = selectedOrg || returnVisit ? `/simulador/${slug}` : '/#simulators';
  const fromNonEffective = Boolean(returnVisit?.state.commissionProfile);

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

  const current = completed?.input === input ? completed : undefined;
  const message = current?.message ?? month?.message ??
    (loaded?.slug === slug && !config ? 'Não foi possível carregar as tabelas deste órgão.' : undefined) ??
    (fields && !fields.options.cargos.length ? 'Não há cargos cadastrados na tabela salarial deste mês.' : undefined) ??
    (hasCareer && fields && !fields.selection.padrao ? 'Não há padrões cadastrados para este cargo e mês.' : undefined) ??
    (orgs?.length === 0 ? 'Nenhum órgão disponível para a simulação rápida.' : undefined);
  const regime = { regimePrev, regimePrevConfirmacao: confirmation };
  const status = message ?? (waitingAccount || !orgs ? 'Carregando órgãos…'
      : !slug ? 'Escolha seu órgão para começar.'
        : !config ? 'Carregando as tabelas do órgão…'
          : !hasCareer ? 'Escolha o cargo para calcular.'
            : !validDependents ? 'Confira o número de dependentes.'
              : 'Calculando…');
  const net = { regime, status, result: current?.result, other: current?.other, otherUnavailable: current?.otherUnavailable };

  return (
    <div className="calculator-shell flex h-full flex-col bg-neutral-50 max-lg:!my-0 max-lg:!min-h-0 dark:bg-neutral-950 lg:block lg:h-auto">
      <section className="min-h-0 flex-1 overflow-y-auto rounded-t-[inherit] lg:overflow-visible" aria-labelledby="quick-heading"
        tabIndex={0} data-quick-scroll>
        <CalculatorHeader agencyName={selectedOrg?.name} courtConfig={config}
          onOpenOrgSwitcher={() => orgRef.current?.focus()} orgSwitcherLabel={slug ? 'Trocar órgão' : 'Selecionar órgão'}
          simulationMode={{ current: 'quick', to: advancedTo, state: advanceState, onClick: session.handleOpenAdvanced }} />
        <div className="border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
          <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-7 lg:px-8">
            <h1 id="quick-heading" ref={headingRef} tabIndex={-1}
              className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">Simulação rápida</h1>
            <p className="mt-1.5 max-w-2xl text-body-sm text-neutral-700 sm:text-body dark:text-neutral-300">
              Estime seu salário como servidor efetivo do Poder Judiciário da União ou do Ministério Público da União.
            </p>
            {fromNonEffective && (
              <p role="status" className="mt-3 rounded-xl border border-warning-300 bg-warning-50 px-3.5 py-2.5 text-body-sm text-warning-900 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-100">
                A simulação rápida calcula apenas como servidor efetivo. Escolher um cargo aqui muda para servidor efetivo no avançado; se não escolher, o avançado continua como estava.
              </p>
            )}
            {returnVisit && <p className="mt-2 text-body-sm text-neutral-700 dark:text-neutral-300">
              As parcelas extras ficam guardadas no avançado e podem mudar o líquido por lá.
            </p>}
            {draftBlocked && (
              <p role="status" data-quick-draft-blocked className="mt-2 text-body-sm text-neutral-700 dark:text-neutral-300">
                Este navegador não deixa guardar o rascunho. A simulação funciona, mas recarregar a página apaga o preenchimento.
              </p>
            )}
          </div>
        </div>
        <div className="mx-auto grid max-w-6xl items-start gap-4 px-4 py-4 sm:px-6 sm:py-6 lg:grid-cols-[1.15fr_1fr] lg:gap-6 lg:px-8">
          <QuickSimulationFields
            orgs={waitingAccount ? [] : orgs ?? []} slug={slug} {...reference} dependents={dependents} dependentsInvalid={!validDependents}
            hasCareer={hasCareer} options={fields?.options} selection={fields?.selection} regime={regime}
            activityGratification={fields?.activityGratification} orgRef={orgRef}
            onOrg={session.handleOrg}
            onMonth={session.handleMonth} onYear={session.handleYear}
            onSelection={patch => session.handleSelection({ ...(fields?.selection ?? wanted), ...patch })}
            onDependents={session.handleDependents} onRegime={session.handleRegime}
          />
          <QuickSimulationResult {...net} config={config} competence={competence} advancedTo={advancedTo} advancedState={advanceState}
            onOpenAdvanced={session.handleOpenAdvanced} />
        </div>
      </section>
      <div className="shrink-0 border-t border-white/15 bg-brand-ink px-4 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-lg lg:hidden" data-quick-bar>
        <QuickNet {...net} />
      </div>
    </div>
  );
}
