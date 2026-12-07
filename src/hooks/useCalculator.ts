/**
 * Hook Principal da Calculadora - Orquestrador
 *
 * Compõe hooks especializados para fornecer interface unificada:
 * - useCalculatorState: Gerenciamento de estado
 * - useCalculatorConfig: Carregamento de configuração
 * - useCalculatorExport: Exportação PDF/Excel
 * - useCalculatorResults: Cálculos e resultados
 */

import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { useCalculatorState } from './calculator/useCalculatorState';
import { useCalculatorConfig } from './calculator/useCalculatorConfig';
import { useCalculatorExport } from './calculator/useCalculatorExport';
import { useCalculatorResults } from './calculator/useCalculatorResults';
import { useUserAuth } from './user/useUserAuth';
import { createPayslip, updatePayslip } from '../services/user/payslipService';
import { getMyProfile } from '../services/user/profileService';
import {
    CALCULATOR_DRAFT_STORAGE_KEY,
    USER_AREA_LAST_CALCULATOR_STATE_KEY,
    USER_AREA_LAST_RESULT_ROWS_KEY,
} from '../constants/storage';
import { CalculatorNavigationState } from '../types/calculatorRestore';
import { PERSISTED_CALCULATED_INPUT_KEYS, stripCalculatedFieldsFromCalculatorState } from '../utils/calculatorState';

export const useCalculator = () => {
    const { slug } = useParams<{ slug: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const navigationState = location.state as (CalculatorNavigationState & { editPayslipId?: string }) | null;
    const stateEditPayslipId = navigationState?.editPayslipId;
    const queryEditPayslipId = new URLSearchParams(location.search).get('editPayslipId') || undefined;
    const editPayslipId = stateEditPayslipId || queryEditPayslipId;
    const isRestoringSavedSnapshot = Boolean(editPayslipId || navigationState?.restoreSnapshot?.calculatorState);
    const { user } = useUserAuth();
    const [savingPayslip, setSavingPayslip] = useState(false);
    const [loggedUserName, setLoggedUserName] = useState('');
    const [exportError, setExportError] = useState<string | null>(null);

    const {
        state,
        setState,
        update,
        updateMany,
        updateSubstDays,
        addRubrica,
        removeRubrica,
        updateRubrica,
        handleTipoCalculoChange
    } = useCalculatorState();

    const {
        agency,
        agencyService,
        loadingAgency,
        agencyError,
        courtConfig,
        loadingConfig,
        configError,
        unavailableStatus
    } = useCalculatorConfig(slug);

    const {
        donationModalOpen,
        setDonationModalOpen,
        pendingExportType,
        initiateExportPDF: initiateExportPDFBase,
        initiateExportExcel: initiateExportExcelBase,
        handleDonationComplete: handleDonationCompleteBase
    } = useCalculatorExport();

    const { effectiveState: resolvedState, calculatedState, resultRows, dailiesResultRows, calculationStatus, calculationError, calculationPending, pensionContexts } = useCalculatorResults(
        state,
        agencyService,
        courtConfig,
        agency
    );
    const calculationReady = calculationStatus === 'ready' && !loadingAgency && !loadingConfig && !configError && !agencyError;
    const isCeilingEstimate = calculationReady && Boolean(calculatedState.abateTetoMemory?.substitutionEstimate);
    const canSaveOrExport = calculationReady && !isCeilingEstimate;
    const effectiveState = { ...resolvedState };
    // Pending results must not overwrite fields that also serve as form inputs.
    if (!calculationReady) {
        PERSISTED_CALCULATED_INPUT_KEYS.forEach((key) => { effectiveState[key] = state[key]; });
    }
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
        try {
            const persistedState = {
                ...stripCalculatedFieldsFromCalculatorState(state),
                // Preserve the audit at save time; recalculation still uses the current engine.
                pensionMemory: calculatedState.pensionMemory,
                abateTetoMemory: calculatedState.abateTetoMemory,
                commissionMemory: calculatedState.commissionMemory,
                rgpsMemory: calculatedState.rgpsMemory,
                rgpsThirteenthMemory: calculatedState.rgpsThirteenthMemory,
                commissionIncomeTax: calculatedState.commissionIncomeTax,
            };
            localStorage.setItem(USER_AREA_LAST_CALCULATOR_STATE_KEY, JSON.stringify(persistedState));
            localStorage.setItem(USER_AREA_LAST_RESULT_ROWS_KEY, JSON.stringify(resultRows));
            localStorage.setItem(CALCULATOR_DRAFT_STORAGE_KEY, JSON.stringify(persistedState));
        } catch (_error) {
            // Ignora falhas de localStorage em modo privado/restrito.
        }
    }, [state, resultRows, calculatedState]);

    const saveCurrentPayslip = useCallback(async () => {
        if (!canSaveOrExport) {
            return { success: false, reason: 'calculation' as const };
        }
        if (!user) {
            navigate(`/acesso?redirect=${encodeURIComponent(window.location.pathname)}`);
            return { success: false, reason: 'auth' as const };
        }

        setSavingPayslip(true);
        try {
            const title = `Holerite ${state.mesRef}/${state.anoRef} - Simulação`;
            const persistedState = {
                ...stripCalculatedFieldsFromCalculatorState(state),
                // Preserve the audit at save time; recalculation still uses the current engine.
                pensionMemory: calculatedState.pensionMemory,
                abateTetoMemory: calculatedState.abateTetoMemory,
                commissionMemory: calculatedState.commissionMemory,
                rgpsMemory: calculatedState.rgpsMemory,
                rgpsThirteenthMemory: calculatedState.rgpsThirteenthMemory,
                commissionIncomeTax: calculatedState.commissionIncomeTax,
            };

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
            return { success: true, id: created.id, mode: 'created' as const };
        } finally {
            setSavingPayslip(false);
        }
    }, [user, navigate, state, slug, agency?.name, resultRows, editPayslipId, calculatedState, canSaveOrExport]);

    return {
        state,
        calculatedState,
        calculationStatus,
        calculationError,
        calculationPending,
        pensionContexts,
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
        loadingAgency,
        agencyError,
        configError,
        unavailableStatus,
        saveCurrentPayslip,
        savingPayslip,
        isUserAuthenticated: Boolean(user),
        loggedUserName,
    };
};
