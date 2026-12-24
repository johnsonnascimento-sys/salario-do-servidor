import type {
    MilitaryPayrollRules,
    MilitaryRepresentationEntryInput,
    MilitaryRepresentationItemMemory,
    MilitaryRepresentationMemory,
} from '../../../../types/militaryPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { requireRule } from './militaryRules';
import { resolveUbvForCompetence } from './militaryFiscalUnits';

/** Constituição do Estado de São Paulo, art. 133 (revogado pela EC nº 49/2020, com as incorporações já completas preservadas). */
const MAX_INCORPORATED_TENTHS = 10;

export interface RepresentationCalculationResult {
    totalAmountCents: number;
    incorporatedForTemporalsCents: number;
    spprevBaseCents: number;
    irrfBaseCents: number;
    ceilingBaseCents: number;
    pendingItems: Array<{ code: string; rubric: string; message: string }>;
    memory: MilitaryRepresentationMemory;
}

const GAM_PENDING_INCIDENCES = ['ATS', 'sexta-parte', '13º', '1/3 férias', 'IRRF', 'SPPREV', 'CBPM', 'teto', 'incorporação'];

function isIsoDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const lastDayOfMonth = (competence: string) => {
    const [year, month] = competence.split('-').map(Number);
    return String(new Date(Date.UTC(year, month, 0)).getUTCDate()).padStart(2, '0');
};

/**
 * Entrega 3B — Gratificações de Representação.
 * - Separa função atual, diferença e décimos já incorporados (GRI, marco 13/11/2019 / EC 49/2020 / Tema 25/TJSP).
 * - Nunca incide RETP; sempre exclui da CBPM (Executivo e MPSP — Lei nº 452/1974, art. 31, § 3º).
 * - Executivo: 17 grupos do Decreto nº 53.966/2009 sobre a UBV versionada.
 * - MPSP: tabela automática suspensa (P-02); aceita apenas valor informado.
 * - GAM Prefeitura SP: bloqueada para 2026-11+ (P-03); incidências NC sinalizadas como pendentes.
 */
export function calculateMilitaryRepresentations(
    entries: MilitaryRepresentationEntryInput[] | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
    padrao: string,
): RepresentationCalculationResult | undefined {
    if (!entries || entries.length === 0) return undefined;
    const config = rules.representation_gratification;
    if (!config) throw new Error('Gratificação de representação não configurada para esta folha.');

    const items: MilitaryRepresentationItemMemory[] = [];
    const notes: string[] = [];
    const sources: { label: string; source: string }[] = [];
    const pendingItems: Array<{ code: string; rubric: string; message: string }> = [];

    const addSource = (label: string, source: string) => {
        if (source && !sources.some(s => s.label === label && s.source === source)) {
            sources.push({ label, source });
        }
    };

    let totalAmountCents = 0;
    let incorporatedForTemporalsCents = 0;
    let spprevBaseCents = 0;
    let irrfBaseCents = 0;
    let ceilingBaseCents = 0;
    let incorporatedTenths = 0;

    for (const entry of entries) {
        const act = String(entry.act ?? '').trim();
        if (!act) throw new Error('Gratificação de representação: informe o ato oficial de designação/incorporação.');
        const periodStart = String(entry.periodStart ?? '').trim();
        if (!periodStart) throw new Error('Gratificação de representação: informe o período de início da vantagem.');
        const periodEnd = String(entry.periodEnd ?? '').trim();
        for (const date of [periodStart, periodEnd].filter(Boolean)) {
            if (!isIsoDate(date)) throw new Error(`Gratificação de representação: data inválida (${date}). Use AAAA-MM-DD.`);
        }
        if (periodEnd && periodEnd < periodStart) {
            throw new Error('Gratificação de representação: o fim do período não pode ser anterior ao início.');
        }
        if (periodStart.slice(0, 7) > competence || (periodEnd && periodEnd.slice(0, 7) < competence)) {
            throw new Error(
                `Gratificação de representação: ${competence} está fora do período informado (${periodStart} a ${periodEnd || 'sem data final'}).`,
            );
        }
        const startsMidMonth = periodStart.slice(0, 7) === competence && periodStart.slice(8) !== '01';
        const endsMidMonth = periodEnd.slice(0, 7) === competence && periodEnd.slice(8) !== lastDayOfMonth(competence);
        if (startsMidMonth || endsMidMonth) {
            pendingItems.push({
                code: 'PERIODO_PARCIAL',
                rubric: config.label,
                message: 'O período informado não cobre o mês inteiro. O valor foi calculado integral, sem proporcionalidade.',
            });
        }

        const isIncorporated = entry.kind === 'decimos_incorporados';
        if (isIncorporated) {
            const incDate = String(entry.incorporationDate ?? '').trim();
            if (!incDate || incDate > config.incorporation_cutoff_date) {
                throw new Error(
                    `Gratificação de representação (GRI): novas incorporações vedadas após ${config.incorporation_cutoff_date} (EC Estadual nº 49/2020 e marco de novembro/2019).`,
                );
            }
            const tenths = entry.tenths;
            if (!Number.isInteger(tenths) || (tenths ?? 0) < 1 || (tenths ?? 0) > 10) {
                throw new Error('Gratificação de representação (GRI): informe décimos já incorporados entre 1 e 10.');
            }
            incorporatedTenths += tenths!;
            if (incorporatedTenths > MAX_INCORPORATED_TENTHS) {
                throw new Error(
                    `Gratificação de representação (GRI): a soma dos décimos incorporados é ${incorporatedTenths}; o limite é ${MAX_INCORPORATED_TENTHS}, contando todos os lançamentos (Constituição do Estado, art. 133).`,
                );
            }
        }

        const itemNotes: string[] = [];
        let amountCents = 0;
        let organLabel = entry.organLabel?.trim() || '';
        let source = '';
        let pendingId: string | undefined;
        let pendingIncidences: string[] | undefined;

        if (entry.organ === 'executivo') {
            const execRule = requireRule(config.executive.versions, competence, config.executive.label);
            organLabel = organLabel || config.executive.label;
            source = execRule.source;
            addSource(organLabel, source);

            if (entry.mode === 'automatic') {
                const group = String(entry.executiveGroup ?? '').trim().toUpperCase();
                const coef = execRule.groups[group];
                if (!coef) {
                    throw new Error(`${config.executive.label}: grupo "${group}" inválido (use I a XVII).`);
                }
                const ubv = resolveUbvForCompetence(rules, competence);
                addSource(ubv.label, ubv.source);
                const tenthsFactor = isIncorporated ? divDecimal(entry.tenths!, 10) : 1;
                amountCents = roundHalfUpToCents(mulDecimal(mulDecimal(ubv.value, coef), tenthsFactor));
                itemNotes.push(`Grupo ${group}: ${coef.toFixed(2).replace('.', ',')} × UBV (R$ ${ubv.value.toFixed(2).replace('.', ',')})${isIncorporated ? ` × ${entry.tenths}/10` : ''}.`);
            } else {
                const informed = Number(entry.informedAmount ?? 0);
                if (!Number.isFinite(informed) || informed <= 0) {
                    throw new Error(`${config.executive.label}: informe um valor positivo.`);
                }
                amountCents = roundHalfUpToCents(informed);
                itemNotes.push('Valor informado pelo usuário.');
            }

            if (isIncorporated) {
                incorporatedForTemporalsCents = sumClosedCents([incorporatedForTemporalsCents, amountCents]);
                itemNotes.push(
                    `Parcela incorporada (GRI — ${entry.tenths}/10 até ${entry.incorporationDate}; Tema 25/TJSP): compõe ATS e sexta-parte.`,
                );
            } else {
                itemNotes.push('Parcela em exercício/diferença: sem reflexos em ATS e sexta-parte.');
            }
            itemNotes.push('Sem incidência de RETP e sempre excluída da CBPM (Lei nº 452/1974, art. 31, § 3º).');

            let spprevStatus: MilitaryRepresentationItemMemory['spprevStatus'];
            if (entry.spprevIncluded === true) {
                spprevStatus = 'included';
                spprevBaseCents = sumClosedCents([spprevBaseCents, amountCents]);
            } else if (entry.spprevIncluded === false) {
                spprevStatus = 'excluded';
            } else {
                spprevStatus = 'pending_premise';
                itemNotes.push('Premissa contributiva de SPPREV não informada — não presumida automaticamente.');
                pendingItems.push({
                    code: 'SPPREV_PREMISE',
                    rubric: organLabel,
                    message: 'Premissa da SPPREV não informada: o valor entrou no líquido sem essa contribuição.',
                });
            }

            totalAmountCents = sumClosedCents([totalAmountCents, amountCents]);
            irrfBaseCents = sumClosedCents([irrfBaseCents, amountCents]);
            ceilingBaseCents = sumClosedCents([ceilingBaseCents, amountCents]);

            items.push({
                id: entry.id,
                organ: entry.organ,
                organLabel,
                kind: entry.kind,
                act,
                periodStart,
                ...(entry.periodEnd ? { periodEnd: entry.periodEnd } : {}),
                ...(entry.executiveGroup ? { group: entry.executiveGroup.toUpperCase() } : {}),
                amount: centsToCurrency(amountCents),
                inAtsAndSixth: isIncorporated,
                inRetp: false,
                inCbpm: false,
                spprevStatus,
                irrfStatus: 'included',
                ceilingStatus: 'included',
                notes: itemNotes,
                source,
            });
            continue;
        }

        if (entry.organ === 'mpsp') {
            organLabel = organLabel || config.mpsp.label;
            source = config.mpsp.source;
            pendingId = config.mpsp.pending_id;
            addSource(organLabel, source);

            if (entry.mode === 'automatic' && config.mpsp.automatic_table_suspended) {
                throw new Error(`${config.mpsp.label} (${pendingId}): ${config.mpsp.pending_reason} Use valor informado.`);
            }
            const informed = Number(entry.informedAmount ?? 0);
            if (!Number.isFinite(informed) || informed <= 0) {
                throw new Error(`${config.mpsp.label} (${pendingId}): informe um valor positivo.`);
            }
            amountCents = roundHalfUpToCents(informed);
            itemNotes.push(`${pendingId}: valor informado manualmente (tabela automática suspensa até republicação de 05/10/2026).`);
            itemNotes.push('Sem incidência de RETP e sempre excluída da CBPM (Lei nº 452/1974, art. 31, § 3º).');

            let spprevStatus: MilitaryRepresentationItemMemory['spprevStatus'];
            if (entry.spprevIncluded === true) {
                spprevStatus = 'included';
                spprevBaseCents = sumClosedCents([spprevBaseCents, amountCents]);
            } else if (entry.spprevIncluded === false) {
                spprevStatus = 'excluded';
            } else {
                spprevStatus = 'pending_premise';
                itemNotes.push('Premissa contributiva de SPPREV não informada — não presumida automaticamente.');
                pendingItems.push({
                    code: 'SPPREV_PREMISE',
                    rubric: organLabel,
                    message: 'Premissa da SPPREV não informada: o valor entrou no líquido sem essa contribuição.',
                });
            }
            if (isIncorporated) {
                incorporatedForTemporalsCents = sumClosedCents([incorporatedForTemporalsCents, amountCents]);
            }

            totalAmountCents = sumClosedCents([totalAmountCents, amountCents]);
            irrfBaseCents = sumClosedCents([irrfBaseCents, amountCents]);
            ceilingBaseCents = sumClosedCents([ceilingBaseCents, amountCents]);

            pendingItems.push({
                code: pendingId,
                rubric: organLabel,
                message: config.mpsp.pending_reason,
            });
            items.push({
                id: entry.id,
                organ: entry.organ,
                organLabel,
                kind: entry.kind,
                act,
                periodStart,
                ...(entry.periodEnd ? { periodEnd: entry.periodEnd } : {}),
                amount: centsToCurrency(amountCents),
                inAtsAndSixth: isIncorporated,
                inRetp: false,
                inCbpm: false,
                spprevStatus,
                irrfStatus: 'included',
                ceilingStatus: 'included',
                pendingId,
                notes: itemNotes,
                source,
            });
            continue;
        }

        // GAM — Prefeitura de São Paulo (Pendência P-03)
        organLabel = organLabel || config.gam_pmsp.label;
        pendingId = config.gam_pmsp.pending_id;
        source = config.gam_pmsp.source;
        addSource(organLabel, source);

        if (competence >= config.gam_pmsp.blocked_from) {
            throw new Error(
                `${config.gam_pmsp.label} (${pendingId}): bloqueada para ${competence} (>= ${config.gam_pmsp.blocked_from}) até publicação da tabela nominal do CDA-6 (projeção R$ 12.618,28 não ativada).`,
            );
        }
        if (entry.hasSameNatureAdvantage) {
            throw new Error(
                `${config.gam_pmsp.label}: incompatível com outra vantagem de mesma natureza (Lei Mun. SP nº 13.858/2004).`,
            );
        }
        const gamRule = requireRule(config.gam_pmsp.versions, competence, config.gam_pmsp.label);
        source = gamRule.source;
        addSource(`${organLabel} (CDA-6)`, source);

        if (entry.mode === 'automatic') {
            const rate = gamRule.rates_by_padrao[padrao];
            if (rate === undefined) {
                throw new Error(
                    `${config.gam_pmsp.label}: posição não definida para "${padrao}" na norma/matriz — não presumida.`,
                );
            }
            amountCents = roundHalfUpToCents(mulDecimal(gamRule.cda6_value, rate));
            itemNotes.push(
                `${(rate * 100).toFixed(0)}% × CDA-6 (R$ ${gamRule.cda6_value.toFixed(2).replace('.', ',')}).`,
            );
        } else {
            const informed = Number(entry.informedAmount ?? 0);
            if (!Number.isFinite(informed) || informed <= 0) {
                throw new Error(`${config.gam_pmsp.label}: informe um valor positivo.`);
            }
            amountCents = roundHalfUpToCents(informed);
            itemNotes.push('Valor informado pelo usuário.');
        }

        pendingIncidences = [...GAM_PENDING_INCIDENCES];
        itemNotes.push(
            `${pendingId}: incidências NC mantidas pendentes (sem converter em zero/isenção): ${pendingIncidences.join(', ')}.`,
        );
        pendingItems.push({
            code: pendingId,
            rubric: organLabel,
            message: `Incluída no líquido sem IRRF, SPPREV, CBPM e teto, porque as incidências não estão confirmadas (NC: ${pendingIncidences.join(', ')}). O líquido pode ser menor.`,
        });

        totalAmountCents = sumClosedCents([totalAmountCents, amountCents]);
        items.push({
            id: entry.id,
            organ: entry.organ,
            organLabel,
            kind: entry.kind,
            act,
            periodStart,
            ...(entry.periodEnd ? { periodEnd: entry.periodEnd } : {}),
            amount: centsToCurrency(amountCents),
            inAtsAndSixth: false,
            inRetp: false,
            inCbpm: 'NC',
            spprevStatus: 'NC',
            irrfStatus: 'NC',
            ceilingStatus: 'NC',
            pendingId,
            pendingIncidences,
            notes: itemNotes,
            source,
        });
    }

    if (items.some(i => i.inCbpm === false)) {
        notes.push('Representações estaduais/MPSP: nunca incidem RETP e são sempre excluídas da CBPM (Lei nº 452/1974, art. 31, § 3º).');
    }

    return {
        totalAmountCents,
        incorporatedForTemporalsCents,
        spprevBaseCents,
        irrfBaseCents,
        ceilingBaseCents,
        pendingItems,
        memory: {
            items,
            totalAmount: centsToCurrency(totalAmountCents),
            incorporatedForTemporals: centsToCurrency(incorporatedForTemporalsCents),
            spprevBase: centsToCurrency(spprevBaseCents),
            irrfBase: centsToCurrency(irrfBaseCents),
            ceilingBase: centsToCurrency(ceilingBaseCents),
            notes,
            sources,
        },
    };
}
