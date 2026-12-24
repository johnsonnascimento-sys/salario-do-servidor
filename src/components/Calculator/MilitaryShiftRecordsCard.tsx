import React from 'react';
import type { MilitaryInputs, MilitaryShiftRecord } from '../../types/militaryPayroll';
import { Field, TextField } from './MilitaryFields';
import { styles } from './styles';

interface Props {
    inputs: MilitaryInputs;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

/** Data e turno de cada serviço, para conferir DEJEM, alimentação e viagem no mesmo turno. */
export const MilitaryShiftRecordsCard: React.FC<Props> = ({ inputs, onChange }) => {
    const items = inputs.shiftRecords ?? [];
    const patch = (idx: number, next: Partial<MilitaryShiftRecord>) =>
        onChange({ shiftRecords: items.map((it, i) => (i === idx ? { ...it, ...next } : it)) });
    const add = () => onChange({
        shiftRecords: [...items, {
            id: `turno-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind: 'dejem', date: new Date().toISOString().slice(0, 10), shift: 'manha',
        }],
    });
    return (
        <section id="turnos" tabIndex={-1} className="space-y-3 rounded-2xl border border-neutral-200 p-4 dark:border-neutral-700">
            <h4 className="text-body font-bold text-brand-ink dark:text-white">Turnos do mês (opcional)</h4>
            <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                Informe data e turno para conferir se DEJEM, alimentação e diária de viagem caem no mesmo serviço. Não altera valores; se houver conflito, o cálculo é recusado até a correção.
            </p>
            {items.map((item, idx) => (
                <div key={item.id} className="grid gap-2 sm:grid-cols-4">
                    <Field label="Lançamento">
                        <select className={styles.input} value={item.kind} onChange={e => patch(idx, { kind: e.target.value as MilitaryShiftRecord['kind'] })}>
                            <option value="dejem">DEJEM</option>
                            <option value="diaria_alimentacao">Diária de alimentação</option>
                            <option value="auxilio_alimentacao">Auxílio-alimentação</option>
                            <option value="diaria_viagem">Diária de viagem</option>
                        </select>
                    </Field>
                    <TextField label="Data" type="date" value={item.date} onChange={date => patch(idx, { date })} />
                    <Field label="Turno">
                        <select className={styles.input} value={item.shift} onChange={e => patch(idx, { shift: e.target.value })}>
                            <option value="manha">Manhã</option>
                            <option value="tarde">Tarde</option>
                            <option value="noite">Noite</option>
                            <option value="madrugada">Madrugada</option>
                        </select>
                    </Field>
                    <button type="button" className="self-end pb-2 text-body-xs font-semibold text-error-700 hover:underline dark:text-error-400" onClick={() => onChange({ shiftRecords: items.filter((_, i) => i !== idx) })}>
                        Remover
                    </button>
                </div>
            ))}
            <button type="button" onClick={add} className="inline-flex min-h-9 items-center rounded-lg border border-brand-blue/40 bg-brand-blue/5 px-3 py-1.5 text-body-xs font-semibold text-brand-blue hover:bg-brand-blue hover:text-white dark:border-brand-sky/40 dark:text-brand-sky">
                + Adicionar turno
            </button>
        </section>
    );
};
