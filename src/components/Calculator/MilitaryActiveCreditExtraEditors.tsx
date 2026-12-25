import React from 'react';
import { resolveMonth } from '../../services/config/monthlyRule';
import type {
    MilitaryInternationalTravelInput, MilitaryPermanenceInput, MilitarySessionFeeConfig, MilitarySessionFeeInput,
} from '../../types/militaryActiveCredits';
import type { MilitaryPayrollRules } from '../../types/militaryPayroll';
import { addBtn, card, type EditorProps, newId, Notes, removeBtn } from './MilitaryActiveCreditEditors';
import { ChoiceField, Field, NumberField, TextField } from './MilitaryFields';
import { styles } from './styles';

/** Jeton por sessão de órgão colegiado (Decreto-Lei nº 162/1969). */
export const MilitarySessionFeeEditor: React.FC<EditorProps & { rules: MilitaryPayrollRules; competence: string }> = ({ inputs, rules, competence, memory, onChange }) => {
    const items = inputs.sessionFees ?? [];
    const rule = resolveMonth<MilitarySessionFeeConfig['versions'][number]>(rules.session_fee?.versions, competence);
    const patch = (index: number, next: Partial<MilitarySessionFeeInput>) =>
        onChange({ sessionFees: items.map((item, i) => (i === index ? { ...item, ...next } : item)) });
    return (
        <div className="space-y-3">
            {items.map((item, index) => (
                <div key={item.id} className={card}>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <TextField label="Órgão ou conselho" value={item.organ} onChange={organ => patch(index, { organ })} />
                        <Field label="Grupo do órgão">
                            <select className={styles.input} value={item.group} onChange={event => patch(index, { group: event.target.value })}>
                                <option value="">Escolha</option>
                                {(rule?.groups ?? []).map(group => <option key={group.code} value={group.code}>{group.label}</option>)}
                            </select>
                        </Field>
                        <NumberField label="Sessões no mês" value={item.sessions || undefined} onChange={sessions => patch(index, { sessions: sessions ?? 0 })} />
                    </div>
                    <button type="button" className={removeBtn} onClick={() => onChange({ sessionFees: items.filter((_, i) => i !== index) })}>Remover</button>
                </div>
            ))}
            <button type="button" className={addBtn} onClick={() => onChange({ sessionFees: [...items, { id: newId('jeton'), group: '', sessions: 0 }] })}>
                + Adicionar órgão
            </button>
            <Notes memory={memory} />
        </div>
    );
};

/** Abono de permanência, só com decisão ou ato de concessão. */
export const MilitaryPermanenceEditor: React.FC<EditorProps> = ({ inputs, memory, onChange }) => {
    const item = inputs.permanence ?? {};
    const patch = (next: Partial<MilitaryPermanenceInput>) => onChange({ permanence: { ...item, ...next } });
    return (
        <div className="space-y-3">
            <ChoiceField label="Você tem decisão judicial ou ato que concede o abono?" value={item.hasTitle}
                onChange={hasTitle => patch({ hasTitle })} options={['Não informado (sem abono)', 'Sim', 'Não']} />
            {item.hasTitle && (
                <div className="grid gap-2 sm:grid-cols-2">
                    <NumberField label="Parte da previdência devolvida (%)" step="0.01" max={100} value={item.percent ?? 100} onChange={percent => patch({ percent: percent || undefined })} />
                    <NumberField label="Valor do holerite (R$), se tiver" step="0.01" value={item.informedAmount} onChange={informedAmount => patch({ informedAmount })} />
                </div>
            )}
            <Notes memory={memory} />
        </div>
    );
};

/** Viagem ao exterior, pelo valor recebido. */
export const MilitaryInternationalTravelEditor: React.FC<EditorProps> = ({ inputs, memory, onChange }) => {
    const items = inputs.internationalTravels ?? [];
    const patch = (index: number, next: Partial<MilitaryInternationalTravelInput>) =>
        onChange({ internationalTravels: items.map((item, i) => (i === index ? { ...item, ...next } : item)) });
    return (
        <div className="space-y-3">
            {items.map((item, index) => (
                <div key={item.id} className={card}>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <TextField label="Destino" value={item.destination} onChange={destination => patch(index, { destination })} />
                        <NumberField label="Valor recebido (R$)" step="0.01" value={item.amount} onChange={amount => patch(index, { amount })} />
                    </div>
                    <button type="button" className={removeBtn} onClick={() => onChange({ internationalTravels: items.filter((_, i) => i !== index) })}>Remover</button>
                </div>
            ))}
            <button type="button" className={addBtn} onClick={() => onChange({ internationalTravels: [...items, { id: newId('exterior'), destination: '' }] })}>
                + Adicionar viagem
            </button>
            <Notes memory={memory} />
        </div>
    );
};
