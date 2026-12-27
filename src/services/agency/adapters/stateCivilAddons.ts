import type { CourtConfig } from '../../../types';
import type { StateCivilInputs, StateCivilPayrollInput, StateCivilPosition } from '../../../types/stateCivilPayroll';
import { resolveMonth } from '../../config/monthlyRule';
import { eligibleStateCivilGratifications, hasFixedAmountInTable } from '../engine/modules/stateCivilGratifications';
import { isTitleAboveRequirement } from '../engine/modules/stateCivilQualification';

export type StateCivilAddonAnswerId = 'aq' | 'tempo' | 'insalubridade';

/** Cargo escolhido, na tabela da competência. */
export const stateCivilPositionOf = (config: CourtConfig, competence: string, { positionId }: Pick<StateCivilInputs, 'positionId'>): StateCivilPosition | undefined =>
    resolveMonth(config.stateCivilPayroll?.positions?.versions, competence)?.positions.find(item => item.id === positionId);

/** Gratificações que a tela oferece para o cargo e a lotação escolhidos. */
export function stateCivilGratificationOptions(config: CourtConfig, competence: string, inputs: StateCivilInputs) {
    const position = stateCivilPositionOf(config, competence, inputs);
    return position ? eligibleStateCivilGratifications(config.stateCivilPayroll!.rules, position, inputs, competence) : [];
}

/** Gratificações recebidas para as quais nenhuma norma lida diz se o AQ incide: a pessoa responde. */
export const undecidedQualificationParcels = (config: CourtConfig, competence: string, inputs: StateCivilInputs) => {
    const { rubrics } = config.stateCivilPayroll!.rules;
    return stateCivilGratificationOptions(config, competence, inputs)
        .filter(option => inputs.gratifications?.includes(option.id))
        .filter(option => rubrics.find(item => item.id === option.id)?.bases.qualification === 'undecided');
};

/** O cargo já traz uma parcela em reais na tabela, e a insalubridade pode ser a mesma verba. */
export const hazardNeedsConfirmation = (config: CourtConfig, competence: string, inputs: StateCivilInputs) =>
    hasFixedAmountInTable(stateCivilPositionOf(config, competence, inputs), inputs);

/** Tira só o que o cargo, a lotação ou a situação nova não admite, e diz o que saiu. */
export function dropIncompatibleAddons(config: CourtConfig, competence: string, inputs: StateCivilInputs): { inputs: StateCivilInputs; removed: string[] } {
    const position = stateCivilPositionOf(config, competence, inputs);
    const onlyCommission = inputs.situation === 'so_comissao';
    const next = { ...inputs };
    const removed: string[] = [];

    if (next.qualification && position && !isTitleAboveRequirement(next.qualification.title, position)) {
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
        removed.push('décimos incorporados');
    }
    return { inputs: next, removed };
}

/** Perguntas dos adicionais que ficaram sem resposta. */
export function missingStateCivilAddonAnswers(config: CourtConfig, competence: string, inputs: StateCivilInputs) {
    const { qualification, serviceTime, hazardPay } = inputs;
    const undecided = qualification
        ? undecidedQualificationParcels(config, competence, inputs).filter(option => qualification.parcels?.[option.id] === undefined) : [];
    const timeOpen = serviceTime && (serviceTime.mode === 'periods' ? typeof serviceTime.periods !== 'number' : !serviceTime.admissionDate);
    return [
        undecided.length > 0 && { id: 'aq' as const, message: `Diga se o AQ incide sobre: ${undecided.map(option => option.label).join(', ')}.` },
        timeOpen && {
            id: 'tempo' as const,
            message: serviceTime.mode === 'periods' ? 'Informe quantos quinquênios você tem.' : 'Informe a data de ingresso.',
        },
        hazardPay && !hazardPay.besidesTableParcel && hazardNeedsConfirmation(config, competence, inputs)
            && { id: 'insalubridade' as const, message: 'Confirme se a insalubridade é paga além da parcela da tabela.' },
    ].filter((item): item is { id: StateCivilAddonAnswerId; message: string } => Boolean(item));
}

/** Adicionais no formato do motor. Campo em branco fica de fora: quem barra o cálculo são as perguntas acima. */
export function toEngineAddons(inputs: StateCivilInputs): Partial<StateCivilPayrollInput> {
    const { qualification, serviceTime, gratifications, hazardPay, incorporatedAmount } = inputs;
    const option = serviceTime?.includesQualification === undefined ? {} : { includesQualification: serviceTime.includesQualification };
    const time: StateCivilPayrollInput['serviceTime'] = serviceTime?.mode === 'admission'
        ? serviceTime.admissionDate
            ? { admissionDate: serviceTime.admissionDate, interruptionDays: serviceTime.interruptionDays ?? 0, ...option } : undefined
        : typeof serviceTime?.periods === 'number' ? { periods: serviceTime.periods, ...option } : undefined;
    return {
        ...(qualification && { qualification }),
        ...(time && { serviceTime: time }),
        ...(gratifications?.length && { gratifications }),
        ...(hazardPay && { hazardPay }),
        ...(incorporatedAmount && { incorporatedAmount }),
    };
}
