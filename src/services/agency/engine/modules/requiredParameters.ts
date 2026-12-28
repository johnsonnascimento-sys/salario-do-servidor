import type { CourtConfig } from '../../../../types';
import type { IAgencyCalculationParams } from '../types';
import { getSpecificGratificationRate, isActiveSpecificGratification } from '../../../../utils/gratificationSelection';
import { isVrAqPeriod, resolveOrgCapabilities } from '../../../config/orgCapabilities';
import { getPeriodData } from './baseCalculations';
import { isNoFunction } from './configRules';

const positive = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value > 0;

/** Dedução do IR por dependente. Sem dependentes não há parâmetro a exigir. */
export function assertDependentDeduction(dependents: number, config: CourtConfig): void {
    if (dependents > 0 && !positive(config.values?.deducao_dep)) {
        throw new Error('Imposto de renda pendente: a dedução por dependente não está cadastrada.');
    }
}

/**
 * Confere, antes da folha federal, se os parâmetros que ela vai usar estão cadastrados.
 * Um parâmetro ausente vira aviso: nunca é presumido nem tratado como zero.
 */
export function assertFederalPayrollParameters(params: IAgencyCalculationParams): void {
    const config = params.agencyConfig;
    if (!config) return;
    const caps = resolveOrgCapabilities(config);

    if (!params.commissionProfile) {
        const { salario, funcoes, valorVR } = getPeriodData(params.periodo, config);
        if (!positive(salario[params.cargo]?.[params.padrao])) {
            throw new Error('Vencimento pendente: o cargo e o padrão escolhidos não estão na tabela deste período.');
        }
        if (!isNoFunction(params.funcao, config) && !positive(funcoes[params.funcao])) {
            throw new Error('Função pendente: a função ou o cargo em comissão escolhido não está na tabela deste período.');
        }
        const model = config.remunerationModel;
        if ((model?.type ?? 'activity_gratification') === 'activity_gratification'
            && !Number.isFinite(model?.activityGratificationRate ?? config.payrollRules?.gajRate)) {
            throw new Error(`${model?.gratificationLabel?.trim() || 'GAJ'} pendente: o percentual não está cadastrado para este órgão.`);
        }
        if (isVrAqPeriod(params.periodo, config) && (params.aqTituloVR > 0 || params.aqTreinoVR > 0) && !positive(valorVR)) {
            throw new Error('Adicional de qualificação pendente: o valor de referência não está cadastrado para este órgão.');
        }
        if (isActiveSpecificGratification(params.gratEspecificaTipo) && !positive(getSpecificGratificationRate(params.gratEspecificaTipo, config))) {
            throw new Error('Gratificação específica pendente: o percentual não está cadastrado para este órgão.');
        }
    }

    const needsDefaultDivisor = [...(params.overtimeEntries ?? []), ...(config.nightShift?.enabled ? params.nightShiftEntries ?? [] : [])]
        .some(entry => !positive(Number(entry.divisor))) || (!params.overtimeEntries?.length && (Boolean(params.heQtd50) || Boolean(params.heQtd100)));
    if (needsDefaultDivisor && !positive(caps.overtime.defaultDivisor)) {
        throw new Error('Valor da hora pendente: o divisor mensal não está cadastrado para este órgão. Informe o divisor da jornada.');
    }

    if (config.nightShift?.enabled) {
        const nightEntries = params.nightShiftEntries ?? [];
        const nightOvertime = config.nightShift.applyToOvertime ? (params.overtimeEntries ?? []).filter(entry => entry.incluirNoturno) : [];
        if ((nightEntries.length || nightOvertime.length) && !positive(config.nightShift.rate)) {
            throw new Error('Adicional noturno pendente: o percentual não está cadastrado para este órgão.');
        }
        if ((nightEntries.some(entry => !entry.horasJaConvertidas) || nightOvertime.some(entry => !entry.horasNoturnasJaConvertidas))
            && !positive(config.nightShift.reducedHourMinutes)) {
            throw new Error('Adicional noturno pendente: a duração da hora noturna não está cadastrada para este órgão.');
        }
    }

    if (params.auxTransporteGasto > 0 && !params.auxTransportePresencial && !positive(config.payrollRules?.transportWorkdays)) {
        throw new Error('Auxílio-transporte pendente: os dias de transporte do mês não estão cadastrados para este órgão.');
    }

    assertDependentDeduction(params.dependents, config);
}
