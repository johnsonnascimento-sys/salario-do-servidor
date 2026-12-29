import React from 'react';
import type {
    MilitaryDejemLeaveStatus,
    MilitaryDelegatedAgreementInput,
    MilitaryExtraDuty,
    MilitaryInputs,
    MilitaryPayrollRules,
} from '../../types/militaryPayroll';
import { formatPercent } from '../../services/agency/engine/modules/militaryRules';
import { formatCurrency } from '../../utils/calculations';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
import { CheckField, Field, NumberField, TextField } from './MilitaryFields';
import { styles } from './styles';

interface DejemEditorProps {
    inputs: MilitaryInputs;
    dutyRule?: NonNullable<MilitaryPayrollRules['duty_shift']>['versions'][number];
    dejemImpact?: MilitaryExtraDuty['dejemTaxImpact'];
    onChange: (change: Partial<MilitaryInputs>) => void;
}

/** Editor detalhado da DEJEM: turnos, mês do serviço, situação funcional e exceção judicial de IRRF. */
export const MilitaryDejemEditor: React.FC<DejemEditorProps> = ({ inputs, dutyRule, dejemImpact, onChange }) => {
    if (!dutyRule) {
        return <p className="text-body-sm text-neutral-600 dark:text-neutral-400">Sem regra cadastrada para esta competência.</p>;
    }
    return (
        <div className="space-y-4">
            <label className="block">
                <span className={styles.label}>Turnos no mês (até {dutyRule.max_shifts})</span>
                <input
                    type="number"
                    min={0}
                    max={dutyRule.max_shifts}
                    step={1}
                    className={styles.input}
                    value={inputs.dutyShifts ?? 0}
                    onChange={ev => onChange({ dutyShifts: Math.min(dutyRule.max_shifts, Math.floor(toPositiveNumber(ev.target.value))) })}
                />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                    <span className={styles.label}>Mês do serviço (AAAA-MM)</span>
                    <input
                        type="month"
                        className={styles.input}
                        value={inputs.dutyServiceCompetence ?? ''}
                        onChange={ev => onChange({ dutyServiceCompetence: ev.target.value || undefined })}
                    />
                    <span className="mt-1 block text-body-xs text-neutral-500 dark:text-neutral-400">
                        Crédito até o {dutyRule.credit_window_months}º mês seguinte.
                    </span>
                </label>
                <label className="block">
                    <span className={styles.label}>Situação no mês</span>
                    <select
                        className={styles.input}
                        value={inputs.dutyLeaveStatus ?? 'em_servico'}
                        onChange={ev => onChange({ dutyLeaveStatus: ev.target.value as MilitaryDejemLeaveStatus })}
                    >
                        <option value="em_servico">Em serviço ordinário</option>
                        <option value="licenca_premio">Licença-prêmio (permitida)</option>
                        <option value="outro_afastamento">Outro afastamento (vedada)</option>
                    </select>
                </label>
            </div>
            <label className="block">
                <span className={styles.label}>Fonte pagadora</span>
                <input
                    type="text"
                    className={styles.input}
                    placeholder="Estado de São Paulo"
                    value={inputs.dutySourcePayer ?? ''}
                    onChange={ev => onChange({ dutySourcePayer: ev.target.value || undefined })}
                />
            </label>
            <label className={styles.checkboxLabel}>
                <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={Boolean(inputs.dutyTaxExemptJudicial)}
                    onChange={ev => onChange({ dutyTaxExemptJudicial: ev.target.checked })}
                />
                <span>Exceção individual judicial afastando IRRF sobre a DEJEM</span>
            </label>
            <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                Regra ordinária: tributada no IRRF mensal (sem SPPREV e sem CBPM) conforme <strong>PUIL 022/TJSP</strong>. A ADI 7436 não decide diretamente o IR e o rejulgamento do Órgão Especial do TJSP de 09/09/2026 não isentou o imposto federal.
            </p>
            {dejemImpact && (
                <div className="rounded-xl border border-brand-blue/20 bg-brand-blue/5 p-3 text-body-xs text-neutral-700 dark:border-brand-sky/25 dark:bg-brand-sky/10 dark:text-neutral-200">
                    <p className="font-semibold text-brand-ink dark:text-white">Efeito incremental no IRRF mensal</p>
                    {dejemImpact.judicialExemption ? (
                        <p className="mt-1">Exceção judicial marcada: acréscimo de IRRF R$ 0,00 · ganho líquido {formatCurrency(dejemImpact.deltaNet)}.</p>
                    ) : (
                        <p className="mt-1">
                            Bruto: {formatCurrency(dejemImpact.dejemGross)} · IRRF {formatCurrency(dejemImpact.irrfWithoutDejem)} → {formatCurrency(dejemImpact.irrfWithDejem)} (+{formatCurrency(dejemImpact.deltaIrrf)} já integrado, sem segundo desconto) · Redutor {formatCurrency(dejemImpact.redutorWithoutDejem)} → {formatCurrency(dejemImpact.redutorWithDejem)} · Ganho líquido: <strong>{formatCurrency(dejemImpact.deltaNet)}</strong>.
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};

interface DelegatedEditorProps {
    config?: MilitaryPayrollRules['delegated_activity'];
    inputs: MilitaryInputs;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

/** Editor de Atividade Delegada: um ou mais convênios, por valor informado ou pela tabela da Capital SP. */
export const MilitaryDelegatedEditor: React.FC<DelegatedEditorProps> = ({ config, inputs, onChange }) => {
    const capital = config?.capital_sp;
    const hourTypes = ([['comum', 'Comum'], ['noturna', `Noturna${capital ? ` ${capital.night_window}` : ''}`], ['estrategica', 'Estratégica'], ['simultanea', 'Simultânea']] as const)
        .map(([key, name]) => {
            const multiplier = capital?.multipliers[key];
            const extra = multiplier === undefined ? undefined : multiplier - 1;
            return [key, extra === undefined ? name : `${name} (${extra > 0 ? '+' : ''}${formatPercent(extra)})`] as const;
        });
    const items: MilitaryDelegatedAgreementInput[] = inputs.delegatedAgreements?.length
        ? inputs.delegatedAgreements
        : [{
            municipality: inputs.delegatedMunicipality ?? '',
            sourcePayer: inputs.delegatedSourcePayer ?? '',
            mode: 'informed',
            informedAmount: inputs.delegatedActivity ?? 0,
        }];

    const save = (next: MilitaryDelegatedAgreementInput[]) => onChange({
        delegatedAgreements: next,
        delegatedActivity: next.reduce((sum, item) => sum + (item.mode === 'informed' ? item.informedAmount ?? 0 : 0), 0),
        delegatedMunicipality: next[0]?.municipality,
        delegatedSourcePayer: next[0]?.sourcePayer,
    });

    const update = (idx: number, patch: Partial<MilitaryDelegatedAgreementInput>) => save(items.map((item, i) => {
        if (i !== idx) return item;
        const next = { ...item, ...patch };
        if (next.mode === 'capital_sp') {
            next.municipality = 'São Paulo (Capital)';
            next.municipalityCode = '3550308';
        }
        return next;
    }));

    return (
        <div className="space-y-4">
            {items.map((item, idx) => {
                const hours = item.capitalHours ?? {};
                return (
                    <div key={idx} className="space-y-3 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700">
                        <Field label="Modalidade de lançamento">
                            <select className={styles.input} value={item.mode} onChange={ev => update(idx, { mode: ev.target.value as 'informed' | 'capital_sp' })}>
                                <option value="informed">Valor informado por município/convênio</option>
                                <option value="capital_sp">São Paulo (Capital) — tabela municipal (Leis 14.977/2009 e 18.038/2023)</option>
                            </select>
                        </Field>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <TextField label="Município" value={item.municipality} onChange={municipality => update(idx, { municipality })} />
                            <TextField label="Fonte pagadora" value={item.sourcePayer} onChange={sourcePayer => update(idx, { sourcePayer })} />
                            {item.mode === 'informed' ? (
                                <>
                                    <NumberField label="Total no mês (R$)" kind="money" value={item.informedAmount || undefined} onChange={informedAmount => update(idx, { informedAmount })} />
                                    <NumberField label="Horas no mês" kind="hours" value={item.monthlyHours} onChange={monthlyHours => update(idx, { monthlyHours })} />
                                </>
                            ) : (
                                hourTypes.map(([key, label]) => (
                                    <NumberField key={key} label={label} kind="hours" value={hours[key]} onChange={value => update(idx, { capitalHours: { ...hours, [key]: value ?? 0 } })} />
                                ))
                            )}
                            <NumberField label="Maior jornada em um dia (h)" kind="hours" value={item.dailyHours} onChange={dailyHours => update(idx, { dailyHours })} />
                            <NumberField label="IR retido pelo município (R$)" kind="money" value={item.withheldIncomeTax} onChange={withheldIncomeTax => update(idx, { withheldIncomeTax })} />
                        </div>
                        <CheckField
                            label={`Regra local comprovada autorizando ${config ? `até ${config.extended_max_daily_hours} h/dia e ${config.extended_max_monthly_hours} h/mês` : 'jornada maior'}`}
                            checked={item.localRuleExtendedConfirmed}
                            onChange={localRuleExtendedConfirmed => update(idx, { localRuleExtendedConfirmed })}
                        />
                        {items.length > 1 && (
                            <button type="button" className="text-body-xs font-semibold text-error-700 hover:underline dark:text-error-400" onClick={() => save(items.filter((_, i) => i !== idx))}>
                                Remover convênio
                            </button>
                        )}
                    </div>
                );
            })}
            <button
                type="button"
                className="inline-flex min-h-9 items-center rounded-lg border border-brand-blue/40 bg-brand-blue/5 px-3 py-1.5 text-body-xs font-semibold text-brand-blue hover:bg-brand-blue hover:text-white dark:border-brand-sky/40 dark:text-brand-sky"
                onClick={() => save([...items, { municipality: '', sourcePayer: '', mode: 'informed', informedAmount: 0 }])}
            >
                + Adicionar convênio
            </button>
            <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                Ausência de retenção municipal não presume isenção. Confira o convênio/portaria vigente e considere possível ajuste anual no IRPF.
            </p>
        </div>
    );
};
