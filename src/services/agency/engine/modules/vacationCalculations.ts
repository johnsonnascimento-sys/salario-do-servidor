/**
 * Calculos de Ferias - JMU
 * 
 * Responsavel por calcular:
 * - Ferias (1/3 Constitucional)
 * - IR sobre Ferias
 */

import { resolvePeriodicSpecificCredits } from '../specificCreditComposition';
import { CourtConfig } from '../../../../types';
import { buildIncomeTaxCalculationMemory, calculateCareerIncomeTax } from '../payrollIncomeTax';
import type { IncomeTaxCalculationMemory } from '../../../../types/incomeTax';
import { IAgencyCalculationParams } from '../types';
import { getDataForPeriod, calculateTrainingAq, normalizeAQPercent, resolveGratificationValue, resolveSecondaryGratificationForParams } from './baseCalculations';
import { isVrAqPeriod } from '../../../config/orgCapabilities';
import { calculateCommissionIncomeTax, resolveCommissionPay, type CommissionIncomeTaxMemory } from './commissionCalculations';
import { requireCommissionOriginIncluded } from './commissionContext';
import { resolveCreditIncidence } from './creditIncidence';
import type { IncidenceCreditId } from '../../../../types/creditIncidence';

export interface VacationResult {
    value: number;
    irFerias: number;
    descontoAntecipacao: number;
    originWithholding?: number;
    taxableRemunerationInMonthly?: number;
    incomeTaxMemory?: CommissionIncomeTaxMemory;
    irMemory?: IncomeTaxCalculationMemory;
}

const requireAgencyConfig = (params: IAgencyCalculationParams): CourtConfig => {
    if (!params.agencyConfig) {
        throw new Error('agencyConfig is required for JMU calculations.');
    }
    return params.agencyConfig;
};

/**
 * Calcula Ferias (1/3 Constitucional)
 */
export async function calculateVacation(params: IAgencyCalculationParams, prepareOnly = false): Promise<VacationResult> {
    const config = requireAgencyConfig(params);
    let ferias1_3 = params.ferias1_3 || 0;
    let baseSemIR = 0;

    if (!params.manualFerias) {
        if (params.tipoCalculo === 'jan' || ferias1_3 > 0) {
            const { salario, funcoes, valorVR } = await getDataForPeriod(params.periodo, config);
            const commission = resolveCommissionPay(params, { funcoes });
            const baseVencimento = commission.allowCareer ? (salario[params.cargo]?.[params.padrao] || 0) : 0;
            const gaj = resolveSecondaryGratificationForParams(params, baseVencimento, config).amount;
            const funcaoValor = commission.funcaoValor;

            let aqTituloVal = 0;
            let aqTreinoVal = 0;
            if (isVrAqPeriod(params.periodo, config)) {
                aqTituloVal = valorVR * params.aqTituloVR;
                aqTreinoVal = valorVR * params.aqTreinoVR;
            } else {
                aqTituloVal = baseVencimento * normalizeAQPercent(params.aqTituloPerc);
                aqTreinoVal = calculateTrainingAq(baseVencimento, params.aqTreinoPerc, config);
            }

            const gratVal = resolveGratificationValue(
                params,
                baseVencimento,
                gaj,
                funcaoValor,
                aqTituloVal,
                aqTreinoVal,
            );

            const incideVenc = params.feriasIncideVencimento !== false;
            const incideGAJ = params.feriasIncideGAJ !== false;
            const incideFuncao = params.feriasIncideFuncao !== false;
            const incideAQTitulo = params.feriasIncideAQTitulo !== false;
            const incideAQTreino = params.feriasIncideAQTreino !== false;
            const incideGrat = params.feriasIncideGrat !== false;
            const incideVPNI = params.feriasIncideVPNI !== false;
            const incideATS = params.feriasIncideATS !== false;
            const incideAbono = params.feriasIncideAbono !== false;

            let baseFerias = 0;
            const track = (credit: IncidenceCreditId, amount: number) => {
                if (!amount) return;
                const taxed = params.feriasIncidencias?.[credit]?.ir ?? resolveCreditIncidence(config, 'vacation', credit, params.competencia).ir;
                if (!taxed) baseSemIR += amount;
            };
            const include = (credit: IncidenceCreditId, amount: number) => {
                baseFerias += amount;
                track(credit, amount);
            };
            if (incideVenc) include('vencimento', baseVencimento);
            if (incideVenc && !commission.allowCareer && requireCommissionOriginIncluded(params, 'vacation')) {
                include('origem', commission.originRemuneration);
            }
            if (incideGAJ) include('gaj', gaj);
            if (incideFuncao) include('funcao', funcaoValor);
            if (incideAQTitulo) include('aqTitulo', aqTituloVal);
            if (incideAQTreino) include('aqTreino', aqTreinoVal);
            if (incideGrat) include('gratificacao', gratVal);
            if (incideVPNI) {
                baseFerias += (params.vpni_lei || 0) + (params.vpni_decisao || 0);
                track('vpniLei', params.vpni_lei || 0);
                track('vpniDecisao', params.vpni_decisao || 0);
            }
            if (incideATS) include('ats', params.ats || 0);

            if (incideAbono && params.recebeAbono) {
                include('abono', params.abonoPermanencia || params.pssMensal || 0);
            }

            if (params.feriasRubricasInclusas && Array.isArray(params.rubricasExtras)) {
                params.rubricasExtras
                    .filter(r => r.tipo === 'C' && params.feriasRubricasInclusas?.[r.id] === true)
                    .forEach(r => {
                        baseFerias += (r.valor || 0);
                    });
            }

            if (params.feriasOutrasParcelas && params.feriasOutrasParcelas > 0) {
                baseFerias += params.feriasOutrasParcelas;
            }

            const specificCredits = await resolvePeriodicSpecificCredits(params, params.feriasRubricasInclusas);
            specificCredits.forEach(part => include(part.key, part.valor));
            ferias1_3 = baseFerias / 3;
        }
    }
    ferias1_3 = Math.round(ferias1_3 * 100) / 100;
    const feriasTributaveis = Math.round((ferias1_3 - baseSemIR / 3) * 100) / 100;
    const descontoAntecipacao = params.feriasAntecipadas
        ? Math.round(((params.feriasDescManual ? params.feriasDesc : ferias1_3) || 0) * 100) / 100
        : 0;

    // IR sobre Ferias
    let irFerias = 0;
    let originWithholding = 0;
    let taxableRemunerationInMonthly = 0;
    let incomeTaxMemory: CommissionIncomeTaxMemory | undefined;
    let irMemory: IncomeTaxCalculationMemory | undefined;
    if (ferias1_3 > 0 && !params.feriasAntecipadas) {
        if (params.commissionProfile) {
            const informed = params.commissionProfile.vacationTaxableRemuneration;
            if (typeof informed !== 'number' || !Number.isFinite(informed) || informed < 0) {
                throw new Error('Férias pendentes: informe a remuneração tributável das férias já incluída na folha do mês.');
            }
            taxableRemunerationInMonthly = informed;
        }
        if (params.commissionProfile?.kind === 'external') {
            const informed = params.commissionProfile.withholdingVacation;
            if (typeof informed !== 'number' || !Number.isFinite(informed) || informed < 0 || informed > ferias1_3 + taxableRemunerationInMonthly) {
                throw new Error('Férias pendentes: informe a retenção previdenciária documentada nas férias, inclusive zero quando não houver retenção.');
            }
            originWithholding = informed;
        }
        if (!prepareOnly) {
            const dependents = params.dependents * (config.values?.deducao_dep || 0);
            const pensaoAlimenticia = params.pensaoDedutivelIr?.ferias ?? 0;
            const alimony = pensaoAlimenticia > 0 ? { pensaoAlimenticia } : {};
            if (params.commissionProfile) {
                const vacationInss = params.commissionVacationInss ?? 0;
                const legalDeductions = dependents + originWithholding + vacationInss + pensaoAlimenticia;
                incomeTaxMemory = calculateCommissionIncomeTax(params, feriasTributaveis + taxableRemunerationInMonthly,
                    legalDeductions, 'ferias');
                irFerias = incomeTaxMemory.amount;
                irMemory = buildIncomeTaxCalculationMemory(
                    'ferias',
                    feriasTributaveis + taxableRemunerationInMonthly,
                    {
                        inss: vacationInss,
                        pss: originWithholding,
                        dependentes: dependents,
                        ...alimony,
                        descontoSimplificado: incomeTaxMemory.simplified,
                        total: incomeTaxMemory.deduction,
                    },
                    incomeTaxMemory,
                );
            } else {
                const careerIrFerias = calculateCareerIncomeTax(params, feriasTributaveis, dependents + pensaoAlimenticia);
                irFerias = careerIrFerias.amount;
                irMemory = buildIncomeTaxCalculationMemory(
                    'ferias',
                    feriasTributaveis,
                    {
                        dependentes: dependents,
                        ...alimony,
                        total: dependents + pensaoAlimenticia,
                    },
                    careerIrFerias,
                );
            }
        }
    }

    return { value: ferias1_3, irFerias, descontoAntecipacao, originWithholding, taxableRemunerationInMonthly, incomeTaxMemory, irMemory };
}
