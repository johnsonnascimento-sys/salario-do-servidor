import React from 'react';
import {
    changeMilitaryThirteenth,
    changeMilitaryVacation,
    resolveMilitaryExtraInputs,
} from '../../services/agency/engine/modules/militaryExtraInputs';
import type {
    MilitaryInputs,
    MilitaryTeachingLevel,
    MilitaryThirteenthInput,
    MilitaryThirteenthPart,
    MilitaryThirteenthVariableCode,
    MilitaryThirteenthVariableHistory,
    MilitaryUnpaidPeriod,
    MilitaryVacationInput,
} from '../../types/militaryPayroll';
import { Field, NumberField, TextField } from './MilitaryFields';
import { styles } from './styles';

const newId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
const removeBtn = 'text-body-xs font-semibold text-error-700 hover:underline dark:text-error-400';
const addBtn =
    'inline-flex min-h-9 items-center rounded-lg border border-brand-blue/40 bg-brand-blue/5 px-3 py-1.5 text-body-xs font-semibold text-brand-blue hover:bg-brand-blue hover:text-white dark:border-brand-sky/40 dark:text-brand-sky';
const card = 'space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700';
const hint = 'text-body-xs text-neutral-600 dark:text-neutral-400';
const heading = 'text-body-sm font-semibold text-neutral-800 dark:text-neutral-100';

const VARIABLES: { code: MilitaryThirteenthVariableCode; label: string }[] = [
    { code: 'insalubridade', label: 'Insalubridade' },
    { code: 'pro_labore', label: 'Pro labore' },
    { code: 'representacao', label: 'Representação não incorporada' },
    { code: 'compensacao_organica', label: 'Compensação orgânica' },
    { code: 'aulas', label: 'Aulas em cursos da PM' },
    { code: 'substituicao', label: 'Diferença de substituição' },
];
const LEVELS: { value: MilitaryTeachingLevel; label: string }[] = [
    { value: 'csp', label: 'CSP' }, { value: 'cao', label: 'CAO' }, { value: 'cfo', label: 'CFO' },
    { value: 'cfs', label: 'CFS' }, { value: 'cfsd', label: 'CFSd' },
];

interface EditorProps {
    inputs: MilitaryInputs;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

/** Pergunta de sim ou não que aceita ficar sem resposta. Rótulos na ordem: sem resposta, sim, não. */
const ChoiceField: React.FC<{
    label: string;
    value?: boolean;
    options: [string, string, string];
    onChange: (value: boolean | undefined) => void;
}> = ({ label, value, options, onChange }) => (
    <Field label={label}>
        <select className={styles.input} value={value === undefined ? '' : value ? 'sim' : 'nao'}
            onChange={event => onChange(event.target.value === '' ? undefined : event.target.value === 'sim')}>
            {['', 'sim', 'nao'].map((option, index) => <option key={option} value={option}>{options[index]}</option>)}
        </select>
    </Field>
);

const VariableFields: React.FC<{
    item: MilitaryThirteenthVariableHistory;
    onPatch: (next: Partial<MilitaryThirteenthVariableHistory>) => void;
    onRemove: () => void;
}> = ({ item, onPatch, onRemove }) => (
    <div className={card}>
        <div className="grid gap-2 sm:grid-cols-2">
            <Field label="Parcela">
                <select className={styles.input} value={item.code}
                    onChange={event => {
                        const code = event.target.value as MilitaryThirteenthVariableCode;
                        onPatch({ code, level: code === 'aulas' ? 'csp' : undefined, unitValue: undefined, referenceAmount: undefined, pensionIncluded: undefined });
                    }}>
                    {VARIABLES.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
                </select>
            </Field>
            {item.code === 'aulas' && (
                <Field label="Curso">
                    <select className={styles.input} value={item.level ?? 'csp'} onChange={event => onPatch({ level: event.target.value as MilitaryTeachingLevel })}>
                        {LEVELS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </Field>
            )}
            <NumberField label={item.code === 'aulas' ? 'Horas-aula no ano' : 'Meses recebidos no ano'} step={item.code === 'aulas' ? '0.5' : '1'}
                max={item.code === 'aulas' ? undefined : 12} value={item.annualQuantity} onChange={annualQuantity => onPatch({ annualQuantity: annualQuantity ?? 0 })} />
            {item.code !== 'aulas' && (
                <NumberField label="Valor mensal atualizado, se não está nesta folha (R$)" step="0.01" value={item.unitValue} onChange={unitValue => onPatch({ unitValue })} />
            )}
            {item.code === 'substituicao' && (
                <NumberField label="Valor recebido no mês do acerto (R$)" step="0.01" value={item.referenceAmount} onChange={referenceAmount => onPatch({ referenceAmount })} />
            )}
        </div>
        {(item.code === 'substituicao' || item.code === 'representacao') && (
            <ChoiceField label="Contribui para a previdência?" value={item.pensionIncluded} onChange={pensionIncluded => onPatch({ pensionIncluded })}
                options={['Não informado', 'Sim', 'Não']} />
        )}
        <button type="button" className={removeBtn} onClick={onRemove}>Remover parcela</button>
    </div>
);

/** 13º: 1ª parte ou acerto, com histórico do ano, avos e o que já foi recebido. */
export const MilitaryThirteenthEditor: React.FC<EditorProps & { year: number }> = ({ inputs, year, onChange }) => {
    const thirteenth: MilitaryThirteenthInput = resolveMilitaryExtraInputs(inputs).thirteenth ?? { part: 'adiantamento' };
    const set = (change: Partial<MilitaryThirteenthInput>) => onChange(changeMilitaryThirteenth(inputs, { ...thirteenth, ...change }));
    const variables = thirteenth.variables ?? [];
    const unpaid = thirteenth.unpaidPeriods ?? [];
    const patchVariable = (id: string, next: Partial<MilitaryThirteenthVariableHistory>) =>
        set({ variables: variables.map(item => {
            if (item.id === id) return { ...item, ...next };
            // A contribuição é do título: linhas da mesma parcela seguem a mesma resposta.
            const sameTitle = 'pensionIncluded' in next && !next.code && item.code === variables.find(other => other.id === id)?.code;
            return sameTitle ? { ...item, pensionIncluded: next.pensionIncluded } : item;
        }) });
    const patchUnpaid = (id: string, next: Partial<MilitaryUnpaidPeriod>) =>
        set({ unpaidPeriods: unpaid.map(item => item.id === id ? { ...item, ...next } : item) });

    return (
        <div className="space-y-4">
            <Field label="Parte do 13º">
                <select className={styles.input} value={thirteenth.part} onChange={event => set({ part: event.target.value as MilitaryThirteenthPart })}>
                    <option value="adiantamento">1ª parte (no aniversário ou nas férias)</option>
                    <option value="acerto">Acerto (dezembro ou saída)</option>
                </select>
            </Field>

            {thirteenth.part === 'adiantamento' ? (
                <>
                    <NumberField label="Parcelas permanentes do mês anterior (R$)" step="0.01" value={thirteenth.previousMonthBase} onChange={previousMonthBase => set({ previousMonthBase })} />
                    <p className={hint}>Opcional. Some padrão, RETP, quinquênios, sexta-parte e gratificações incorporadas do holerite anterior. Em branco, o simulador calcula com as mesmas escolhas desta folha.</p>
                    <NumberField label={`1ª parte já recebida em ${year} (R$)`} step="0.01" value={thirteenth.advanceReceived} onChange={advanceReceived => set({ advanceReceived })} />
                    <p className={hint}>A 1ª parte é única no ano. Se você já recebeu nas férias, o aniversário não gera outra.</p>
                </>
            ) : (
                <>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <NumberField label="1ª parte recebida, valor bruto (R$)" step="0.01" value={thirteenth.advanceReceived} onChange={advanceReceived => set({ advanceReceived })} />
                        <NumberField label="Previdência descontada na 1ª parte (R$)" step="0.01" value={thirteenth.advancePensionWithheld} onChange={advancePensionWithheld => set({ advancePensionWithheld })} />
                    </div>
                    <p className={hint}>Em branco, a 1ª parte é estimada em metade das parcelas permanentes. Se não recebeu, informe 0. Previdência em branco: o resultado avisa o que foi suposto.</p>

                    <h4 className={heading}>Parcelas variáveis em {year}</h4>
                    <p className={hint}>No ano completo, vale o maior entre a média do ano e o valor do mês; no incompleto, só a média. Sem histórico, o simulador supõe os outros meses iguais a este.</p>
                    {variables.map(item => (
                        <VariableFields key={item.id} item={item} onPatch={next => patchVariable(item.id, next)}
                            onRemove={() => set({ variables: variables.filter(({ id }) => id !== item.id) })} />
                    ))}
                    <button type="button" className={addBtn} onClick={() => set({ variables: [...variables, { id: newId('variavel'), code: 'insalubridade', annualQuantity: 12 }] })}>
                        + Informar parcela variável
                    </button>

                    <h4 className={heading}>Ano incompleto</h4>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <TextField type="date" label={`Ingresso, se foi em ${year}`} value={thirteenth.startDate} onChange={startDate => set({ startDate: startDate || undefined })} />
                        <TextField type="date" label={`Último dia de serviço, se saiu em ${year}`} value={thirteenth.endDate} onChange={endDate => set({ endDate: endDate || undefined })} />
                    </div>
                    {unpaid.map(item => (
                        <div key={item.id} className={card}>
                            <div className="grid gap-2 sm:grid-cols-2">
                                <TextField type="date" label="Início do afastamento sem vencimentos" value={item.start} onChange={start => patchUnpaid(item.id, { start })} />
                                <TextField type="date" label="Fim do afastamento" value={item.end} onChange={end => patchUnpaid(item.id, { end })} />
                            </div>
                            <button type="button" className={removeBtn} onClick={() => set({ unpaidPeriods: unpaid.filter(({ id }) => id !== item.id) })}>Remover afastamento</button>
                        </div>
                    ))}
                    <button type="button" className={addBtn} onClick={() => set({ unpaidPeriods: [...unpaid, { id: newId('afastamento'), start: `${year}-01-01`, end: `${year}-01-31` }] })}>
                        + Informar afastamento sem vencimentos
                    </button>
                </>
            )}
        </div>
    );
};

/** Férias: dias de gozo, início e representação mantida. */
export const MilitaryVacationEditor: React.FC<EditorProps> = ({ inputs, onChange }) => {
    const vacation: MilitaryVacationInput = resolveMilitaryExtraInputs(inputs).vacation ?? { days: 30 };
    const set = (change: Partial<MilitaryVacationInput>) => onChange(changeMilitaryVacation(inputs, { ...vacation, ...change }));
    return (
        <div className="space-y-4">
            <div className="grid gap-2 sm:grid-cols-2">
                <NumberField label="Dias de férias (1 a 30)" max={30} value={vacation.days || undefined} onChange={days => set({ days: days ?? 0 })} />
                <TextField type="date" label="Primeiro dia das férias" value={vacation.startDate} onChange={startDate => set({ startDate: startDate || undefined })} />
            </div>
            <p className={hint}>O terço usa a remuneração do mês em que as férias começam. Sem data, vale o mês desta folha.</p>
            {(inputs.representations?.length ?? 0) > 0 && (
                <ChoiceField label="A representação continua sendo paga nas férias?" value={vacation.representationKept}
                    options={['Não sei', 'Sim, continua', 'Não, é suspensa']} onChange={representationKept => set({ representationKept })} />
            )}
        </div>
    );
};
