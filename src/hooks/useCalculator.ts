/**
 * Hook Principal da Calculadora - Orquestrador
 *
 * Compõe hooks especializados para fornecer interface unificada:
 * - useCalculatorState: Gerenciamento de estado
 * - useCalculatorConfig: Carregamento de configuração
 * - useCalculatorExport: Exportação PDF/Excel
 * - useCalculatorResults: Cálculos e resultados
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useCalculatorState } from './calculator/useCalculatorState';
import { useCalculatorConfig } from './calculator/useCalculatorConfig';
import { useCalculatorExport } from './calculator/useCalculatorExport';
import { useCalculatorResults } from './calculator/useCalculatorResults';
import { useCareerFromSearch } from './calculator/useCareerFromSearch';
import { useRegimeNets } from './calculator/useRegimeNets';
import { useUserAuth } from './user/useUserAuth';
import { createPayslip, updatePayslip } from '../services/user/payslipService';
import { getMyProfile } from '../services/user/profileService';
import { withMilitaryDefaults } from '../services/agency/adapters/militaryStateToParams';
import { INITIAL_STATE } from '../types';
import { CalculatorNavigationState } from '../types/calculatorRestore';
import { buildCalculatorSnapshot, hydrateCalculatorState, PERSISTED_CALCULATED_INPUT_KEYS } from '../utils/calculatorState';
import { isSavedStatePayrollActive, recalculatedNotice, savedStateCivilNotice, type SavedPayslipNotice, type SavedStatePayrollView } from '../utils/stateCivilSnapshot';
import { clearLegacyCalculatorStorage, draftAccountMark } from '../utils/privateSessionStorage';
import { useDraftToRestore } from '../components/Calculator/hooks/useCalculatorDraft';

export const useCalculator = () => {
    const { slug } = useParams<{ slug: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const navigationState = location.state as (CalculatorNavigationState & { editPayslipId?: string }) | null;
    const stateEditPayslipId = navigationState?.editPayslipId;
    const queryEditPayslipId = new URLSearchParams(location.search).get('editPayslipId') || undefined;
    const editPayslipId = stateEditPayslipId || queryEditPayslipId;
    const isRestoringSavedSnapshot = Boolean(editPayslipId || navigationState?.restoreSnapshot?.calculatorState);
    const { user, loading: authLoading, sessionEpoch = 0 } = useUserAuth();
    const account = draftAccountMark(user?.id);
    const draftToRestore = useDraftToRestore({
        slug, account, accountKnown: Boolean(user) || !authLoading, locationKey: location.key,
        savedPayslip: Boolean(editPayslipId), startBlank: Boolean(navigationState?.startBlank),
        hasSnapshot: Boolean(navigationState?.restoreSnapshot?.calculatorState),
    });
    const prevAuthSessionRef = useRef<{ userId: string | null; epoch: number }>({
        userId: user?.id ?? null,
        epoch: sessionEpoch,
    });
    const [savingPayslip, setSavingPayslip] = useState(false);
    const [loggedUserName, setLoggedUserName] = useState('');
    const [exportError, setExportError] = useState<string | null>(null);
    const [frozenSnapshot, setFrozenSnapshot] = useState<SavedStatePayrollView | null>(null);
    const [savedNotice, setSavedNotice] = useState<SavedPayslipNotice | null>(null);

    const restoreSavedView = useCallback((view: SavedStatePayrollView | null) => {
        setFrozenSnapshot(view);
        setSavedNotice(savedStateCivilNotice(view));
    }, []);
    const releaseSavedView = useCallback(() => {
        setFrozenSnapshot(null);
        setSavedNotice(recalculatedNotice);
    }, []);

    const {
        state: formState,
        setState,
        update: rawUpdate,
        updateMany: rawUpdateMany,
        updateSubstDays,
        addRubrica,
        removeRubrica,
        updateRubrica,
        handleTipoCalculoChange
    } = useCalculatorState();

    const update = useCallback((field: Parameters<typeof rawUpdate>[0], value: Parameters<typeof rawUpdate>[1]) => {
        releaseSavedView();
        rawUpdate(field, value);
    }, [rawUpdate, releaseSavedView]);

    const updateMany = useCallback((patch: Parameters<typeof rawUpdateMany>[0]) => {
        releaseSavedView();
        rawUpdateMany(patch);
    }, [rawUpdateMany, releaseSavedView]);

    const {
        agency,
        activeHub,
        agencyService,
        loadingAgency,
        agencyError,
        courtConfig,
        loadingConfig,
        configError,
        unavailableStatus
    } = useCalculatorConfig(slug);

    const state = useMemo(() => withMilitaryDefaults(formState, courtConfig), [formState, courtConfig]);

    useCareerFromSearch({ locationSearch: location.search, slug, courtConfig, skip: isRestoringSavedSnapshot || draftToRestore.status !== 'none', updateMany: rawUpdateMany });

    const {
        donationModalOpen,
        setDonationModalOpen,
        pendingExportType,
        initiateExportPDF: initiateExportPDFBase,
        initiateExportExcel: initiateExportExcelBase,
        handleDonationComplete: handleDonationCompleteBase
    } = useCalculatorExport();

    const { effectiveState: liveResolvedState, calculatedState: liveCalculatedState, resultRows: liveResultRows, dailiesResultRows, calculationStatus: liveCalculationStatus, calculationError: liveCalculationError, calculationPending, pensionContexts } = useCalculatorResults(
        state,
        agencyService,
        courtConfig,
        agency
    );
    // Holerite estadual reaberto: valem as linhas, a memória e os totais salvos até a primeira mudança.
    const savedView = isSavedStatePayrollActive(frozenSnapshot, state, courtConfig) ? frozenSnapshot : null;
    const calculationStatus = savedView ? 'ready' : liveCalculationStatus;
    const calculationError = savedView ? null : liveCalculationError;
    const resultRows = savedView ? savedView.resultRows : liveResultRows;
    const calculatedState = savedView
        ? { ...liveCalculatedState, ...savedView.totals, militaryMemory: savedView.state.militaryMemory, stateCivilMemory: savedView.state.stateCivilMemory, tablesUsed: savedView.state.tablesUsed, incomeTaxMemory: savedView.state.incomeTaxMemory }
        : liveCalculatedState;
    const resolvedState = savedView
        ? {
            ...liveResolvedState, ...savedView.totals,
            militaryMemory: savedView.state.militaryMemory ?? liveResolvedState.militaryMemory,
            stateCivilMemory: savedView.state.stateCivilMemory ?? liveResolvedState.stateCivilMemory,
            incomeTaxMemory: savedView.state.incomeTaxMemory ?? liveResolvedState.incomeTaxMemory,
            // Holerite salvo sem as tabelas não mostra as de hoje, que podem não ser as da conta gravada.
            tablesUsed: savedView.state.tablesUsed,
        }
        : liveResolvedState;
    const calculationReady = calculationStatus === 'ready' && !loadingAgency && !loadingConfig && !configError && !agencyError;
    const isCeilingEstimate = calculationReady && Boolean(calculatedState.abateTetoMemory?.substitutionEstimate);
    const canSaveOrExport = calculationReady && !isCeilingEstimate;
    const effectiveState = { ...resolvedState };
    // Pending results must not overwrite fields that also serve as form inputs.
    if (!calculationReady) {
        PERSISTED_CALCULATED_INPUT_KEYS.forEach((key) => { effectiveState[key] = state[key]; });
    }
    const regimeNets = useRegimeNets({ state, pensionContexts, agencyService, courtConfig, orgSlug: agency?.slug, calculationReady, effectiveState, resultRows, dailiesResultRows });
    const initiateExportPDF = () => {
        if (canSaveOrExport) {
            setExportError(null);
            initiateExportPDFBase();
        }
    };
    const initiateExportExcel = () => {
        if (canSaveOrExport) {
            setExportError(null);
            initiateExportExcelBase();
        }
    };

    const handleDonationComplete = () => {
        if (!canSaveOrExport) return;
        handleDonationCompleteBase(effectiveState, resultRows, courtConfig).catch((error) => {
            setExportError('Não foi possível gerar o arquivo. Seus dados foram mantidos. Selecione PDF ou Excel para tentar novamente.');
            console.error('Falha ao exportar arquivo:', error);
        });
    };

    useEffect(() => {
        if (!user) {
            setLoggedUserName('');
            return;
        }

        const metadataName = String(
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            ''
        ).trim();

        if (metadataName) {
            setLoggedUserName(metadataName);
        }

        let active = true;
        getMyProfile()
            .then((profile) => {
                if (!active) return;
                const profileName = String(profile?.full_name || '').trim();
                if (profileName) {
                    setLoggedUserName(profileName);
                }
            })
            .catch(() => null);

        return () => {
            active = false;
        };
    }, [user]);

    useEffect(() => {
        if (!user || !loggedUserName || isRestoringSavedSnapshot) return;
        if (!state.nome.trim()) {
            update('nome', loggedUserName);
        }
    }, [user, loggedUserName, state.nome, update, isRestoringSavedSnapshot]);

    useEffect(() => {
        const currentUserId = user?.id ?? null;
        const prev = prevAuthSessionRef.current;
        const epochChanged = prev.epoch !== sessionEpoch;
        const userChanged = prev.userId !== currentUserId;
        const loggedInFromAnon = prev.userId === null && currentUserId !== null;

        if (epochChanged || (userChanged && (!loggedInFromAnon || !isRestoringSavedSnapshot))) {
            clearLegacyCalculatorStorage();
            setLoggedUserName('');
            setState(hydrateCalculatorState(INITIAL_STATE));
        }

        prevAuthSessionRef.current = { userId: currentUserId, epoch: sessionEpoch };
    }, [user?.id, sessionEpoch, isRestoringSavedSnapshot, setState]);

    const saveCurrentPayslip = useCallback(async () => {
        if (!canSaveOrExport) {
            return { success: false, reason: 'calculation' as const };
        }
        if (!user) {
            return { success: false, reason: 'auth' as const };
        }

        setSavingPayslip(true);
        try {
            const title = `Holerite ${state.mesRef}/${state.anoRef} - Simulação`;
            const persistedState = buildCalculatorSnapshot(state, calculatedState);

            if (editPayslipId) {
                const updated = await updatePayslip(editPayslipId, {
                    title,
                    agency_slug: courtConfig?.orgSlug || slug || 'jmu',
                    agency_name: agency?.name || 'Órgão não identificado',
                    month_ref: state.mesRef,
                    year_ref: state.anoRef,
                    notes: state.observacoes || '',
                    tags: [],
                    calculator_state: persistedState,
                    result_rows: resultRows,
                    liquido: calculatedState.liquido,
                    total_bruto: calculatedState.totalBruto,
                    total_descontos: calculatedState.totalDescontos,
                });
                setSavedNotice(null);
                return { success: true, id: updated.id, mode: 'updated' as const };
            }

            const created = await createPayslip({
                title,
                agency_slug: courtConfig?.orgSlug || slug || 'jmu',
                agency_name: agency?.name || 'Órgão não identificado',
                month_ref: state.mesRef,
                year_ref: state.anoRef,
                notes: state.observacoes || '',
                tags: [],
                calculator_state: persistedState,
                result_rows: resultRows,
                liquido: calculatedState.liquido,
                total_bruto: calculatedState.totalBruto,
                total_descontos: calculatedState.totalDescontos,
            });
            setSavedNotice(null);
            return { success: true, id: created.id, mode: 'created' as const };
        } finally {
            setSavingPayslip(false);
        }
    }, [user, state, slug, agency?.name, resultRows, editPayslipId, calculatedState, canSaveOrExport]);

    return {
        state,
        calculatedState,
        calculationStatus,
        calculationError,
        calculationPending,
        pensionContexts,
        regimeNets,
        calculationReady,
        isCeilingEstimate,
        canSaveOrExport,
        effectiveState,
        update,
        updateMany,
        courtConfig,
        loadingConfig,
        resultRows,
        dailiesResultRows,
        exportError,
        donationModalOpen,
        setDonationModalOpen,
        handleDonationComplete,
        initiateExportPDF,
        initiateExportExcel,
        updateSubstDays,
        addRubrica,
        removeRubrica,
        updateRubrica,
        handleTipoCalculoChange,
        navigate,
        pendingExportType,
        setState,
        agencyName: agency?.name || 'Carregando...',
        activeHub,
        loadingAgency,
        agencyError,
        configError,
        unavailableStatus,
        saveCurrentPayslip,
        savingPayslip,
        isUserAuthenticated: Boolean(user),
        slug,
        account,
        sessionEpoch,
        draftToRestore,
        loggedUserName,
        restoreSavedView,
        savedNotice,
        dismissSavedNotice: () => setSavedNotice(null),
    };
};
