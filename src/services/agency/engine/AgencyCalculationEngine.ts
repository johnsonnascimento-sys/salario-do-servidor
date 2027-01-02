/**
 * Agency Calculation Engine - Orquestrador de CÃ¡lculos
 * 
 * Motor de cÃ¡lculo por agÃªncia.
 * A implementaÃ§Ã£o atual utiliza as regras da JustiÃ§a Militar da UniÃ£o (JMU),
 * delegando cÃ¡lculos especÃ­ficos
 * para mÃ³dulos especializados.
 * 
 * Arquitetura Modular:
 * - modules/baseCalculations.ts - Vencimento, GAJ, FC, AQ
 * - modules/benefitsCalculations.ts - AuxÃ­lios
 * - modules/vacationCalculations.ts - FÃ©rias
 * - modules/thirteenthCalculations.ts - 13Âº SalÃ¡rio
 * - modules/overtimeCalculations.ts - Hora Extra
 * - modules/substitutionCalculations.ts - SubstituiÃ§Ã£o
 * - modules/dailiesCalculations.ts - DiÃ¡rias
 * - modules/leaveCalculations.ts - LicenÃ§a CompensatÃ³ria
 * - modules/deductionsCalculations.ts - PSS, IRRF, Funpresp
 */

import { IAgencyCalculator, ICalculationResult, ICalculationParams } from '../types';
import { IAgencyCalculationParams } from './types';

// Importar mÃ³dulos de cÃ¡lculo
import { federalTablesUsed } from './modules/payrollTables';
import { calculateMilitaryPayroll } from './modules/militaryPayroll';
import { calculateStateCivilPayroll } from './modules/stateCivilPayroll';
import { calculateBase, calculateBaseComponents, sumBaseComponents, type BaseComponents } from './modules/baseCalculations';
import { resolveAtsRubrics } from './modules/atsCalculations';
import { calculateBenefits } from './modules/benefitsCalculations';
import { calculateVacation } from './modules/vacationCalculations';
import { calculateThirteenth } from './modules/thirteenthCalculations';
import { calculateOvertime } from './modules/overtimeCalculations';
import { calculateNightShift } from './modules/nightShiftCalculations';
import { calculateSubstitution } from './modules/substitutionCalculations';
import { calculateDailies } from './modules/dailiesCalculations';
import { calculateCompensatoryLeaves } from './modules/leaveCalculations';
import { prepareSpecificCreditAmounts } from './specificCreditComposition';
import { calculateGaacta } from './modules/gaactaCalculations';
import { calculateDeductions } from './modules/deductionsCalculations';
import { calculateAbateTeto, appendExcludedCeilingComponents } from './modules/abateTetoCalculations';
import { calculateTransportIndemnity } from './modules/transportIndemnityCalculations';
import { applyCommissionProfile } from './modules/commissionContext';
import { resolveEffectiveConstitutionalCeiling } from '../../config/constitutionalCeiling';
import { calculateOccupationalPayEntries } from './modules/occupationalPayCalculations';
import { calculateGecc } from './modules/geccCalculations';
import { calculateBirthAllowance } from './modules/birthAllowanceCalculations';
import { calculateHealthPlan } from './modules/healthPlanCalculations';
import { calculateConsignableMargin, occupationalMonthlyTax, splitFunprespDiscount } from './modules/consignableMarginCalculations';
import { assertFederalPayrollParameters } from './modules/requiredParameters';
import { calculateHousingAllowance } from './modules/housingAllowanceCalculations';
import { toCurrencyCents } from '../../../utils/calculations';

const sumPostedCents = (values: Array<number | undefined>) =>
    values.reduce<number>((sum, value) => sum + (value && value > 0 ? toCurrencyCents(value) : 0), 0);
const postedAmount = (value: number) => toCurrencyCents(value) / 100;

const calculateRubricasTotals = (rubricas: Array<{ tipo?: string; valor?: number }> = []) => {
    return rubricas.reduce(
        (acc, rubrica) => {
            const valor = Number(rubrica?.valor);
            if (!Number.isFinite(valor) || valor <= 0) {
                return acc;
            }

            if (rubrica?.tipo === 'D') {
                acc.debitos += valor;
            } else {
                acc.creditos += valor;
            }

            return acc;
        },
        { creditos: 0, debitos: 0 }
    );
};

/**
 * Engine de cÃ¡lculo da agÃªncia
 *
 * Orquestra todos os cÃ¡lculos delegando para mÃ³dulos especializados.
 */
export class AgencyCalculationEngine implements IAgencyCalculator {
    private withResolvedAts(params: IAgencyCalculationParams): IAgencyCalculationParams {
        params = applyCommissionProfile(params);
        const { rubricas, error } = resolveAtsRubrics(params.rubricasExtras ?? [], params);
        if (error) throw new Error(error);
        return { ...params, rubricasExtras: rubricas };
    }

    /**
     * Calcula a base salarial (vencimento + GAJ + FC + AQ + gratificaÃ§Ãµes)
     */
    async calculateBase(params: ICalculationParams): Promise<number> {
        return await calculateBase(this.withResolvedAts(params as IAgencyCalculationParams));
    }

    /**
     * Calcula as deduÃ§Ãµes (PSS, IRRF, Funpresp)
     */
    async calculateDeductions(grossValue: number, params: ICalculationParams): Promise<any> {
        return await calculateDeductions(grossValue, await prepareSpecificCreditAmounts(this.withResolvedAts(params as IAgencyCalculationParams)));
    }

    /**
     * Calcula os benefÃ­cios (auxÃ­lios)
     */
    async calculateBenefits(params: ICalculationParams): Promise<any> {
        return await calculateBenefits(applyCommissionProfile(params as IAgencyCalculationParams));
    }

    /**
     * Calcula o total da remuneraÃ§Ã£o com todos os componentes
     * 
     * Este Ã© o mÃ©todo principal que orquestra todos os cÃ¡lculos:
     * 1. Base salarial (vencimento, GAJ, FC, AQ, gratificaÃ§Ãµes)
     * 2. BenefÃ­cios (auxÃ­lios)
     * 3. Rendimentos variÃ¡veis (fÃ©rias, 13Âº, HE, substituiÃ§Ã£o, diÃ¡rias, licenÃ§a)
     * 4. DeduÃ§Ãµes (PSS, IRRF, Funpresp)
     * 5. Total lÃ­quido
     * 
     * REFATORADO: Agora Ã© async para suportar ConfigService
     */
    async calculateTotal(params: IAgencyCalculationParams): Promise<ICalculationResult> {
        // Folha de militar estadual: ativada por configuração, sem as regras dos servidores civis federais.
        if (params.agencyConfig?.militaryPayroll) return calculateMilitaryPayroll(params);
        if (params.agencyConfig?.stateCivilPayroll) return calculateStateCivilPayroll(params);
        const inputs = this.withResolvedAts(params);
        assertFederalPayrollParameters(inputs);
        let basePromise: Promise<BaseComponents> | undefined;
        const resolveBase = () => basePromise ??= calculateBaseComponents(inputs);
        params = await prepareSpecificCreditAmounts(inputs, resolveBase);
        const occupationalPayMemories = calculateOccupationalPayEntries(params);
        const occupationalPending = occupationalPayMemories.find(memory => memory.status === 'pending');
        if (occupationalPending?.status === 'pending') {
            return { netSalary: 0, totalDeductions: 0, totalBenefits: 0, breakdown: {
                occupationalPayMemory: occupationalPending, occupationalPayMemories,
            } };
        }
        const occupationalPays = occupationalPayMemories.filter((memory): memory is Extract<typeof memory, { status: 'ready' }> => memory.status === 'ready');
        const gecc = calculateGecc(params);
        if (gecc.status === 'pending') {
            return { netSalary: 0, totalDeductions: 0, totalBenefits: 0, breakdown: { geccMemory: gecc, geccValor: 0 } };
        }
        const birthAllowance = calculateBirthAllowance(params);
        if (birthAllowance.status === 'pending') {
            return { netSalary: 0, totalDeductions: 0, totalBenefits: 0, breakdown: { birthAllowanceMemory: birthAllowance, auxilioNatalidade: 0 } };
        }
        const housingAllowance = calculateHousingAllowance(params);
        if (housingAllowance.status === 'pending') {
            return { netSalary: 0, totalDeductions: 0, totalBenefits: 0, breakdown: { housingAllowanceMemory: housingAllowance, auxilioMoradia: 0 } };
        }
        // 1. Calcular Base Salarial (agora async)
        const baseComponents = await resolveBase();
        const base = sumBaseComponents(baseComponents);

        // 2. Calcular BenefÃ­cios
        const benefits = await calculateBenefits(params);

        // 3. Calcular Rendimentos Variáveis (alguns agora async)
        const overtime = await calculateOvertime(params, baseComponents);
        const nightShift = await calculateNightShift(params, baseComponents);
        const substitution = await calculateSubstitution(params);
        const dailies = await calculateDailies(params);
        const transportIndemnity = calculateTransportIndemnity(params);
        const transportMode = params.transporteIndenizacaoSelecao?.modo;
        if ((params.commissionProfile && params.transporteIndenizacaoAtivo && transportIndemnity.status === 'unavailable') ||
            (transportIndemnity.status === 'invalid' && (params.commissionProfile || transportMode === 'datas' || transportMode === 'avulsos'))) {
            throw new Error(`Indenização de Transporte: ${transportIndemnity.reason}`);
        }
        const leaves = await calculateCompensatoryLeaves(params);
        const compensatoryLeave = leaves.total;
        const rubricasTotals = calculateRubricasTotals(params.rubricasExtras || []);
        let abateTeto = await calculateAbateTeto(params, substitution, overtime.heTotal, occupationalPays, nightShift.total, baseComponents);
        if (abateTeto?.status === 'pending' || abateTeto?.blocksDefinitiveResult) {
            return { netSalary: 0, totalDeductions: 0, totalBenefits: 0, breakdown: { abateTeto } };
        }

        // 4. Calcular Deduções (agora async)
        const vacationPreview = params.commissionProfile ? await calculateVacation(params, true) : undefined;
        const deductions = await calculateDeductions(base, {
            ...params,
            rgpsVacationBase: vacationPreview && !params.feriasAntecipadas ? vacationPreview.value : undefined,
            commissionVacationPayInMonthly: vacationPreview?.taxableRemunerationInMonthly,
        }, abateTeto, occupationalPayMemories, baseComponents, { overtime, nightShift, substitution, gecc });
        const abonoPerm = params.recebeAbono ? deductions.pss : 0;
        const gaactaResult = await calculateGaacta({
            ...params,
            abonoPermanencia: abonoPerm,
            calculatedPss: deductions.pss
        });

        const periodicParams = {
            ...params,
            abonoPermanencia: abonoPerm || params.abonoPermanencia || params.pssMensal,
            calculatedPss: deductions.pss,
            specificCreditAmounts: { gaacta: gaactaResult.valor, licencaAcervo: leaves.historical, licencaBage: leaves.bage },
        };
        const vacation = await calculateVacation({ ...periodicParams, commissionVacationInss: deductions.vacationInss });
        const thirteenth = await calculateThirteenth(periodicParams, deductions.pensionRetroMemory);

        abateTeto = appendExcludedCeilingComponents(abateTeto, params, {
            abono: abonoPerm, auxAlimentacao: benefits.auxAlimentacao, auxPreEscolar: benefits.auxPreEscolar,
            auxTransporte: benefits.auxTransporte, diarias: dailies.valor, indenizacaoTransporte: transportIndemnity.amount,
        });
        // GECC has its own local, versioned classification; it never enters the
        // monthly ceiling or the pension base, even with a customized composition.
        if (abateTeto?.status === 'ready' && gecc.amount > 0) {
            abateTeto.components = [...(abateTeto.components ?? []), { code: 'gecc', label: 'Gratificação por Encargo de Curso ou Concurso',
                amount: gecc.amount, kind: 'excluded', provision: gecc.entries.map(entry => entry.ruleSource).filter((source, index, all) => all.indexOf(source) === index).join('; ') }];
        }
        if (abateTeto?.status === 'ready' && birthAllowance.amount > 0) {
            abateTeto.components = [...(abateTeto.components ?? []), { code: 'auxilio_natalidade', label: 'Auxílio-Natalidade',
                amount: birthAllowance.amount, kind: 'excluded', provision: birthAllowance.ruleSource }];
        }
        if (abateTeto?.status === 'ready' && housingAllowance.amount > 0) {
            abateTeto.components = [...(abateTeto.components ?? []), { code: 'auxilio_moradia', label: 'Auxílio-Moradia',
                amount: housingAllowance.amount, kind: 'excluded', provision: housingAllowance.ruleSource }];
        }
        if (abateTeto?.status === 'pending') {
            return { netSalary: 0, totalDeductions: 0, totalBenefits: 0, breakdown: { abateTeto } };
        }

        const healthPlan = calculateHealthPlan(params, {
            vencimento: postedAmount(baseComponents.vencimento),
            gaj: postedAmount(baseComponents.gaj),
            funcao: baseComponents.funcaoValor,
            origem: baseComponents.originRemuneration ?? 0,
            aqTitulo: postedAmount(baseComponents.aqTitulo),
            aqTreino: postedAmount(baseComponents.aqTreino),
            gratEspecifica: baseComponents.gratEspecifica,
            vpni: baseComponents.vpniLei + baseComponents.vpniDecisao,
            ats: baseComponents.ats,
            abono: abonoPerm,
            horaExtra: overtime.heTotal,
            substituicao: substitution.total,
            adicionalNoturno: nightShift.total,
            adicionalOcupacional: occupationalPays.reduce((sum, pay) => sum + pay.amount, 0),
            gecc: deductions.geccMemory?.mensalAmount ?? gecc.amount,
            decimoTerceiro: thirteenth.gratNatalinaTotal,
            ferias: vacation.value,
            irrf: postedAmount(deductions.irrf),
            previdencia: postedAmount(deductions.pss) + postedAmount(deductions.inss),
            funpresp: postedAmount(deductions.funpresp),
            pensao: params.pensaoAlimenticiaValor ?? 0,
            abateTeto: abateTeto?.amount ?? 0,
        });
        if (healthPlan.status === 'pending') {
            return { netSalary: 0, totalDeductions: 0, totalBenefits: 0, breakdown: { healthPlanMemory: healthPlan, planoSaudeValor: 0 } };
        }
        const consignableMargin = calculateConsignableMargin(params, {
            vencimento: postedAmount(baseComponents.vencimento),
            gaj: postedAmount(baseComponents.gaj),
            funcao: baseComponents.funcaoValor,
            origem: baseComponents.originRemuneration ?? 0,
            aqTitulo: postedAmount(baseComponents.aqTitulo),
            aqTreino: postedAmount(baseComponents.aqTreino),
            gratEspecifica: baseComponents.gratEspecifica,
            vpni: baseComponents.vpniLei + baseComponents.vpniDecisao,
            ats: baseComponents.ats,
            abono: abonoPerm,
            horaExtra: overtime.heTotal,
            substituicao: substitution.total,
            adicionalNoturno: nightShift.total,
            adicionalOcupacional: occupationalPays.reduce((sum, pay) => sum + pay.amount, 0),
            gecc: gecc.amount,
            gaacta: gaactaResult.valor,
            licenca: compensatoryLeave,
            decimoTerceiro: thirteenth.gratNatalinaTotal,
            ferias: vacation.value,
            auxAlimentacao: benefits.auxAlimentacao,
            auxPreEscolar: benefits.auxPreEscolar,
            auxTransporte: benefits.auxTransporte,
            auxNatalidade: birthAllowance.amount,
            auxMoradia: housingAllowance.amount,
            indenizacaoTransporte: transportIndemnity.amount,
            diarias: dailies.valor,
            irrf: postedAmount(deductions.irrf),
            irrfPorCredito: {
                abono: abonoPerm > 0 ? deductions.abonoIr : 0,
                horaExtra: deductions.overtimeIrMensal,
                substituicao: deductions.substitutionIrMensal,
                adicionalNoturno: deductions.nightShiftIrMensal,
                adicionalOcupacional: occupationalMonthlyTax(deductions.occupationalPayMemories),
                gecc: deductions.geccMemory?.irMensal,
            },
            previdencia: postedAmount(deductions.pss) + postedAmount(deductions.inss),
            pensao: params.pensaoMargemConsignavel?.pensao ?? params.pensaoAlimenticiaValor ?? 0,
            pensaoVoluntaria: params.pensaoMargemConsignavel?.pensaoVoluntaria ?? 0,
            abateTeto: abateTeto?.amount ?? 0,
            planoSaude: healthPlan.payrollDiscount,
            ...splitFunprespDiscount(deductions.funpresp, deductions.pensionMemory?.normal),
            cotaTransporte: benefits.auxTransporteDebito,
        });
        const consignableLoansTotal = consignableMargin.status !== 'inactive' ? consignableMargin.loansTotal : 0;
        // 5. Calcular Totais
        const totalGross = base + abonoPerm + benefits.auxAlimentacao + benefits.auxPreEscolar +
            benefits.auxTransporte + vacation.value + thirteenth.gratNatalinaTotal + overtime.heTotal + nightShift.total +
            substitution.total + dailies.valor + compensatoryLeave + gaactaResult.valor + rubricasTotals.creditos + transportIndemnity.amount + gecc.amount + birthAllowance.amount + housingAllowance.amount + occupationalPays.reduce((sum, pay) => sum + pay.amount, 0);

        const occupationalCurrentPays = occupationalPays.filter(pay => pay.months.some(month => month.competence === pay.competence));
        if (occupationalCurrentPays.length && abateTeto?.status !== 'ready' && params.agencyConfig?.pjuOccupationalCeiling) {
            const [year, month] = occupationalCurrentPays[0].competence.split('-').map(Number);
            const ceiling = resolveEffectiveConstitutionalCeiling(
                params.agencyConfig.constitutionalCeilingReference,
                params.agencyConfig.constitutionalCeilingSubcap,
                year,
                month,
            );
            const retro = occupationalPays.flatMap(pay => pay.months.filter(item => item.competence !== pay.competence))
                .reduce((sum, item) => sum + item.amount, 0);
            // Fora do piloto, só há certeza de que não existe excesso se até o total
            // dos créditos correntes ficar dentro do teto.
            if (!ceiling || Math.round((totalGross - retro) * 100) > Math.round(ceiling.amount * 100)) {
                const reason = 'Confira o teto remuneratório. O enquadramento desta folha exige apuração fora do piloto de abate-teto.';
                const pendingMemories = occupationalCurrentPays.map(pay => ({ status: 'pending' as const, entryId: pay.entryId, reason }));
                return { netSalary: 0, totalDeductions: 0, totalBenefits: 0, breakdown: {
                    occupationalPayMemory: pendingMemories[0], occupationalPayMemories: pendingMemories,
                } };
            }
        }

        // Tax bases retain their existing precision. Each posted payroll line
        // contributes its rounded cents, including separately paid installments.
        const ledger = thirteenth.thirteenthMemory;
        const advances = ledger?.advances.map(entry => entry.amount) ?? [];
        const installments = ledger
            ? [...advances, ...ledger.secondEntries.map(entry => entry.amount)]
            : [thirteenth.adiant13Venc, thirteenth.adiant13FC, thirteenth.segunda13Venc, thirteenth.segunda13FC];
        const credits = sumPostedCents([
            baseComponents.vencimento, baseComponents.gaj, baseComponents.funcaoValor, baseComponents.originRemuneration,
            baseComponents.aqTitulo, baseComponents.aqTreino, baseComponents.gratEspecifica,
            baseComponents.vpniLei, baseComponents.vpniDecisao, baseComponents.ats,
            abonoPerm, benefits.auxAlimentacao, benefits.auxPreEscolar, benefits.auxTransporte,
            vacation.value, ...installments, thirteenth.abono13, dailies.valor,
            ...deductions.overtimeCalculatedEntries.map(entry => entry.heTotal),
            ...deductions.nightShiftCalculatedEntries.map(entry => entry.valorBruto),
            ...deductions.substitutionCalculatedEntries.map(entry => entry.total),
            leaves.historical, leaves.bage, gaactaResult.valor, transportIndemnity.amount,
            deductions.geccMemory?.mensalAmount ?? gecc.amount, deductions.geccMemory?.eaAmount, birthAllowance.amount, housingAllowance.amount,
            ...occupationalPays.map(pay => pay.amount),
            ...(params.rubricasExtras ?? []).filter(row => row.tipo === 'C').map(row => row.valor),
        ]);
        const debits = sumPostedCents([
            deductions.pss, deductions.inss, deductions.pssEA, deductions.funpresp, deductions.funprespEA,
            deductions.irrf, deductions.irEA, abateTeto?.amount, benefits.auxTransporteDebito,
            healthPlan.payrollDiscount,
            consignableLoansTotal,
            params.discounts, params.otherDeductions, vacation.irFerias, vacation.descontoAntecipacao, vacation.originWithholding,
            thirteenth.pss13, thirteenth.inss13, thirteenth.funpresp13, thirteenth.ir13,
            ...(ledger ? (ledger.secondSelected ? advances : []) : [thirteenth.primeiraParcelaDesconto]),
            ...(params.rubricasExtras ?? []).filter(row => row.tipo === 'D').map(row => row.valor),
        ]);

        // 6. Retornar Resultado Completo
        return {
            netSalary: (credits - debits) / 100,
            totalGross: credits / 100,
            totalDeductions: debits / 100,
            totalBenefits: benefits.auxAlimentacao + benefits.auxPreEscolar +
                benefits.auxTransporte + dailies.valor + compensatoryLeave + gaactaResult.valor + transportIndemnity.amount + birthAllowance.amount + housingAllowance.amount,
            pensionMemory: params.commissionProfile ? undefined : { mensal: deductions.pensionMemory, thirteenth: thirteenth.pensionMemory,
                retroativos: deductions.pensionRetroMemory },
            incomeTaxMemory: {
                mensal: deductions.irMemory,
                thirteenth: thirteenth.irMemory,
                vacation: vacation.irMemory,
            },
            breakdown: {
                tablesUsed: federalTablesUsed(params),
                occupationalPayMemory: deductions.occupationalPayMemory,
                occupationalPayMemories: deductions.occupationalPayMemories,
                geccValor: gecc.amount,
                geccMemory: deductions.geccMemory,
                auxilioNatalidade: birthAllowance.amount,
                birthAllowanceMemory: birthAllowance,
                planoSaudeValor: healthPlan.payrollDiscount,
                healthPlanMemory: healthPlan,
                emprestimosConsignadosTotal: consignableLoansTotal,
                consignableMarginMemory: consignableMargin,
                auxilioMoradia: housingAllowance.amount,
                housingAllowanceMemory: housingAllowance,
                abateTeto,
                // Componentes Base Individuais
                vencimento: postedAmount(baseComponents.vencimento),
                gaj: postedAmount(baseComponents.gaj),
                remunerationModel: baseComponents.remunerationModel,
                funcaoValor: baseComponents.funcaoValor,
                originRemuneration: baseComponents.originRemuneration,
                commissionMemory: deductions.commissionMemory,
                rgpsMemory: deductions.rgpsMemory,
                rgpsThirteenthMemory: thirteenth.rgpsMemory,
                commissionIncomeTax: [deductions.incomeTaxMemory, vacation.incomeTaxMemory, thirteenth.incomeTaxMemory].filter(Boolean),
                aqTitulo: postedAmount(baseComponents.aqTitulo),
                aqTreino: postedAmount(baseComponents.aqTreino),
                gratEspecifica: baseComponents.gratEspecifica,
                vpniLei: baseComponents.vpniLei,
                vpniDecisao: baseComponents.vpniDecisao,
                ats: baseComponents.ats,

                // Soma Total Base (compatibilidade)
                base: base,
                abono: abonoPerm,

                // DeduÃ§Ãµes
                pss: postedAmount(deductions.pss),
                inss: deductions.inss,
                pssEA: deductions.pssEA,
                irrf: postedAmount(deductions.irrf),
                irEA: deductions.irEA,
                irEaMemory: deductions.irEaMemory,
                irEaEntryTax: deductions.irEaEntryTax,
                irEaCurrentYearKeys: deductions.irEaCurrentYearKeys,
                overtimeCalculatedEntries: deductions.overtimeCalculatedEntries,
                nightShiftCalculatedEntries: deductions.nightShiftCalculatedEntries,
                substitutionCalculatedEntries: deductions.substitutionCalculatedEntries,
                funpresp: deductions.funpresp,
                funpresp13: thirteenth.funpresp13,
                funprespEA: deductions.funprespEA,
                funprespNormal: deductions.pensionMemory.normal,
                funprespFacultativa: deductions.pensionMemory.facultativa - deductions.pensionMemory.facultativaExterna + deductions.pensionMemory.aporteFolha,
                funprespPatrocinador: deductions.pensionMemory.patrocinador,
                funprespDedutivelIR: deductions.pensionMemory.dedutivelIRFolha,
                baseRpps: deductions.pensionMemory.baseRpps,
                baseFunpresp: deductions.pensionMemory.baseComplementar,
                aqIr: deductions.aqIr,
                aqPss: deductions.aqPss,
                gratIr: deductions.gratIr,
                gratPss: deductions.gratPss,
                vantagensIr: deductions.vantagensIr,
                vantagensPss: deductions.vantagensPss,
                abonoIr: deductions.abonoIr,

                // FÃ©rias
                feriasConstitucional: vacation.value,
                impostoFerias: vacation.irFerias,
                feriasDesconto: vacation.descontoAntecipacao,
                commissionVacationWithholding: vacation.originWithholding,

                // 13Âº SalÃ¡rio
                thirteenthMemory: thirteenth.thirteenthMemory,
                gratificacaoNatalina: thirteenth.gratNatalinaTotal,
                abono13: thirteenth.abono13,
                imposto13: thirteenth.ir13,
                pss13: thirteenth.pss13,
                inss13: thirteenth.inss13,
                debitoPrimeiraParcela13: thirteenth.primeiraParcelaDesconto,
                adiant13Venc: thirteenth.adiant13Venc,
                adiant13FC: thirteenth.adiant13FC,
                segunda13Venc: thirteenth.segunda13Venc,
                segunda13FC: thirteenth.segunda13FC,

                // Hora Extra e SubstituiÃ§Ã£o
                heVal50: overtime.heVal50,
                heVal100: overtime.heVal100,
                heTotal: overtime.heTotal,
                heIr: deductions.overtimeIr,
                heIrMensal: deductions.overtimeIrMensal,
                heIrEA: deductions.overtimeIrEA,
                hePss: deductions.overtimePss,
                adicionalNoturnoTotal: nightShift.total,
                adicionalNoturnoIr: deductions.nightShiftIr,
                adicionalNoturnoIrMensal: deductions.nightShiftIrMensal,
                adicionalNoturnoIrEA: deductions.nightShiftIrEA,
                substituicao: substitution.total,
                substituicaoIr: deductions.substitutionIr,
                substituicaoIrMensal: deductions.substitutionIrMensal,
                substituicaoIrEA: deductions.substitutionIrEA,
                substituicaoPss: deductions.substitutionPss,

                // DiÃ¡rias e LicenÃ§a
                diariasValor: dailies.valor,
                diariasValorUnitario: dailies.valorUnitario,
                diariasBruto: dailies.bruto,
                diariasGlosa: dailies.glosa,
                diariasDeducoes: dailies.deducoes,
                diariasCorteLdo: dailies.corteLdo,
                diariasDescAlim: dailies.descAlim,
                diariasDescTransp: dailies.descTransp,
                diariasDescTranspRetorno: dailies.descTranspRetorno,
                diariasDiasDescAlim: dailies.diasDescontoAlim,
                diariasDiasDescTransp: dailies.diasDescontoTransp,
                diariasVeiculoProprioKmConsiderado: dailies.veiculoProprioKmConsiderado,
                diariasVeiculoProprioValor: dailies.veiculoProprioValor,
                diariasExteriorMemory: dailies.exterior,
                licencaCompensatoria: leaves.historical,
                licencaCompensatoriaBage: leaves.bage,
                gaacta: gaactaResult.valor,
                gaactaBase: gaactaResult.baseCalculo,
                gaactaCorteTeto: gaactaResult.corteTeto ?? 0,
                transporteIndenizacaoValor: transportIndemnity.amount,
                transporteIndenizacaoMemory: transportIndemnity,

                // BenefÃ­cios
                ...benefits,
                rubricasDinamicasCredito: rubricasTotals.creditos,
                rubricasDinamicasDebito: rubricasTotals.debitos,
                rubricasTax: deductions.rubricasTax
            }
        };
    }
}

