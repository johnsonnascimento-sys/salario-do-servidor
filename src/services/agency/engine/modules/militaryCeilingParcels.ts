import type { CourtConfig } from '../../../../types';
import type { MilitaryCeilingComponent, MilitaryCeilingKind } from '../../../../types/militaryCeiling';
import type { MilitaryExtraDuty, MilitaryExtraPay, MilitaryManualRubricMemory } from '../../../../types/militaryPayroll';
import { resolveMonth } from '../../../config/monthlyRule';
import { roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { MilitaryCeilingParcel } from './militaryCeiling';
import type { calculateMilitaryEntrega3 } from './militaryEntrega3Orchestrator';
import type { calculateMilitaryFixedRemuneration } from './militaryFixedRemuneration';

/** Todos os créditos da folha mensal, um a um: nenhum fica fora da conferência do teto. */
export function collectMilitaryCeilingParcels({ fixed, entrega3, duty, manualRubrics, medicalOn, serviceLabels }: {
    fixed: ReturnType<typeof calculateMilitaryFixedRemuneration>;
    entrega3: ReturnType<typeof calculateMilitaryEntrega3>;
    duty?: MilitaryExtraDuty;
    manualRubrics: MilitaryManualRubricMemory[];
    medicalOn: boolean;
    serviceLabels: { hazard: string };
}): MilitaryCeilingParcel[] {
    const full = (code: string, label: string, amountCents: number, pensionCents = amountCents): MilitaryCeilingParcel =>
        ({ code, label, amountCents, pensionCents, medicalCents: medicalOn ? amountCents : 0, taxableCents: amountCents });
    const cents = (value: number | undefined) => roundHalfUpToCents(value ?? 0);
    const { proLabore, serviceTime } = fixed;
    const { representation, teachingAndExams, resultsBonus } = entrega3.memory ?? {};
    const components = entrega3.ceilingComponents;

    const dutyCents = (benefit: boolean) => sumClosedCents((duty?.lines ?? [])
        .filter(line => Boolean(line.benefit) === benefit).map(line => cents(line.credit)));
    const dejemCents = cents(duty?.dejemGrossAmount);
    const foodCents = duty?.foodAllowance?.status === 'eligible' ? cents(duty.foodAllowance.credit) : 0;
    const representationCents = cents(components.representacaoMensal);

    return [
        full('vencimento', fixed.informedLabel ?? 'Padrão', fixed.salaryCents),
        full('gaj', 'RETP', fixed.gratificationCents),
        full('proLabore', proLabore?.memory.label ?? 'Pro labore', fixed.proLaboreCents, proLabore?.memory.pensionIncluded ? fixed.proLaboreCents : 0),
        full('insalubridade', serviceLabels.hazard, fixed.hazard.cents),
        full('quinquenios', serviceTime?.label ?? 'Quinquênio', fixed.atsCents),
        full('sextaParte', serviceTime?.sixthLabel ?? 'Sexta-parte', fixed.sixthCents),
        full('compensacaoOrganica', 'Compensação orgânica', cents(components.compensacaoOrganica)),
        { code: 'representacaoMensal', label: 'Gratificação de representação', amountCents: representationCents, pensionCents: cents(representation?.spprevBase), taxableCents: representationCents },
        { code: 'gamMunicipal', label: 'GAM da Prefeitura', amountCents: cents(representation?.totalAmount) - representationCents },
        {
            code: 'aulasPm', label: 'Aulas em cursos da PM', amountCents: cents(components.aulasPm),
            pensionCents: cents(teachingAndExams?.classes.spprevBase), medicalCents: cents(teachingAndExams?.classes.cbpmBase), taxableCents: cents(components.aulasPm),
        },
        { code: 'bancasExaminadoras', label: 'Bancas examinadoras', amountCents: cents(teachingAndExams?.boards.totalAmount), taxableCents: teachingAndExams?.boards.irrfIncluded ? cents(teachingAndExams.boards.totalAmount) : 0 },
        { code: 'comissoesExaminadoras', label: 'Comissões examinadoras', amountCents: cents(teachingAndExams?.commissions.totalAmount), taxableCents: teachingAndExams?.commissions.irrfIncluded ? cents(teachingAndExams.commissions.totalAmount) : 0 },
        { code: 'bonificacaoResultados', label: 'Bonificação por Resultados', amountCents: cents(resultsBonus?.totalAmount), taxableCents: cents(resultsBonus?.totalAmount) },
        { code: 'dejem', label: 'DEJEM', amountCents: dejemCents, taxableCents: cents(duty?.dejemTaxableAmount) },
        { code: 'atividadeDelegada', label: 'Atividade Delegada', amountCents: dutyCents(false) - dejemCents },
        { code: 'auxilioAlimentacao', label: 'Auxílio-alimentação', amountCents: foodCents },
        { code: 'diariaAlimentacao', label: 'Diária de alimentação', amountCents: dutyCents(true) - foodCents },
        { code: 'diariaViagem', label: 'Diárias de viagem', amountCents: cents(components.diariaViagem) },
        ...manualRubrics.filter(item => item.tipo === 'C')
            .map(item => ({
                code: 'rubricaAvulsa', label: item.label, amountCents: cents(item.amount),
                pensionCents: item.incidePrevidencia ? cents(item.amount) : 0,
                medicalCents: medicalOn && item.incideAssistenciaMedica ? cents(item.amount) : 0,
                taxableCents: item.incideIR ? cents(item.amount) : 0,
            })),
    ];
}

/** 13º e terço de férias: apurados à parte da soma mensal. */
export function separateCeilingComponents(
    config: CourtConfig, competence: string, thirteenth?: MilitaryExtraPay, vacation?: MilitaryExtraPay,
): MilitaryCeilingComponent[] {
    const rubrics = resolveMonth(config.abateTetoRules?.versions, competence)?.rubrics;
    return ([['decimoTerceiro', thirteenth], ['ferias', vacation]] as const).flatMap(([code, extra]) => {
        const amount = extra?.lines.find(line => line.credit)?.credit;
        return extra && amount ? [{
            code, label: extra.label, amount, kind: (rubrics?.[code]?.kind ?? 'pending') as MilitaryCeilingKind,
            provision: rubrics?.[code]?.provision ?? 'Sem enquadramento cadastrado',
        }] : [];
    });
}
