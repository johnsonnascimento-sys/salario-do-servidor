import type { CourtConfig } from '../../../types';
import type { StateCivilInputs, StateCivilPayrollInput, StateCivilPosition } from '../../../types/stateCivilPayroll';
import { resolveMonth } from '../../config/monthlyRule';
import { stateCivilExercise, stateCivilOwnWorkplace } from '../engine/modules/stateCivilCommission';
import {
    eligibleStateCivilGratifications, hasFixedAmountInTable, INCORPORATED_REPRESENTATION_ID, REPRESENTATION_ID,
} from '../engine/modules/stateCivilGratifications';
import { stateCivilWarrantProblem, isStateCivilWarrantEligible } from '../engine/modules/stateCivilWarrantReimbursement';
import { stateCivilBenefitsProblem } from '../engine/modules/stateCivilBenefits';
import { stateCivilAlimonyProblem } from '../engine/modules/stateCivilAlimony';
import { stateCivilPermanenceProblem } from '../engine/modules/stateCivilPermanence';
import { isTitleAboveRequirement } from '../engine/modules/stateCivilQualification';
import { stateCivilSubstitutionProblem, substitutionRubricOf } from '../engine/modules/stateCivilSubstitution';

export type StateCivilAddonAnswerId = 'aq' | 'tempo' | 'decimos' | 'insalubridade' | 'substituicao' | 'abono' | 'pensao' | 'auxilios' | 'diligencias';

/** Cargo escolhido, na tabela da competência. */
export const stateCivilPositionOf = (config: CourtConfig, competence: string, { positionId }: Pick<StateCivilInputs, 'positionId'>): StateCivilPosition | undefined =>
    resolveMonth(config.stateCivilPayroll?.positions?.versions, competence)?.positions.find(item => item.id === positionId);

/** Cargos que limitam o título do AQ: o efetivo e, para o nomeado, também o cargo em comissão. */
export const stateCivilTitlePositions = (config: CourtConfig, competence: string, inputs: StateCivilInputs) =>
    [inputs, ...(inputs.situation === 'efetivo_em_comissao' && inputs.commission ? [inputs.commission] : [])]
        .map(item => stateCivilPositionOf(config, competence, item)).filter((item): item is StateCivilPosition => Boolean(item));

/** Exigência de escolaridade anterior do cargo efetivo: a tela pergunta se a pessoa entrou antes da mudança. */
export const priorRequirementOf = (config: CourtConfig, competence: string, inputs: StateCivilInputs) =>
    inputs.situation === 'so_comissao' ? undefined : stateCivilPositionOf(config, competence, inputs)?.prior_requirement;

/** Gratificações que a tela oferece para o cargo e a lotação em exercício. */
export function stateCivilGratificationOptions(config: CourtConfig, competence: string, inputs: StateCivilInputs) {
    const exercise = stateCivilExercise(inputs);
    const position = stateCivilPositionOf(config, competence, exercise);
    return position ? eligibleStateCivilGratifications(config.stateCivilPayroll!.rules, position, exercise, competence) : [];
}

/** Gratificações e substituição recebidas para as quais nenhuma norma lida diz se o AQ incide: a pessoa responde. */
export const undecidedQualificationParcels = (config: CourtConfig, competence: string, inputs: StateCivilInputs) => {
    const { rubrics } = config.stateCivilPayroll!.rules;
    const received = [...(inputs.substitutions ?? []).map(substitutionRubricOf), ...(inputs.incorporatedRepresentation ? [INCORPORATED_REPRESENTATION_ID] : []),
        ...stateCivilGratificationOptions(config, competence, inputs).map(option => option.id).filter(id => inputs.gratifications?.includes(id))];
    return rubrics.filter(item => received.includes(item.id) && item.bases.qualification === 'undecided').map(({ id, label }) => ({ id, label }));
};

/** O cargo já traz uma parcela em reais na tabela, e a insalubridade pode ser a mesma verba. */
export const hazardNeedsConfirmation = (config: CourtConfig, competence: string, inputs: StateCivilInputs) =>
    hasFixedAmountInTable(stateCivilPositionOf(config, competence, inputs), { workplace: stateCivilOwnWorkplace(inputs) });

/** Tira só o que o cargo, a lotação ou a situação nova não admite, e diz o que saiu. */
export function dropIncompatibleAddons(config: CourtConfig, competence: string, inputs: StateCivilInputs): { inputs: StateCivilInputs; removed: string[] } {
    const position = stateCivilPositionOf(config, competence, stateCivilExercise(inputs));
    const onlyCommission = inputs.situation === 'so_comissao';
    const next = { ...inputs };
    const removed: string[] = [];

    const { qualification } = next;
    if (next.joinedBeforeRequirement !== undefined && !priorRequirementOf(config, competence, next)) delete next.joinedBeforeRequirement;
    if (qualification && !stateCivilTitlePositions(config, competence, next)
        .every(item => isTitleAboveRequirement(qualification.title, item, next.joinedBeforeRequirement))) {
        delete next.qualification;
        removed.push('título do AQ');
    }
    if (next.qualification && onlyCommission) next.qualification = { ...next.qualification, outOfPension: undefined };
    const eligible = stateCivilGratificationOptions(config, competence, next).map(option => option.id);
    const kept = (next.gratifications ?? []).filter(id => eligible.includes(id));
    // Sem cargo escolhido, a lista espera o próximo para saber o que continua valendo.
    if (position && next.gratifications && kept.length < next.gratifications.length) {
        const { rubrics } = config.stateCivilPayroll!.rules;
        removed.push(...next.gratifications.filter(id => !eligible.includes(id)).map(id => rubrics.find(item => item.id === id)?.label ?? id));
        next.gratifications = kept;
    }
    if (next.hazardPay) next.hazardPay = { degree: next.hazardPay.degree };
    if (onlyCommission && next.incorporatedAmount) {
        delete next.incorporatedAmount;
        delete next.incorporatedJudicialAmount;
        removed.push('décimos incorporados');
    }
    if (onlyCommission && next.incorporatedRepresentation) {
        delete next.incorporatedRepresentation;
        removed.push('representação incorporada');
    }
    if (!next.gratifications?.includes(REPRESENTATION_ID)) delete next.representationAmount;
    if (next.permanence && onlyCommission) {
        delete next.permanence;
        removed.push('abono de permanência');
    }
    if (next.warrants && !isStateCivilWarrantEligible(config.stateCivilPayroll!.rules, next) && next.positionId) {
        delete next.warrants;
        removed.push('diligências');
    }
    // A confirmação da regra anterior vale para o cargo em que foi dada.
    if (next.permanence) next.permanence = { ...next.permanence, earlierRetirementRule: undefined };
    return { inputs: next, removed };
}

/** Perguntas dos adicionais que ficaram sem resposta. */
export function missingStateCivilAddonAnswers(config: CourtConfig, competence: string, inputs: StateCivilInputs) {
    const { qualification, serviceTime, hazardPay } = inputs;
    const undecided = qualification
        ? undecidedQualificationParcels(config, competence, inputs).filter(option => qualification.parcels?.[option.id] === undefined) : [];
    const timeOpen = serviceTime && (serviceTime.mode === 'periods' ? typeof serviceTime.periods !== 'number' : !serviceTime.admissionDate);
    const { rules, positions } = config.stateCivilPayroll!;
    const alimonyProblem = stateCivilAlimonyProblem(inputs.alimony, rules, competence);
    const permanenceProblem = stateCivilPermanenceProblem(inputs, rules, competence);
    const substitutionProblem = positions && stateCivilSubstitutionProblem(inputs.substitutions, rules, positions, config, competence);
    const { benefits } = inputs;
    const benefitsProblem = benefits?.healthAge === null ? 'Auxílio-saúde: informe a sua idade.'
        : stateCivilBenefitsProblem(engineBenefits(benefits), competence);
    const warrantProblem = stateCivilWarrantProblem(inputs, rules, competence);
    return [
        warrantProblem && { id: 'diligencias' as const, message: warrantProblem },
        (inputs.incorporatedJudicialAmount ?? 0) > (inputs.incorporatedAmount ?? 0) && {
            id: 'decimos' as const, message: 'Décimos incorporados: a parte da Gratificação Judiciária não pode passar do valor mensal.',
        },
        benefitsProblem && { id: 'auxilios' as const, message: benefitsProblem },
        undecided.length > 0 && { id: 'aq' as const, message: `Diga se o AQ incide sobre: ${undecided.map(option => option.label).join(', ')}.` },
        timeOpen && {
            id: 'tempo' as const,
            message: serviceTime.mode === 'periods' ? 'Informe quantos quinquênios você tem.' : 'Informe a data de ingresso.',
        },
        hazardPay && !hazardPay.besidesTableParcel && hazardNeedsConfirmation(config, competence, inputs)
            && { id: 'insalubridade' as const, message: 'Confirme se a insalubridade é paga além da parcela da tabela.' },
        substitutionProblem && { id: 'substituicao' as const, message: substitutionProblem },
        permanenceProblem && { id: 'abono' as const, message: permanenceProblem },
        alimonyProblem && { id: 'pensao' as const, message: alimonyProblem },
    ].filter((item): item is { id: StateCivilAddonAnswerId; message: string } => Boolean(item));
}

/** Auxílios no formato do motor: campo em branco não entra. */
export function engineBenefits(benefits: StateCivilInputs['benefits']): StateCivilPayrollInput['benefits'] {
    if (!benefits) return undefined;
    const filled = Object.fromEntries(Object.entries(benefits).filter(([, value]) => typeof value === 'number'));
    return Object.keys(filled).length > 0 ? filled : undefined;
}

/** Adicionais no formato do motor. Campo em branco fica de fora: quem barra o cálculo são as perguntas acima. */
export function toEngineAddons(inputs: StateCivilInputs): Partial<StateCivilPayrollInput> {
    const { qualification, serviceTime, gratifications, hazardPay, incorporatedAmount, incorporatedJudicialAmount, substitutions, permanence } = inputs;
    const benefits = engineBenefits(inputs.benefits);
    const { warrants } = inputs;
    const option = serviceTime?.includesQualification === undefined ? {} : { includesQualification: serviceTime.includesQualification };
    const time: StateCivilPayrollInput['serviceTime'] = serviceTime?.mode === 'admission'
        ? serviceTime.admissionDate
            ? { admissionDate: serviceTime.admissionDate, interruptionDays: serviceTime.interruptionDays ?? 0, ...option } : undefined
        : typeof serviceTime?.periods === 'number' ? { periods: serviceTime.periods, ...option } : undefined;
    return {
        ...(qualification && { qualification, ...(inputs.joinedBeforeRequirement !== undefined && { joinedBeforeRequirement: inputs.joinedBeforeRequirement }) }),
        ...(time && { serviceTime: time }),
        ...(gratifications?.length && { gratifications }),
        ...(hazardPay && { hazardPay }),
        ...(incorporatedAmount && { incorporatedAmount, ...(incorporatedJudicialAmount && { incorporatedJudicialAmount }) }),
        ...(inputs.incorporatedRepresentation && { incorporatedRepresentation: inputs.incorporatedRepresentation }),
        ...(inputs.representationAmount && gratifications?.includes(REPRESENTATION_ID) && { representationAmount: inputs.representationAmount }),
        ...(substitutions?.length && { substitutions }),
        ...(permanence && { permanence }),
        ...(benefits && { benefits }),
        ...(warrants && { warrants }),
    };
}
