import { useState } from 'react';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import type { SiteLayoutContext } from '../MainLayout';
import { useCalculatorExport, type ExportFormat } from '../../hooks/calculator/useCalculatorExport';
import { useUserAuth } from '../../hooks/user/useUserAuth';
import type { AdvancedSimulationVisit, buildAdvancedModeNavigation } from '../../services/compare/simulationMode';
import type { QuickSimulationResult } from '../../services/compare/quickComparison';
import { createPayslip } from '../../services/user/payslipService';
import type { CalculatorState, CourtConfig } from '../../types';
import { applyCalculatorFormPatch } from '../../utils/calculatorFormPatch';
import { buildDraftState, saveCalculatorDraft } from '../../utils/calculatorDraft';
import { buildCalculatorSnapshot } from '../../utils/calculatorState';
import {
  clearCalculatorDraft, clearCalculatorShortcutHandled, clearLegacyCalculatorStorage, clearQuickSimulationDraft,
} from '../../utils/privateSessionStorage';
import { CALCULATOR_STEP } from '../Calculator/calculatorSections';

interface Args {
  slug: string;
  orgName?: string;
  config?: CourtConfig;
  input?: CalculatorState;
  result?: QuickSimulationResult;
  returnVisit?: AdvancedSimulationVisit;
  advanceState: ReturnType<typeof buildAdvancedModeNavigation>;
  reset: () => void;
}

/** Salvar, exportar, holerites e limpar, como no quadro e no rodapé do simulador completo. */
export function useQuickPayslipActions({ slug, orgName, config, input, result, returnVisit, advanceState, reset }: Args) {
  const location = useLocation();
  const navigate = useNavigate();
  const layout = useOutletContext<SiteLayoutContext>();
  const { user } = useUserAuth();
  const { donationModalOpen, setDonationModalOpen, failedExport, download } = useCalculatorExport();
  const [savingPayslip, setSavingPayslip] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [loginTarget, setLoginTarget] = useState<{ path: string; draftKept: boolean } | null>(null);
  const ready = Boolean(input && result && config);

  const exportPayslip = (format: ExportFormat) => {
    if (result && config) download(format, result.calculated, result.resultRows, config);
  };

  // O visitante volta do login no simulador completo, que já sabe recuperar o preenchimento.
  const keepForLogin = () => {
    if (!input) return false;
    const changes = returnVisit && advanceState?.resumeAdvanced?.changes;
    const state = returnVisit && changes ? applyCalculatorFormPatch(returnVisit.state, changes) : input;
    return saveCalculatorDraft({
      slug, step: CALCULATOR_STEP.result, account: null, entryKey: location.key,
      loginRequestedAt: Date.now(), state: buildDraftState(state),
    });
  };

  const save = async () => {
    if (!input || !result) return;
    if (!user) {
      const draftKept = keepForLogin();
      setLoginTarget({ path: `/acesso?redirect=${encodeURIComponent(`/simulador/${slug}`)}`, draftKept });
      return;
    }
    setSavingPayslip(true);
    try {
      const { calculated } = result;
      await createPayslip({
        title: `Contracheque ${input.mesRef}/${input.anoRef} - Simulação`,
        agency_slug: slug,
        agency_name: orgName || 'Órgão não identificado',
        month_ref: input.mesRef,
        year_ref: input.anoRef,
        notes: '',
        tags: [],
        calculator_state: buildCalculatorSnapshot(input, calculated),
        result_rows: result.resultRows,
        liquido: calculated.liquido,
        total_bruto: calculated.totalBruto,
        total_descontos: calculated.totalDescontos,
      });
      setFeedback('Contracheque salvo com sucesso na sua área.');
    } catch (error) {
      setFeedback((error as Error).message || 'Falha ao salvar contracheque. Tente novamente.');
    } finally {
      setSavingPayslip(false);
    }
  };

  const openPayslips = () => {
    if (user) navigate('/minha-area/contracheques');
    else setLoginTarget({ path: '/acesso?redirect=%2Fminha-area%2Fcontracheques', draftKept: keepForLogin() });
  };

  const clear = () => {
    if (!window.confirm('Limpar todos os dados preenchidos da calculadora?')) return;
    layout.forgetAdvanced();
    clearLegacyCalculatorStorage();
    clearCalculatorDraft();
    clearQuickSimulationDraft();
    clearCalculatorShortcutHandled();
    reset();
    setFeedback('Os dados da calculadora foram limpos.');
  };

  return {
    donationModalOpen, setDonationModalOpen, failedExport, feedback, dismissFeedback: () => setFeedback(''),
    loginTarget, closeLogin: () => setLoginTarget(null),
    login: () => { if (loginTarget) navigate(loginTarget.path); },
    exportPayslip,
    actions: {
      canSaveOrExport: ready,
      savingPayslip,
      onExportPDF: () => exportPayslip('pdf'),
      onExportExcel: () => exportPayslip('excel'),
      onSavePayslip: () => { void save(); },
      onOpenPayslips: openPayslips,
      onClearCalculator: clear,
    },
  };
}
