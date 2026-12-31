import React from 'react';
import { MilitaryExtraShell, ParcelCheck } from './MilitaryExtraShell';
import {
    changeMilitaryThirteenth,
    changeMilitaryVacation,
    FULL_VACATION_DAYS,
    resolveMilitaryExtraInputs,
    selectThirteenthParts,
    thirteenthParts,
} from '../../services/agency/engine/modules/militaryExtraInputs';
import type {
    MilitaryInputs,
    MilitaryTeachingLevel,
    MilitaryThirteenthInput,
    MilitaryThirteenthMemory,
    MilitaryThirteenthVariableCode,
    MilitaryThirteenthVariableHistory,
    MilitaryUnpaidPeriod,
    MilitaryVacationInput,
    MilitaryVacationMemory,
} from '../../types/militaryPayroll';
import { CheckField, ChoiceField, Field, NumberField, TextField } from './MilitaryFields';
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
            <NumberField label={item.code === 'aulas' ? 'Horas-aula no ano' : 'Meses recebidos no ano'} kind={item.code === 'aulas' ? 'hours' : undefined}
                max={item.code === 'aulas' ? undefined : 12} value={item.annualQuantity} onChange={annualQuantity => onPatch({ annualQuantity: annualQuantity ?? 0 })} />
            {item.code !== 'aulas' && (
                <NumberField label="Valor mensal atualizado, se não está nesta folha (R$)" kind="money" value={item.unitValue} onChange={unitValue => onPatch({ unitValue })} />
            )}
            {item.code === 'substituicao' && (
                <NumberField label="Valor recebido no mês do acerto (R$)" kind="money" value={item.referenceAmount} onChange={referenceAmount => onPatch({ referenceAmount })} />
            )}
        </div>
        {(item.code === 'substituicao' || item.code === 'representacao') && (
            <ChoiceField label="Contribui para a previdência?" value={item.pensionIncluded} onChange={pensionIncluded => onPatch({ pensionIncluded })}
                options={['Não informado', 'Sim', 'Não']} />
        )}
        <button type="button" className={removeBtn} onClick={onRemove}>Remover parcela</button>
    </div>
);

const sumCents = (lines: MilitaryThirteenthMemory['lines']) =>
    lines.reduce((total, line) => total + Math.round((line.credit ?? 0) * 100) - Math.round((line.debit ?? 0) * 100), 0);

/** Totais por parcela, como na folha federal; a 1ª parte paga antes aparece no acerto. */
function thirteenthRows(input: MilitaryThirteenthInput, memory: MilitaryThirteenthMemory) {
    const net = sumCents(memory.lines) / 100;
    if (memory.part === 'adiantamento') {
        return memory.gross > 0 ? [{ label: '1ª parte', gross: memory.gross, net }]
            : [{ label: '1ª parte, já recebida', gross: memory.advanceAmount ?? 0 }];
    }
    const advance = Math.min(memory.advanceAmount ?? 0, memory.gross);
    if (thirteenthParts(input).first) return [{ label: '13º inteiro nesta folha', gross: memory.gross, net }];
    return [
        { label: memory.advanceEstimated ? '1ª parte (estimada)' : '1ª parte (já recebida)', gross: advance },
        { label: '2ª parte (acerto)', gross: Math.round((memory.gross - advance) * 100) / 100, net },
    ];
}

interface ExtraEditorProps<Memory> extends EditorProps {
    memory?: Memory;
    onPersonalizingChange: (personalizing: boolean) => void;
}

/** 13º: parcelas a receber, totais e, em "Personalizar cálculo", composição, histórico do ano e valores do holerite. */
export const MilitaryThirteenthEditor: React.FC<ExtraEditorProps<MilitaryThirteenthMemory> & { year: number; inactive?: boolean }> = ({
    inputs, year, inactive = false, memory, onChange, onPersonalizingChange,
}) => {
    const saved: MilitaryThirteenthInput = resolveMilitaryExtraInputs(inputs).thirteenth ?? { part: 'adiantamento' };
    const commit = (next: MilitaryThirteenthInput) => onChange(changeMilitaryThirteenth(inputs, next));
    const parts = thirteenthParts(saved);
    const select = (first: boolean, second: boolean) => commit(selectThirteenthParts(saved, first, second));

    return (
        <MilitaryExtraShell
            title="Personalizar 13º salário"
            saved={saved}
            onApply={commit}
            onPersonalizingChange={onPersonalizingChange}
            composition={memory?.composition}
            compositionNote={saved.part === 'adiantamento' && saved.previousMonthBase
                ? 'A base informada do mês anterior substitui a composição.' : undefined}
            manualLabel={saved.part === 'adiantamento' ? 'Valor bruto da 1ª parte no contracheque (R$)' : 'Valor bruto do 13º inteiro no contracheque (R$)'}
            rows={memory ? thirteenthRows(saved, memory) : undefined}
            summary={(
                <>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <ParcelCheck label="Receber 1ª parte" checked={parts.first} disabled={parts.first && !parts.second}
                            onChange={checked => select(checked, parts.second)} />
                        <ParcelCheck label="Receber 2ª parte (acerto)" checked={parts.second} disabled={parts.second && !parts.first}
                            onChange={checked => select(parts.first, checked)} />
                    </div>
                    <p className={hint}>
                        {parts.first && parts.second ? 'As duas partes nesta folha: o 13º sai inteiro, sem 1ª parte anterior.'
                            : parts.second ? 'A 1ª parte já recebida é abatida no acerto e não é paga de novo.'
                                : '1ª parte no mês do aniversário ou das férias. A 2ª sai no acerto, em dezembro.'}
                    </p>
                </>
            )}
        >
            {(draft, set) => <ThirteenthDetails thirteenth={draft} year={year} set={set} medical={inputs.medicalAssistance} inactive={inactive} />}
        </MilitaryExtraShell>
    );
};

/** CBPM da parcela: descontada pela norma, com opção de retirar quando o holerite não a traz. */
const MedicalChoice: React.FC<{ label: string; norm: string; value?: boolean; byDefault?: boolean; onChange: (value: boolean | undefined) => void }> = ({
    label, norm, value, byDefault = true, onChange,
}) => (
    <div className="space-y-1">
        <CheckField label={label} checked={value ?? byDefault} onChange={checked => onChange(checked === byDefault ? undefined : checked)} />
        <p className={hint}>{byDefault
            ? `A norma prevê o desconto (${norm}), mas falta conferir a prática da folha. Desmarque se o seu contracheque não o traz.`
            : `A norma prevê o desconto (${norm}), mas um demonstrativo de 10/2026 veio sem ele. Marque se o seu contracheque o traz.`}</p>
    </div>
);

const ThirteenthDetails: React.FC<{
    thirteenth: MilitaryThirteenthInput;
    year: number;
    set: (change: Partial<MilitaryThirteenthInput>) => void;
    /** Contribui para a CBPM. */
    medical: boolean;
    /** Reserva, reforma ou pensão: sem variáveis nem ano incompleto. */
    inactive: boolean;
}> = ({ thirteenth, year, set, medical, inactive }) => {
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
            {medical && <MedicalChoice label="Descontar a CBPM sobre o 13º" norm="LC nº 644/1989, art. 10" value={thirteenth.medicalIncluded} onChange={medicalIncluded => set({ medicalIncluded })} />}
            {thirteenth.part === 'adiantamento' ? (
                <>
                    <NumberField label="Parcelas permanentes do mês anterior (R$)" kind="money" value={thirteenth.previousMonthBase} onChange={previousMonthBase => set({ previousMonthBase })} />
                    <p className={hint}>Opcional. Some {inactive ? 'os proventos ou a pensão' : 'padrão, RETP, quinquênios, sexta-parte e gratificações incorporadas'} do contracheque anterior. Em branco, o simulador calcula com as mesmas escolhas desta folha.</p>
                    <NumberField label={`1ª parte já recebida em ${year} (R$)`} kind="money" value={thirteenth.advanceReceived} onChange={advanceReceived => set({ advanceReceived })} />
                    <p className={hint}>A 1ª parte é única no ano. Se você já recebeu nas férias, o aniversário não gera outra.</p>
                </>
            ) : (
                <>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <NumberField label="1ª parte recebida, valor bruto (R$)" kind="money" value={thirteenth.advanceReceived} onChange={advanceReceived => set({ advanceReceived })} />
                        <NumberField label="Previdência descontada na 1ª parte (R$)" kind="money" value={thirteenth.advancePensionWithheld} onChange={advancePensionWithheld => set({ advancePensionWithheld })} />
                        {medical && thirteenth.medicalIncluded !== false && (
                            <NumberField label="CBPM descontada na 1ª parte (R$)" kind="money" value={thirteenth.advanceMedicalWithheld} onChange={advanceMedicalWithheld => set({ advanceMedicalWithheld })} />
                        )}
                    </div>
                    <p className={hint}>Em branco, a 1ª parte é estimada em metade das parcelas permanentes. Se não recebeu, informe 0. Previdência e CBPM em branco: o resultado avisa o que foi suposto.</p>

                    {inactive ? <p className={hint}>A conta supõe a mesma situação o ano inteiro. Se ela mudou em {year}, informe o valor bruto do contracheque.</p> : <>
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
                    </>}
                </>
            )}
        </div>
    );
};

/** Férias: dias de gozo, totais e, em "Personalizar cálculo", composição, representação e valor do holerite. */
export const MilitaryVacationEditor: React.FC<ExtraEditorProps<MilitaryVacationMemory> & { medicalByDefault: boolean; fullDays?: number }> = ({
    inputs, memory, medicalByDefault, fullDays, onChange, onPersonalizingChange,
}) => {
    const saved: MilitaryVacationInput = resolveMilitaryExtraInputs(inputs).vacation ?? { days: fullDays ?? FULL_VACATION_DAYS };
    const commit = (next: MilitaryVacationInput) => onChange(changeMilitaryVacation(inputs, next));
    const set = (change: Partial<MilitaryVacationInput>) => commit({ ...saved, ...change });

    return (
        <MilitaryExtraShell
            title="Personalizar férias"
            saved={saved}
            onApply={commit}
            onPersonalizingChange={onPersonalizingChange}
            composition={memory?.composition}
            manualLabel="Valor bruto do 1/3 no contracheque (R$)"
            rows={memory ? [{ label: 'Adicional de férias', gross: memory.gross, net: sumCents(memory.lines) / 100 }] : undefined}
            summary={(
                <>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <NumberField label={fullDays ? `Dias de férias (1 a ${fullDays})` : 'Dias de férias'} max={fullDays} value={saved.days || undefined} onChange={days => set({ days: days ?? 0 })} />
                        <TextField type="date" label="Primeiro dia das férias" value={saved.startDate} onChange={startDate => set({ startDate: startDate || undefined })} />
                    </div>
                    <p className={hint}>O terço usa a remuneração do mês em que as férias começam. Sem data, vale o mês desta folha.</p>
                </>
            )}
        >
            {(draft, change) => <>
                {inputs.medicalAssistance && <MedicalChoice label="Descontar a CBPM sobre o terço de férias" norm="Decreto nº 29.439/1988, art. 8º" byDefault={medicalByDefault} value={draft.medicalIncluded} onChange={medicalIncluded => change({ medicalIncluded })} />}
                {(inputs.representations?.length ?? 0) > 0 && (
                <ChoiceField label="A representação continua sendo paga nas férias?" value={draft.representationKept}
                    options={['Não sei', 'Sim, continua', 'Não, é suspensa']} onChange={representationKept => change({ representationKept })} />
                )}
            </>}
        </MilitaryExtraShell>
    );
};
