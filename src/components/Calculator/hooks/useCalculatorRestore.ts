import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { CalculatorState, INITIAL_STATE } from '../../../types';
import type { PayslipResultRow } from '../../../types/user';
import { getPayslipById } from '../../../services/user/payslipService';
import { hydrateCalculatorState } from '../../../utils/calculatorState';
import { clearLegacyCalculatorStorage } from '../../../utils/privateSessionStorage';
import { extractSavedMilitarySnapshotView, type SavedMilitarySnapshotView } from '../../../utils/militarySnapshot';
import type { CalculatorRestoreSnapshot, CalculatorRestoreSource } from '../../../types/calculatorRestore';

interface UseCalculatorRestoreArgs {
  editPayslipId: string;
  locationKey: string;
  startBlank: boolean;
  restoreSnapshot?: CalculatorRestoreSnapshot;
  setState: Dispatch<SetStateAction<CalculatorState>>;
  onFrozenMilitarySnapshot?: (view: SavedMilitarySnapshotView | null) => void;
}

export function useCalculatorRestore({
  editPayslipId,
  locationKey,
  startBlank,
  restoreSnapshot,
  setState,
  onFrozenMilitarySnapshot,
}: UseCalculatorRestoreArgs) {
  const lastRestoreSourceRef = useRef('');
  const [formKey, setFormKey] = useState(0);
  const [restoreReady, setRestoreReady] = useState(!(editPayslipId || restoreSnapshot?.calculatorState));
  const [restoreError, setRestoreError] = useState('');

  useEffect(() => {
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
      if (hydrated.military && savedRows.length > 0 && onFrozenMilitarySnapshot) {
        const frozen = extractSavedMilitarySnapshotView(snapshot, savedRows, savedTotals);
        onFrozenMilitarySnapshot(frozen);
        setState(frozen.state);
      } else {
        onFrozenMilitarySnapshot?.(null);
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
      onFrozenMilitarySnapshot?.(null);
      setState(hydrateCalculatorState(INITIAL_STATE));
      setFormKey((prev) => prev + 1);
      setRestoreReady(true);
      lastRestoreSourceRef.current = restoreSource;
    } else if (editPayslipId) {
      setRestoreReady(false);
      getPayslipById(editPayslipId)
        .then((payslip) => {
          if (!payslip?.calculator_state) {
            throw new Error('Holerite não encontrado ou indisponível para edição.');
          }
          applyHydratedState(payslip.calculator_state, payslip.result_rows || [], {
            liquido: payslip.liquido,
            totalBruto: payslip.total_bruto,
            totalDescontos: payslip.total_descontos,
          });
        })
        .catch((error) => {
          if (active) {
            setRestoreError((error as Error).message || 'Falha ao carregar o holerite salvo.');
          }
        });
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
  }, [editPayslipId, locationKey, restoreSnapshot, setState, startBlank]);

  const markCleared = () => {
    setFormKey((prev) => prev + 1);
    lastRestoreSourceRef.current = 'blank';
  };

  return {
    formKey,
    restoreReady,
    restoreError,
    markCleared,
  };
}
