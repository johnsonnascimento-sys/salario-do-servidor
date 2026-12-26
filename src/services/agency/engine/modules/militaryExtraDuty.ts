import type {
    MilitaryExtraDuty,
    MilitaryMealShiftCode,
    MilitaryPayrollRules,
} from '../../../../types/militaryPayroll';
import { resolveMonth, validCompetence } from '../../../config/monthlyRule';
import { centsToCurrency, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import { calculateDelegatedActivity, normalizeDelegatedAgreements } from './militaryDelegatedActivity';
import { requireLimit, requireRule } from './militaryRules';
import { resolveUfespForCompetence } from './militaryFiscalUnits';
import { validateMilitaryShiftConflicts } from './militaryShiftConflicts';

const MEAL_TIER_ORDER: MilitaryMealShiftCode[] = ['8-12', '12-18', '18-24'];

function competenceDiffInMonths(from: string, to: string): number {
    const [fy, fm] = from.split('-').map(Number);
    const [ty, tm] = to.split('-').map(Number);
    return (ty - fy) * 12 + (tm - fm);
}

function addSource(duty: MilitaryExtraDuty, label: string, source: string) {
    if (source && !duty.sources.some(item => item.source === source && item.label === label)) {
        duty.sources.push({ label, source });
    }
}

function addPending(duty: MilitaryExtraDuty, message: string) {
    duty.pending = duty.pending ?? [];
    if (!duty.pending.includes(message)) duty.pending.push(message);
}

function normalizeMealCounts(params: IAgencyCalculationParams): Record<MilitaryMealShiftCode, number> {
    const counts: Record<MilitaryMealShiftCode, number> = { '8-12': 0, '12-18': 0, '18-24': 0 };
    if (params.militaryMealShiftCounts) {
        for (const code of MEAL_TIER_ORDER) {
            const raw = Number(params.militaryMealShiftCounts[code] ?? 0);
            if (!Number.isFinite(raw) || raw < 0) {
                throw new Error(`Diária de alimentação: quantidade inválida na faixa ${code}h.`);
            }
            counts[code] = Math.floor(raw);
        }
        return counts;
    }
    const legacyShifts = Math.floor(params.militaryMealShifts ?? 0);
    if (legacyShifts > 0) {
        const code = params.militaryMealShift as MilitaryMealShiftCode;
        if (!MEAL_TIER_ORDER.includes(code)) {
            throw new Error('Diária de alimentação: escolha a duração do turno e respeite o limite mensal.');
        }
        counts[code] = legacyShifts;
    }
    return counts;
}

/**
 * Entrega 2 — Jornadas e alimentação:
 * - DEJEM (mês de serviço vs pagamento, política decimal exata, IRRF ordinário PUIL 022)
 * - Atividade Delegada (valor informado por município/fonte, limites 8h/80h e Capital SP)
 * - Auxílio-alimentação (LC nº 1.425/2025, teto 240 UFESPs sobre mês anterior)
 * - Diária de alimentação (múltiplas faixas com teto combinado de 30 UFESPs/mês; UFESP do mês do serviço)
 * - Validação de conflitos por turno
 */
export function calculateMilitaryExtraDuty(
    params: IAgencyCalculationParams,
    rules: MilitaryPayrollRules,
): MilitaryExtraDuty | undefined {
    const competence = params.competencia ?? '';
    const dutyShiftsRaw = params.militaryDutyShifts ?? 0;
    if (!Number.isFinite(dutyShiftsRaw) || dutyShiftsRaw < 0) {
        throw new Error('DEJEM: quantidade de turnos inválida.');
    }
    const dutyShifts = Math.floor(dutyShiftsRaw);
    const agreements = normalizeDelegatedAgreements(params);
    const mealCounts = normalizeMealCounts(params);
    const mealServiceCompetence = params.militaryMealServiceCompetence || competence;
    const mealTotalShifts = mealCounts['8-12'] + mealCounts['12-18'] + mealCounts['18-24'];
    const foodDaysRaw = params.militaryFoodAllowanceDays ?? 0;
    if (!Number.isFinite(foodDaysRaw) || foodDaysRaw < 0) {
        throw new Error('Auxílio-alimentação: quantidade de dias inválida.');
    }
    const foodAllowanceDays = Math.floor(foodDaysRaw);
    const hasShiftRecords = (params.militaryShiftRecords?.length ?? 0) > 0;
    const hasTravelDailies = (params.militaryTravelDailies?.length ?? 0) > 0;

    if (dutyShifts <= 0 && agreements.length === 0 && mealTotalShifts <= 0 && foodAllowanceDays <= 0 && !hasShiftRecords && !hasTravelDailies) {
        return undefined;
    }

    const duty: MilitaryExtraDuty = { lines: [], notes: [], sources: [] };
    const resolveUfesp = (targetCompetence: string) => {
        const unit = resolveUfespForCompetence(rules, targetCompetence);
        if (unit.pendingCheck) {
            const pendingTag = unit.pendingId ? ` (${unit.pendingId})` : '';
            const note = `${unit.label} de ${targetCompetence.slice(0, 4)} ainda a conferir no ato oficial${pendingTag}.`;
            if (!duty.notes.includes(note)) duty.notes.push(note);
            addPending(duty, note);
        }
        addSource(duty, unit.label, unit.source);
        return unit;
    };
    const assertAllowed = (label: string, excluded: string[]) => {
        if (excluded.includes(params.padrao)) throw new Error(`${label} não se aplica a ${params.padrao}.`);
    };

    // --- 1. DEJEM ---
    if (dutyShifts > 0) {
        const config = rules.duty_shift;
        if (!config) throw new Error('Jornada extra não disponível para esta folha.');
        assertAllowed(config.label, config.excluded_padroes);
        const rule = requireRule(config.versions, competence, config.label);

        const serviceCompetence = params.militaryDutyServiceCompetence || competence;
        if (!validCompetence(serviceCompetence)) {
            throw new Error(`${config.label}: competência do serviço inválida (${serviceCompetence}).`);
        }
        const monthDiff = competenceDiffInMonths(serviceCompetence, competence);
        const windowMonths = requireLimit(rule.credit_window_months, config.label);
        if (monthDiff < 0) {
            throw new Error(`${config.label}: o mês de serviço (${serviceCompetence}) não pode ser posterior ao mês de pagamento (${competence}).`);
        }
        if (monthDiff > windowMonths) {
            throw new Error(`${config.label}: janela de crédito excedida (${monthDiff} meses; limite de até ${windowMonths} meses seguintes ao serviço).`);
        }

        const leaveStatus = params.militaryDutyLeaveStatus ?? 'em_servico';
        if (leaveStatus === 'outro_afastamento') {
            throw new Error(`${config.label}: convocação vedada durante afastamentos, salvo licença-prêmio (LC nº 1.227/2013).`);
        }

        const units = rule.units_by_cargo[params.cargo];
        if (!units || dutyShifts > rule.max_shifts) {
            throw new Error(`${config.label}: quantidade de turnos não disponível (até ${rule.max_shifts}).`);
        }

        const ufesp = resolveUfesp(serviceCompetence);
        // Política decimal exata: fechamento no total do período com ROUND_HALF_UP uma única vez.
        const periodCents = roundHalfUpToCents(mulDecimal(mulDecimal(ufesp.value, units), dutyShifts));
        const unitShiftCents = roundHalfUpToCents(mulDecimal(ufesp.value, units));
        const judicialExemption = Boolean(params.militaryDutyTaxExemptJudicial);
        const defaultTaxable = rule.irrf_default_taxable !== false;
        const taxable = defaultTaxable && !judicialExemption;
        const sourcePayer = params.militaryDutySourcePayer?.trim() || 'Estado de São Paulo';
        const periodLabel = serviceCompetence !== competence ? `, serviço ${serviceCompetence}` : '';

        duty.lines.push({
            label: `${config.label} (${dutyShifts} × ${centsToCurrency(unitShiftCents).toFixed(2).replace('.', ',')}${periodLabel})`,
            credit: centsToCurrency(periodCents),
        });
        duty.dejemGrossAmount = centsToCurrency(periodCents);
        duty.dejemTaxableAmount = taxable ? centsToCurrency(periodCents) : 0;
        duty.dejemTaxExemptJudicial = judicialExemption;
        duty.dejemServiceCompetence = serviceCompetence;
        duty.dejemSourcePayer = sourcePayer;

        if (judicialExemption) {
            duty.notes.push(
                `${config.label}: exceção individual judicial marcada — sem IRRF nesta simulação. Regra ordinária: tributável no IRRF (PUIL 022/TJSP; ADI 7436 não decide o IR; rejulgamento TJSP de 09/09/2026 sem isenção federal).`,
            );
        } else {
            duty.notes.push(
                `${config.label}: sem SPPREV e sem CBPM; tributada no IRRF mensal ordinário conforme PUIL 022/TJSP (acréscimo já integrado ao IRRF, sem segundo desconto). A ADI 7436 não decide diretamente o IR e o rejulgamento do TJSP de 09/09/2026 não isentou o imposto federal.`,
            );
        }
        addSource(duty, config.label, rule.source);
        if (rule.irrf_source) addSource(duty, `${config.label} — IRRF (PUIL 022)`, rule.irrf_source);
    }

    // --- 2. Atividade Delegada ---
    if (agreements.length > 0) {
        calculateDelegatedActivity(params, rules, agreements, duty, { resolveUfesp, assertAllowed, addSource });
    }

    // --- 3. Auxílio-alimentação (LC nº 1.425/2025, arts. 7º e 9º, II) ---
    if (foodAllowanceDays > 0) {
        const config = rules.food_allowance;
        if (!config) throw new Error('Auxílio-alimentação não cadastrado para esta folha.');
        const rule = requireRule(config.versions, competence, config.label);
        const ufesp = resolveUfesp(competence);
        const limitCents = roundHalfUpToCents(mulDecimal(ufesp.value, rule.income_limit_ufesp));
        const priorGross = params.militaryFoodAllowancePriorMonthGross;

        if (priorGross === undefined || priorGross === null || !Number.isFinite(priorGross)) {
            duty.foodAllowance = {
                status: 'pending_income',
                days: foodAllowanceDays,
                dailyValue: rule.daily_value,
                limitUfesp: rule.income_limit_ufesp,
                limitAmount: centsToCurrency(limitCents),
                priorMonthGross: null,
                credit: 0,
                competence,
            };
            duty.notes.push(
                `${config.label}: elegibilidade pendente — informe a retribuição global do mês anterior (limite de ${rule.income_limit_ufesp} UFESPs = R$ ${centsToCurrency(limitCents).toFixed(2).replace('.', ',')}). O valor não é estimado pela folha atual.`,
            );
            addPending(duty, `${config.label}: não incluído, falta a retribuição global do mês anterior.`);
        } else {
            const priorCents = roundHalfUpToCents(priorGross);
            if (priorCents <= limitCents) {
                const creditCents = roundHalfUpToCents(mulDecimal(foodAllowanceDays, rule.daily_value));
                duty.foodAllowance = {
                    status: 'eligible',
                    days: foodAllowanceDays,
                    dailyValue: rule.daily_value,
                    limitUfesp: rule.income_limit_ufesp,
                    limitAmount: centsToCurrency(limitCents),
                    priorMonthGross: centsToCurrency(priorCents),
                    credit: centsToCurrency(creditCents),
                    competence,
                };
                duty.lines.push({
                    label: `${config.label} (${foodAllowanceDays} × ${rule.daily_value.toFixed(2).replace('.', ',')})`,
                    credit: centsToCurrency(creditCents),
                    benefit: true,
                });
            } else {
                duty.foodAllowance = {
                    status: 'ineligible_income',
                    days: foodAllowanceDays,
                    dailyValue: rule.daily_value,
                    limitUfesp: rule.income_limit_ufesp,
                    limitAmount: centsToCurrency(limitCents),
                    priorMonthGross: centsToCurrency(priorCents),
                    credit: 0,
                    competence,
                };
                duty.notes.push(
                    `${config.label}: não elegível — retribuição global do mês anterior (${centsToCurrency(priorCents).toFixed(2).replace('.', ',')}) supera o teto de ${rule.income_limit_ufesp} UFESPs (${centsToCurrency(limitCents).toFixed(2).replace('.', ',')}).`,
                );
            }
        }
        addSource(duty, config.label, rule.source);
    }

    // --- 4. Diária de alimentação (Decreto nº 64.744/2020, art. 3º, parágrafo único) ---
    if (mealTotalShifts > 0) {
        const config = rules.meal_allowance;
        if (!config) throw new Error('Diária de alimentação não disponível para esta folha.');
        if (params.militaryMealProvided) {
            throw new Error(`${config.label}: vedada quando há alimentação fornecida no mesmo serviço (Decreto nº 64.744/2020).`);
        }
        if (params.militaryMealTravelAllowanceConflict) {
            throw new Error(`${config.label}: vedada quando há diária de diligência/viagem no mesmo serviço (Decreto nº 64.744/2020).`);
        }
        if (!validCompetence(mealServiceCompetence)) {
            throw new Error(`${config.label}: competência do serviço inválida (${mealServiceCompetence}).`);
        }
        if (competenceDiffInMonths(mealServiceCompetence, competence) < 0) {
            throw new Error(`${config.label}: o mês de serviço (${mealServiceCompetence}) não pode ser posterior ao mês de pagamento (${competence}).`);
        }
        const rule = requireRule(config.versions, mealServiceCompetence, config.label);
        const ufesp = resolveUfesp(mealServiceCompetence);
        const maxMonthlyUnits = requireLimit(rule.max_monthly_units, config.label);

        let totalUnits = 0;
        const byTier: NonNullable<MilitaryExtraDuty['mealSummary']>['byTier'] = [];

        for (const code of MEAL_TIER_ORDER) {
            const count = mealCounts[code];
            if (count <= 0) continue;
            const shiftDef = rule.shifts.find(item => item.code === code);
            if (!shiftDef || count > shiftDef.max_shifts) {
                throw new Error(`${config.label}: quantidade na faixa ${code}h excede o limite mensal de ${shiftDef?.max_shifts ?? 0} turnos.`);
            }
            const tierUnits = count * shiftDef.units;
            totalUnits += tierUnits;
            const tierCents = roundHalfUpToCents(mulDecimal(tierUnits, ufesp.value));
            byTier.push({
                code: shiftDef.code,
                label: shiftDef.label,
                shifts: count,
                units: tierUnits,
                credit: centsToCurrency(tierCents),
            });
        }

        if (totalUnits > maxMonthlyUnits) {
            const maxAmount = centsToCurrency(roundHalfUpToCents(mulDecimal(maxMonthlyUnits, ufesp.value)));
            throw new Error(
                `${config.label}: teto combinado mensal excedido (${totalUnits} UFESPs; limite de ${maxMonthlyUnits} UFESPs = R$ ${maxAmount.toFixed(2).replace('.', ',')}, Decreto nº 64.744/2020, art. 3º, parágrafo único).`,
            );
        }

        const totalMealCents = roundHalfUpToCents(mulDecimal(totalUnits, ufesp.value));
        const maxAmount = centsToCurrency(roundHalfUpToCents(mulDecimal(maxMonthlyUnits, ufesp.value)));
        duty.mealSummary = {
            serviceCompetence: mealServiceCompetence,
            totalUnits,
            maxUnits: maxMonthlyUnits,
            maxAmount,
            byTier,
        };
        const tierLabel = byTier.length === 1
            ? `${mealTotalShifts} turnos`
            : `${mealTotalShifts} turnos, ${totalUnits} UFESPs`;
        duty.lines.push({
            label: `${config.label} (${tierLabel}${mealServiceCompetence !== competence ? `, serviço ${mealServiceCompetence}` : ''})`,
            credit: centsToCurrency(totalMealCents),
            benefit: true,
        });
        // O critério do mês do serviço não está no decreto: quando ele muda o valor, o líquido não é definitivo.
        const paymentUnit = resolveMonth(rules.reference_unit?.versions, competence);
        const criterion = `${config.label}: calculada pela UFESP do mês do serviço (${mealServiceCompetence}); o decreto não indica o mês.`;
        if (mealServiceCompetence === competence || paymentUnit?.value === ufesp.value) {
            duty.notes.push(criterion);
        } else {
            const paymentAmount = paymentUnit && centsToCurrency(roundHalfUpToCents(mulDecimal(totalUnits, paymentUnit.value)));
            const message = `${criterion}${paymentAmount !== undefined ? ` Pela UFESP do mês da folha, seriam R$ ${paymentAmount.toFixed(2).replace('.', ',')}.` : ''}`;
            duty.notes.push(message);
            addPending(duty, message);
        }
        addSource(duty, config.label, rule.source);
    }

    // --- 5. Conflitos por turno ---
    const travelDailiesCount = params.militaryTravelDailies?.length ?? 0;
    const conflictCheck = validateMilitaryShiftConflicts({
        shiftRecords: params.militaryShiftRecords,
        dutyShifts,
        mealTotalShifts,
        foodAllowanceDays,
        travelDailiesCount,
        competences: [competence, params.militaryDutyServiceCompetence ?? competence],
        mealCompetence: mealServiceCompetence,
        dutyCompetence: params.militaryDutyServiceCompetence,
    });
    duty.shiftConflicts = conflictCheck;
    for (const msg of conflictCheck.messages) {
        if (!duty.notes.includes(msg)) duty.notes.push(msg);
        if (conflictCheck.status === 'requires_discrimination') addPending(duty, msg);
    }

    return duty;
}
