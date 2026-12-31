import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { CalculatorState, INITIAL_STATE } from '../../../types';
import type { PayslipResultRow } from '../../../types/user';
import { getPayslipById } from '../../../services/user/payslipService';
import { hydrateCalculatorState } from '../../../utils/calculatorState';
import { clearLegacyCalculatorStorage } from '../../../utils/privateSessionStorage';
import { extractSavedMilitarySnapshotView } from '../../../utils/militarySnapshot';
import type { SavedStatePayrollView } from '../../../utils/stateCivilSnapshot';
import type { DraftToRestore } from './useCalculatorDraft';
import type { CalculatorRestoreSnapshot, CalculatorRestoreSource } from '../../../types/calculatorRestore';

interface UseCalculatorRestoreArgs {
  editPayslipId: string;
  locationKey: string;
  startBlank: boolean;
  restoreSnapshot?: CalculatorRestoreSnapshot;
  /** Rascunho desta aba. Holerite salvo e simulação nova vêm antes dele. */
  draft: DraftToRestore;
  setState: Dispatch<SetStateAction<CalculatorState>>;
  onDraftRestored: (step: number, silent?: boolean) => void;
  onSavedView?: (view: SavedStatePayrollView | null) => void;
}

export function useCalculatorRestore({
  editPayslipId,
  locationKey,
  startBlank,
  restoreSnapshot,
  draft,
  setState,
  onDraftRestored,
  onSavedView,
}: UseCalculatorRestoreArgs) {
  const lastRestoreSourceRef = useRef('');
  const [formKey, setFormKey] = useState(0);
  const [clearedKey, setClearedKey] = useState<string | null>(null);
  const cleared = clearedKey === locationKey;
  const [restoreReady, setRestoreReady] = useState(!(editPayslipId || restoreSnapshot?.calculatorState || draft.status !== 'none'));
  const [restoreError, setRestoreError] = useState('');

  useEffect(() => {
    if (draft.status === 'waiting') return;
    let active = true;

    const restoreKind: CalculatorRestoreSource = startBlank
      ? 'blank'
      : editPayslipId
        ? 'savedPayslip'
        : restoreSnapshot?.calculatorState
          ? 'navigationRestore'
          : 'draft';
    const restoreSource = restoreKind === 'savedPayslip'
      ? `${restoreKind}:${editPayslipId}`
      : restoreKind === 'navigationRestore'
        ? `${restoreKind}:${locationKey}`
        : restoreKind;

    const applyHydratedState = (
      snapshot: unknown,
      savedRows: PayslipResultRow[] = [],
      savedTotals?: { liquido?: number; totalBruto?: number; totalDescontos?: number },
    ) => {
      if (!active || !snapshot) return;
      const hydrated = hydrateCalculatorState(snapshot, savedRows);
      if ((hydrated.military || hydrated.stateCivilMemory) && savedRows.length > 0 && onSavedView) {
        const frozen = extractSavedMilitarySnapshotView(snapshot, savedRows, savedTotals);
        onSavedView(frozen);
        setState(frozen.state);
      } else {
        onSavedView?.(null);
        setState(hydrated);
      }
      setFormKey((prev) => prev + 1);
      setRestoreReady(true);
      lastRestoreSourceRef.current = restoreSource;
    };

    if (lastRestoreSourceRef.current === restoreSource) {
      return () => {
        active = false;
      };
    }

    setRestoreError('');

    if (startBlank) {
      clearLegacyCalculatorStorage();
      onSavedView?.(null);
      setState(hydrateCalculatorState(INITIAL_STATE));
      setFormKey((prev) => prev + 1);
      setRestoreReady(true);
      lastRestoreSourceRef.current = restoreSource;
    } else if (editPayslipId) {
      setRestoreReady(false);
      getPayslipById(editPayslipId)
        .then((payslip) => {
          if (!payslip?.calculator_state) {
            throw new Error('Contracheque não encontrado ou indisponível para edição.');
          }
          applyHydratedState(payslip.calculator_state, payslip.result_rows || [], {
            liquido: payslip.liquido,
            totalBruto: payslip.total_bruto,
            totalDescontos: payslip.total_descontos,
          });
        })
        .catch((error) => {
          if (active) {
            setRestoreError((error as Error).message || 'Falha ao carregar o contracheque salvo.');
          }
        });
    } else if (draft.status === 'ready' && draft.locationKey === locationKey) {
      applyHydratedState(draft.value.state);
      onDraftRestored(draft.value.step, draft.silent);
    } else if (restoreSnapshot?.calculatorState) {
      applyHydratedState(restoreSnapshot.calculatorState, restoreSnapshot.resultRows || [], restoreSnapshot.savedTotals);
    } else {
      clearLegacyCalculatorStorage();
      setRestoreReady(true);
      lastRestoreSourceRef.current = restoreSource;
    }

    return () => {
      active = false;
    };
  }, [draft, editPayslipId, locationKey, restoreSnapshot, setState, startBlank]);

  const markCleared = useCallback(() => {
    setClearedKey(locationKey);
    setFormKey((prev) => prev + 1);
    lastRestoreSourceRef.current = 'blank';
  }, [locationKey]);

  return {
    formKey,
    restoreReady,
    restoreError,
    cleared,
    markCleared,
  };
}
