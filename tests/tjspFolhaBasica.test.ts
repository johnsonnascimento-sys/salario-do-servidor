import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { collectStateCivilPendencies } from '../src/services/agency/engine/modules/stateCivilPendencies';
import type { StateCivilPayrollInput, StateCivilPayrollMemory } from '../src/types/stateCivilPayroll';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const tables = JSON.parse(read('src/docs/tjsp/TABELAS_OFICIAIS.json'));
const engine = new AgencyCalculationEngine();
const cents = (value: number) => Math.round(value * 100);

const courtConfig = (patch?: (config: any) => void) => stateCivilCourtConfig(read, patch);
const published = courtConfig();

const escrevente: StateCivilPayrollInput = {
    situation: 'efetivo', positionId: 'escrevente_tecnico_judiciario', workplace: 'geral', step: 'A',
    pension: { limitedToRgpsCeiling: true }, health: { contributes: true, age: 30 },
};
async function payroll(input: Partial<StateCivilPayrollInput> = {}, { competencia = '2026-12', config = published, ...params }: any = {}) {
    const pension = input.situation === 'so_comissao' ? undefined : escrevente.pension;
    const result = await engine.calculateTotal({
        agencyConfig: config, competencia, stateCivil: { ...escrevente, pension, ...input }, ...params,
    } as any);
    return { result, memory: result.breakdown.stateCivilPayrollMemory as StateCivilPayrollMemory };
}
/** Avisos das parcelas; os dos descontos ficam em tjspDescontos.test.ts. */
const parcelPendencies = (memory: StateCivilPayrollMemory) => memory.pendencies.filter(item => !['T-04', 'T-16'].includes(item.id));
const amountOf = (memory: StateCivilPayrollMemory, id: string) => cents(memory.parcels.find(parcel => parcel.id === id)?.amount ?? 0);

test('todos os totais oficiais saem do motor, parcela por parcela', async () => {
    let checked = 0;
    for (const official of [...tables.cargos_efetivos, ...tables.cargos_comissao]) {
        const situation = official.graus ? 'efetivo' : 'so_comissao';
        for (const [step, expected] of Object.entries<any>(official.graus ?? official.niveis)) {
            const label = `${official.id} ${step}`;
            const { result, memory } = await payroll({
                situation, positionId: official.id.replace(/_gabinete$/, ''), workplace: official.lotacao, step,
            });
            assert.equal(cents(result.totalGross!), cents(expected.total_oficial), label);
            assert.equal(memory.parcels.reduce((total, parcel) => total + cents(parcel.amount), 0), cents(expected.total_oficial), label);
            assert.equal(amountOf(memory, 'padrao'), cents(expected.padrao), label);
            assert.equal(amountOf(memory, 'retej'), cents(expected.retej), label);
            assert.equal(amountOf(memory, 'gj') + amountOf(memory, 'parcela_fixa') + amountOf(memory, 'diferenca_gabinete'),
                cents(expected.gj) + cents(expected.parcela_fixa), label);
            if (official.lotacao === 'geral') assert.equal(amountOf(memory, 'gj'), cents(expected.gj), label);
            checked += 1;
        }
    }
    assert.equal(checked, 752);
});

test('o total oficial cadastrado não entra na conta', async () => {
    const config = courtConfig(value => {
        for (const position of value.state_civil_positions.versions[0].positions) {
            for (const place of Object.values<any>(position.workplaces)) place.official_total_a = 1;
        }
    });
    assert.equal((await payroll({}, { config })).result.totalGross, 6782.54);
});

test('07 a 12/2026 usam a mesma tabela', async () => {
    for (const month of ['07', '08', '09', '10', '11', '12']) {
        assert.equal((await payroll({}, { competencia: `2026-${month}` })).result.totalGross, 6782.54);
    }
});

test('gabinete separa a parte da lotação geral e o excedente não incorporado', async () => {
    const general = (await payroll()).memory;
    const office = (await payroll({ workplace: 'gabinete' })).memory;
    for (const id of ['padrao', 'gj']) assert.equal(amountOf(office, id), amountOf(general, id));
    const difference = office.parcels.find(parcel => parcel.id === 'diferenca_gabinete')!;
    assert.equal(cents(difference.amount), cents(8538.63) - cents(6782.54));
    assert.equal(difference.nature, 'nao_incorporada');
    assert.equal(difference.bases.spprev, 'option_off');
});

test('cada parcela leva natureza, códigos, percentual e fonte da configuração', async () => {
    const { memory } = await payroll({ positionId: 'oficial_de_justica' });
    const retej = memory.parcels.find(parcel => parcel.id === 'retej')!;
    assert.deepEqual([retej.amount, retej.nature, retej.code, retej.percent, retej.percentBase], [831.21, 'permanente', ['004.856'], 31.74, 2618.8]);
    const [version] = published.stateCivilPayroll!.positions!.versions;
    assert.ok(memory.parcels.every(parcel => parcel.source === version.source));
    const commission = (await payroll({ situation: 'so_comissao', positionId: 'assistente_judiciario', step: '1' })).memory;
    assert.ok(commission.parcels.every(parcel => parcel.source === version.commission_source));
});

test('o arredondamento segue o modo cadastrado por rubrica', async () => {
    // RETEJ do Oficial 7A: 31,74% de 2.618,80 = 831,20712.
    const truncated = courtConfig(value => { value.state_civil_payroll_rules.cents_rounding.truncate.push('retej'); });
    const rounded = courtConfig(value => { value.state_civil_payroll_rules.cents_rounding.truncate = []; });
    const officer = { positionId: 'oficial_de_justica' };
    assert.equal(amountOf((await payroll(officer, { config: truncated })).memory, 'retej'), 83120);
    assert.equal(amountOf((await payroll(officer)).memory, 'retej'), 83121);
    // GJ do Psicólogo: 817,2% de 972,37 = 7.946,20764.
    const psychologist = { positionId: 'psicologo_judiciario' };
    assert.equal(amountOf((await payroll(psychologist)).memory, 'gj'), 794620);
    assert.equal(amountOf((await payroll(psychologist, { config: rounded })).memory, 'gj'), 794621);
});

test('trocar a tabela ou o percentual na configuração muda a conta', async () => {
    const config = courtConfig(value => {
        value.salary_bases['1-CE'].A = 1000;
        value.state_civil_positions.versions[0].positions.find((item: any) => item.id === escrevente.positionId).workplaces.geral.gj_percent = 100;
    });
    const { memory } = await payroll({}, { config });
    assert.equal(amountOf(memory, 'gj'), 100000);
    assert.equal(memory.gross, 2968.34);
});

test('pendência usa o padrão da configuração e gera aviso', async () => {
    assert.deepEqual(parcelPendencies((await payroll()).memory), []);
    // A RETEJ só tem pendência na base do AQ, que não faz parte desta folha.
    assert.deepEqual(parcelPendencies((await payroll({ positionId: 'oficial_de_justica' })).memory), []);
    const [pending, ...rest] = parcelPendencies((await payroll({ workplace: 'gabinete' })).memory);
    assert.deepEqual(rest, []);
    assert.deepEqual(pending, {
        id: 'T-08', message: 'Parcela sem fundamento confirmado. Fecha com a tabela oficial.', subjects: ['Diferença de gabinete'], affectsNet: true,
    });
    const both = parcelPendencies((await payroll({ positionId: 'contador_judiciario', workplace: 'gabinete' })).memory);
    assert.deepEqual(both.map(item => item.subjects), [['Outras parcelas da tabela', 'Diferença de gabinete']]);
    // Só em comissão contribui ao INSS: a dúvida sobre a SPPREV avisa, mas não muda o líquido.
    const commission = parcelPendencies((await payroll({ situation: 'so_comissao', positionId: 'assistente_judiciario', step: '1' })).memory);
    assert.deepEqual(commission.map(item => [item.id, item.affectsNet]), [['T-08', false]]);
    assert.throws(() => collectStateCivilPendencies(published.stateCivilPayroll!.rules, [], [], [{ id: 'T-99', subject: 'x', affectsNet: true }]), /T-99/);
});

test('mês sem regra, dado ausente e entrada não calculada geram erro, nunca zero', async () => {
    const refused = (pattern: RegExp, input: Partial<StateCivilPayrollInput> = {}, params: any = {}) =>
        assert.rejects(payroll(input, params), pattern);
    await refused(/começa em 2026-07/, {}, { competencia: '2026-06' });
    for (const competencia of ['', '2026-13', undefined, '12/2026']) await refused(/AAAA-MM/, {}, { competencia: competencia ?? '' });
    await refused(/Tabela de cargos: não há regra cadastrada para a competência 2026-12/, {},
        { config: courtConfig(value => { value.state_civil_positions.versions[0].valid_to = '2026-11-30'; }) });
    await refused(/Tabela de cargos/, {},
        { config: courtConfig(value => { value.state_civil_positions.versions.push(value.state_civil_positions.versions[0]); }) });
    await refused(/Tabela de cargos/, {}, { config: courtConfig(value => { value.state_civil_positions.versions[0].source = ''; }) });
    await refused(/Tabela de padrões/, {}, { config: courtConfig(value => { value.adjustment_schedule = {}; }) });
    await refused(/state_civil_positions/, {}, { config: courtConfig(value => { delete value.state_civil_positions; }) });
    await refused(/incidências não cadastradas/, {},
        { config: courtConfig(value => { value.state_civil_payroll_rules.rubrics = value.state_civil_payroll_rules.rubrics.filter((item: any) => item.id !== 'gj'); }) });
    await refused(/grau ou nível "S" não cadastrado/, { step: 'S' });
    await refused(/não cadastrado/, { step: 'toString' });
    await refused(/não cadastrado para a competência/, { positionId: 'inexistente' });
    await refused(/lotação sem tabela oficial/, { positionId: 'oficial_de_justica', workplace: 'gabinete' });
    await refused(/não corresponde à situação/, { situation: 'so_comissao' });
    await refused(/não corresponde à situação/, { positionId: 'diretor', step: '1' });
    await refused(/cargo efetivo com cargo em comissão/, { situation: 'efetivo_em_comissao' });
    await refused(/adicional de qualificação, rubricas manuais, outros descontos, 13º salário, férias/, {},
        { aqTituloPerc: 0.1, rubricasExtras: [{ valor: 10 }], discounts: 5, tipoCalculo: 'nov', manualFerias: true });
    await assert.rejects(engine.calculateTotal({ agencyConfig: published, competencia: '2026-12' } as any), /Informe a situação/);
});
