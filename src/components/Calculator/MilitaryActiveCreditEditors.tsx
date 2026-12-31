import React from 'react';
import { militaryFunctions } from '../../services/agency/adapters/militaryStateToParams';
import { resolveMonth } from '../../services/config/monthlyRule';
import {
    MILITARY_RESORT_REASON,
    type MilitaryActiveCreditMemory,
    type MilitaryLeaveCashInput,
    type MilitaryRelocationConfig,
    type MilitaryRelocationInput,
    type MilitarySubstitutionConfig,
    type MilitarySubstitutionInput,
} from '../../types/militaryActiveCredits';
import type { MilitaryInputs, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { CheckField, ChoiceField, Field, NumberField } from './MilitaryFields';
import { styles } from './styles';

export const newId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
export const removeBtn = 'text-body-xs font-semibold text-error-700 hover:underline dark:text-error-400';
export const addBtn =
    'inline-flex min-h-9 items-center rounded-lg border border-brand-blue/40 bg-brand-blue/5 px-3 py-1.5 text-body-xs font-semibold text-brand-blue hover:bg-brand-blue hover:text-white dark:border-brand-sky/40 dark:text-brand-sky';
export const card = 'space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700';

export interface EditorProps {
    inputs: MilitaryInputs;
    memory?: MilitaryActiveCreditMemory;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

interface RankEditorProps extends EditorProps {
    rules: MilitaryPayrollRules;
    rank: { cargo: string; padrao: string };
    competence: string;
}

/** Como o valor foi apurado, por que não há direito e o que falta conferir. */
export const Notes: React.FC<{ memory?: MilitaryActiveCreditMemory }> = ({ memory }) => {
    const notes = [...(memory?.items ?? []).flatMap(item => item.notes), ...(memory?.pending ?? [])];
    return notes.length ? (
        <ul className="list-disc space-y-1 pl-5 text-body-xs text-neutral-600 dark:text-neutral-300" aria-live="polite">
            {notes.map((note, index) => <li key={`${index}-${note}`}>{note}</li>)}
        </ul>
    ) : null;
};

/** Substituição de Capitão ou superior (Decreto nº 39.169/1994). */
export const MilitarySubstitutionEditor: React.FC<RankEditorProps> = ({ inputs, rules, competence, memory, onChange }) => {
    const items = inputs.substitutions ?? [];
    const rule = resolveMonth<MilitarySubstitutionConfig['versions'][number]>(rules.substitution?.versions, competence);
    const functions = militaryFunctions(rules, rules.substitution?.replaced_cargo ?? '', competence);
    const patch = (index: number, next: Partial<MilitarySubstitutionInput>) =>
        onChange({ substitutions: items.map((item, i) => (i === index ? { ...item, ...next } : item)) });
    return (
        <div className="space-y-3">
            {items.map((item, index) => (
                <div key={item.id} className={card}>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <Field label="Posto do substituído">
                            <select className={styles.input} value={item.replacedPadrao} onChange={event => patch(index, { replacedPadrao: event.target.value })}>
                                <option value="">Escolha</option>
                                {(rule?.replaced_padroes ?? []).map(padrao => <option key={padrao} value={padrao}>{padrao}</option>)}
                            </select>
                        </Field>
                        <NumberField label="Dias de substituição no mês" max={rule?.day_divisor} value={item.days || undefined} onChange={days => patch(index, { days: days ?? 0 })} />
                        <Field label="Função com pro labore do substituído">
                            <select className={styles.input} value={item.replacedFunction ?? ''} onChange={event => patch(index, { replacedFunction: event.target.value || undefined })}>
                                <option value="">Sem pro labore</option>
                                {functions.map(option => <option key={option.code} value={option.code}>{option.label}</option>)}
                            </select>
                        </Field>
                        <NumberField label="Já incorporado por mês (R$)" kind="money" value={item.incorporatedAmount} onChange={incorporatedAmount => patch(index, { incorporatedAmount })} />
                        <ChoiceField label="Contribui para a previdência sobre a diferença?" value={item.pensionIncluded}
                            onChange={pensionIncluded => patch(index, { pensionIncluded })} options={['Não informado (sem desconto)', 'Sim', 'Não']} />
                    </div>
                    <CheckField label="Sou oficial adido" checked={item.attached} onChange={attached => patch(index, { attached })} />
                    <button type="button" className={removeBtn} onClick={() => onChange({ substitutions: items.filter((_, i) => i !== index) })}>Remover</button>
                </div>
            ))}
            <button type="button" className={addBtn} onClick={() => onChange({ substitutions: [...items, { id: newId('substituicao'), replacedPadrao: '', days: 0 }] })}>
                + Adicionar substituição
            </button>
            <Notes memory={memory} />
        </div>
    );
};

/** Ajuda de custo por remoção ou por serviço em estância (Decreto nº 39.168/1994). */
export const MilitaryRelocationEditor: React.FC<RankEditorProps> = ({ inputs, rules, rank, competence, memory, onChange }) => {
    const items = inputs.relocations ?? [];
    const rule = resolveMonth<MilitaryRelocationConfig['versions'][number]>(rules.relocation_allowance?.versions, competence);
    const limited = rules.relocation_allowance?.annual_limit_cargos.includes(rank.cargo);
    const patch = (index: number, next: Partial<MilitaryRelocationInput>) =>
        onChange({ relocations: items.map((item, i) => (i === index ? { ...item, ...next } : item)) });
    return (
        <div className="space-y-3">
            {items.map((item, index) => {
                const resort = item.reason === MILITARY_RESORT_REASON;
                const minDays = resort ? rule?.resort.min_days : rule?.reasons.find(reason => reason.code === item.reason)?.min_days;
                return (
                    <div key={item.id} className={card}>
                        <div className="grid gap-2 sm:grid-cols-2">
                            <Field label="Motivo">
                                <select className={styles.input} value={item.reason} onChange={event => patch(index, { reason: event.target.value })}>
                                    <option value="">Escolha</option>
                                    {(rule?.reasons ?? []).map(reason => <option key={reason.code} value={reason.code}>{reason.label}</option>)}
                                    {rule?.resort.cargos.includes(rank.cargo) && <option value={MILITARY_RESORT_REASON}>{rule.resort.label}</option>}
                                </select>
                            </Field>
                            {!resort && <NumberField label="Distância entre os municípios (km)" kind="decimal" value={item.distanceKm} onChange={distanceKm => patch(index, { distanceKm })} />}
                            {minDays !== undefined && <NumberField label={`Duração em dias (mínimo de ${minDays})`} value={item.days} onChange={days => patch(index, { days })} />}
                        </div>
                        {!resort && <CheckField label="Foi por conveniência própria" checked={item.ownConvenience} onChange={ownConvenience => patch(index, { ownConvenience })} />}
                        {limited && !resort && <CheckField label="Já recebi ajuda de custo neste ano" checked={item.alreadyReceivedThisYear} onChange={alreadyReceivedThisYear => patch(index, { alreadyReceivedThisYear })} />}
                        <button type="button" className={removeBtn} onClick={() => onChange({ relocations: items.filter((_, i) => i !== index) })}>Remover</button>
                    </div>
                );
            })}
            <button type="button" className={addBtn} onClick={() => onChange({ relocations: [...items, { id: newId('ajuda'), reason: '' }] })}>
                + Adicionar ajuda de custo
            </button>
            <Notes memory={memory} />
        </div>
    );
};

/** Trinta dias de licença-prêmio em dinheiro (Decreto nº 52.031/2007). */
export const MilitaryLeaveCashEditor: React.FC<EditorProps & { rules: MilitaryPayrollRules; competence: string }> = ({ rules, competence, inputs, memory, onChange }) => {
    const item = inputs.leaveCash ?? {};
    const rule = resolveMonth<NonNullable<MilitaryPayrollRules['leave_cash']>['versions'][number]>(rules.leave_cash?.versions, competence);
    const patch = (next: Partial<MilitaryLeaveCashInput>) => onChange({ leaveCash: { ...item, ...next } });
    return (
        <div className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
                <NumberField label="Valor do contracheque (R$), se tiver" kind="money" value={item.informedAmount} onChange={informedAmount => patch({ informedAmount })} />
                <ChoiceField label="Esta é a folha do mês do seu aniversário?" value={item.birthdayMonth}
                    onChange={birthdayMonth => patch({ birthdayMonth })} options={['Não informado', 'Sim', 'Não']} />
            </div>
            <CheckField label={`Já converti ${rule ? `${rule.days} dias` : 'a parcela'} neste ano`} checked={item.alreadyReceivedThisYear} onChange={alreadyReceivedThisYear => patch({ alreadyReceivedThisYear })} />
            <Notes memory={memory} />
        </div>
    );
};
