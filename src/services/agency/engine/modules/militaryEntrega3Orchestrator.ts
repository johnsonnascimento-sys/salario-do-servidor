import type {
    MilitaryEntrega3Memory,
    MilitaryEventParcel,
    MilitaryPayrollRules,
} from '../../../../types/militaryPayroll';
import { sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { calculateMilitaryAviation } from './militaryAviation';
import { type RepresentationCalculationResult } from './militaryRepresentation';
import { calculateMilitaryResultsBonus } from './militaryResultsBonus';
import { calculateMilitaryTeachingAndExams } from './militaryTeachingAndExams';
import { calculateMilitaryTravelDailies } from './militaryTravelDailies';

export interface Entrega3OrchestrationResult {
    creditCents: number;
    benefitCents: number;
    spprevBaseCents: number;
    cbpmBaseCents: number;
    irrfBaseCents: number;
    ceilingComponents: {
        compensacaoOrganica: number;
        representacaoMensal: number;
        aulasPm: number;
        diariaViagem: number;
    };
    parcels: MilitaryEventParcel[];
    memory?: MilitaryEntrega3Memory;
}

const parcel = (code: string, label: string, cents: number): MilitaryEventParcel => ({
    code,
    label,
    type: 'C',
    amount: cents / 100,
    signedCents: cents,
});

/**
 * Orquestra os pacotes independentes da Entrega 3 (3A, 3C, 3D e 3E) e
 * consolida o resultado já apurado de 3B (representação, que precede ATS/sexta-parte).
 */
export function calculateMilitaryEntrega3(input: {
    params: IAgencyCalculationParams;
    rules: MilitaryPayrollRules;
    competence: string;
    padraoPlusRetpCents: number;
    hazardCents: number;
    medicalOn: boolean;
    captainStandardValue: number;
    monthlyRemunerationBaseCents: number;
    representation?: RepresentationCalculationResult;
}): Entrega3OrchestrationResult {
    const {
        params,
        rules,
        competence,
        padraoPlusRetpCents,
        hazardCents,
        medicalOn,
        captainStandardValue,
        monthlyRemunerationBaseCents,
        representation,
    } = input;

    const aviation = calculateMilitaryAviation(
        params.militaryOrganicCompensation,
        rules,
        competence,
        padraoPlusRetpCents,
        hazardCents,
    );
    const teachingAndExams = calculateMilitaryTeachingAndExams(
        params.militaryTeachingClasses,
        params.militaryExamBoards,
        params.militaryExamCommissions,
        rules,
        competence,
        captainStandardValue,
        medicalOn,
    );
    const resultsBonus = calculateMilitaryResultsBonus(
        params.militaryResultsBonuses,
        rules,
        competence,
    );
    const travelDailies = calculateMilitaryTravelDailies(
        params.militaryTravelDailies,
        rules,
        competence,
        params.padrao,
        monthlyRemunerationBaseCents,
    );

    const hasAny = Boolean(aviation || representation || teachingAndExams || resultsBonus || travelDailies);
    if (!hasAny) {
        return {
            creditCents: 0,
            benefitCents: 0,
            spprevBaseCents: 0,
            cbpmBaseCents: 0,
            irrfBaseCents: 0,
            ceilingComponents: {
                compensacaoOrganica: 0,
                representacaoMensal: 0,
                aulasPm: 0,
                diariaViagem: 0,
            },
            parcels: [],
        };
    }

    const aviationCents = aviation?.amountCents ?? 0;
    const repCents = representation?.totalAmountCents ?? 0;
    const teachTotalCents = teachingAndExams?.totalAmountCents ?? 0;
    const brCents = resultsBonus?.totalAmountCents ?? 0;
    const travelCents = travelDailies?.totalAmountCents ?? 0;

    const creditCents = sumClosedCents([aviationCents, repCents, teachTotalCents, brCents, travelCents]);
    const benefitCents = travelCents;

    // Bases independentes por tributo (NUNCA propaga aulas -> bancas/comissões; representação sempre fora da CBPM).
    const spprevBaseCents = sumClosedCents([
        aviationCents,
        representation?.spprevBaseCents ?? 0,
        teachingAndExams?.classesSpprevBaseCents ?? 0,
    ]);
    const cbpmBaseCents = sumClosedCents([
        medicalOn ? aviationCents : 0,
        teachingAndExams?.classesCbpmBaseCents ?? 0,
    ]);
    const irrfBaseCents = sumClosedCents([
        aviationCents,
        representation?.irrfBaseCents ?? 0,
        teachingAndExams?.classesIrrfBaseCents ?? 0,
        teachingAndExams?.examsIrrfBaseCents ?? 0,
        resultsBonus?.irrfBaseCents ?? 0,
    ]);

    const parcels: MilitaryEventParcel[] = [
        ...(aviationCents > 0 ? [parcel('compensacao_organica', rules.organic_compensation?.label ?? 'Compensação Orgânica', aviationCents)] : []),
        ...(repCents > 0 ? [parcel('representacao', rules.representation_gratification?.label ?? 'Gratificação de Representação', repCents)] : []),
        ...((teachingAndExams?.memory.classes.totalAmount ?? 0) > 0
            ? [parcel('aulas_pm', 'Aulas em cursos da PM', Math.round(teachingAndExams!.memory.classes.totalAmount * 100))]
            : []),
        ...((teachingAndExams?.memory.boards.totalAmount ?? 0) > 0
            ? [parcel('bancas_pm', 'Bancas examinadoras', Math.round(teachingAndExams!.memory.boards.totalAmount * 100))]
            : []),
        ...((teachingAndExams?.memory.commissions.totalAmount ?? 0) > 0
            ? [parcel('comissoes_pm', 'Comissões examinadoras', Math.round(teachingAndExams!.memory.commissions.totalAmount * 100))]
            : []),
        ...(brCents > 0 ? [parcel('br', rules.results_bonus?.label ?? 'Bonificação por Resultados (BR)', brCents)] : []),
        ...(travelCents > 0 ? [parcel('diaria_viagem', rules.travel_dailies?.label ?? 'Diárias de Viagem Nacional', travelCents)] : []),
    ];

    const pendingItems = [
        ...(representation?.pendingItems ?? []),
        ...(teachingAndExams?.pendingItems ?? []),
        ...(resultsBonus?.pendingItems ?? []),
        ...(travelDailies?.pendingItems ?? []),
    ];

    const memory: MilitaryEntrega3Memory = {
        ...(aviation ? { organicCompensation: aviation.memory } : {}),
        ...(representation ? { representation: representation.memory } : {}),
        ...(teachingAndExams ? { teachingAndExams: teachingAndExams.memory } : {}),
        ...(resultsBonus ? { resultsBonus: resultsBonus.memory } : {}),
        ...(travelDailies ? { travelDailies: travelDailies.memory } : {}),
        pendingItems,
    };

    return {
        creditCents,
        benefitCents,
        spprevBaseCents,
        cbpmBaseCents,
        irrfBaseCents,
        ceilingComponents: {
            compensacaoOrganica: aviationCents / 100,
            representacaoMensal: (representation?.ceilingBaseCents ?? 0) / 100,
            aulasPm: (teachingAndExams?.classesCeilingBaseCents ?? 0) / 100,
            diariaViagem: travelCents / 100,
        },
        parcels,
        memory,
    };
}
