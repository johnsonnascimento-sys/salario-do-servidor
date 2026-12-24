import React from 'react';
import type {
    MilitaryInputs,
    MilitaryRepresentationEntryInput,
    MilitaryRepresentationKind,
    MilitaryRepresentationOrgan,
    MilitaryResultsBonusInput,
    MilitaryTeachingClassInput,
    MilitaryTeachingLevel,
    MilitaryTravelDailyInput,
    MilitaryTravelDestinationTier,
} from '../../types/militaryPayroll';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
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
                        <input className={styles.input} placeholder="Ato oficial" value={item.act} onChange={e => patch(idx, { act: e.target.value })} />
                        <input className={styles.input} placeholder="Início (AAAA-MM-DD)" value={item.periodStart} onChange={e => patch(idx, { periodStart: e.target.value })} />
                        {item.organ === 'executivo' && item.mode === 'automatic' && (
                            <input className={styles.input} placeholder="Grupo (I a XVII)" value={item.executiveGroup ?? ''} onChange={e => patch(idx, { executiveGroup: e.target.value })} />
                        )}
                        {(item.mode === 'informed' || item.organ === 'mpsp') && (
                            <input type="number" min={0} step="0.01" className={styles.input} placeholder="Valor informado (R$)" value={item.informedAmount ?? ''} onChange={e => patch(idx, { mode: 'informed', informedAmount: toPositiveNumber(e.target.value) })} />
                        )}
                    </div>
                    <label className={styles.checkboxLabel}>
                        <input type="checkbox" className={styles.checkbox} checked={item.spprevIncluded === true} onChange={e => patch(idx, { spprevIncluded: e.target.checked })} />
                        <span>Incluir na base da SPPREV (premissa explícita)</span>
                    </label>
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
                    <input className={styles.input} placeholder="Data (AAAA-MM-DD)" value={item.date} onChange={e => patch(idx, { date: e.target.value })} />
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
                    <input className={styles.input} placeholder="Data (AAAA-MM-DD)" value={item.date} onChange={e => updateList(items.map((it, i) => (i === idx ? { ...it, date: e.target.value } : it)))} />
                    <input className={styles.input} placeholder="Certame" value={item.examName} onChange={e => updateList(items.map((it, i) => (i === idx ? { ...it, examName: e.target.value } : it)))} />
                    <input className={styles.input} placeholder="ID da designação" value={item.designationId} onChange={e => updateList(items.map((it, i) => (i === idx ? { ...it, designationId: e.target.value } : it)))} />
                    <input className={styles.input} placeholder="Ato do Comandante-Geral" value={item.commanderGeneralDesignation} onChange={e => updateList(items.map((it, i) => (i === idx ? { ...it, commanderGeneralDesignation: e.target.value } : it)))} />
                    <input type="number" min={0} step="1" className={styles.input} placeholder="Horas-aula" value={item.hours} onChange={e => updateList(items.map((it, i) => (i === idx ? { ...it, hours: toPositiveNumber(e.target.value) } : it)))} />
                    <button type="button" className={removeBtn} onClick={() => updateList(items.filter((_, i) => i !== idx))}>Remover</button>
                </div>
            ))}
            <button type="button" className={addBtn} onClick={add}>+ Adicionar {isBoard ? 'banca' : 'comissão'}</button>
        </div>
    );
};

export const MilitaryResultsBonusEditor: React.FC<{
    inputs: MilitaryInputs;
    onChange: (change: Partial<MilitaryInputs>) => void;
}> = ({ inputs, onChange }) => {
    const items = inputs.resultsBonuses ?? [];
    const patch = (idx: number, next: Partial<MilitaryResultsBonusInput>) => {
        onChange({ resultsBonuses: items.map((it, i) => (i === idx ? { ...it, ...next } : it)) });
    };
    const add = () => {
        onChange({
            resultsBonuses: [
                ...items,
                { id: newId('br'), evaluatedYear: 2025, bimester: 1, mode: 'ubvs', informedUbvs: 20, effectiveDaysRatio: 1 },
            ],
        });
    };
    return (
        <div className="space-y-3">
            {items.map((item, idx) => (
                <div key={item.id} className="grid gap-2 rounded-xl border border-neutral-200 p-3 sm:grid-cols-2 dark:border-neutral-700">
                    <input type="number" className={styles.input} placeholder="Exercício avaliado" value={item.evaluatedYear} onChange={e => patch(idx, { evaluatedYear: toPositiveNumber(e.target.value) })} />
                    <input type="number" min={1} max={6} className={styles.input} placeholder="Bimestre (1-6)" value={item.bimester} onChange={e => patch(idx, { bimester: toPositiveNumber(e.target.value) })} />
                    <input type="number" min={0} step="0.01" className={styles.input} placeholder="UBVs informadas" value={item.informedUbvs ?? ''} onChange={e => patch(idx, { mode: 'ubvs', informedUbvs: toPositiveNumber(e.target.value) })} />
                    <input type="number" min={0} max={1} step="0.01" className={styles.input} placeholder="Participação (0 a 1)" value={item.effectiveDaysRatio} onChange={e => patch(idx, { effectiveDaysRatio: Number(e.target.value) || 0 })} />
                    <button type="button" className={removeBtn} onClick={() => onChange({ resultsBonuses: items.filter((_, i) => i !== idx) })}>Remover</button>
                </div>
            ))}
            <button type="button" className={addBtn} onClick={add}>+ Adicionar cota de BR</button>
        </div>
    );
};

export const MilitaryTravelDailiesEditor: React.FC<{
    inputs: MilitaryInputs;
    onChange: (change: Partial<MilitaryInputs>) => void;
}> = ({ inputs, onChange }) => {
    const items = inputs.travelDailies ?? [];
    const patch = (idx: number, next: Partial<MilitaryTravelDailyInput>) => {
        onChange({ travelDailies: items.map((it, i) => (i === idx ? { ...it, ...next } : it)) });
    };
    const add = () => {
        onChange({
            travelDailies: [
                ...items,
                { id: newId('viagem'), destination: '', destinationTier: 'df_manaus', overnights: 1 },
            ],
        });
    };
    return (
        <div className="space-y-3">
            {items.map((item, idx) => (
                <div key={item.id} className="grid gap-2 rounded-xl border border-neutral-200 p-3 sm:grid-cols-2 dark:border-neutral-700">
                    <input className={styles.input} placeholder="Destino" value={item.destination} onChange={e => patch(idx, { destination: e.target.value })} />
                    <select className={styles.input} value={item.destinationTier} onChange={e => patch(idx, { destinationTier: e.target.value as MilitaryTravelDestinationTier })}>
                        <option value="df_manaus">DF / Manaus (+100%)</option>
                        <option value="capitais_80">Capitais 80% (+80%)</option>
                        <option value="outras_capitais_70">Outras capitais (+70%)</option>
                        <option value="municipio_grande_50">Município ≥200k e ≥70km (+50%)</option>
                        <option value="base_0">Sem acréscimo (0%)</option>
                    </select>
                    <input type="number" min={0} step="1" className={styles.input} placeholder="Pernoites" value={item.overnights} onChange={e => patch(idx, { overnights: toPositiveNumber(e.target.value) })} />
                    <label className={styles.checkboxLabel}>
                        <input type="checkbox" className={styles.checkbox} checked={Boolean(item.governorOrViceSupport)} onChange={e => patch(idx, { governorOrViceSupport: e.target.checked })} />
                        <span>Apoio ao Governador/Vice (+25%)</span>
                    </label>
                    <button type="button" className={removeBtn} onClick={() => onChange({ travelDailies: items.filter((_, i) => i !== idx) })}>Remover</button>
                </div>
            ))}
            <button type="button" className={addBtn} onClick={add}>+ Adicionar viagem</button>
        </div>
    );
};
