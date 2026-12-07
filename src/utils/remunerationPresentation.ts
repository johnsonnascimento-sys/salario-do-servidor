import type { CalculatorState } from '../types';
import type { RemunerationModelMemory } from '../types/remunerationModel';
import type { PayslipResultRow } from '../types/user';

type ModelLabels = Pick<RemunerationModelMemory, 'type' | 'baseLabel' | 'gratificationLabel'>;

export function getRemunerationLabels(model?: ModelLabels) {
    const base = model?.baseLabel ?? 'Vencimento Básico';
    const gratification = model?.gratificationLabel ?? 'GAJ';
    return {
        base,
        gratification,
        hasGratification: model?.type !== 'subsidy',
        summaryBase: base === 'Vencimento Básico' ? 'Salário Base' : base,
        summaryGratification: gratification === 'GAJ' ? 'Gratificação de Atividade Judiciária (GAJ)' : gratification,
        payslipBase: base === 'Vencimento Básico' ? 'VENCIMENTO-ATIVO EC' : base,
        payslipGratification: gratification === 'GAJ' ? 'GRAT. ATIV. JUD. (GAJ)' : gratification,
    };
}

export function buildBasicPayRows(state: Pick<CalculatorState, 'vencimento' | 'gaj' | 'remunerationModel'>) {
    const labels = getRemunerationLabels(state.remunerationModel);
    const rows: PayslipResultRow[] = [];
    if (state.vencimento > 0) rows.push({ label: labels.payslipBase, value: state.vencimento, type: 'C' });
    if (labels.hasGratification && state.gaj > 0) {
        rows.push({ label: labels.payslipGratification, value: state.gaj, type: 'C' });
    }
    return rows;
}

export function remunerationComponentLabel(key: string, model?: ModelLabels): string | undefined {
    if (key === 'gaj' && model?.type === 'subsidy') return undefined;
    if (model && key === 'gaj' && model.gratificationLabel !== 'GAJ') return model.gratificationLabel;
    if (model && key === 'vencimento' && model.baseLabel !== 'Vencimento Básico') return model.baseLabel;
    return key;
}
