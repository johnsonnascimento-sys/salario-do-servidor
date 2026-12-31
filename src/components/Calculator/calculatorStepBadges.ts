import type { CalculatorState } from '../../types';
import { getPensionErrorFeedback } from '../../utils/pensionFeedback';
import { CALCULATOR_STEP } from './calculatorSections';
import { hasPresetValue, type PredefinedRubricId } from './dynamicPayrollForm.helpers';
import { buildPersonalAdvantageRubrics } from './dynamicPayrollPersonalHelpers';
import { getOccupationalEntries } from './hooks/dynamicPresetHelpers';

export type StepBadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'error';

export interface CalculatorStepBadge {
    label: string;
    tone: StepBadgeTone;
    ariaLabel: string;
}

export interface ComputeCalculatorStepBadgesParams {
    state: CalculatorState;
    calculationStatus: string;
    calculationPending: { rubricaIds: string[]; message: string } | null;
    calculationError: string | null;
    isCeilingPending: boolean;
}

const SINGLE_INSTANCE_CREDIT_PRESETS: readonly PredefinedRubricId[] = [
    'periculosidade',
    'penosidade',
    'gecc',
    'ferias',
    'decimo',
    'diarias',
    'indenizacao_transporte',
    'auxilio_natalidade',
    'auxilio_moradia',
];

export const formatCompetenceTag = (mesRef: string, anoRef: number): string | null => {
    const cleanMonth = (mesRef || '').trim();
    if (!cleanMonth || !anoRef) return null;
    const monthAbbr = cleanMonth
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .slice(0, 3)
        .toUpperCase();
    return monthAbbr ? `${monthAbbr}/${anoRef}` : String(anoRef);
};

const countActiveCreditPresets = (state: CalculatorState): number => {
    let count = 0;

    if (state.overtimeEntries.length > 0) {
        count += state.overtimeEntries.length;
    } else if (hasPresetValue('hora_extra', state)) {
        count += 1;
    }

    if (Array.isArray(state.nightShiftEntries) && state.nightShiftEntries.length > 0) {
        count += state.nightShiftEntries.length;
    }

    if (state.substitutionEntries.length > 0) {
        count += state.substitutionEntries.length;
    } else if (hasPresetValue('substituicao', state)) {
        count += 1;
    }

    const insalubridadeEntries = getOccupationalEntries(state).filter(
        (entry) => entry.modality !== 'danger' && entry.modality !== 'hardship'
    );
    count += insalubridadeEntries.length;

    for (const presetId of SINGLE_INSTANCE_CREDIT_PRESETS) {
        if (hasPresetValue(presetId, state)) {
            count += 1;
        }
    }

    return count;
};

export const computeCalculatorStepBadges = ({
    state,
    calculationStatus,
    calculationPending,
    calculationError,
    isCeilingPending,
}: ComputeCalculatorStepBadgesParams): Partial<Record<number, CalculatorStepBadge>> => {
    const badges: Partial<Record<number, CalculatorStepBadge>> = {};

    const competenceTag = formatCompetenceTag(state.mesRef, state.anoRef);
    if (competenceTag) {
        badges[CALCULATOR_STEP.competence] = {
            label: competenceTag,
            tone: 'info',
            ariaLabel: `Competência ${competenceTag}`,
        };
    }

    const hasPensionError =
        calculationStatus === 'error' && Boolean(getPensionErrorFeedback(calculationError));
    if (calculationPending || calculationStatus === 'selection_required' || hasPensionError) {
        badges[CALCULATOR_STEP.pension] = {
            label: '!',
            tone: hasPensionError ? 'error' : 'warning',
            ariaLabel: hasPensionError
                ? 'Erro na apuração previdenciária'
                : 'Atenção: revise a etapa de previdência',
        };
    }

    const { otherRubrics } = buildPersonalAdvantageRubrics(state.rubricasExtras || []);
    const activeManualCredits = otherRubrics.filter((rubrica) => rubrica.tipo === 'C').length;
    const activeManualDiscounts = otherRubrics.filter((rubrica) => rubrica.tipo === 'D').length;

    const activeCreditsCount = countActiveCreditPresets(state) + activeManualCredits;
    if (activeCreditsCount > 0) {
        badges[CALCULATOR_STEP.credits] = {
            label: String(activeCreditsCount),
            tone: 'success',
            ariaLabel: `${activeCreditsCount} ${activeCreditsCount === 1 ? 'crédito eventual ativo' : 'créditos eventuais ativos'}`,
        };
    }

    if (isCeilingPending) {
        badges[CALCULATOR_STEP.discounts] = {
            label: '!',
            tone: 'warning',
            ariaLabel: 'Atenção: apuração de abate-teto pendente',
        };
    } else {
        const activeDiscountsCount =
            (hasPresetValue('pensao', state) ? 1 : 0) +
            (hasPresetValue('plano_saude', state) ? 1 : 0) +
            activeManualDiscounts;
        if (activeDiscountsCount > 0) {
            badges[CALCULATOR_STEP.discounts] = {
                label: String(activeDiscountsCount),
                tone: 'neutral',
                ariaLabel: `${activeDiscountsCount} ${activeDiscountsCount === 1 ? 'desconto ativo' : 'descontos ativos'}`,
            };
        }
    }

    return badges;
};

export interface CalculatorStatusSummary {
    emptyRetroDraftIds: string[];
    onlyEmptyRetroDrafts: boolean;
    pensionFeedback: ReturnType<typeof getPensionErrorFeedback>;
    displayCalculationError: string | null;
    errorDetail: string | null;
    resultMessage: string;
    resultLabel: string;
}

export const deriveCalculatorStatusSummary = ({
    state,
    effectiveState,
    calculationStatus,
    calculationError,
    isCeilingEstimate,
    hasDailiesRows,
}: {
    state: CalculatorState;
    effectiveState: CalculatorState;
    calculationStatus: string;
    calculationError: string | null;
    isCeilingEstimate: boolean;
    hasDailiesRows: boolean;
}): CalculatorStatusSummary => {
    const emptyRetroDraftIds = (state.pensionRetroEntries ?? [])
        .filter(
            (entry) =>
                entry.competencia === '' &&
                entry.modo === 'completo' &&
                entry.tipo === 'mensal' &&
                Array.isArray(entry.vinculos) &&
                entry.vinculos.length === 0 &&
                Object.keys(entry).every((key) =>
                    ['id', 'competencia', 'modo', 'tipo', 'vinculos'].includes(key)
                )
        )
        .map((entry) => entry.id);

    const hasHistoricalRubrics = effectiveState.rubricasExtras.some(
        (rubrica) =>
            Number(rubrica.valor) > 0 &&
            (rubrica.pssCompetenciaSeparada ||
                (rubrica.incideFunpresp && rubrica.funprespCompetenciaSeparada))
    );
    const onlyEmptyRetroDrafts =
        !hasHistoricalRubrics &&
        emptyRetroDraftIds.length > 0 &&
        emptyRetroDraftIds.length === (state.pensionRetroEntries ?? []).length;

    const pensionFeedback = getPensionErrorFeedback(calculationError);
    const displayCalculationError = pensionFeedback?.message || calculationError;
    const errorDetail = pensionFeedback?.configuration
        ? 'Seus dados estão preservados. A equipe do site precisa atualizar a tabela da Funpresp.'
        : displayCalculationError;

    const commissionStatus =
        state.commissionProfile && calculationError
            ? /ainda não habilitada para o órgão/i.test(calculationError)
                ? 'Vínculo ainda não habilitado neste órgão'
                : /(?:sem regra e fonte|vigência e fonte).*competência/i.test(calculationError)
                    ? 'Regra indisponível para a competência'
                    : undefined
            : undefined;

    const resultMessage =
        calculationStatus === 'pension_pending' || calculationStatus === 'ceiling_pending'
            ? 'Apuração pendente'
            : calculationStatus === 'selection_required'
                ? 'Revise a participação previdenciária'
                : calculationStatus === 'error'
                    ? commissionStatus ||
                      (pensionFeedback?.configuration
                          ? 'Funpresp em atualização'
                          : pensionFeedback?.title || 'Cálculo indisponível')
                    : 'Calculando...';

    const resultLabel = isCeilingEstimate
        ? 'Líquido com abate estimado'
        : hasDailiesRows
            ? 'Total estimado'
            : 'Líquido do contracheque';

    return {
        emptyRetroDraftIds,
        onlyEmptyRetroDrafts,
        pensionFeedback,
        displayCalculationError,
        errorDetail,
        resultMessage,
        resultLabel,
    };
};
