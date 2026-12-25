import type {
    MilitaryEventBases,
    MilitaryEventKind,
    MilitaryEventLink,
    MilitaryEventParcel,
    MilitaryEventWithholdings,
    MilitaryPayMode,
    MilitaryPayrollEventInput,
    MilitaryPayrollEventMemory,
    MilitaryThirteenthMemory,
    MilitaryVacationMemory,
} from '../../../../types/militaryPayroll';
import { applyAccountingSign, centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { activeMilitaryEventKinds } from './militaryExtraInputs';

const EVENT_LABELS: Record<MilitaryEventKind, string> = {
    folha_mensal: 'Folha mensal',
    decimo_adiantamento: '13º salário — 1ª parte (adiantamento)',
    decimo_acerto: '13º salário — 2ª parte (acerto)',
    ferias_terco: 'Adicional de 1/3 de férias',
};

const defaultPaymentDate = (competence: string) =>
    /^\d{4}-(0[1-9]|1[0-2])$/.test(competence) ? `${competence}-01` : competence;

export function createMonthlyEvent(competence: string): MilitaryPayrollEventInput {
    const exerciseYear = Number(competence.slice(0, 4)) || new Date().getFullYear();
    return {
        id: `folha-mensal-${competence}`,
        kind: 'folha_mensal',
        exerciseYear,
        referencePeriod: competence,
        paymentDate: defaultPaymentDate(competence),
        sourcePayer: 'estado_sp',
        links: [],
    };
}

/** Evento acessório (13º ou férias) criado a partir das escolhas da folha. */
function createExtraEvent(kind: Exclude<MilitaryEventKind, 'folha_mensal'>, competence: string, monthlyId: string): MilitaryPayrollEventInput {
    const exerciseYear = Number(competence.slice(0, 4)) || new Date().getFullYear();
    const id = {
        decimo_adiantamento: `13-adiantamento-${exerciseYear}`,
        decimo_acerto: `13-acerto-${exerciseYear}`,
        ferias_terco: `ferias-terco-${competence}`,
    }[kind];
    return {
        id,
        kind,
        exerciseYear,
        referencePeriod: competence,
        paymentDate: defaultPaymentDate(competence),
        sourcePayer: 'estado_sp',
        links: [kind === 'decimo_acerto'
            ? { targetEventId: `13-adiantamento-${exerciseYear}`, relation: 'adiantamento_vinculado' }
            : { targetEventId: monthlyId, relation: 'referencia_base' }],
    };
}

/**
 * Valida os eventos guardados e completa os que as escolhas da folha ativam.
 * Garante no máximo uma `folha_mensal` por `(exerciseYear, referencePeriod)` e IDs únicos.
 */
export function normalizeMilitaryEvents(
    active: MilitaryPayMode | MilitaryEventKind[],
    competence: string,
    existingEvents?: MilitaryPayrollEventInput[],
): MilitaryPayrollEventInput[] {
    const kinds = Array.isArray(active) ? active : activeMilitaryEventKinds({ payMode: active });
    const seenIds = new Set<string>();
    const seenMonthlyKeys = new Set<string>();
    const normalized: MilitaryPayrollEventInput[] = [];

    for (const event of existingEvents ?? []) {
        if (!event.id?.trim()) throw new Error('Evento da folha militar sem identificador.');
        if (seenIds.has(event.id)) {
            throw new Error(`Identificador de evento duplicado na folha militar: ${event.id}.`);
        }
        seenIds.add(event.id);
        if (event.kind === 'folha_mensal') {
            const key = `${event.exerciseYear}:${event.referencePeriod}`;
            if (seenMonthlyKeys.has(key)) continue;
            seenMonthlyKeys.add(key);
        }
        normalized.push({
            ...event,
            links: event.links ? event.links.map(link => ({ ...link })) : [],
        });
    }

    if (!normalized.some(event => event.kind === 'folha_mensal')) {
        normalized.unshift(createMonthlyEvent(competence));
    }
    const monthlyId = normalized.find(event => event.kind === 'folha_mensal')!.id;
    for (const kind of kinds) {
        if (kind === 'folha_mensal' || normalized.some(event => event.kind === kind)) continue;
        normalized.push(createExtraEvent(kind, competence, monthlyId));
    }
    return normalized;
}

export function removeMilitaryEvent(
    events: MilitaryPayrollEventInput[],
    eventId: string,
): MilitaryPayrollEventInput[] {
    return events.filter(event => event.id !== eventId);
}

export function restoreMilitaryEvent(
    events: MilitaryPayrollEventInput[],
    event: MilitaryPayrollEventInput,
    index: number,
): MilitaryPayrollEventInput[] {
    if (events.some(item => item.id === event.id)) return events;
    const next = [...events];
    next.splice(Math.max(0, Math.min(index, next.length)), 0, event);
    return next;
}

/**
 * Clona eventos para nova simulação preservando cada evento original uma única
 * vez (sem duplicar créditos mensais ou acessórios).
 */
export function cloneMilitaryEventsForNewSimulation(
    events: MilitaryPayrollEventInput[],
): MilitaryPayrollEventInput[] {
    const seenIds = new Set<string>();
    const seenMonthlyKeys = new Set<string>();
    const result: MilitaryPayrollEventInput[] = [];
    for (const event of events) {
        if (seenIds.has(event.id)) continue;
        if (event.kind === 'folha_mensal') {
            const key = `${event.exerciseYear}:${event.referencePeriod}`;
            if (seenMonthlyKeys.has(key)) continue;
            seenMonthlyKeys.add(key);
        }
        seenIds.add(event.id);
        result.push({
            ...event,
            links: event.links ? event.links.map(link => ({ ...link })) : [],
        });
    }
    return result;
}

export interface BuildMilitaryEventsMemoryInput {
    competence: string;
    existingEvents?: MilitaryPayrollEventInput[];
    monthlyParcels: MilitaryEventParcel[];
    monthlyBases: MilitaryEventBases;
    monthlyWithholdings: MilitaryEventWithholdings;
    thirteenth?: MilitaryThirteenthMemory;
    vacation?: MilitaryVacationMemory;
}

export function makeEventParcel(
    code: string,
    label: string,
    type: 'C' | 'D',
    cents: number,
): MilitaryEventParcel {
    const absCents = Math.abs(cents);
    return {
        code,
        label,
        type,
        amount: centsToCurrency(absCents),
        signedCents: applyAccountingSign(absCents, type),
    };
}

/**
 * Monta a memória auditável dos eventos da folha militar. Folha mensal, 13º e férias são
 * apurados uma vez cada; evento guardado sem escolha correspondente fica sem valor.
 */
export function buildMilitaryEventsMemory(input: BuildMilitaryEventsMemoryInput): MilitaryPayrollEventMemory[] {
    const { thirteenth, vacation } = input;
    const thirteenthKind = thirteenth?.part === 'adiantamento' ? 'decimo_adiantamento' : 'decimo_acerto';
    const active: MilitaryEventKind[] = [...(thirteenth ? [thirteenthKind] as const : []), ...(vacation ? ['ferias_terco'] as const : [])];
    const calculated = new Set<MilitaryEventKind>();

    return normalizeMilitaryEvents(active, input.competence, input.existingEvents).map((event): MilitaryPayrollEventMemory => {
        const memory = (
            parcels: MilitaryEventParcel[],
            detail: Pick<MilitaryPayrollEventMemory, 'bases' | 'withholdings' | 'status'> & { links?: MilitaryEventLink[]; source?: string },
        ): MilitaryPayrollEventMemory => {
            const creditCents = sumClosedCents(parcels.filter(p => p.type === 'C').map(p => p.signedCents));
            const debitCents = sumClosedCents(parcels.filter(p => p.type === 'D').map(p => Math.abs(p.signedCents)));
            return {
                id: event.id,
                kind: event.kind,
                label: EVENT_LABELS[event.kind],
                exerciseYear: event.exerciseYear,
                referencePeriod: event.referencePeriod,
                paymentDate: event.paymentDate,
                sourcePayer: event.sourcePayer,
                parcels,
                bases: detail.bases,
                withholdings: detail.withholdings,
                links: detail.links ?? event.links ?? [],
                totalCredits: centsToCurrency(creditCents),
                totalDebits: centsToCurrency(debitCents),
                netAmount: centsToCurrency(creditCents - debitCents),
                status: detail.status,
                ...(detail.source ? { source: detail.source } : {}),
            };
        };

        if (event.kind === 'folha_mensal') {
            return memory(input.monthlyParcels, {
                bases: input.monthlyBases, withholdings: input.monthlyWithholdings, status: 'calculated',
            });
        }

        const extra = event.kind === 'ferias_terco' ? vacation : event.kind === thirteenthKind ? thirteenth : undefined;
        if (!extra || calculated.has(event.kind)) {
            return memory([], {
                bases: { spprev: 0, cbpm: 0, irrf: 0 }, withholdings: { spprev: 0, cbpm: 0, irrf: 0 }, status: 'not_calculated',
            });
        }
        calculated.add(event.kind);
        const parcels = extra.lines.map((line, index) => makeEventParcel(
            `${event.kind}_${index}`, line.label, line.credit !== undefined ? 'C' : 'D',
            roundHalfUpToCents(line.credit ?? line.debit ?? 0)));
        const advance = event.kind === 'decimo_acerto' && thirteenth ? {
            amountPaid: thirteenth.advanceAmount ?? 0,
            pensionAlreadyWithheld: thirteenth.pension?.advanceAmount ?? 0,
        } : undefined;
        const links = (event.links ?? []).map(link => link.relation === 'adiantamento_vinculado' && advance ? { ...link, ...advance } : link);
        if (advance && !links.some(link => link.relation === 'adiantamento_vinculado')) {
            links.push({ targetEventId: `13-adiantamento-${event.exerciseYear}`, relation: 'adiantamento_vinculado', ...advance });
        }
        return memory(parcels, {
            bases: { spprev: extra.pension?.base ?? 0, cbpm: extra.medical?.base ?? 0, irrf: extra.incomeTax?.rendimentosTributaveis ?? 0 },
            withholdings: { spprev: extra.pension?.amount ?? 0, cbpm: extra.medical?.amount ?? 0, irrf: extra.incomeTax?.impostoRetido ?? 0 },
            links,
            source: extra.source,
            status: 'calculated',
        });
    });
}
