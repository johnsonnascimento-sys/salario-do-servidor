import type {
    MilitaryDelegatedAgreementInput,
    MilitaryExtraDuty,
    MilitaryPayrollRules,
} from '../../../../types/militaryPayroll';
import { addDecimal, centsToCurrency, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import type { ResolvedFiscalUnit } from './militaryFiscalUnits';
import { requireLimit } from './militaryRules';

const CAPITAL_SP_CODE = '3550308';

interface DelegatedHelpers {
    resolveUfesp: (competence: string) => ResolvedFiscalUnit;
    assertAllowed: (label: string, excluded: string[]) => void;
    addSource: (duty: MilitaryExtraDuty, label: string, source: string) => void;
}

export function normalizeDelegatedAgreements(params: IAgencyCalculationParams): MilitaryDelegatedAgreementInput[] {
    if (params.militaryDelegatedAgreements && params.militaryDelegatedAgreements.length > 0) {
        return params.militaryDelegatedAgreements;
    }
    const informed = Number(params.militaryDelegatedActivity ?? 0);
    if (!Number.isFinite(informed) || informed <= 0) return [];
    return [{
        municipality: params.militaryDelegatedMunicipality?.trim() || 'Município não informado',
        sourcePayer: params.militaryDelegatedSourcePayer?.trim() || 'Convênio municipal',
        mode: 'informed',
        informedAmount: informed,
    }];
}

/** Atividade Delegada: valor por município e fonte pagadora, limites de horas e tabela da Capital. */
export function calculateDelegatedActivity(
    params: IAgencyCalculationParams,
    rules: MilitaryPayrollRules,
    agreements: MilitaryDelegatedAgreementInput[],
    duty: MilitaryExtraDuty,
    { resolveUfesp, assertAllowed, addSource }: DelegatedHelpers,
): void {
    const competence = params.competencia ?? '';
    const addPending = (target: MilitaryExtraDuty, message: string) => {
        target.pending = target.pending ?? [];
        if (!target.pending.includes(message)) target.pending.push(message);
    };
    const config = rules.delegated_activity;
    if (!config) throw new Error('Atividade Delegada não disponível para esta folha.');
    assertAllowed(config.label, config.excluded_padroes);

    const baseMaxDaily = requireLimit(config.max_daily_hours, config.label);
    const baseMaxMonthly = requireLimit(config.max_monthly_hours, config.label);
    const extMaxDaily = requireLimit(config.extended_max_daily_hours, config.label);
    const extMaxMonthly = requireLimit(config.extended_max_monthly_hours, config.label);
    const allExtendedConfirmed = agreements.every(item => Boolean(item.localRuleExtendedConfirmed));
    const maxDaily = allExtendedConfirmed ? extMaxDaily : baseMaxDaily;
    const maxMonthly = allExtendedConfirmed ? extMaxMonthly : baseMaxMonthly;

    let totalCreditCents = 0;
    let totalMonthlyHours = 0;
    const summaryItems: NonNullable<MilitaryExtraDuty['delegatedSummary']>['items'] = [];

    let withheldCents = 0;

    for (const item of agreements) {
        const withheld = Math.max(0, Number(item.withheldIncomeTax ?? 0));
        withheldCents = sumClosedCents([withheldCents, roundHalfUpToCents(withheld)]);
        const municipality = item.municipality?.trim() || 'Município não informado';
        const sourcePayer = item.sourcePayer?.trim() || 'Convênio municipal';
        const itemMaxDaily = item.localRuleExtendedConfirmed ? extMaxDaily : baseMaxDaily;

        if (item.dailyHours !== undefined && item.dailyHours > itemMaxDaily) {
            throw new Error(
                `${config.label} (${municipality}): limite diário de ${itemMaxDaily} h excedido (${item.dailyHours} h). ${item.localRuleExtendedConfirmed ? '' : `Aceita ${extMaxDaily} h somente com regra local comprovada.`}`.trim(),
            );
        }

        if (item.mode === 'capital_sp') {
            const capitalCfg = config.capital_sp;
            if (!capitalCfg) {
                throw new Error(`${config.label}: tabela da Capital paulista não configurada.`);
            }
            if (item.municipalityCode !== CAPITAL_SP_CODE) {
                throw new Error(
                    `${config.label}: a tabela da Capital paulista (${CAPITAL_SP_CODE}) não pode ser aplicada a outro município (${municipality}).`,
                );
            }
            const cargoUnits = capitalCfg.units_by_cargo[params.cargo];
            if (!cargoUnits) {
                throw new Error(`${config.label} (${capitalCfg.municipality_label}): coeficiente não cadastrado para ${params.cargo}.`);
            }
            const h = item.capitalHours ?? {};
            const hComum = Math.max(0, Number(h.comum ?? 0));
            const hNoturna = Math.max(0, Number(h.noturna ?? 0));
            const hEstrategica = Math.max(0, Number(h.estrategica ?? 0));
            const hSimultanea = Math.max(0, Number(h.simultanea ?? 0));
            const hoursSum = hComum + hNoturna + hEstrategica + hSimultanea;
            totalMonthlyHours += hoursSum;

            const ufesp = resolveUfesp(competence);
            const baseHour = mulDecimal(ufesp.value, cargoUnits);
            // Adicionais não se multiplicam: cada tipo de hora usa só o seu multiplicador sobre a hora-base.
            const rawTotal = [
                mulDecimal(mulDecimal(baseHour, capitalCfg.multipliers.comum), hComum),
                mulDecimal(mulDecimal(baseHour, capitalCfg.multipliers.noturna), hNoturna),
                mulDecimal(mulDecimal(baseHour, capitalCfg.multipliers.estrategica), hEstrategica),
                mulDecimal(mulDecimal(baseHour, capitalCfg.multipliers.simultanea), hSimultanea),
            ].reduce((acc, term) => addDecimal(acc, term), mulDecimal(0, 1));
            const itemCents = roundHalfUpToCents(rawTotal);
            totalCreditCents = sumClosedCents([totalCreditCents, itemCents]);

            duty.lines.push({
                label: `${config.label} — ${capitalCfg.municipality_label} (${hoursSum} h)`,
                credit: centsToCurrency(itemCents),
            });
            summaryItems.push({
                municipality: capitalCfg.municipality_label,
                sourcePayer,
                mode: 'capital_sp',
                credit: centsToCurrency(itemCents),
                monthlyHours: hoursSum,
            });
            addSource(duty, `${config.label} (${capitalCfg.municipality_label})`, capitalCfg.source);
        } else {
            const amount = Math.max(0, Number(item.informedAmount ?? 0));
            const monthlyHours = Math.max(0, Number(item.monthlyHours ?? 0));
            if (amount > 0 && monthlyHours <= 0) {
                addPending(duty, `${config.label} (${municipality}): horas do mês não informadas, limites não conferidos.`);
            }
            totalMonthlyHours += monthlyHours;
            const itemCents = roundHalfUpToCents(amount);
            totalCreditCents = sumClosedCents([totalCreditCents, itemCents]);
            if (itemCents > 0) {
                duty.lines.push({
                    label: `${config.label} (${municipality} — valor informado)`,
                    credit: centsToCurrency(itemCents),
                });
            }
            summaryItems.push({
                municipality,
                sourcePayer,
                mode: 'informed',
                credit: centsToCurrency(itemCents),
                ...(monthlyHours > 0 ? { monthlyHours } : {}),
            });
        }
    }

    // Vale para os dois modos: cada item do resumo corresponde a um convênio, na mesma ordem.
    agreements.forEach((item, index) => {
        if (roundHalfUpToCents(Math.max(0, Number(item.withheldIncomeTax ?? 0))) > roundHalfUpToCents(summaryItems[index].credit)) {
            throw new Error(`${config.label} (${summaryItems[index].municipality}): o IR retido não pode superar o valor recebido.`);
        }
    });

    if (totalMonthlyHours > maxMonthly) {
        throw new Error(
            `${config.label}: soma mensal entre convênios (${totalMonthlyHours} h) excede o limite de ${maxMonthly} h/mês.${allExtendedConfirmed ? '' : ` Limite de ${extMaxMonthly} h exige regra local comprovada.`}`,
        );
    }

    if (withheldCents > 0) duty.withheldIncomeTax = centsToCurrency(withheldCents);
    if (totalCreditCents > 0) {
        addPending(duty, `${config.label}: o IRRF não é apurado nesta folha. Confira a retenção do município e o ajuste anual.`);
    }

    duty.delegatedSummary = {
        totalCredit: centsToCurrency(totalCreditCents),
        totalMonthlyHours,
        maxDailyHours: maxDaily,
        maxMonthlyHours: maxMonthly,
        items: summaryItems,
    };
    duty.notes.push(
        `${config.label}: valor preservado por município e fonte pagadora. Ausência de retenção não presume isenção — confira o convênio/portaria e considere possível ajuste anual no IRPF.`,
    );
}
