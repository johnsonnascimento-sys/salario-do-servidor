import React from 'react';
import type { CalculatorState } from '../../../types';
import type { OccupationalPayInput } from '../../../types/occupationalPay';

interface Props {
    state: CalculatorState;
    update: (field: 'occupationalPayEntries', value: CalculatorState['occupationalPayEntries']) => void;
    entryId: string;
    styles: { checkbox: string; checkboxLabel: string };
}

export function DangerPayCard({ state, update, entryId, styles }: Props) {
    const entries = state.occupationalPayEntries ?? [];
    const entry = entries.find(item => item.id === entryId && item.modality === 'danger');
    const memory = state.occupationalPayMemories?.find(item => item.entryId === entryId);
    if (!entry) return <p role="status">Lançamento de periculosidade não vinculado. Remova e adicione o cartão novamente.</p>;
    const edit = (patch: Partial<OccupationalPayInput>) =>
        update('occupationalPayEntries', entries.map(item => item.id === entryId ? { ...item, ...patch } : item));
    const participates = state.funprespParticipacao !== 'nao' || state.funprespFacul > 0 || (state.funprespFaculValor ?? 0) > 0;

    return <div className="space-y-3">
        <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={entry.dangerGrantedForFullMonth === true}
                onChange={event => edit({ dangerGrantedForFullMonth: event.target.checked })} />
            O adicional foi concedido para o mês integral da folha.
        </label>
        <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={entry.dangerNoPssOption === true}
                onChange={event => edit({ dangerNoPssOption: event.target.checked })} />
            Não optei por incluir este adicional na base do PSS.
        </label>
        {participates && <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={entry.noFunprespOption === true}
                onChange={event => edit({ noFunprespOption: event.target.checked })} />
            Não optei por incluir este adicional na base da Funpresp.
        </label>}
        {memory?.status === 'pending' && <p role="status" className="text-body-sm text-warning-700">{memory.reason}</p>}
    </div>;
}
