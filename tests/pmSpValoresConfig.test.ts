import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MilitaryResultsBonusEditor, MilitaryTravelDailiesEditor } from '../src/components/Calculator/MilitaryBonusTravelEditors';
import { MilitaryDelegatedEditor } from '../src/components/Calculator/MilitaryDutyEditors';
import { MilitaryTeachingClassesEditor } from '../src/components/Calculator/MilitaryEntrega3Editors';
import { militaryEventDescriptions, militaryEventHelp, newResultsBonus } from '../src/components/Calculator/militaryRuleTexts';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const rawConfig = () => militaryEffectiveConfig(read) as any;
const engine = new AgencyCalculationEngine();
const competence = '2026-12';

const calc = (raw: any, extra: Record<string, any>) => engine.calculateTotal({
    agencyConfig: mapEffectiveConfigToCourtConfig(raw), orgSlug: 'pmesp', competencia: competence, periodo: 1, tabelaIR: '2026',
    cargo: 'praca', padrao: 'Soldado', dependents: 0, discounts: 0, rubricasExtras: [], tipoCalculo: 'comum',
    manualFerias: false, ferias1_3: 0, ...extra,
} as any);

const fractionsOf = async (raw: any, trip: Record<string, number>) => {
    const result: any = await calc(raw, { militaryTravelDailies: [{ id: 'v', destination: 'DF', destinationTier: 'df_manaus', ...trip }] });
    return result.breakdown.militaryPayrollMemory.entrega3.travelDailies.items[0].returnFraction;
};

async function main() {
    const rules = mapEffectiveConfigToCourtConfig(rawConfig()).militaryPayroll!;

    // Diária parcial: limites do Decreto nº 48.292/2003, art. 5º, § 2º, agora na configuração.
    for (const [minutes, fraction] of [[359, 0], [360, 0.2], [719, 0.2], [720, 0.4]]) {
        assert.equal(await fractionsOf(rawConfig(), { overnights: 0, durationMinutesNoOvernight: minutes }), fraction, `sem pernoite ${minutes}`);
    }
    for (const [minutes, fraction] of [[779, 0], [780, 0.2], [1139, 0.2], [1140, 0.4]]) {
        assert.equal(await fractionsOf(rawConfig(), { overnights: 1, returnDayMinutes: minutes }), fraction, `regresso ${minutes}`);
    }
    const changed = rawConfig();
    changed.military_payroll_rules.travel_dailies.versions[0].no_overnight_fractions = [{ min_minutes: 60, fraction: 0.3 }];
    assert.equal(await fractionsOf(changed, { overnights: 0, durationMinutesNoOvernight: 90 }), 0.3);

    const missing = rawConfig();
    delete missing.military_payroll_rules.travel_dailies.versions[0].return_day_fractions;
    await assert.rejects(fractionsOf(missing, { overnights: 1, returnDayMinutes: 1200 }), /frações da diária parcial não cadastradas/);

    // Sem o limite na configuração, o cálculo é recusado: não há número reserva no código.
    const noLimit = rawConfig();
    delete noLimit.military_payroll_rules.delegated_activity.max_monthly_hours;
    await assert.rejects(calc(noLimit, { militaryDelegatedAgreements: [{ municipality: 'Cidade', sourcePayer: 'Convênio', mode: 'informed', informedAmount: 100, monthlyHours: 8 }] }), /limite não cadastrado/);

    const meal = rawConfig();
    delete meal.military_payroll_rules.meal_allowance.versions[0].max_monthly_units;
    await assert.rejects(calc(meal, { militaryMealShiftCounts: { '8-12': 1, '12-18': 0, '18-24': 0 } }), /limite não cadastrado/);

    const duty = rawConfig();
    delete duty.military_payroll_rules.duty_shift.versions[0].credit_window_months;
    await assert.rejects(calc(duty, { militaryDutyShifts: 1 }), /limite não cadastrado/);

    const vacation = rawConfig();
    for (const version of vacation.military_payroll_rules.vacation.versions) delete version.full_days;
    await assert.rejects(calc(vacation, { militaryVacation: { days: 10 } }), /limite não cadastrado/);

    const thirteenth = rawConfig();
    for (const version of thirteenth.military_payroll_rules.thirteenth.versions) delete version.full_month_min_days;
    await assert.rejects(calc(thirteenth, { militaryThirteenth: { part: 'acerto' } }), /limite não cadastrado/);

    // Os textos repetem a configuração.
    const help = militaryEventHelp(rules, competence);
    assert.match(help.ajuda_custo, /100% do padrão acima de 150 km, 75% de 50 a 150 km e 50% abaixo de 50 km\. Praça em estância por mais de 30 dias: 25%/);
    assert.match(help.br, /Exercício 2025\. Cotas de 20\/30 UBVs \(teto anual 120\/180 UBVs\)/);
    assert.match(help.diaria_viagem, /9\/7 UFESPs.*teto de 50% \(autorização\) e 100% \(absoluto\)/);
    assert.match(help.reserva_designada, /4,0 UBV \(oficial\) e 2,5 UBV \(praça\)/);
    assert.match(militaryEventDescriptions(rules, competence).aulas_pm, /limite semanal de 10 h\/a/);
    assert.equal(newResultsBonus(rules, competence, 'br').informedUbvs, 20);
    // Fora da vigência do ato, a cota nova não nasce zerada: antes dele usa o exercício do ato; depois, o projetado.
    for (const [month, year] of [['2025-07', 2025], ['2027-01', 2026]] as const) {
        const bonus = newResultsBonus(rules, month, 'br');
        assert.deepEqual([bonus.evaluatedYear, bonus.informedUbvs], [year, 20], month);
    }
    // Mês sem regra: o texto sai sem número, em vez de repetir o de outra vigência.
    assert.doesNotMatch(militaryEventDescriptions(rules, '2020-01').diaria_viagem, /UFESPs/);

    const render = (Editor: React.FC<any>, props: Record<string, unknown>) =>
        renderToStaticMarkup(React.createElement(Editor, { rules, competence, onChange: () => undefined, ...props }));
    const teaching = { teachingClasses: [{ id: 'a', date: '', courseName: '', level: 'csp', hours: 1, designationAct: '' }] };
    const trip = { travelDailies: [{ id: 'v', destination: '', destinationTier: 'df_manaus', overnights: 1 }] };
    const travelHtml = render(MilitaryTravelDailiesEditor, { inputs: trip });
    for (const label of ['DF / Manaus (+100%)', 'Município ≥200 mil e ≥70 km (+50%)', 'Apoio ao Governador/Vice (+25%)', 'passar de 50% da retribuição']) {
        assert.ok(travelHtml.includes(label), label);
    }
    const teachingHtml = render(MilitaryTeachingClassesEditor, { inputs: teaching });
    assert.ok(teachingHtml.includes('CSP (4,5%)') && teachingHtml.includes('CFSD (1,0%)'));
    assert.ok(render(MilitaryResultsBonusEditor, { inputs: { resultsBonuses: [newResultsBonus(rules, competence, 'br')] } }).includes('(30 UBVs por bimestre, 180 no ano)'));
    const delegatedHtml = render(MilitaryDelegatedEditor, { config: rules.delegated_activity, inputs: { delegatedAgreements: [{ municipality: '', sourcePayer: '', mode: 'capital_sp' }] } });
    for (const label of ['Comum (0%)', 'Noturna 22h–6h (+20%)', 'Estratégica (+30%)', 'Simultânea (+50%)', 'até 12 h/dia e 96 h/mês']) {
        assert.ok(delegatedHtml.includes(label), label);
    }

    console.log('ok - PMESP: números das telas e do cálculo vêm da configuração');
}

await main();
