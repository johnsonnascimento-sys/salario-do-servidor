import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { CalculatorState, INITIAL_STATE } from '../../../types';
import type { PayslipResultRow } from '../../../types/user';
import { getPayslipById } from '../../../services/user/payslipService';
import { CALCULATOR_DRAFT_STORAGE_KEY } from '../../../constants/storage';
import { hydrateCalculatorState } from '../../../utils/calculatorState';
import type { CalculatorRestoreSnapshot, CalculatorRestoreSource } from '../../../types/calculatorRestore';

interface UseCalculatorRestoreArgs {
  editPayslipId: string;
  locationKey: string;
  startBlank: boolean;
  restoreSnapshot?: CalculatorRestoreSnapshot;
  setState: Dispatch<SetStateAction<CalculatorState>>;
}

export function useCalculatorRestore({
  editPayslipId,
  locationKey,
  startBlank,
  restoreSnapshot,
  setState,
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

    const applyHydratedState = (snapshot: unknown, savedRows: PayslipResultRow[] = []) => {
      if (!active || !snapshot) return;
      const hydrated = hydrateCalculatorState(snapshot, savedRows);
      setState(hydrated);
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
      try {
        localStorage.removeItem(CALCULATOR_DRAFT_STORAGE_KEY);
      } catch (_error) {
        // ignora falhas de localStorage
      }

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
          applyHydratedState(payslip.calculator_state, payslip.result_rows || []);
        })
        .catch((error) => {
          if (active) {
            setRestoreError((error as Error).message || 'Falha ao carregar o holerite salvo.');
          }
        });
    } else if (restoreSnapshot?.calculatorState) {
      applyHydratedState(restoreSnapshot.calculatorState);
    } else {
      try {
        const rawDraft = localStorage.getItem(CALCULATOR_DRAFT_STORAGE_KEY);
        if (rawDraft) {
          applyHydratedState(JSON.parse(rawDraft));
        } else {
          setRestoreReady(true);
        }
      } catch (_error) {
        setRestoreReady(true);
      }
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
