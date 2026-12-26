import type {
    MilitaryDailyFraction,
    MilitaryPayrollRules,
    MilitaryTravelDailiesMemory,
    MilitaryTravelDailyInput,
} from '../../../../types/militaryPayroll';
import { addDecimal, centsToCurrency, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { formatPercent, requireRule } from './militaryRules';
import { resolveUfespForCompetence } from './militaryFiscalUnits';

export interface TravelDailiesCalculationResult {
    totalAmountCents: number;
    pendingItems: Array<{ code: string; rubric: string; message: string }>;
    memory: MilitaryTravelDailiesMemory;
}

/** Maior faixa alcançada; sem faixas cadastradas, o cálculo é recusado. */
const partialFraction = (brackets: MilitaryDailyFraction[] | undefined, minutes: number, label: string): number => {
    if (!brackets?.length) throw new Error(`${label}: frações da diária parcial não cadastradas na configuração.`);
    const reached = [...brackets].sort((a, b) => b.min_minutes - a.min_minutes).find(item => minutes >= item.min_minutes);
    return reached?.fraction ?? 0;
};

/**
 * Entrega 3E — Diárias de Viagem Nacional (Decreto nº 48.292/2003, arts. 1º a 8º).
 *
 * - 9 UFESPs (Coronel a Aspirante) e 7 UFESPs (Subtenente a Aluno-Oficial 1º CFO).
 *   Sinaliza [P] para Aluno-Soldado e novas denominações/cadetes sem presumir.
 * - Faixas de destino (100%, 80%, 70%, 50% exigindo pop >= 200k e dist >= 70km, ou 0%)
 *   e +25% de apoio ao Governador/Vice sobre o valor já majorado.
 * - Pernoite (100% ou 50% com alojamento público), sem pernoite (5h59→0%, 6h→20%, 12h→40%)
 *   e regresso (12h59→0%, 13h→20%, 19h→40%), sem duplicar frações.
 * - Zera com alojamento + alimentação públicos juntos, remoção ou rotina.
 * - Agregação mensal: >50% da retribuição exige autorização excepcional prévia válida;
 *   >100% impedido mesmo com autorização. Teto separado de 30 diárias antecipadas.
 */
export function calculateMilitaryTravelDailies(
    entries: MilitaryTravelDailyInput[] | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
    padrao: string,
    monthlyRemunerationBaseCents: number,
): TravelDailiesCalculationResult | undefined {
    if (!entries || entries.length === 0) return undefined;
    const config = rules.travel_dailies;
    if (!config) throw new Error('Diárias de viagem nacional não configuradas para esta folha.');
    const rule = requireRule(config.versions, competence, config.label);
    const ufesp = resolveUfespForCompetence(rules, competence);

    const items: MilitaryTravelDailiesMemory['items'] = [];
    const pendingItems: Array<{ code: string; rubric: string; message: string }> = [];
    const notes: string[] = [];
    let totalAmountCents = 0;
    let totalAnticipatedDailies = 0;
    let hasValidExceptionalAuth = false;

    for (const entry of entries) {
        const itemNotes: string[] = [];
        const isPendingRank = rule.pending_rank_padroes.includes(padrao);
        let baseUfesp = rule.ufesp_by_padrao[padrao];

        if (baseUfesp === undefined) {
            if (entry.pendingRankUfespConfirmed !== undefined && Number.isFinite(entry.pendingRankUfespConfirmed) && entry.pendingRankUfespConfirmed > 0) {
                baseUfesp = entry.pendingRankUfespConfirmed;
                itemNotes.push(`[P] Faixa de UFESP informada expressamente para "${padrao}": ${baseUfesp} UFESPs.`);
                pendingItems.push({
                    code: 'P_TRAVEL_RANK',
                    rubric: config.label,
                    message: `Faixa de ${baseUfesp} UFESPs informada por você, sem enquadramento no decreto.`,
                });
            } else {
                throw new Error(
                    `${config.label} [P]: enquadramento de "${padrao}" não definido no Decreto nº 48.292/2003 — não presumido automaticamente.`,
                );
            }
        } else if (isPendingRank) {
            itemNotes.push(`[P] Correspondência de "${padrao}" com a nova denominação da Lei nº 18.442/2026 a conferir.`);
            pendingItems.push({
                code: 'P_TRAVEL_RANK',
                rubric: config.label,
                message: `Confirmar faixa de UFESP para "${padrao}" pós-Lei nº 18.442/2026.`,
            });
        }

        // Faixa de destino
        let destRate = rule.destination_rates[entry.destinationTier];
        if (entry.destinationTier === 'municipio_grande_50') {
            const pop = Number(entry.destinationPopulation ?? 0);
            const dist = Number(entry.distanceKm ?? 0);
            if (pop < rule.large_city_min_population || dist < rule.large_city_min_distance_km) {
                destRate = 0;
                itemNotes.push(
                    `Faixa de ${formatPercent(rule.destination_rates.municipio_grande_50)} não atendida (exige simultaneamente população >= ${rule.large_city_min_population.toLocaleString('pt-BR')} e distância >= ${rule.large_city_min_distance_km} km); aplicada faixa 0%.`,
                );
            }
        }

        // Valor integral da diária: UFESP × baseUfesp × (1 + destRate) × (1,25 se apoio ao Governador/Vice)
        const baseValue = mulDecimal(ufesp.value, baseUfesp);
        const withDest = mulDecimal(baseValue, addDecimal(1, destRate));
        const withSupport = entry.governorOrViceSupport
            ? mulDecimal(withDest, addDecimal(1, rule.governor_support_rate))
            : withDest;
        const fullDailyCents = roundHalfUpToCents(withSupport);

        // Antecipação máxima de 30 diárias (teto separado do total da missão).
        const anticipated = Math.max(0, Math.floor(Number(entry.anticipatedDailiesCount ?? 0)));
        totalAnticipatedDailies += anticipated;

        if (entry.exceptionalAuthorization?.granted && entry.exceptionalAuthorization.act?.trim() && entry.exceptionalAuthorization.date?.trim()) {
            hasValidExceptionalAuth = true;
        }

        // Zeramento legal
        if (entry.isTransferTransit || entry.isRoutineDisplacement || (entry.publicLodging && entry.publicMeals)) {
            const reason = entry.isTransferTransit
                ? 'trânsito por remoção'
                : entry.isRoutineDisplacement
                    ? 'deslocamento inerente à rotina'
                    : 'alojamento e alimentação públicos fornecidos juntos';
            itemNotes.push(`Diária zerada: ${reason} (Decreto nº 48.292/2003).`);
            items.push({
                id: entry.id,
                destination: entry.destination,
                baseUfesp,
                fullDailyValue: centsToCurrency(fullDailyCents),
                destinationRateApplied: destRate,
                overnightFraction: 0,
                returnFraction: 0,
                amount: 0,
                anticipatedDailiesCount: anticipated,
                ...(isPendingRank ? { rankPending: true } : {}),
                notes: itemNotes,
            });
            continue;
        }

        const overnights = Math.max(0, Math.floor(Number(entry.overnights ?? 0)));
        let overnightFraction = 0;
        let returnFraction = 0;
        let tripRaw = mulDecimal(0, 1);

        if (overnights > 0) {
            overnightFraction = entry.publicLodging ? rule.public_lodging_fraction : 1;
            const totalOvernightFactor = mulDecimal(overnights, overnightFraction);
            tripRaw = addDecimal(tripRaw, mulDecimal(withSupport, totalOvernightFactor));
            if (entry.publicLodging) {
                itemNotes.push(`Alojamento público: diária reduzida a ${formatPercent(rule.public_lodging_fraction)} por pernoite.`);
            }
            if ((entry.returnDayMinutes ?? 0) > 0) {
                returnFraction = partialFraction(rule.return_day_fractions, entry.returnDayMinutes!, config.label);
                tripRaw = addDecimal(tripRaw, mulDecimal(withSupport, returnFraction));
            }
        } else {
            returnFraction = partialFraction(rule.no_overnight_fractions, Math.max(0, Number(entry.durationMinutesNoOvernight ?? 0)), config.label);
            tripRaw = mulDecimal(withSupport, returnFraction);
        }

        const amountCents = roundHalfUpToCents(tripRaw);
        totalAmountCents = sumClosedCents([totalAmountCents, amountCents]);

        items.push({
            id: entry.id,
            destination: entry.destination,
            baseUfesp,
            fullDailyValue: centsToCurrency(fullDailyCents),
            destinationRateApplied: destRate,
            overnightFraction,
            returnFraction,
            amount: centsToCurrency(amountCents),
            anticipatedDailiesCount: anticipated,
            ...(isPendingRank ? { rankPending: true } : {}),
            notes: itemNotes,
        });
    }

    if (totalAnticipatedDailies > rule.max_anticipated_dailies) {
        throw new Error(
            `${config.label}: limite de ${rule.max_anticipated_dailies} diárias antecipadas excedido (${totalAnticipatedDailies} informadas; Decreto nº 48.292/2003).`,
        );
    }

    const monthlyRatio = monthlyRemunerationBaseCents > 0
        ? totalAmountCents / monthlyRemunerationBaseCents
        : 0;

    if (monthlyRemunerationBaseCents > 0 && monthlyRatio > rule.max_monthly_ratio_absolute + 1e-9) {
        throw new Error(
            `${config.label}: total mensal de diárias (${centsToCurrency(totalAmountCents).toFixed(2).replace('.', ',')}) supera ${formatPercent(rule.max_monthly_ratio_absolute)} da retribuição mensal (${centsToCurrency(monthlyRemunerationBaseCents).toFixed(2).replace('.', ',')}) — vedado mesmo com autorização.`,
        );
    }

    const requiresExceptionalAuth = monthlyRemunerationBaseCents > 0 && monthlyRatio > rule.max_monthly_ratio_without_auth + 1e-9;
    if (requiresExceptionalAuth && !hasValidExceptionalAuth) {
        throw new Error(
            `${config.label}: total mensal supera ${formatPercent(rule.max_monthly_ratio_without_auth)} da retribuição (${(monthlyRatio * 100).toFixed(1)}%) — exige autorização excepcional prévia válida.`,
        );
    }
    if (requiresExceptionalAuth && hasValidExceptionalAuth) {
        notes.push(`Total mensal (${(monthlyRatio * 100).toFixed(1)}%) acima de ${formatPercent(rule.max_monthly_ratio_without_auth)}: autorização excepcional prévia válida registrada.`);
    }

    if (ufesp.pendingCheck) {
        const message = `${ufesp.label} de ${competence.slice(0, 4)} ainda a conferir no ato oficial${ufesp.pendingId ? ` (${ufesp.pendingId})` : ''}.`;
        notes.push(message);
        pendingItems.push({ code: ufesp.pendingId ?? 'UFESP', rubric: config.label, message });
    }

    notes.push('Indenizatória: fora de SPPREV, CBPM, IRRF e teto remuneratório (CF, art. 37, § 11).');

    return {
        totalAmountCents,
        pendingItems,
        memory: {
            items,
            totalAmount: centsToCurrency(totalAmountCents),
            monthlyRemunerationBase: centsToCurrency(monthlyRemunerationBaseCents),
            monthlyRatio: Number(monthlyRatio.toFixed(4)),
            requiresExceptionalAuth,
            totalAnticipatedDailies,
            notes,
            source: rule.source,
        },
    };
}
