import type { MilitaryExtraDuty, MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import type { IAgencyCalculationParams } from '../types';
import { requireRule } from './militaryExtraPay';

const toCents = (value: number) => Math.round((value + Number.EPSILON) * 100);

/** DEJEM, Atividade Delegada e diária de alimentação: somam ao líquido e não entram em nenhuma base. */
export function calculateMilitaryExtraDuty(params: IAgencyCalculationParams, rules: MilitaryPayrollRules): MilitaryExtraDuty | undefined {
    const competence = params.competencia ?? '';
    const dutyShifts = Math.floor(params.militaryDutyShifts ?? 0);
    const delegated = Math.max(0, params.militaryDelegatedActivity ?? 0);
    const mealShifts = Math.floor(params.militaryMealShifts ?? 0);
    if (dutyShifts <= 0 && delegated <= 0 && mealShifts <= 0) return undefined;

    const duty: MilitaryExtraDuty = { lines: [], notes: [], sources: [] };
    const unit = () => {
        if (!rules.reference_unit) throw new Error('Unidade fiscal não cadastrada para esta folha.');
        const rule = requireRule(rules.reference_unit.versions, competence, rules.reference_unit.label);
        if (rule.pending_check) duty.notes.push(`${rules.reference_unit.label} deste ano ainda a conferir no ato oficial.`);
        if (!duty.sources.some(item => item.source === rule.source)) duty.sources.push({ label: rules.reference_unit.label, source: rule.source });
        return toCents(rule.value);
    };
    const assertAllowed = (label: string, excluded: string[]) => {
        if (excluded.includes(params.padrao)) throw new Error(`${label} não se aplica a ${params.padrao}.`);
    };

    if (dutyShifts > 0) {
        const config = rules.duty_shift;
        if (!config) throw new Error('Jornada extra não disponível para esta folha.');
        assertAllowed(config.label, config.excluded_padroes);
        const rule = requireRule(config.versions, competence, config.label);
        const units = rule.units_by_cargo[params.cargo];
        if (!units || dutyShifts > rule.max_shifts) throw new Error(`${config.label}: quantidade de turnos não disponível (até ${rule.max_shifts}).`);
        const shiftCents = Math.round(unit() * units);
        duty.lines.push({ label: `${config.label} (${dutyShifts} × ${(shiftCents / 100).toFixed(2).replace('.', ',')})`, credit: shiftCents * dutyShifts / 100 });
        duty.notes.push(`${config.label} sem previdência, CBPM e imposto (o TJ-SP ainda vai julgar de novo).`);
        duty.sources.push({ label: config.label, source: rule.source });
    }

    if (delegated > 0) {
        const config = rules.delegated_activity;
        if (!config) throw new Error('Atividade Delegada não disponível para esta folha.');
        assertAllowed(config.label, config.excluded_padroes);
        duty.lines.push({ label: `${config.label} (valor informado)`, credit: toCents(delegated) / 100 });
        duty.notes.push(`${config.label}: valor informado; a falta de descontos não foi verificada em norma.`);
    }

    if (mealShifts > 0) {
        const config = rules.meal_allowance;
        if (!config) throw new Error('Diária de alimentação não disponível para esta folha.');
        const rule = requireRule(config.versions, competence, config.label);
        const shift = rule.shifts.find(item => item.code === params.militaryMealShift);
        if (!shift || mealShifts > shift.max_shifts) throw new Error(`${config.label}: escolha a duração do turno e respeite o limite mensal.`);
        duty.lines.push({ label: `${config.label} (${mealShifts} turnos)`, credit: Math.round(unit() * shift.units) * mealShifts / 100, benefit: true });
        if (dutyShifts > 0) duty.notes.push('Turno de DEJEM não dá diária de alimentação: não repita o mesmo turno.');
        duty.sources.push({ label: config.label, source: rule.source });
    }

    return duty;
}
