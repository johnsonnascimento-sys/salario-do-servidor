import React from 'react';
import type {
    MilitaryDejemLeaveStatus,
    MilitaryDelegatedAgreementInput,
    MilitaryExtraDuty,
    MilitaryInputs,
    MilitaryPayrollRules,
} from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { toPositiveNumber } from './dynamicPayrollForm.helpers';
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
                        Crédito até o {dutyRule.credit_window_months ?? 2}º mês seguinte.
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
    inputs: MilitaryInputs;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

/** Editor de Atividade Delegada: valor informado por município/fonte ou tabela exclusiva da Capital SP. */
export const MilitaryDelegatedEditor: React.FC<DelegatedEditorProps> = ({ inputs, onChange }) => {
    const primary: MilitaryDelegatedAgreementInput = inputs.delegatedAgreements?.[0] ?? {
        municipality: inputs.delegatedMunicipality ?? '',
        sourcePayer: inputs.delegatedSourcePayer ?? '',
        mode: 'informed',
        informedAmount: inputs.delegatedActivity ?? 0,
    };

    const updatePrimary = (patch: Partial<MilitaryDelegatedAgreementInput>) => {
        const next: MilitaryDelegatedAgreementInput = { ...primary, ...patch };
        if (next.mode === 'capital_sp') {
            next.municipality = 'São Paulo (Capital)';
            next.municipalityCode = '3550308';
        }
        onChange({
            delegatedAgreements: [next],
            delegatedActivity: next.mode === 'informed' ? next.informedAmount ?? 0 : 0,
            delegatedMunicipality: next.municipality,
            delegatedSourcePayer: next.sourcePayer,
        });
    };

    const hours = primary.capitalHours ?? {};

    return (
        <div className="space-y-4">
            <label className="block">
                <span className={styles.label}>Modalidade de lançamento</span>
                <select
                    className={styles.input}
                    value={primary.mode}
                    onChange={ev => updatePrimary({ mode: ev.target.value as 'informed' | 'capital_sp' })}
                >
                    <option value="informed">Valor informado por município/convênio</option>
                    <option value="capital_sp">São Paulo (Capital) — tabela municipal (Leis 14.977/2009 e 18.038/2023)</option>
                </select>
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block">
                    <span className={styles.label}>Município</span>
                    <input
                        type="text"
                        className={styles.input}
                        disabled={primary.mode === 'capital_sp'}
                        value={primary.mode === 'capital_sp' ? 'São Paulo (Capital)' : primary.municipality}
                        onChange={ev => updatePrimary({ municipality: ev.target.value })}
                    />
                </label>
                <label className="block">
                    <span className={styles.label}>Fonte pagadora</span>
                    <input
                        type="text"
                        className={styles.input}
                        placeholder="Prefeitura / Convênio"
                        value={primary.sourcePayer ?? ''}
                        onChange={ev => updatePrimary({ sourcePayer: ev.target.value })}
                    />
                </label>
            </div>
            {primary.mode === 'informed' ? (
                <label className="block">
                    <span className={styles.label}>Total no mês (R$)</span>
                    <input
                        type="number"
                        min={0}
                        step="0.01"
                        inputMode="decimal"
                        className={styles.input}
                        placeholder="0,00"
                        value={primary.informedAmount || ''}
                        onChange={ev => updatePrimary({ informedAmount: toPositiveNumber(ev.target.value) })}
                    />
                </label>
            ) : (
                <div className="grid grid-cols-2 gap-3">
                    {([
                        ['comum', 'Comum (0%)'],
                        ['noturna', 'Noturna 22h–6h (+20%)'],
                        ['estrategica', 'Estratégica (+30%)'],
                        ['simultanea', 'Simultânea (+50%)'],
                    ] as const).map(([key, label]) => (
                        <label key={key} className="block">
                            <span className={styles.label}>{label}</span>
                            <input
                                type="number"
                                min={0}
                                max={96}
                                step={1}
                                className={styles.input}
                                value={hours[key] ?? 0}
                                onChange={ev => updatePrimary({ capitalHours: { ...hours, [key]: toPositiveNumber(ev.target.value) } })}
                            />
                        </label>
                    ))}
                </div>
            )}
            <label className={styles.checkboxLabel}>
                <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={Boolean(primary.localRuleExtendedConfirmed)}
                    onChange={ev => updatePrimary({ localRuleExtendedConfirmed: ev.target.checked })}
                />
                <span>Regra local comprovada autorizando até 12 h/dia e 96 h/mês</span>
            </label>
            <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                Ausência de retenção municipal não presume isenção. Confira o convênio/portaria vigente e considere possível ajuste anual no IRPF.
            </p>
        </div>
    );
};
