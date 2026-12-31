import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { useLocation, useNavigationType, useOutletContext } from 'react-router-dom';
import type { SiteLayoutContext } from '../MainLayout';
import { brazilianDate } from '../Content/formatters';
import { CAREER_PARAM, resolveCareerSelection } from '../../services/config/catalogCareerSelection';
import { useAuth } from '../../contexts/AuthContext';
import type { CalculatorState, CourtConfig } from '../../types';
import {
  type QuickSelection,
} from '../../services/compare/quickComparison';
import { quickInputsFromAdvanced, type AdvancedSimulationVisit } from '../../services/compare/simulationMode';
import type { PensionRegimeAnswer, PensionRegimeGroup } from '../../utils/pensionRegimeStatus';
import { isDraftFrom, readCalculatorDraft, type CalculatorDraft } from '../../utils/calculatorDraft';
import { hydrateCalculatorState } from '../../utils/calculatorState';
import { clearQuickSimulationDraft, draftAccountMark } from '../../utils/privateSessionStorage';
import {
  isQuickDraftFrom,
  readQuickSimulationDraft,
  saveQuickSimulationDraft,
} from '../../utils/quickSimulationDraft';

function todayReference() {
  const [year, month] = brazilianDate().split('-');
  return { year, month };
}

function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function useQuickSimulationSession(loaded?: { slug: string; config?: CourtConfig }) {
  const location = useLocation();
  const navigationType = useNavigationType();
  const layout = useOutletContext<SiteLayoutContext>();
  const { user, loading: authLoading, sessionEpoch } = useAuth();
  const account = draftAccountMark(user?.id);
  const accountKnown = !authLoading;
  const authSession = `${sessionEpoch}:${account ?? ''}`;
  const fromAdvancedKey = (location.state as { fromAdvanced?: string } | null)?.fromAdvanced;
  const inMemoryAdvanced = layout.readAdvanced(fromAdvancedKey);
  const preferInMemory = Boolean(inMemoryAdvanced && navigationType !== 'POP');

  const [waitingAccount, setWaitingAccount] = useState(() =>
    navigationType === 'POP' &&
    Boolean(readQuickSimulationDraft() || readCalculatorDraft()),
  );
  const [slug, setSlug] = useState(preferInMemory ? (inMemoryAdvanced?.slug ?? '') : '');
  const [wanted, setWanted] = useState<Partial<QuickSelection>>(preferInMemory ? (inMemoryAdvanced?.quick?.wanted ?? {}) : {});
  const [reference, setReference] = useState(() => (preferInMemory ? inMemoryAdvanced?.quick?.reference : undefined) ?? todayReference());
  const [dependents, setDependents] = useState(String((preferInMemory ? inMemoryAdvanced?.quick?.dependents : undefined) ?? 0));
  const [regimePrev, setRegime] = useState<PensionRegimeGroup>((preferInMemory ? inMemoryAdvanced?.quick?.regimePrev : undefined) ?? 'antigo');
  const [confirmation, setConfirmation] = useState<CalculatorState['regimePrevConfirmacao']>(
    preferInMemory ? inMemoryAdvanced?.quick?.regimePrevConfirmacao : undefined,
  );
  const [linkedAdvancedSlug, setLinkedAdvancedSlug] = useState<string | undefined>(preferInMemory ? inMemoryAdvanced?.slug : undefined);
  const [linkedAdvancedDraft, setLinkedAdvancedDraft] = useState<CalculatorDraft | null>(null);
  const [pendingAdvancedSync, setPendingAdvancedSync] = useState<CalculatorDraft | null>(null);
  const [draftBlocked, setDraftBlocked] = useState(false);
  const [resetCount, setResetCount] = useState(0);

  // Órgão e cargo escolhidos na página inicial; o cargo é aplicado quando a configuração chega.
  const [pendingCareer, setPendingCareer] = useState<{ slug: string; career: string }>();

  const knownAuthSessionRef = useRef<string | null>(accountKnown ? authSession : null);
  const resolvedEntryRef = useRef<string | null>(null);
  const touchedRef = useRef(false);

  const resetFields = () => {
    setSlug('');
    setWanted({});
    setReference(todayReference());
    setDependents('0');
    setRegime('antigo');
    setConfirmation(undefined);
    setLinkedAdvancedSlug(undefined);
    setLinkedAdvancedDraft(null);
    setPendingAdvancedSync(null);
    setDraftBlocked(false);
    setPendingCareer(undefined);
    setResetCount(count => count + 1);
    touchedRef.current = false;
  };

  // Saída, expiração ou troca de conta: zera a tela sem regravar o que era da sessão anterior.
  useEffect(() => {
    if (!accountKnown) return;
    if (knownAuthSessionRef.current === null) {
      knownAuthSessionRef.current = authSession;
      return;
    }
    if (knownAuthSessionRef.current !== authSession) {
      knownAuthSessionRef.current = authSession;
      resolvedEntryRef.current = location.key;
      setWaitingAccount(false);
      resetFields();
    }
  }, [accountKnown, authSession, location.key]);

  // Resolução única por entrada do histórico, depois que se sabe quem está conectado.
  useEffect(() => {
    if (!accountKnown || resolvedEntryRef.current === location.key) return;
    resolvedEntryRef.current = location.key;
    setWaitingAccount(false);

    const rawQuick = readQuickSimulationDraft();
    const storedQuick = rawQuick && isQuickDraftFrom(rawQuick, account) ? rawQuick : null;
    if (rawQuick && !storedQuick) clearQuickSimulationDraft();

    const rawAdv = readCalculatorDraft();
    const validAdv = rawAdv && isDraftFrom(rawAdv, account) ? rawAdv : null;

    if (inMemoryAdvanced && (preferInMemory || (!storedQuick && !validAdv))) {
      const quick = inMemoryAdvanced.quick;
      const matchingAdv = validAdv && validAdv.slug === inMemoryAdvanced.slug ? validAdv : null;
      setLinkedAdvancedSlug(inMemoryAdvanced.slug);
      setLinkedAdvancedDraft(matchingAdv);
      setPendingAdvancedSync(null);
      if (quick) {
        setSlug(inMemoryAdvanced.slug);
        setWanted(quick.wanted);
        setReference(quick.reference);
        setDependents(String(quick.dependents));
        setRegime(quick.regimePrev);
        setConfirmation(quick.regimePrevConfirmacao);
        const saved = saveQuickSimulationDraft({
          account,
          slug: inMemoryAdvanced.slug,
          reference: quick.reference,
          wanted: quick.wanted,
          dependents: String(quick.dependents),
          regimePrev: quick.regimePrev,
          regimePrevConfirmacao: quick.regimePrevConfirmacao,
          linkedAdvancedSlug: inMemoryAdvanced.slug,
        });
        setDraftBlocked(!saved);
      }
      touchedRef.current = false;
      return;
    }

    const params = new URLSearchParams(location.search);
    const presetSlug = params.get('orgao')?.trim().toLowerCase();
    const openPreset = () => {
      if (!presetSlug) return;
      touchedRef.current = true;
      setSlug(presetSlug);
      const career = params.get(CAREER_PARAM);
      if (career) setPendingCareer({ slug: presetSlug, career });
    };

    if (navigationType === 'PUSH' && !fromAdvancedKey) {
      layout.forgetAdvanced();
      clearQuickSimulationDraft();
      if (!touchedRef.current) {
        resetFields();
        openPreset();
      }
      return;
    }

    if (storedQuick) {
      const candidateAdvSlug = storedQuick.linkedAdvancedSlug ?? inMemoryAdvanced?.slug;
      const matchingAdv = candidateAdvSlug && validAdv?.slug === candidateAdvSlug
        ? validAdv : null;
      if (matchingAdv && (matchingAdv.seq ?? 0) > storedQuick.seq) {
        setSlug(matchingAdv.slug);
        setLinkedAdvancedSlug(matchingAdv.slug);
        setLinkedAdvancedDraft(matchingAdv);
        setPendingAdvancedSync(matchingAdv);
        touchedRef.current = false;
        return;
      }
      if (!touchedRef.current) {
        setSlug(storedQuick.slug);
        setWanted(storedQuick.wanted);
        setReference(storedQuick.reference);
        setDependents(storedQuick.dependents);
        setRegime(storedQuick.regimePrev);
        setConfirmation(storedQuick.regimePrevConfirmacao);
      }
      setLinkedAdvancedSlug(matchingAdv ? matchingAdv.slug : storedQuick.linkedAdvancedSlug);
      setLinkedAdvancedDraft(matchingAdv);
      setPendingAdvancedSync(null);
      return;
    }

    if ((fromAdvancedKey || inMemoryAdvanced) && validAdv) {
      setSlug(validAdv.slug);
      setLinkedAdvancedSlug(validAdv.slug);
      setLinkedAdvancedDraft(validAdv);
      setPendingAdvancedSync(validAdv);
      touchedRef.current = false;
      return;
    }

    if (navigationType === 'POP' && !touchedRef.current) {
      resetFields();
    }
    if (!touchedRef.current) openPreset();
  }, [accountKnown, account, location.key, navigationType, fromAdvancedKey, inMemoryAdvanced, preferInMemory]);

  // Quando o avançado foi alterado depois da rápida (ex.: voltar do navegador), sincroniza após carregar a config.
  useEffect(() => {
    if (!pendingAdvancedSync || loaded?.slug !== pendingAdvancedSync.slug) return;
    if (!loaded.config) {
      setPendingAdvancedSync(null);
      return;
    }
    const quick = quickInputsFromAdvanced(hydrateCalculatorState(pendingAdvancedSync.state), loaded.config);
    setWanted(quick.wanted);
    setReference(quick.reference);
    setDependents(String(quick.dependents));
    setRegime(quick.regimePrev);
    setConfirmation(quick.regimePrevConfirmacao);
    setPendingAdvancedSync(null);
    touchedRef.current = false;
    const saved = saveQuickSimulationDraft({
      account,
      slug: pendingAdvancedSync.slug,
      reference: quick.reference,
      wanted: quick.wanted,
      dependents: String(quick.dependents),
      regimePrev: quick.regimePrev,
      regimePrevConfirmacao: quick.regimePrevConfirmacao,
      linkedAdvancedSlug: pendingAdvancedSync.slug,
    });
    setDraftBlocked(!saved);
  }, [pendingAdvancedSync, loaded, account]);

  useEffect(() => {
    if (!pendingCareer || loaded?.slug !== pendingCareer.slug || !loaded.config) return;
    const selection = resolveCareerSelection(pendingCareer.career, loaded.config);
    if (selection && 'cargo' in selection && selection.cargo) {
      setWanted(value => (value.cargo ? value : { ...value, cargo: selection.cargo }));
    }
    setPendingCareer(undefined);
  }, [pendingCareer, loaded]);

  // Autosave apenas após edição feita pela pessoa.
  useEffect(() => {
    if (!accountKnown || pendingAdvancedSync || !touchedRef.current || knownAuthSessionRef.current !== authSession) return;
    const saved = saveQuickSimulationDraft({
      account,
      slug,
      reference,
      wanted,
      dependents,
      regimePrev,
      regimePrevConfirmacao: confirmation,
      ...(linkedAdvancedSlug ? { linkedAdvancedSlug } : {}),
    });
    setDraftBlocked(!saved);
  }, [accountKnown, pendingAdvancedSync, authSession, account, slug, reference, wanted, dependents, regimePrev, confirmation, linkedAdvancedSlug]);

  const markEdited = () => {
    touchedRef.current = true;
    setPendingAdvancedSync(null);
  };

  const handleOrg = (nextSlug: string) => {
    markEdited();
    if (nextSlug !== slug) {
      setWanted({});
    }
    setSlug(nextSlug);
  };

  const handleMonth = (month: string) => { markEdited(); setReference(value => ({ ...value, month })); };
  const handleYear = (year: string) => { markEdited(); setReference(value => ({ ...value, year })); };
  const handleSelection = (nextWanted: Partial<QuickSelection>) => { markEdited(); setWanted(nextWanted); };
  const handleDependents = (value: string) => { markEdited(); setDependents(value); };
  const handleRegime = (answer: PensionRegimeAnswer) => {
    markEdited();
    if (answer !== 'nao_sei') setRegime(answer);
    setConfirmation(answer === 'nao_sei' ? answer : 'confirmado');
  };

  /** Guarda a rápida antes de sair para a avançada, para o “voltar” do navegador. */
  const keepDraft = () => {
    if (!slug || !accountKnown) return;
    const saved = saveQuickSimulationDraft({
      account,
      slug,
      reference,
      wanted,
      dependents,
      regimePrev,
      regimePrevConfirmacao: confirmation,
      linkedAdvancedSlug: linkedAdvancedSlug === slug ? linkedAdvancedSlug : slug,
    });
    setDraftBlocked(!saved);
  };
  const handleOpenAdvanced = (event: MouseEvent<HTMLAnchorElement>) => {
    if (isPlainClick(event)) keepDraft();
  };

  const config = loaded?.slug === slug ? loaded.config : undefined;
  const draftReturnVisit: AdvancedSimulationVisit | undefined =
    linkedAdvancedDraft && linkedAdvancedDraft.slug === slug && linkedAdvancedSlug === slug
      ? (() => {
          const state = hydrateCalculatorState(linkedAdvancedDraft.state);
          return {
            key: `draft:${slug}`,
            slug,
            step: linkedAdvancedDraft.step,
            state,
            quick: config ? quickInputsFromAdvanced(state, config) : undefined,
          };
        })()
      : undefined;
  const memoryVisit =
    (inMemoryAdvanced?.slug === slug ? inMemoryAdvanced : undefined) ??
    layout.readAdvancedBySlug(slug);
  const memoryReturnVisit: AdvancedSimulationVisit | undefined =
    memoryVisit && linkedAdvancedSlug === slug ? memoryVisit : undefined;
  const returnVisit: AdvancedSimulationVisit | undefined =
    memoryReturnVisit ?? draftReturnVisit;

  return {
    slug,
    wanted,
    reference,
    dependents,
    regimePrev,
    confirmation,
    returnVisit,
    waitingAccount,
    draftBlocked,
    resetCount,
    reset: resetFields,
    handleOrg,
    handleMonth,
    handleYear,
    handleSelection,
    handleDependents,
    handleRegime,
    handleOpenAdvanced,
    keepDraft,
  };
}
