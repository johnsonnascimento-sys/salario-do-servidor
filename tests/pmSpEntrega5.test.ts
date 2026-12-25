import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { calculateMilitaryCeiling, type MilitaryCeilingParcel } from '../src/services/agency/engine/modules/militaryCeiling';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { validateDeclarativePayrollConfig } from '../src/services/admin/remunerationConfigValidation';
import type { CourtConfig } from '../src/types';
import type { MilitaryPayrollMemory } from '../src/types/militaryPayroll';
import { ceilingMemoryText } from '../src/utils/militaryCeilingMemory';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const LIMIT = 36301.53;
const LIMIT_CENTS = 3630153;

const buildConfig = (enabled: boolean, patch: (config: any) => void = () => undefined): CourtConfig => {
    const config: any = militaryEffectiveConfig(read);
    // Os cenários do documento v3.3 arredondam os centavos.
    delete config.military_payroll_rules.cents_truncation;
    config.abate_teto_activation = { versions: config.abate_teto_activation.versions.map((item: any) => ({ ...item, enabled })) };
    patch(config);
    return mapEffectiveConfigToCourtConfig(config);
};
const off = buildConfig(false);
const on = buildConfig(true);

const calculate = async (config: CourtConfig, overrides: Record<string, unknown> = {}) => {
    const result = await new AgencyCalculationEngine().calculateTotal({
        agencyConfig: config, orgSlug: 'pmesp', competencia: '2026-12', periodo: 6, tabelaIR: '2026', cargo: 'oficial', padrao: 'Coronel',
        dependents: 0, discounts: 0, rubricasExtras: [], tipoCalculo: 'comum', manualFerias: false, ferias1_3: 0,
        militaryHazardDegree: 'maximo', ...overrides,
    } as any);
    return { ...result, memory: (result.breakdown as any).militaryPayrollMemory as MilitaryPayrollMemory };
};
const cents = (value: number) => Math.round(value * 100);
const close = (actual: number, expected: number, message?: string) => assert.equal(cents(actual), cents(expected), message);
const ceilingWarnings = (memory: MilitaryPayrollMemory) => (memory.pendingWarnings ?? []).filter(text => text.startsWith('Abate-teto'));

/** Coronel do § 5 do plano: 30 anos, pro labore de 12,4% e insalubridade máxima fora da sexta-parte (P-01), R$ 31.375,82. */
const colonel = { militaryServicePeriods: 6, militaryFunction: 'assistencia_subcomando', militarySixthOnHazard: false };
const representation = (amount: number, extra: Record<string, unknown> = {}) => [{
    id: 'r', organ: 'executivo', kind: 'funcao_atual', act: 'Ato 1', periodStart: '2020-01-01',
    mode: 'informed', informedAmount: amount, spprevIncluded: false, ...extra,
}];

const parcel = (code: string, amountCents: number, pensionCents = amountCents, medicalCents = amountCents, taxableCents = amountCents): MilitaryCeilingParcel =>
    ({ code, label: code, amountCents, pensionCents, medicalCents, taxableCents });

test('teto: abaixo, igual e um centavo acima', () => {
    for (const [amount, expected] of [[LIMIT_CENTS - 1, 0], [LIMIT_CENTS, 0], [LIMIT_CENTS + 1, 1]]) {
        const result = calculateMilitaryCeiling(on, '2026-12', [parcel('vencimento', amount)]);
        assert.deepEqual(result.cut, { grossCents: expected, pensionCents: expected, medicalCents: expected, taxableCents: expected });
        assert.equal(result.ceiling?.applied, true);
        assert.deepEqual(result.pending, []);
    }
});

test('incidência homogênea: o abate reduz todas as bases por igual, sem ressalva', () => {
    const { cut, pending } = calculateMilitaryCeiling(on, '2026-12', [parcel('vencimento', 3000000), parcel('gaj', 1000000)]);
    assert.deepEqual(cut, { grossCents: 369847, pensionCents: 369847, medicalCents: 369847, taxableCents: 369847 });
    assert.deepEqual(pending, []);
});

test('caso misto: a base só cai pelo que as parcelas sem contribuição não absorvem', () => {
    // 8.000,00 sem contribuição; excesso de 10.000,00: 2.000,00 certos na base.
    const mixed = [parcel('vencimento', LIMIT_CENTS + 200000), parcel('representacaoMensal', 800000, 0, 0)];
    const { cut, pending } = calculateMilitaryCeiling(on, '2026-12', mixed);
    assert.deepEqual(cut, { grossCents: 1000000, pensionCents: 200000, medicalCents: 200000, taxableCents: 1000000 });
    assert.equal(pending.length, 1);
    assert.match(pending[0], /P-09/);
    assert.match(pending[0], /previdência pode ser até R\$\s8\.000,00 menor/);

    // Sem abate aplicado, a base está inteira: o aviso traz a queda toda, e não só a parte em dúvida.
    for (const [config, month] of [[off, '2026-12'], [on, '2027-01']] as const) {
        const text = calculateMilitaryCeiling(config, month, mixed).pending.join(' ');
        assert.match(text, /a base da previdência cairia de R\$\s2\.000,00 a R\$\s10\.000,00/);
        assert.doesNotMatch(text, /maior retenção/);
    }

    // Parcela da soma que não é tributável também absorve o excesso na base do IRRF.
    const untaxed = calculateMilitaryCeiling(on, '2026-12', [parcel('vencimento', LIMIT_CENTS), parcel('aulasPm', 50000, 0, 0, 0)]);
    assert.equal(untaxed.cut.taxableCents, 0);
    assert.match(untaxed.pending[0], /A base do IRRF pode ser até R\$\s500,00 menor/);
});

test('caso misto do plano: Coronel com R$ 5.000,00 de representação', async () => {
    const plain = await calculate(on, colonel);
    close(plain.totalGross, 31375.82);
    close(plain.breakdown.abateTeto as number, 0);
    assert.deepEqual(ceilingWarnings(plain.memory), []);

    const { memory, breakdown, totalGross, netSalary } = await calculate(on, { ...colonel, militaryRepresentations: representation(5000) });
    close(totalGross, 36375.82);
    close(memory.ceiling!.base, 36375.82);
    close(breakdown.abateTeto as number, 74.29);
    // Previdência e CBPM ficam na maior retenção: a representação absorve o excesso inteiro.
    close(memory.bases!.spprev, 31375.82);
    close(memory.bases!.cbpm, 31375.82);
    close(memory.bases!.irrf, LIMIT);
    close(memory.pension.amount, 3294.46);
    close(memory.medicalAssistance.amount, 627.52);
    assert.match(ceilingWarnings(memory).join(' '), /P-09.*previdência pode ser até R\$\s74,29 menor.*CBPM pode ser até R\$\s74,29 menor/);
    assert.deepEqual(memory.ceiling!.bases, {
        before: { spprev: 31375.82, cbpm: 31375.82, irrf: 36375.82 }, after: { spprev: 31375.82, cbpm: 31375.82, irrf: LIMIT },
    });
    close(netSalary, totalGross - 74.29 - 3294.46 - 627.52 - (breakdown.irrf as number));
});

test('abate desligado: mostra o excesso e avisa, sem mexer no líquido', async () => {
    const input = { ...colonel, militaryRepresentations: representation(5000) };
    const { memory, breakdown, netSalary, totalGross } = await calculate(off, input);
    assert.equal(memory.ceiling, undefined);
    assert.equal(memory.bases!.ceiling, undefined);
    close(breakdown.abateTeto as number, 0);
    close(memory.ceilingPreview!.amount, 74.29);
    assert.equal(memory.ceilingPreview!.applied, false);
    close(memory.bases!.irrf, 36375.82);
    assert.match(ceilingWarnings(memory)[0], /ainda não está ativado/);
    close(netSalary, totalGross - 3294.46 - 627.52 - (breakdown.irrf as number));

    const text = ceilingMemoryText(memory.ceilingPreview!);
    assert.match(text, /Excesso estimado de R\$\s74,29, não descontado/);
    assert.match(text, /IRRF R\$\s36\.375,82 → R\$\s36\.301,53/);
    assert.equal(memory.events!.flatMap((event: any) => event.parcels ?? []).some((item: any) => item.id === 'abate_teto'), false);
});

test('abaixo do teto, ligar ou desligar o abate não muda nada', async () => {
    for (const padrao of [['praca', 'Soldado'], ['oficial', 'Coronel']]) {
        const [cargo, rank] = padrao;
        const [left, right] = await Promise.all([off, on].map(config => calculate(config, { cargo, padrao: rank })));
        assert.equal(left.netSalary, right.netSalary);
        assert.deepEqual(left.memory.pendingWarnings, right.memory.pendingWarnings);
        assert.equal(left.memory.ceilingPreview!.amount, 0);
    }
});

test('verba sem enquadramento confirmado fica fora da soma e gera aviso com o excesso possível', async () => {
    const { memory, breakdown } = await calculate(on, {
        militaryManualRubrics: [{ id: 'x', tipo: 'C', descricao: 'Gratificação X', valor: 30000, incideIR: true }],
    });
    close(breakdown.abateTeto as number, 0);
    assert.equal(memory.ceiling!.components!.find(item => item.label === 'Gratificação X')!.kind, 'pending');
    const excess = memory.ceiling!.base + 30000 - LIMIT;
    close(memory.ceiling!.amountWithPending!, excess);
    assert.match(ceilingWarnings(memory).join(' '), /Gratificação X sem enquadramento confirmado/);

    // Código ausente da matriz recebe o mesmo tratamento.
    const unknown = calculateMilitaryCeiling(on, '2026-12', [parcel('vencimento', LIMIT_CENTS), parcel('novaVerba', 100)]);
    assert.equal(unknown.cut.grossCents, 0);
    assert.equal(unknown.ceiling!.components![1].provision, 'Sem enquadramento cadastrado');
    assert.equal(unknown.pending.length, 1);
});

test('todo crédito da folha entra na composição do teto', async () => {
    const { memory, totalGross } = await calculate(off, {
        ...colonel,
        militaryRepresentations: representation(1000),
        militaryResultsBonuses: [{ id: 'b', evaluatedYear: 2025, bimester: 1, mode: 'ubvs', informedUbvs: 10, effectiveDaysRatio: 1, receivesSameNatureAdvantage: false }],
        militaryDutyShifts: 4,
        militaryManualRubrics: [{ id: 'x', tipo: 'C', descricao: 'Avulsa', valor: 123.45 }],
        militaryThirteenth: { part: 'acerto' },
        militaryVacation: { days: 30 },
    });
    const components = memory.ceilingPreview!.components!;
    close(components.reduce((sum, item) => sum + item.amount, 0), totalGross);
    assert.deepEqual(components.filter(item => item.kind === 'separate').map(item => item.code), ['decimoTerceiro', 'ferias']);
    assert.deepEqual(components.filter(item => item.kind === 'pending').map(item => item.code).sort(), ['bonificacaoResultados', 'dejem', 'rubricaAvulsa']);
});

test('sem regra ou teto: recusa com o abate ativo e segue sem apuração com ele desligado', async () => {
    const drop = (config: any) => { config.abate_teto_rules.versions[0].valid_from = '2027-01-01'; };
    await assert.rejects(calculate(buildConfig(true, drop)), /sem regra ou teto/);
    const { memory } = await calculate(buildConfig(false, drop));
    assert.equal(memory.ceilingPreview, undefined);
});

test('teto de 2027 a conferir: não aplica o abate e avisa só quando há excesso', () => {
    const above = calculateMilitaryCeiling(on, '2027-01', [parcel('vencimento', LIMIT_CENTS + 100)]);
    assert.equal(above.ceiling!.applied, false);
    assert.match(above.pending.join(' '), /P-08/);
    assert.doesNotMatch(above.pending.join(' '), /ainda não está ativado/);
    assert.deepEqual(calculateMilitaryCeiling(on, '2027-01', [parcel('vencimento', 100)]).pending, []);
    assert.equal(calculateMilitaryCeiling(on, '2026-12', [parcel('vencimento', LIMIT_CENTS + 100)]).ceiling!.applied, true);
    assert.equal(calculateMilitaryCeiling(on, '2025-07', [parcel('vencimento', LIMIT_CENTS + 100)]).ceiling!.applied, true);
});

test('13º e férias: limitados à parte quando o abate vale, com aviso nos dois casos', async () => {
    const input = {
        padrao: 'Comandante-Geral', militaryServicePeriods: 6, militaryFunction: 'casa_militar',
        militaryThirteenth: { part: 'acerto' }, militaryVacation: { days: 30 },
    };
    const free = await calculate(off, input);
    const capped = await calculate(on, input);
    assert.ok(free.memory.vacation!.base > LIMIT, 'o caso precisa passar do teto');
    close(capped.memory.vacation!.base, LIMIT);
    close(capped.memory.vacation!.gross, 12100.51);
    close(capped.memory.thirteenth!.gross, LIMIT);
    assert.ok(free.memory.thirteenth!.gross > LIMIT);
    assert.match(free.memory.pendingWarnings!.join(' '), /1\/3 de férias: a base passa do teto, e o abate não foi aplicado/);
    assert.match(capped.memory.pendingWarnings!.join(' '), /13º: limitado ao teto à parte da folha/);
});

test('configuração: abate desligado, 2026 encerrado e 2027 marcado a conferir', () => {
    const config: any = militaryEffectiveConfig(read);
    // Os cenários do documento v3.3 arredondam os centavos.
    delete config.military_payroll_rules.cents_truncation;
    assert.deepEqual(config.abate_teto_activation.versions.map((item: any) => item.enabled), [false]);
    validateDeclarativePayrollConfig('constitutional_ceiling_subcap', config.constitutional_ceiling_subcap);
    const versions = config.constitutional_ceiling_subcap.versions;
    assert.deepEqual(versions.map((item: any) => [item.valid_from, item.valid_to, item.amount, Boolean(item.pending_check)]), [
        ['2025-07-01', '2025-12-31', LIMIT, false], ['2026-01-01', '2026-12-31', LIMIT, false], ['2027-01-01', null, LIMIT, true]]);
    assert.throws(() => validateDeclarativePayrollConfig('constitutional_ceiling_subcap', { versions: [{ ...versions[2], pending_check: '' }] }), /pending_check/);
    const sql = read('supabase/migrations/20261225010000_pm_sp_entrega5_ceiling.sql').replace(/--.*$/gm, '');
    assert.doesNotMatch(sql, /abate_teto_activation|org_config/);
});
