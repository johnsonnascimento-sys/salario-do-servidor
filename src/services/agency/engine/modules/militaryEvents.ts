import type {
    MilitaryEventBases,
    MilitaryEventKind,
    MilitaryEventLink,
    MilitaryEventParcel,
    MilitaryEventWithholdings,
    MilitaryExtraPay,
    MilitaryPayMode,
    MilitaryPayrollEventInput,
    MilitaryPayrollEventMemory,
} from '../../../../types/militaryPayroll';
import { applyAccountingSign, centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';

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

/**
 * Converte o `payMode` legado em eventos identificáveis ou valida eventos já fornecidos.
 * Garante no máximo uma `folha_mensal` por `(exerciseYear, referencePeriod)` e IDs únicos.
 */
export function normalizeMilitaryEvents(
    payMode: MilitaryPayMode,
    competence: string,
    existingEvents?: MilitaryPayrollEventInput[],
): MilitaryPayrollEventInput[] {
    const exerciseYear = Number(competence.slice(0, 4)) || new Date().getFullYear();
    const paymentDate = defaultPaymentDate(competence);

    if (!existingEvents || existingEvents.length === 0) {
        const base = createMonthlyEvent(competence);
        if (payMode === 'natalina_1') {
            return [
                base,
                {
                    id: `13-adiantamento-${exerciseYear}`,
                    kind: 'decimo_adiantamento',
                    exerciseYear,
                    referencePeriod: competence,
                    paymentDate,
                    sourcePayer: 'estado_sp',
                    links: [{ targetEventId: base.id, relation: 'referencia_base' }],
                },
            ];
        }
        if (payMode === 'natalina_2') {
            return [
                base,
                {
                    id: `13-acerto-${exerciseYear}`,
                    kind: 'decimo_acerto',
                    exerciseYear,
                    referencePeriod: competence,
                    paymentDate,
                    sourcePayer: 'estado_sp',
                    links: [{ targetEventId: `13-adiantamento-${exerciseYear}`, relation: 'adiantamento_vinculado' }],
                },
            ];
        }
        if (payMode === 'ferias') {
            return [
                base,
                {
                    id: `ferias-terco-${competence}`,
                    kind: 'ferias_terco',
                    exerciseYear,
                    referencePeriod: competence,
                    paymentDate,
                    sourcePayer: 'estado_sp',
                    links: [{ targetEventId: base.id, relation: 'referencia_base' }],
                },
            ];
        }
        return [base];
    }

    const seenIds = new Set<string>();
    const seenMonthlyKeys = new Set<string>();
    const normalized: MilitaryPayrollEventInput[] = [];

    for (const event of existingEvents) {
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
    payMode: MilitaryPayMode;
    existingEvents?: MilitaryPayrollEventInput[];
    monthlyParcels: MilitaryEventParcel[];
    monthlyBases: MilitaryEventBases;
    monthlyWithholdings: MilitaryEventWithholdings;
    extra?: MilitaryExtraPay;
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
 * Monta a memória auditável dos eventos da folha militar.
 * Na Entrega 1, apenas a folha mensal e o evento correspondente ao `payMode`
 * ativo são calculados; eventos simultâneos adicionais ficam registrados como
 * `deferred_to_entrega_4` para não duplicar créditos antes da Entrega 4.
 */
export function buildMilitaryEventsMemory(input: BuildMilitaryEventsMemoryInput): MilitaryPayrollEventMemory[] {
    const events = normalizeMilitaryEvents(input.payMode, input.competence, input.existingEvents);
    const activeExtraKind: MilitaryEventKind | undefined = input.payMode === 'natalina_1'
        ? 'decimo_adiantamento'
        : input.payMode === 'natalina_2'
            ? 'decimo_acerto'
            : input.payMode === 'ferias'
                ? 'ferias_terco'
                : undefined;

    let extraAssigned = false;
    return events.map((event): MilitaryPayrollEventMemory => {
        if (event.kind === 'folha_mensal') {
            const creditCents = sumClosedCents(
                input.monthlyParcels.filter(p => p.type === 'C').map(p => p.signedCents),
            );
            const debitCents = sumClosedCents(
                input.monthlyParcels.filter(p => p.type === 'D').map(p => Math.abs(p.signedCents)),
            );
            return {
                id: event.id,
                kind: event.kind,
                label: EVENT_LABELS[event.kind],
                exerciseYear: event.exerciseYear,
                referencePeriod: event.referencePeriod,
                paymentDate: event.paymentDate,
                sourcePayer: event.sourcePayer,
                parcels: input.monthlyParcels,
                bases: input.monthlyBases,
                withholdings: input.monthlyWithholdings,
                links: event.links ?? [],
                totalCredits: centsToCurrency(creditCents),
                totalDebits: centsToCurrency(debitCents),
                netAmount: centsToCurrency(creditCents - debitCents),
                status: 'calculated',
            };
        }

        if (input.extra && activeExtraKind === event.kind && !extraAssigned) {
            extraAssigned = true;
            const parcels: MilitaryEventParcel[] = input.extra.lines.map((line, index) => {
                const isCredit = line.credit !== undefined;
                const valueCents = roundHalfUpToCents(isCredit ? (line.credit ?? 0) : (line.debit ?? 0));
                return makeEventParcel(`${event.kind}_${index}`, line.label, isCredit ? 'C' : 'D', valueCents);
            });
            const creditCents = sumClosedCents(parcels.filter(p => p.type === 'C').map(p => p.signedCents));
            const debitCents = sumClosedCents(parcels.filter(p => p.type === 'D').map(p => Math.abs(p.signedCents)));
            const irAmount = input.extra.incomeTax?.impostoRetido ?? 0;
            const spprevAmount = input.extra.pension?.amount ?? 0;
            const links: MilitaryEventLink[] = [...(event.links ?? [])];
            if (event.kind === 'decimo_acerto' && input.extra.pension?.advanceAmount !== undefined) {
                const existing = links.find(link => link.relation === 'adiantamento_vinculado');
                if (existing) {
                    existing.pensionAlreadyWithheld = input.extra.pension.advanceAmount;
                } else {
                    links.push({
                        targetEventId: `13-adiantamento-${event.exerciseYear}`,
                        relation: 'adiantamento_vinculado',
                        pensionAlreadyWithheld: input.extra.pension.advanceAmount,
                    });
                }
            }
            return {
                id: event.id,
                kind: event.kind,
                label: EVENT_LABELS[event.kind],
                exerciseYear: event.exerciseYear,
                referencePeriod: event.referencePeriod,
                paymentDate: event.paymentDate,
                sourcePayer: event.sourcePayer,
                parcels,
                bases: {
                    spprev: input.extra.pension?.base ?? 0,
                    cbpm: 0,
                    irrf: input.extra.incomeTax?.rendimentosTributaveis ?? 0,
                },
                withholdings: {
                    spprev: spprevAmount,
                    cbpm: 0,
                    irrf: irAmount,
                },
                links,
                totalCredits: centsToCurrency(creditCents),
                totalDebits: centsToCurrency(debitCents),
                netAmount: centsToCurrency(creditCents - debitCents),
                status: 'calculated',
                source: input.extra.source,
            };
        }

        return {
            id: event.id,
            kind: event.kind,
            label: EVENT_LABELS[event.kind],
            exerciseYear: event.exerciseYear,
            referencePeriod: event.referencePeriod,
            paymentDate: event.paymentDate,
            sourcePayer: event.sourcePayer,
            parcels: [],
            bases: { spprev: 0, cbpm: 0, irrf: 0 },
            withholdings: { spprev: 0, cbpm: 0, irrf: 0 },
            links: event.links ?? [],
            totalCredits: 0,
            totalDebits: 0,
            netAmount: 0,
            status: 'deferred_to_entrega_4',
        };
    });
}
