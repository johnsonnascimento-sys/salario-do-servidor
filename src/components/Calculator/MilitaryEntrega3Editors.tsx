import React from 'react';
import type {
    MilitaryInputs,
    MilitaryRepresentationEntryInput,
    MilitaryRepresentationKind,
    MilitaryRepresentationOrgan,
    MilitaryTeachingClassInput,
    MilitaryTeachingLevel,
} from '../../types/militaryPayroll';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { CheckField, Field, NumberField, TextField } from './MilitaryFields';
import { styles } from './styles';

const newId = (prefix: string) =>
    `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

const removeBtn =
    'text-body-xs font-semibold text-error-700 hover:underline dark:text-error-400';
const addBtn =
    'inline-flex min-h-9 items-center rounded-lg border border-brand-blue/40 bg-brand-blue/5 px-3 py-1.5 text-body-xs font-semibold text-brand-blue hover:bg-brand-blue hover:text-white dark:border-brand-sky/40 dark:text-brand-sky';

export const MilitaryRepresentationEditor: React.FC<{
    inputs: MilitaryInputs;
    onChange: (change: Partial<MilitaryInputs>) => void;
}> = ({ inputs, onChange }) => {
    const items = inputs.representations ?? [];
    const patch = (idx: number, next: Partial<MilitaryRepresentationEntryInput>) => {
        onChange({ representations: items.map((it, i) => (i === idx ? { ...it, ...next } : it)) });
    };
    const add = () => {
        onChange({
            representations: [
                ...items,
                {
                    id: newId('rep'),
                    organ: 'executivo',
                    kind: 'funcao_atual',
                    act: '',
                    periodStart: '',
                    mode: 'automatic',
                    executiveGroup: 'III',
                },
            ],
        });
    };
    return (
        <div className="space-y-3">
            {items.map((item, idx) => (
                <div key={item.id} className="space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
                    <div className="flex justify-between">
                        <span className="text-body-xs font-bold">Representação #{idx + 1}</span>
                        <button type="button" className={removeBtn} onClick={() => onChange({ representations: items.filter((_, i) => i !== idx) })}>
                            Remover
                        </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <select className={styles.input} value={item.organ} onChange={e => patch(idx, { organ: e.target.value as MilitaryRepresentationOrgan })}>
                            <option value="executivo">Executivo Estadual (Dec. 53.966/2009)</option>
                            <option value="mpsp">MPSP (P-02 — valor informado)</option>
                            <option value="gam_pmsp">Prefeitura SP — GAM (P-03)</option>
                        </select>
                        <select className={styles.input} value={item.kind} onChange={e => patch(idx, { kind: e.target.value as MilitaryRepresentationKind })}>
                            <option value="funcao_atual">Função atual</option>
                            <option value="diferenca">Diferença</option>
                            <option value="decimos_incorporados">Décimos incorporados (GRI)</option>
                        </select>
                        <TextField label="Ato oficial" value={item.act} onChange={act => patch(idx, { act })} />
                        <TextField label="Início" type="date" value={item.periodStart} onChange={periodStart => patch(idx, { periodStart })} />
                        <TextField label="Fim (se houver)" type="date" value={item.periodEnd} onChange={periodEnd => patch(idx, { periodEnd: periodEnd || undefined })} />
                        <Field label="Apuração do valor">
                            <select className={styles.input} value={item.organ === 'mpsp' ? 'informed' : item.mode} disabled={item.organ === 'mpsp'} onChange={e => patch(idx, { mode: e.target.value as 'automatic' | 'informed' })}>
                                <option value="automatic">Pela tabela</option>
                                <option value="informed">Valor informado</option>
                            </select>
                        </Field>
                        {item.organ === 'executivo' && item.mode === 'automatic' && (
                            <TextField label="Grupo (I a XVII)" value={item.executiveGroup} onChange={executiveGroup => patch(idx, { executiveGroup })} />
                        )}
                        {(item.mode === 'informed' || item.organ === 'mpsp') && (
                            <NumberField label="Valor informado (R$)" step="0.01" value={item.informedAmount} onChange={informedAmount => patch(idx, { mode: 'informed', informedAmount })} />
                        )}
                        {item.kind === 'decimos_incorporados' && (
                            <>
                                <NumberField label="Décimos incorporados (1 a 10)" max={10} value={item.tenths} onChange={tenths => patch(idx, { tenths })} />
                                <TextField label="Data da incorporação" type="date" value={item.incorporationDate} onChange={incorporationDate => patch(idx, { incorporationDate })} />
                            </>
                        )}
                        <Field label="Base da SPPREV">
                            <select
                                className={styles.input}
                                value={item.spprevIncluded === undefined ? '' : item.spprevIncluded ? 'sim' : 'nao'}
                                onChange={e => patch(idx, { spprevIncluded: e.target.value === '' ? undefined : e.target.value === 'sim' })}
                            >
                                <option value="">Não sei (fica pendente)</option>
                                <option value="sim">Incide</option>
                                <option value="nao">Não incide</option>
                            </select>
                        </Field>
                    </div>
                    {item.organ === 'gam_pmsp' && (
                        <CheckField label="Recebo outra vantagem de mesma natureza" checked={item.hasSameNatureAdvantage} onChange={hasSameNatureAdvantage => patch(idx, { hasSameNatureAdvantage })} />
                    )}
                </div>
            ))}
            <button type="button" className={addBtn} onClick={add}>+ Adicionar representação</button>
        </div>
    );
};

export const MilitaryTeachingClassesEditor: React.FC<{
    inputs: MilitaryInputs;
    onChange: (change: Partial<MilitaryInputs>) => void;
}> = ({ inputs, onChange }) => {
    const items = inputs.teachingClasses ?? [];
    const patch = (idx: number, next: Partial<MilitaryTeachingClassInput>) => {
        onChange({ teachingClasses: items.map((it, i) => (i === idx ? { ...it, ...next } : it)) });
    };
    const add = () => {
        onChange({
            teachingClasses: [
                ...items,
                { id: newId('aula'), date: '', courseName: '', level: 'csp', hours: 1, designationAct: '' },
            ],
        });
    };
    return (
        <div className="space-y-3">
            {items.map((item, idx) => (
                <div key={item.id} className="grid gap-2 rounded-xl border border-neutral-200 p-3 sm:grid-cols-2 dark:border-neutral-700">
                    <TextField label="Data" type="date" value={item.date} onChange={date => patch(idx, { date })} />
                    <input className={styles.input} placeholder="Curso" value={item.courseName} onChange={e => patch(idx, { courseName: e.target.value })} />
                    <select className={styles.input} value={item.level} onChange={e => patch(idx, { level: e.target.value as MilitaryTeachingLevel })}>
                        <option value="csp">CSP (4,5%)</option>
                        <option value="cao">CAO (3,5%)</option>
                        <option value="cfo">CFO (2,5%)</option>
                        <option value="cfs">CFS/CAS (2,0%)</option>
                        <option value="cfsd">CFSD (1,0%)</option>
                    </select>
                    <input type="number" min={0} step="1" className={styles.input} placeholder="Horas-aula" value={item.hours} onChange={e => patch(idx, { hours: toPositiveNumber(e.target.value) })} />
                    <input className={styles.input} placeholder="Ato de designação" value={item.designationAct} onChange={e => patch(idx, { designationAct: e.target.value })} />
                    <CheckField label="Fora da base da SPPREV (regime ou título próprio)" checked={item.spprevIncluded === false} onChange={excluded => patch(idx, { spprevIncluded: excluded ? false : undefined })} />
                    <button type="button" className={removeBtn} onClick={() => onChange({ teachingClasses: items.filter((_, i) => i !== idx) })}>Remover</button>
                </div>
            ))}
            <button type="button" className={addBtn} onClick={add}>+ Adicionar lançamento de aula</button>
        </div>
    );
};

export const MilitaryExamsEditor: React.FC<{
    kind: 'bancas' | 'comissoes';
    inputs: MilitaryInputs;
    onChange: (change: Partial<MilitaryInputs>) => void;
}> = ({ kind, inputs, onChange }) => {
    const isBoard = kind === 'bancas';
    const items = isBoard ? (inputs.examBoards ?? []) : (inputs.examCommissions ?? []);
    const updateList = (next: any[]) =>
        onChange(isBoard ? { examBoards: next } : { examCommissions: next });
    const edit = (idx: number, next: object) => updateList(items.map((it, i) => (i === idx ? { ...it, ...next } : it)));
    const add = () => {
        const base = {
            id: newId(isBoard ? 'banca' : 'comissao'),
            date: '',
            examName: '',
            designationId: '',
            commanderGeneralDesignation: '',
            level: 'csp' as MilitaryTeachingLevel,
            hours: 1,
            activitySlotKey: '',
        };
        updateList([...items, isBoard ? base : { ...base, activity: 'elaboracao' }]);
    };
    return (
        <div className="space-y-3">
            <p className="text-body-xs text-warning-700 dark:text-warning-300">
                Pendência P-04: incidências NC não são herdadas das aulas ministradas. Exige designação pelo Comandante-Geral.
            </p>
            {items.map((item, idx) => (
                <div key={item.id} className="grid gap-2 rounded-xl border border-neutral-200 p-3 sm:grid-cols-2 dark:border-neutral-700">
                    <TextField label="Data" type="date" value={item.date} onChange={date => edit(idx, { date })} />
                    <TextField label="Certame" value={item.examName} onChange={examName => edit(idx, { examName })} />
                    <TextField label="Identificador da designação" value={item.designationId} onChange={designationId => edit(idx, { designationId })} />
                    <TextField label="Ato do Comandante-Geral" value={item.commanderGeneralDesignation} onChange={commanderGeneralDesignation => edit(idx, { commanderGeneralDesignation })} />
                    <Field label="Nível do curso">
                        <select className={styles.input} value={item.level} onChange={e => edit(idx, { level: e.target.value })}>
                            <option value="csp">CSP (4,5%)</option>
                            <option value="cao">CAO (3,5%)</option>
                            <option value="cfo">CFO (2,5%)</option>
                            <option value="cfs">CFS/CAS (2,0%)</option>
                            <option value="cfsd">CFSD (1,0%)</option>
                        </select>
                    </Field>
                    {!isBoard && (
                        <Field label="Atividade">
                            <select className={styles.input} value={'activity' in item ? item.activity : 'elaboracao'} onChange={e => edit(idx, { activity: e.target.value })}>
                                <option value="elaboracao">Elaboração de provas</option>
                                <option value="aplicacao">Aplicação de provas</option>
                                <option value="correcao">Correção de provas</option>
                            </select>
                        </Field>
                    )}
                    <NumberField label="Horas-aula" value={item.hours} onChange={hours => edit(idx, { hours: hours ?? 0 })} />
                    <TextField label="Turno ou atividade (evita contar horas em dobro)" value={item.activitySlotKey} onChange={activitySlotKey => edit(idx, { activitySlotKey })} />
                    <button type="button" className={removeBtn} onClick={() => updateList(items.filter((_, i) => i !== idx))}>Remover</button>
                </div>
            ))}
            <button type="button" className={addBtn} onClick={add}>+ Adicionar {isBoard ? 'banca' : 'comissão'}</button>
        </div>
    );
};
