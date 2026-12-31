import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ActionFooter } from '../components/Calculator/ActionFooter';
import { CalculatorFeedback } from '../components/Calculator/CalculatorFeedback';
import { useLastChangeEffect } from '../components/Calculator/hooks/useLastChangeEffect';
import { LivePayslipSidebar } from '../components/Calculator/LivePayslipSidebar';
import { LoginNoticeDialog } from '../components/Calculator/LoginNoticeDialog';
import { MobileResultsBar } from '../components/Calculator/MobileResultsBar';
import DonationModal from '../components/DonationModal';
import { SimulationModesCallout } from '../components/QuickSimulation/SimulationModesCallout';
import { useQuickPayslipActions } from '../components/QuickSimulation/useQuickPayslipActions';
import { CalculatorHeader } from '../components/Calculator/CalculatorHeader';
import { HubOrgSwitcherModal } from '../components/Calculator/HubOrgSwitcherModal';
import { QuickSimulationFields } from '../components/QuickSimulation/QuickSimulationFields';
import { QuickSimulationShortcuts } from '../components/QuickSimulation/QuickSimulationShortcuts';
import { useQuickSimulationSession } from '../components/QuickSimulation/useQuickSimulationSession';
import pagesSeo from '../content/page-seo.json';
import { useDocumentSeo } from '../hooks/useDocumentSeo';
import { CAREER_PARAM, suggestedCareerGratification } from '../services/config/catalogCareerSelection';
import { isGeneralRuleOrgSlug } from '../services/config/catalogCalculatorGroups';
import { listRawPublicOrgCatalog } from '../services/config/orgCatalogService';
import { INITIAL_STATE, type CalculatorState, type CourtConfig, type PublicOrgCatalogItem } from '../types';
import { describePensionRegime, pensionRegimeGroup } from '../utils/pensionRegimeStatus';
import {
  clampReferencePoint, getAllowedReferenceMonths, getAllowedReferenceYears, getCompetenceBounds,
} from '../utils/referenceDateUtils';
import {
  buildQuickSimulationState, calculateQuickSimulation, isQuickSimulationOrg, loadQuickSimulationConfig,
  resolveQuickSimulationMonth, resolveQuickSimulationSelection, type QuickSimulationOrg,
  type QuickSimulationResult as Result,
} from '../services/compare/quickComparison';
import { buildAdvancedModeNavigation } from '../services/compare/simulationMode';
import { buildCompareUrlFromCalculatorState } from '../services/compare/comparisonUrl';

interface Calculation {
  input: CalculatorState;
  result?: Result;
  other?: Result;
  message?: string;
}

const monthName = (month: string) =>
  new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2000, Number(month) - 1, 1))).toUpperCase();

const defaultError = 'Não foi possível calcular o salário para este mês. Confira os dados informados.';

export default function QuickSimulation() {
  useDocumentSeo({ ...pagesSeo['simulacao-rapida'], path: '/simulacao-rapida' });

  const location = useLocation();
  const navigate = useNavigate();
  const orgRef = useRef<HTMLSelectElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [barHeight, setBarHeight] = useState(120);
  const [orgs, setOrgs] = useState<QuickSimulationOrg[]>();
  const [switcherMembers, setSwitcherMembers] = useState<PublicOrgCatalogItem[]>([]);
  const [switcherOpen, setSwitcherOpen] = useState(false);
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
    listRawPublicOrgCatalog().then(items => {
      if (!active) return;
      const members = items.filter(
        item => (item.branch === 'pju' || item.branch === 'mpu') && !item.is_hub && !isGeneralRuleOrgSlug(item.org_slug, item.branch),
      );
      setSwitcherMembers(members);
      setOrgs(
        members
          .filter(item => isQuickSimulationOrg(item.branch, item.status))
          .map(item => ({ slug: item.org_slug, name: item.org_name, status: item.status, generalRule: false })),
      );
    }).catch(() => {
      if (!active) return;
      setSwitcherMembers([]);
      setOrgs([]);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    loadQuickSimulationConfig(slug).then(config => { if (active) setLoaded({ slug, config }); })
      .catch(() => { if (active) setLoaded({ slug }); });
    return () => { active = false; };
  }, [slug]);

  const config = loaded?.slug === slug ? loaded.config : undefined;
  const competenceBounds = useMemo(() => getCompetenceBounds(config), [config]);
  const rawYear = Number(reference.year);
  const rawMonth = Number(reference.month);
  const clampedRef = useMemo(() => {
    if (config && Number.isFinite(rawYear) && Number.isFinite(rawMonth) && rawMonth >= 1 && rawMonth <= 12) {
      return clampReferencePoint({ year: rawYear, month: rawMonth }, competenceBounds);
    }
    return { year: rawYear, month: rawMonth };
  }, [config, rawYear, rawMonth, competenceBounds]);
  const effectiveYear = Number.isFinite(clampedRef.year) ? String(clampedRef.year) : reference.year;
  const effectiveMonth = Number.isFinite(clampedRef.month) ? String(clampedRef.month).padStart(2, '0') : reference.month;
  const allowedYears = useMemo(
    () => (Number.isFinite(clampedRef.year) ? getAllowedReferenceYears(competenceBounds, clampedRef.year) : []),
    [competenceBounds, clampedRef.year],
  );
  const allowedMonths = useMemo(
    () => (Number.isFinite(clampedRef.year) ? getAllowedReferenceMonths(competenceBounds, clampedRef.year) : undefined),
    [competenceBounds, clampedRef.year],
  );
  const competence = `${effectiveYear}-${effectiveMonth}`;
  const validDependents = dependents !== '' && Number.isSafeInteger(Number(dependents)) && Number(dependents) >= 0;
  const month = useMemo(() => config && resolveQuickSimulationMonth(config, competence), [config, competence]);
  const handleYearChange = (nextYear: string) => {
    session.handleYear(nextYear);
    const parsedYear = Number(nextYear);
    if (!config || !Number.isFinite(parsedYear)) return;
    const clamped = clampReferencePoint(
      { year: parsedYear, month: Number.isFinite(clampedRef.month) ? clampedRef.month : 12 },
      competenceBounds,
    );
    const nextMonth = String(clamped.month).padStart(2, '0');
    if (nextMonth !== reference.month) session.handleMonth(nextMonth);
  };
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
  // O cargo achado na busca da Home sugere a gratificação dele, sem marcar nada sozinho.
  const suggested = config && fields && suggestedCareerGratification(
    new URLSearchParams(location.search).get(CAREER_PARAM), fields.selection.cargo, config);
  const suggestion = fields?.selection.gratEspecificaTipo === '0'
    ? fields.activityGratification.options.find(option => option.value === suggested)?.label : undefined;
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
        .catch(() => undefined); // Sem o outro regime, a tela segue com o líquido em uso.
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
  const result = current?.result;
  const ready = Boolean(result);

  const lastChange = useLastChangeEffect({
    enabled: Boolean(config),
    resetKey: `${slug}|${location.key}|${resetCount}`,
    calculationValid: ready,
    netValue: result?.payrollNet ?? 0,
    dailiesNetValue: 0,
    inputToken: input,
  });
  const quickActions = useQuickPayslipActions({
    slug, orgName: selectedOrg?.name, config, input, result, returnVisit, advanceState, reset: session.reset,
  });

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const bars = Array.from(document.querySelectorAll<HTMLElement>('[data-calculator-results-bar]'));
    const measure = () => setBarHeight(Math.max(0, ...bars.map(bar => bar.getBoundingClientRect().height)));
    const observer = new ResizeObserver(measure);
    bars.forEach(bar => observer.observe(bar));
    measure();
    return () => observer.disconnect();
  }, []);

  const shownState: CalculatorState = result?.calculated ?? {
    ...INITIAL_STATE,
    anoRef: Number(effectiveYear) || INITIAL_STATE.anoRef,
    mesRef: monthName(effectiveMonth),
  };
  const focusRegime = () => {
    const question = document.querySelector<HTMLInputElement>('[data-quick-scroll] input[type="radio"]');
    question?.focus();
    question?.scrollIntoView({ block: 'center' });
  };
  const pension = describePensionRegime(regime);
  const group = pensionRegimeGroup(regimePrev);
  const regimeNotice = result && pension ? {
    status: pension,
    nets: pension.unknown && current?.other ? [
      { group, net: result.payrollNet, inUse: true, funprespExcluded: false },
      { group: group === 'antigo' ? 'rpc' as const : 'antigo' as const, net: current.other.payrollNet, inUse: false, funprespExcluded: false },
    ] : null,
    onConfirm: focusRegime,
  } : null;
  const viewStatement = () => {
    if (!selectedOrg && !returnVisit) {
      orgRef.current?.focus();
      return;
    }
    session.keepDraft();
    navigate({ pathname: advancedTo, hash: '#resultado' }, { state: advanceState });
  };
  const compareTo = ready && input ? buildCompareUrlFromCalculatorState(slug, input, config) : undefined;
  const resultProps = {
    ...quickActions.actions, regimeNotice, compareTo,
    resultLabel: 'Líquido do contracheque', resultMessage: status, calculationReady: ready,
  };
  const openAdvanced = (event: MouseEvent<HTMLAnchorElement>) => {
    // Sem órgão não há calculadora para abrir: leva ao campo que falta.
    if (!selectedOrg && !returnVisit) {
      event.preventDefault();
      orgRef.current?.focus();
      return;
    }
    session.handleOpenAdvanced(event);
  };

  return (
    <>
      <MobileResultsBar {...resultProps} liquido={shownState.liquido}
        totalBruto={result?.payrollCredits} totalDescontos={result?.payrollDebits} lastChange={lastChange.effect} />
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">{lastChange.announcement}</p>

      <div className="calculator-workspace calculator-shell flex flex-col" data-quick-scroll
        style={{ '--calculator-bar-height': `${barHeight}px` } as CSSProperties}>
        <CalculatorHeader agencyName={selectedOrg?.name} courtConfig={config}
          onOpenOrgSwitcher={() => setSwitcherOpen(true)} orgSwitcherLabel={slug ? 'Trocar órgão' : 'Selecionar órgão'}
          simulationMode={{ current: 'quick', to: advancedTo, state: advanceState, onClick: openAdvanced }} />
        <div className="calculator-layout">
          <section data-calculator-content className="calculator-content" aria-labelledby="quick-heading">
            <SimulationModesCallout current="quick" to={advancedTo} state={advanceState} onSwitchMode={openAdvanced} />
            <h1 id="quick-heading" ref={headingRef} tabIndex={-1}
              className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">Simulação rápida</h1>
            <p className="mt-1.5 max-w-2xl text-body-sm text-neutral-700 sm:text-body dark:text-neutral-300">
              Estime seu salário como servidor efetivo do Poder Judiciário da União ou do Ministério Público da União.
            </p>
            {fromNonEffective && (
              <p role="status" className="mt-3 rounded-xl border border-warning-300 bg-warning-50 px-3.5 py-2.5 text-body-sm text-warning-900 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-100">
                A simulação rápida calcula apenas como servidor efetivo. Escolher um cargo aqui muda para servidor efetivo na avançada; se não escolher, a avançada continua como estava.
              </p>
            )}
            {returnVisit && <p className="mt-2 text-body-sm text-neutral-700 dark:text-neutral-300">
              As parcelas extras ficam guardadas na avançada e podem mudar o líquido por lá.
            </p>}
            {draftBlocked && (
              <p role="status" data-quick-draft-blocked className="mt-2 text-body-sm text-neutral-700 dark:text-neutral-300">
                Este navegador não deixa guardar o rascunho. A simulação funciona, mas recarregar a página apaga o preenchimento.
              </p>
            )}
            <div className="mt-4">
              <CalculatorFeedback failedExport={quickActions.failedExport} saveFeedback={quickActions.feedback}
                onRetryExport={ready && quickActions.failedExport ? () => quickActions.exportPayslip(quickActions.failedExport!) : undefined}
                onDismiss={quickActions.dismissFeedback} />
            </div>
            <QuickSimulationFields
              orgs={waitingAccount ? [] : orgs ?? []} slug={slug} month={effectiveMonth} year={effectiveYear}
              allowedMonths={allowedMonths} allowedYears={allowedYears} dependents={dependents} dependentsInvalid={!validDependents}
              hasCareer={hasCareer} options={fields?.options} selection={fields?.selection} regime={regime}
              regimeNets={regimeNotice?.nets ?? null}
              activityGratification={fields?.activityGratification} suggestion={suggestion} orgRef={orgRef}
              onOrg={session.handleOrg}
              onMonth={session.handleMonth} onYear={handleYearChange}
              onSelection={patch => session.handleSelection({ ...(fields?.selection ?? wanted), ...patch })}
              onDependents={session.handleDependents} onRegime={session.handleRegime}
            />
            <QuickSimulationShortcuts config={config} advancedTo={advancedTo} advancedState={advanceState} onOpenAdvanced={openAdvanced} />
          </section>
          <LivePayslipSidebar {...resultProps} state={shownState} courtConfig={config} agencyName={selectedOrg?.name}
            resultRows={result?.resultRows ?? []} dailiesResultRows={result?.dailiesResultRows ?? []}
            onViewFullResult={viewStatement} lastChange={lastChange.effect} />
        </div>
        <ActionFooter {...resultProps} state={shownState}
          totalBruto={result?.payrollCredits} totalDescontos={result?.payrollDebits} />
      </div>

      <DonationModal isOpen={quickActions.donationModalOpen} onClose={() => quickActions.setDonationModalOpen(false)} />
      <LoginNoticeDialog open={Boolean(quickActions.loginTarget)} draftKept={Boolean(quickActions.loginTarget?.draftKept)}
        onClose={quickActions.closeLogin} onLogin={quickActions.login} />
      <HubOrgSwitcherModal
        open={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        members={switcherMembers}
        currentOrgSlug={slug}
        onSelectOrg={(nextSlug) => {
          setSwitcherOpen(false);
          if (nextSlug !== slug) session.handleOrg(nextSlug);
        }}
      />
    </>
  );
}
