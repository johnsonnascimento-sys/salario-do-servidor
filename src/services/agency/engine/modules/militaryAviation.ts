import type {
    MilitaryOrganicCompensationInput,
    MilitaryOrganicCompensationMemory,
    MilitaryPayrollRules,
} from '../../../../types/militaryPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents } from '../decimalPrecision';
import { requireRule } from './militaryExtraPay';

export interface AviationCalculationResult {
    amountCents: number;
    memory: MilitaryOrganicCompensationMemory;
}

/**
 * Entrega 3A — Compensação Orgânica / Aviação Policial (CAvPM).
 * LC nº 745/1993, arts. 3º a 11; Decreto nº 38.541/1994, arts. 1º a 3º.
 *
 * - Base: Padrão + RETP (40% piloto/tripulante/manutenção em voo de teste; 20% aprendizagem).
 * - Inacumulável com insalubridade (não apaga silenciosamente dados em conflito).
 * - Distingue aquisição inicial, manutenção e cessação no ciclo anual.
 * - Sem reflexos em ATS e sexta-parte; integra SPPREV, CBPM (se contribuinte), IRRF,
 *   teto mensal e base variável do 13º (Entrega 4).
 * - Não gera novas frações de incorporação (1/10 por ano) sem validar regime individual.
 */
export function calculateMilitaryAviation(
    input: MilitaryOrganicCompensationInput | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
    padraoPlusRetpCents: number,
    hazardCents: number,
): AviationCalculationResult | undefined {
    if (!input || !input.active) return undefined;
    const config = rules.organic_compensation;
    if (!config) throw new Error('Compensação Orgânica não configurada para esta folha.');
    const rule = requireRule(config.versions, competence, config.label);

    const roleDef = rule.roles[input.role];
    if (!roleDef) {
        throw new Error(`${config.label}: função aérea inválida (${input.role}).`);
    }

    const grantAct = String(input.grantAct ?? '').trim();
    if (!grantAct) {
        throw new Error(`${config.label}: informe o ato oficial de concessão/designação (não presumido pelo posto ou horas).`);
    }

    const annualCycle = String(input.annualCycle ?? '').trim();
    if (!annualCycle) {
        throw new Error(`${config.label}: informe o período anual de apuração.`);
    }

    const notes: string[] = [];
    const minHours = roleDef.min_annual_hours;
    const currentHours = Math.max(0, Number(input.currentCycleHours ?? 0));
    const previousHours = Math.max(0, Number(input.previousCycleHours ?? 0));
    const healthLeaveDays = Math.max(0, Math.floor(Number(input.healthLeaveDays ?? 0)));

    let status: MilitaryOrganicCompensationMemory['status'] = 'active';
    let recordedHours = input.phase === 'aquisicao_inicial' ? currentHours : previousHours;

    if (input.phase === 'aquisicao_inicial') {
        if (currentHours < minHours) {
            status = 'not_acquired';
            notes.push(
                `Aquisição inicial ainda não atingida: ${currentHours} h registradas no ciclo (mínimo exigido para ${roleDef.label}: ${minHours} h em missão policial).`,
            );
        } else {
            notes.push(
                `Aquisição inicial validada: ato "${grantAct}", ${currentHours} h >= ${minHours} h exigidas para ${roleDef.label}.`,
            );
        }
    } else if (input.phase === 'manutencao') {
        if (previousHours < minHours) {
            throw new Error(
                `${config.label}: manutenção não comprovada — ciclo antecedente (${previousHours} h) abaixo do mínimo de ${minHours} h para ${roleDef.label}. Use a fase "cessacao" para o encerramento no ciclo seguinte.`,
            );
        }
        notes.push(
            `Manutenção validada pelo ciclo antecedente (${previousHours} h >= ${minHours} h), mesmo com ${currentHours} h no início do novo ciclo.`,
        );
    } else {
        // Cessação: se o ciclo anterior fechou abaixo do mínimo, cessa no início do ciclo seguinte,
        // sem retirar valores de meses anteriores nem reativar insalubridade sem concessão válida.
        if (previousHours >= minHours) {
            notes.push(
                `Ciclo anterior atingiu ${previousHours} h (>= ${minHours} h). Confirme se a cessação decorre de outro fundamento.`,
            );
        }
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.nextCycleStart ?? '')) {
            throw new Error(`${config.label}: na cessação, informe o início do ciclo seguinte (AAAA-MM).`);
        }
        if (competence >= input.nextCycleStart!) {
            status = 'ceased';
            notes.push(
                `Cessada a partir de ${input.nextCycleStart}: ciclo anterior (${previousHours} h) abaixo do mínimo de ${minHours} h. Meses anteriores preservados; insalubridade não é reativada automaticamente sem concessão válida.`,
            );
        } else {
            status = 'active';
            notes.push(
                `Últimas competências cobertas antes da cessação em ${input.nextCycleStart}: ciclo anterior abaixo do mínimo (${previousHours} h < ${minHours} h).`,
            );
        }
    }

    if (status === 'active' && healthLeaveDays > rule.max_health_leave_days) {
        status = 'suspended_health_leave';
        notes.push(
            `Licença-saúde acumulada (${healthLeaveDays} dias) supera o limite de ${rule.max_health_leave_days} dias previsto na LC nº 745/1993.`,
        );
    }

    // Impedir cumulação com insalubridade quando a compensação orgânica está ativa/devida.
    if (status === 'active' && hazardCents > 0) {
        throw new Error(
            `${config.label}: inacumulável com o adicional de insalubridade (LC nº 745/1993, art. 9º). Retire o grau de insalubridade antes de prosseguir — nenhum dado foi apagado automaticamente.`,
        );
    }

    const amountCents = status === 'active'
        ? roundHalfUpToCents(mulDecimal(divDecimal(padraoPlusRetpCents, 100), roleDef.rate))
        : 0;

    notes.push(
        'Sem reflexos em ATS e sexta-parte; integra SPPREV, CBPM (se contribuinte), IRRF, base mensal do teto e base variável do 13º (Entrega 4). Não gera novas frações de incorporação (1/10 por ano) automaticamente.',
    );

    return {
        amountCents,
        memory: {
            role: input.role,
            roleLabel: roleDef.label,
            phase: input.phase,
            grantAct,
            annualCycle,
            ...(input.nextCycleStart ? { nextCycleStart: input.nextCycleStart } : {}),
            minAnnualHours: minHours,
            recordedHours,
            rate: roleDef.rate,
            base: centsToCurrency(padraoPlusRetpCents),
            amount: centsToCurrency(amountCents),
            status,
            eligibleForThirteenthVariable: status === 'active',
            incorporationGenerated: false,
            notes,
            source: rule.source,
            decreeSource: rule.decree_source,
        },
    };
}
