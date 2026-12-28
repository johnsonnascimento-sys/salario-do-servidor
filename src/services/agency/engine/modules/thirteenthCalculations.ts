/**
 * Calculos de 13o Salario / Gratificacao Natalina - JMU
 *
 * Responsavel por calcular:
 * - Gratificacao Natalina (13o salario)
 * - PSS sobre 13o
 * - IR sobre 13o
 * - 1a parcela do 13o (vencimento e FC/CJ)
 * - 2a parcela do 13o (vencimento e FC/CJ)
 * - Abono sobre 13o
 */

import { resolvePeriodicSpecificCredits } from '../specificCreditComposition';
import { resolveCreditIncidence, resolveThirteenthIncidence } from './creditIncidence';
import type { IncidenceCreditId } from '../../../../types/creditIncidence';
import { calculateThirteenthLedger } from './thirteenthLedger';
import type { ThirteenthCalculationMemory } from '../../../../types/thirteenth';
import { automaticSecondThirteenthAmount, resolveSecondThirteenthMode } from './thirteenthModes';
import { CourtConfig } from '../../../../types';
import { calculatePss } from '../../../../core/calculations/taxUtils';
import { buildIncomeTaxCalculationMemory, calculateCareerIncomeTax } from '../payrollIncomeTax';
import type { IncomeTaxCalculationMemory } from '../../../../types/incomeTax';
import { IAgencyCalculationParams } from '../types';
import { getDataForPeriod, calculateTrainingAq, normalizeAQPercent, resolveGratificationValue, resolveSecondaryGratificationForParams } from './baseCalculations';
import { isVrAqPeriod } from '../../../config/orgCapabilities';
import { buildComplementaryBase, calculateComplementaryPension } from './pensionCalculations';
import type { PensionCalculationMemory, PensionRetroMemory } from '../../../../types/pension';
import type { RgpsCalculationMemory } from '../../../../types/commissionProfile';
import { calculateCommissionIncomeTax, calculateCommissionInss, resolveCommissionPay, resolveCommissionWithholding, type CommissionIncomeTaxMemory } from './commissionCalculations';
import { requireCommissionOriginIncluded } from './commissionContext';

export interface ThirteenthResult {
    thirteenthMemory?: ThirteenthCalculationMemory;
    gratNatalinaTotal: number;
    pss13: number;
    inss13?: number;
    rgpsMemory?: RgpsCalculationMemory;
    incomeTaxMemory?: CommissionIncomeTaxMemory;
    irMemory?: IncomeTaxCalculationMemory;
    funpresp13: number;
    pensionMemory?: PensionCalculationMemory;
    ir13: number;
    primeiraParcelaDesconto: number;
    adiant13Venc: number;
    adiant13FC: number;
    segunda13Venc: number;
    segunda13FC: number;
    abono13: number;
}

const requireAgencyConfig = (params: IAgencyCalculationParams): CourtConfig => {
    if (!params.agencyConfig) {
        throw new Error('agencyConfig is required for JMU calculations.');
    }
    return params.agencyConfig;
};

const roundCurrency = (value: number) => Math.round(value * 100) / 100;

/**
 * Calcula 13o Salario / Gratificacao Natalina
 */
export async function calculateThirteenth(params: IAgencyCalculationParams, retroativos: PensionRetroMemory[] = []): Promise<ThirteenthResult> {
    if (params.thirteenthPayroll !== undefined) return calculateThirteenthLedger(params, retroativos);
    const config = requireAgencyConfig(params);
    const { salario, funcoes, valorVR } = await getDataForPeriod(params.periodo, config);
    const commission = resolveCommissionPay(params, { funcoes });
    const baseVencimento = commission.allowCareer ? (salario[params.cargo]?.[params.padrao] || 0) : 0;
    const secondary = resolveSecondaryGratificationForParams(params, baseVencimento, config);
    const gaj = secondary.amount;
    const funcaoValorBruta = commission.funcaoValor;
    const funcaoValor = params.decimoIncideFuncao !== false ? funcaoValorBruta : 0;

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
        funcaoValorBruta,
        aqTituloVal,
        aqTreinoVal,
    );

    const incideVenc = params.decimoIncideVencimento !== false;
    const incideGAJ = params.decimoIncideGAJ !== false;
    const incideAQTitulo = params.decimoIncideAQTitulo !== false;
    const incideAQTreino = params.decimoIncideAQTreino !== false;
    const incideGrat = params.decimoIncideGrat !== false;
    const incideVPNI = params.decimoIncideVPNI !== false;
    const incideATS = params.decimoIncideATS !== false;
    const incideAbono = params.decimoIncideAbono !== false;

    const incidence = (credit: IncidenceCreditId) => resolveCreditIncidence(config, 'thirteenth', credit, params.competencia);
    let baseSemFC = 0;
    let baseSemIR = 0;
    let baseSemPSS = 0;
    const track = (credit: IncidenceCreditId, amount: number) => {
        if (!amount) return;
        const { ir, pss } = incidence(credit);
        if (!ir) baseSemIR += amount;
        // AQ treinamento e gratificação específica têm dedução própria, abaixo.
        if (!pss && credit !== 'aqTreino' && credit !== 'gratificacao') baseSemPSS += amount;
    };
    const include = (credit: IncidenceCreditId, amount: number) => {
        baseSemFC += amount;
        track(credit, amount);
    };
    const legacyThirteenthSelected = params.tipoCalculo !== 'comum' || [params.adiant13Venc, params.adiant13FC, params.segunda13Venc, params.segunda13FC].some(value => value > 0) ||
        [params.segunda13ModoVenc, params.segunda13ModoFC].some(mode => mode !== undefined && mode !== 'excluir');
    if (incideVenc && legacyThirteenthSelected && requireCommissionOriginIncluded(params, 'thirteenth')) include('origem', commission.originRemuneration);
    if (incideVenc) include('vencimento', baseVencimento);
    if (incideGAJ) include('gaj', gaj);
    if (incideAQTitulo) include('aqTitulo', aqTituloVal);
    if (incideAQTreino) include('aqTreino', aqTreinoVal);
    if (incideGrat) include('gratificacao', gratVal);
    if (incideVPNI) {
        baseSemFC += (params.vpni_lei || 0) + (params.vpni_decisao || 0);
        track('vpniLei', params.vpni_lei || 0);
        track('vpniDecisao', params.vpni_decisao || 0);
    }
    if (incideATS) include('ats', params.ats || 0);

    if (incideAbono && params.recebeAbono) {
        include('abono', params.abonoPermanencia || params.pssMensal || 0);
    }

    if (params.decimoRubricasInclusas && Array.isArray(params.rubricasExtras)) {
        params.rubricasExtras
            .filter(r => r.tipo === 'C' && params.decimoRubricasInclusas?.[r.id] === true)
            .forEach(r => {
                baseSemFC += (r.valor || 0);
            });
    }

    if (params.decimoOutrasParcelas && params.decimoOutrasParcelas > 0) {
        baseSemFC += params.decimoOutrasParcelas;
    }

    const specificCredits = legacyThirteenthSelected
        ? await resolvePeriodicSpecificCredits(params, params.decimoRubricasInclusas) : [];
    const regularSemPSS = baseSemPSS;
    specificCredits.forEach(part => include(part.key, part.valor));
    const specificSemPSS = baseSemPSS - regularSemPSS;

    const metadeVencimento13 = baseSemFC / 2;
    const metadeFC13 = funcaoValor / 2;

    let adiant13Venc = params.adiant13Venc || 0;
    let adiant13FC = params.adiant13FC || 0;
    let segunda13Venc = params.segunda13Venc || 0;
    let segunda13FC = params.segunda13FC || 0;

    if (!params.manualAdiant13) {
        const forcePrimeiraByTipo =
            params.tipoCalculo === 'jan' || params.tipoCalculo === 'jun' || params.tipoCalculo === 'nov';
        const forceSegundaByTipo = params.tipoCalculo === 'nov';

        adiant13Venc = forcePrimeiraByTipo || adiant13Venc > 0 || segunda13Venc > 0 ? metadeVencimento13 : 0;
        adiant13FC = forcePrimeiraByTipo || adiant13FC > 0 || segunda13FC > 0 ? metadeFC13 : 0;
        segunda13Venc = forceSegundaByTipo || segunda13Venc > 0 ? metadeVencimento13 : 0;
        segunda13FC = forceSegundaByTipo || segunda13FC > 0 ? metadeFC13 : 0;
    } else {
        // No modo manual, se o servidor for receber a 2ª parcela (mês de novembro ou seleção ativa),
        // mas não tiver digitado um valor customizado explícito (> 1) para a 2ª parcela,
        // a calculadora apura automaticamente o saldo complementar (remuneração integral - adiantamento)
        // para garantir que a base integral e as deduções oficiais fechem em 100% sem exigir conta mental.
        const querSegundaVenc = params.tipoCalculo === 'nov' || segunda13Venc > 0;
        if (querSegundaVenc && segunda13Venc <= 1) {
            segunda13Venc = roundCurrency(Math.max(0, baseSemFC - adiant13Venc));
        }

        const querSegundaFC = funcaoValor > 0 && (params.tipoCalculo === 'nov' || segunda13FC > 0);
        if (querSegundaFC && segunda13FC <= 1) {
            segunda13FC = roundCurrency(Math.max(0, funcaoValor - adiant13FC));
        }
    }

    // Explicit modes are authoritative; absent fields leave the legacy path untouched.
    const modeVenc = resolveSecondThirteenthMode(params.segunda13ModoVenc, params.segunda13Venc, params.manualAdiant13, params.tipoCalculo === 'nov');
    const modeFC = resolveSecondThirteenthMode(params.segunda13ModoFC, params.segunda13FC, params.manualAdiant13, params.tipoCalculo === 'nov');
    const explicitAmounts = (mode: typeof modeVenc, rawAmount: number, base: number, advance: number, rawAdvance: number): [number, number] => {
        if (!params.manualAdiant13) advance = ['jan', 'jun', 'nov'].includes(params.tipoCalculo) || rawAdvance > 0 || mode !== 'excluir' ? base / 2 : 0;
        if (mode === 'excluir') return [advance, 0];
        if (mode === 'automatico') return [advance, automaticSecondThirteenthAmount(base, advance, params.manualAdiant13)];
        if (!Number.isFinite(rawAmount) || rawAmount < 0) throw new Error('Informe um valor bruto válido e não negativo para a 2ª parcela do 13º.');
        return [advance, roundCurrency(rawAmount)];
    };
    if (params.segunda13ModoVenc !== undefined) {
        [adiant13Venc, segunda13Venc] = explicitAmounts(modeVenc, params.segunda13Venc, baseSemFC, adiant13Venc, params.adiant13Venc);
    }
    if (params.segunda13ModoFC !== undefined) {
        if (funcaoValor > 0) [adiant13FC, segunda13FC] = explicitAmounts(modeFC, params.segunda13FC, funcaoValor, adiant13FC, params.adiant13FC);
        else { adiant13FC = 0; segunda13FC = 0; }
    }
    // An included manual zero still settles withholding on its own advance.
    const incluiSegundaVenc = params.segunda13ModoVenc !== undefined ? modeVenc !== 'excluir' : segunda13Venc > 0;
    const incluiSegundaFC = params.segunda13ModoFC !== undefined ? funcaoValor > 0 && modeFC !== 'excluir' : segunda13FC > 0;

    const primeiraParcelaRecebida = adiant13Venc + adiant13FC;
    const segundaParcelaRecebida = segunda13Venc + segunda13FC;
    const houveSegundaParcela = incluiSegundaVenc || incluiSegundaFC;

    let gratNatalinaTotal = primeiraParcelaRecebida + segundaParcelaRecebida;
    let pss13 = 0;
    let inss13 = 0;
    let rgpsMemory: RgpsCalculationMemory | undefined;
    let incomeTaxMemory: CommissionIncomeTaxMemory | undefined;
    let irMemory: IncomeTaxCalculationMemory | undefined;
    let funpresp13 = 0;
    let pensionMemory: PensionCalculationMemory | undefined;
    let ir13 = 0;
    let abono13 = 0;
    let primeiraParcelaDesconto = 0;

    const pssTable = config.historico_pss?.[params.tabelaPSS];
    const teto = pssTable?.teto_rgps || 0;
    const usaTeto = params.regimePrev === 'migrado' || params.regimePrev === 'rpc';

    // Regra: 1a parcela nao tem IR/PSS.
    // Quando ha 2a parcela, IR/PSS incidem sobre o total (1a + 2a),
    // com abatimento da 1a parcela no contracheque da 2a.
    // Cada componente (vencimento e FC/CJ) tem seu abatimento e recomposição
    // vinculados exclusivamente à existência de sua própria 2ª parcela (Regra 4.3.1 e 4.3.2).
    if (houveSegundaParcela) {
        const primeiraVencParaTributo = incluiSegundaVenc
            ? (adiant13Venc > 0 ? adiant13Venc : (!params.manualAdiant13 ? metadeVencimento13 : 0))
            : 0;
        const primeiraFCParaTributo = incluiSegundaFC
            ? (adiant13FC > 0 ? adiant13FC : (!params.manualAdiant13 ? metadeFC13 : 0))
            : 0;

        primeiraParcelaDesconto = primeiraVencParaTributo + primeiraFCParaTributo;

        const baseVencTributavel13 = primeiraVencParaTributo + segunda13Venc;
        const baseFCTributavel13 = primeiraFCParaTributo + segunda13FC;
        const fatorVenc =
            baseSemFC > 0
                ? Math.min(1, Math.max(0, baseVencTributavel13 / baseSemFC))
                : 0;
        const base13Tributavel = baseVencTributavel13 + baseFCTributavel13;
        const baseIR13 = base13Tributavel - baseSemIR * fatorVenc - (incidence('funcao').ir ? 0 : baseFCTributavel13);

        if (params.commissionProfile) {
            if (params.commissionProfile.kind === 'exclusive_cj') {
                rgpsMemory = calculateCommissionInss(params, base13Tributavel - specificSemPSS * fatorVenc, '13');
                inss13 = rgpsMemory.amount;
            } else {
                const withholding = resolveCommissionWithholding(params, '13');
                if (commission.regime === 'rgps') inss13 = withholding;
                else pss13 = withholding;
            }
            const deducaoDep = config.values?.deducao_dep || 0;
            const alimony13 = params.pensaoDedutivelIr?.decimo ?? 0;
            const legalDeductions = pss13 + inss13 + params.dependents * deducaoDep + alimony13;
            incomeTaxMemory = calculateCommissionIncomeTax(params, baseIR13, legalDeductions, '13');
            ir13 = incomeTaxMemory.amount;
            irMemory = buildIncomeTaxCalculationMemory(
                '13',
                baseIR13,
                {
                    pss: pss13,
                    inss: inss13,
                    dependentes: params.dependents * deducaoDep,
                    ...(alimony13 > 0 ? { pensaoAlimenticia: alimony13 } : {}),
                    descontoSimplificado: incomeTaxMemory.simplified,
                    total: incomeTaxMemory.deduction,
                },
                incomeTaxMemory,
            );
        } else {

        // Padrao do cadastro: AQ treinamento e FC/CJ nao integram base de PSS do 13o.
        let baseParaPSS13 = base13Tributavel - baseSemPSS * fatorVenc;
        if (!incidence('aqTreino').pss) baseParaPSS13 -= aqTreinoVal * fatorVenc;
        if (!incidence('funcao').pss) baseParaPSS13 -= baseFCTributavel13;
        if (!secondary.model.secondaryIncidesOnPss && gaj > 0 && incideGAJ && incidence('gaj').pss) {
            baseParaPSS13 -= gaj * fatorVenc;
        }
        if (!resolveThirteenthIncidence(params, 'gratificacao').pss) baseParaPSS13 -= gratVal * fatorVenc;
        baseParaPSS13 = Math.max(0, baseParaPSS13);

        if (params.recebeAbono && pssTable) {
            if (usaTeto) {
                abono13 = calculatePss(Math.min(baseParaPSS13, teto), pssTable);
            } else {
                abono13 = calculatePss(baseParaPSS13, pssTable);
            }
        }

        gratNatalinaTotal += abono13;

        if (pssTable) {
            if (usaTeto) {
                pss13 = calculatePss(Math.min(baseParaPSS13, teto), pssTable);
            } else {
                pss13 = calculatePss(baseParaPSS13, pssTable);
            }
        }

        const complementaryBase = buildComplementaryBase(params, {
            vencimento: baseVencimento * fatorVenc, gaj: gaj * fatorVenc,
            aqTitulo: aqTituloVal * fatorVenc, aqTreino: aqTreinoVal * fatorVenc,
            gratificacao: gratVal * fatorVenc,
            vantagens: ((params.vpni_lei || 0) + (params.vpni_decisao || 0) + (params.ats || 0)) * fatorVenc,
            fc: baseFCTributavel13, rubricas: 0,
        });
        pensionMemory = calculateComplementaryPension(params, baseParaPSS13, complementaryBase.base, '13', complementaryBase.componentes);
        funpresp13 = pensionMemory.descontoFolha;

        const deducaoDep = config.values?.deducao_dep || 0;
        const retro13 = retroativos.filter(entry => entry.destinoIR === '13').reduce((sum, entry) => sum + entry.rpps + entry.complementar, 0);
        const alimony13 = params.pensaoDedutivelIr?.decimo ?? 0;
        const legalDeductions13 = pss13 + funpresp13 + (params.dependents * deducaoDep) + retro13 + alimony13;
        const careerIr13 = calculateCareerIncomeTax(params, baseIR13 + abono13, legalDeductions13);
        ir13 = careerIr13.amount;
        irMemory = buildIncomeTaxCalculationMemory(
            '13',
            baseIR13 + abono13,
            {
                pss: pss13,
                funpresp: funpresp13,
                dependentes: params.dependents * deducaoDep,
                ...(alimony13 > 0 ? { pensaoAlimenticia: alimony13 } : {}),
                retroativos: retro13,
                total: legalDeductions13,
            },
            careerIr13,
        );
        }
    }

    adiant13Venc = roundCurrency(adiant13Venc);
    adiant13FC = roundCurrency(adiant13FC);
    segunda13Venc = roundCurrency(segunda13Venc);
    segunda13FC = roundCurrency(segunda13FC);

    return {
        gratNatalinaTotal: roundCurrency(gratNatalinaTotal),
        pss13: roundCurrency(pss13),
        inss13: roundCurrency(inss13),
        rgpsMemory,
        incomeTaxMemory,
        irMemory,
        funpresp13: roundCurrency(funpresp13),
        pensionMemory,
        ir13: roundCurrency(ir13),
        primeiraParcelaDesconto: roundCurrency(primeiraParcelaDesconto),
        adiant13Venc,
        adiant13FC,
        segunda13Venc,
        segunda13FC,
        abono13: roundCurrency(abono13),
    };
}
