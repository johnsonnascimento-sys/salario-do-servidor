import React from 'react';
import type { CalculatorState, CourtConfig } from '../../types';
import type { CommissionGasDesignation } from '../../types/commissionProfile';
import { commissionGasOptions, resolveCommissionGasReference, resolveCommissionGasSelection } from '../../services/agency/engine/modules/commissionGas';
import { getSpecificGratificationOptionLabel } from '../../utils/gratificationSelection';

export function CommissionGasField({ state, config, styles, onChange }: {
    state: CalculatorState;
    config?: CourtConfig;
    styles: Record<string, string>;
    onChange: (selection: CommissionGasDesignation | undefined) => void;
}) {
    const id = React.useId();
    const reference = resolveCommissionGasReference(config, state.commissionProfile, state.funcao);
    const options = commissionGasOptions(config);
    if (!reference || !options.length) return null;

    return <div className={styles.formSection}>
        <label htmlFor={id} className={styles.label}>GAS concedida por ato formal</label>
        <select id={id} className={styles.input} value={resolveCommissionGasSelection(config, state.commissionProfile, state.funcao) ?? ''}
            onChange={event => {
                const type = event.target.value;
                onChange(type === 'gas' || type === 'gas_pesquisa' ? { type, functionCode: state.funcao } : undefined);
            }}>
            <option value="">Sem GAS concedida</option>
            {options.map(type => <option key={type} value={type}>{getSpecificGratificationOptionLabel(type)}</option>)}
        </select>
        <p className="text-body-xs">
            Selecione a modalidade apenas se o ato abrange o cargo ou a função e a competência simulada. A base é o vencimento básico do primeiro padrão da carreira de referência.
        </p>
    </div>;
}
