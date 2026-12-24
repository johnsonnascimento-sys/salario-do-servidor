import React, { useEffect, useId, useMemo, useState } from 'react';
import { AgencyCalculationEngine } from '../../services/agency/engine/AgencyCalculationEngine';
import { resolveMilitaryReferences } from '../../services/agency/engine/modules/militaryPayroll';
import type { IAgencyCalculationParams } from '../../services/agency/engine/types';
import type { ICalculationResult } from '../../services/agency/types';
import { resolveEffectiveConstitutionalCeiling } from '../../services/config/constitutionalCeiling';
import { MilitaryExtraDutyFields, type MilitaryExtraDutyValues } from './MilitaryExtraDutyFields';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { CourtConfig } from '../../types';
import type { MilitaryPayMode, MilitaryPayrollMemory, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { styles } from './styles';

const engine = new AgencyCalculationEngine();
const currentCompetence = () => new Date().toLocaleDateString('sv-SE').slice(0, 7);
const toNumber = (value: string) => {
    const parsed = Number(value.replace(',', '.'));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
};
const percent = (rate: number) => `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

/** Cargos e postos do maior para o menor padrão (o banco não preserva a ordem das chaves). */
function rankOptions(config: CourtConfig) {
    return Object.entries(config.bases?.salario ?? {})
        .map(([cargo, table]) => ({
            cargo,
            label: config.careerCatalog?.cargoLabels?.[cargo] ?? cargo,
            padroes: Object.entries(table).sort(([, a], [, b]) => Number(b) - Number(a)),
        }))
        .filter(group => group.padroes.length)
        .sort((a, b) => Number(b.padroes[0][1]) - Number(a.padroes[0][1]));
}

export const MilitaryCalculator: React.FC<{ courtConfig: CourtConfig }> = ({ courtConfig }) => {
    const id = useId();
    // Sem os tipos do React no projeto, as props chegam como `any`: o tipo é declarado aqui.
    const rules: MilitaryPayrollRules = courtConfig.militaryPayroll!;
    const groups = useMemo(() => rankOptions(courtConfig), [courtConfig]);
    const lowest = groups[groups.length - 1];
    const [competence, setCompetence] = useState(currentCompetence);
    const [rank, setRank] = useState(() => lowest ? `${lowest.cargo}|${lowest.padroes[lowest.padroes.length - 1][0]}` : '');
    const [dependents, setDependents] = useState('0');
    const [hazard, setHazard] = useState(rules.hazard_pay.default_enabled);
    const [medical, setMedical] = useState(rules.medical_assistance.default_enabled);
    const [discounts, setDiscounts] = useState('');
    const [periods, setPeriods] = useState(0);
    const [onHazard, setOnHazard] = useState(rules.service_time?.hazard_in_base_default ?? false);
    const [duty, setDuty] = useState('');
    const [mode, setMode] = useState<MilitaryPayMode>('mensal');
    const [extras, setExtras] = useState<MilitaryExtraDutyValues>({ dutyShifts: 0, delegated: '', mealShift: '', mealShifts: 0 });
    const [outcome, setOutcome] = useState<{ result?: ICalculationResult; error?: string }>({});
    const [cargo, padrao] = rank.split('|');

    const dutyRule = resolveMonth(rules.pro_labore?.versions, competence);
    const functions = rules.pro_labore?.cargos.includes(cargo) ? dutyRule?.functions ?? [] : [];
    const selectedDuty = functions.some(item => item.code === duty) ? duty : '';

    useEffect(() => {
        let cancelled = false;
        setOutcome({});
        const { periodo, tabelaIR } = resolveMilitaryReferences(courtConfig, competence);
        if (periodo === undefined || !tabelaIR) {
            setOutcome({ error: 'Não há tabela cadastrada para esta competência.' });
            return;
        }
        engine.calculateTotal({
            agencyConfig: courtConfig, orgSlug: courtConfig.orgSlug ?? '', competencia: competence, periodo, tabelaIR,
            cargo, padrao, dependents: Math.floor(toNumber(dependents)), discounts: toNumber(discounts), otherDeductions: 0,
            rubricasExtras: [], tipoCalculo: 'comum', manualFerias: false, ferias1_3: 0,
            militaryHazardPay: hazard, militaryMedicalAssistance: medical,
            militaryServicePeriods: periods, militaryServiceOnHazard: onHazard, militaryFunction: selectedDuty || undefined,
            militaryPayMode: mode,
            // Quem não tem direito ao extra não o leva ao motor, mesmo que o campo tenha ficado preenchido.
            militaryDutyShifts: rules.duty_shift?.excluded_padroes.includes(padrao) ? 0 : extras.dutyShifts,
            militaryDelegatedActivity: rules.delegated_activity?.excluded_padroes.includes(padrao) ? 0 : toNumber(extras.delegated),
            militaryMealShift: extras.mealShift, militaryMealShifts: extras.mealShifts,
        } as unknown as IAgencyCalculationParams)
            .then(result => { if (!cancelled) setOutcome({ result }); })
            .catch(error => { if (!cancelled) setOutcome({ error: error instanceof Error ? error.message : 'Não foi possível calcular.' }); });
        return () => { cancelled = true; };
    }, [courtConfig, competence, cargo, padrao, dependents, hazard, medical, discounts, periods, onHazard, selectedDuty, mode, extras]);

    const result = outcome.result;
    const breakdown = result?.breakdown;
    const memory = breakdown?.militaryPayrollMemory as MilitaryPayrollMemory | undefined;
    const tax = result?.incomeTaxMemory?.mensal;
    const [year, month] = competence.split('-').map(Number);
    const ceiling = resolveEffectiveConstitutionalCeiling(
        courtConfig.constitutionalCeilingReference, courtConfig.constitutionalCeilingSubcap, year, month);
    const otherDiscounts = result ? toNumber(discounts) : 0;

    const rows: { label: string; credit?: number; debit?: number }[] = breakdown ? [
        { label: `${breakdown.remunerationModel.baseLabel} (${padrao})`, credit: breakdown.vencimento },
        { label: breakdown.remunerationModel.gratificationLabel, credit: breakdown.gaj },
        { label: rules.pro_labore?.label ?? '', credit: breakdown.proLabore },
        { label: rules.hazard_pay.label, credit: breakdown.insalubridade },
        { label: rules.service_time?.label ?? '', credit: breakdown.quinquenios },
        { label: rules.service_time?.sixth_label ?? '', credit: breakdown.sextaParte },
        { label: memory?.ceiling?.label ?? '', debit: breakdown.abateTeto },
        { label: rules.pension.label, debit: breakdown.pss },
        { label: rules.medical_assistance.label, debit: breakdown.cbpm },
        { label: 'IRRF', debit: breakdown.irrf },
        { label: 'Outros descontos em folha', debit: otherDiscounts },
        ...(memory?.extra?.lines ?? []),
        ...(memory?.duty?.lines ?? []).map(line => ({ label: line.label, credit: line.credit, debit: undefined })),
    ].filter(row => (row.credit ?? row.debit ?? 0) > 0) : [];

    const check = (label: string, checked: boolean, change: (value: boolean) => void) => (
        <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={checked} onChange={event => change(event.target.checked)} />
            <span>{label}</span>
        </label>
    );

    return (
        <div className="grid min-w-0 gap-5 p-4 sm:p-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
            <form className={styles.formSection} onSubmit={event => event.preventDefault()} aria-labelledby={`${id}-title`}>
                <h1 id={`${id}-title`} className={styles.sectionTitle}>Dados do militar</h1>
                <div className="space-y-4">
                    <label className="block">
                        <span className={styles.label}>Competência</span>
                        <input type="month" className={styles.input} value={competence} onChange={event => setCompetence(event.target.value)} />
                    </label>
                    {(rules.thirteenth || rules.vacation) && (
                        <label className="block">
                            <span className={styles.label}>O que calcular</span>
                            <select className={styles.input} value={mode} onChange={event => setMode(event.target.value as MilitaryPayMode)}>
                                <option value="mensal">Mês normal</option>
                                {rules.thirteenth && <option value="natalina_1">Mês + 1ª parte do 13º</option>}
                                {rules.thirteenth && <option value="natalina_2">Mês + 2ª parte do 13º</option>}
                                {rules.vacation && <option value="ferias">Mês + 1/3 de férias</option>}
                            </select>
                        </label>
                    )}
                    <label className="block">
                        <span className={styles.label}>Posto ou graduação</span>
                        <select className={styles.input} value={rank} onChange={event => setRank(event.target.value)}>
                            {groups.map(group => (
                                <optgroup key={group.cargo} label={group.label}>
                                    {group.padroes.map(([name]) => <option key={name} value={`${group.cargo}|${name}`}>{name}</option>)}
                                </optgroup>
                            ))}
                        </select>
                    </label>
                    {functions.length > 0 && (
                        <label className="block">
                            <span className={styles.label}>Função de direção ou comando</span>
                            <select className={styles.input} value={selectedDuty} onChange={event => setDuty(event.target.value)}>
                                <option value="">Sem pro labore</option>
                                {functions.map(item => <option key={item.code} value={item.code}>{item.label} ({percent(item.rate)})</option>)}
                            </select>
                        </label>
                    )}
                    {rules.service_time && (
                        <div>
                            <label className="block">
                                <span className={styles.label}>Quinquênios</span>
                                <select className={styles.input} value={periods} onChange={event => setPeriods(Number(event.target.value))}>
                                    {Array.from({ length: rules.service_time.max_input_periods + 1 }, (_, count) => (
                                        <option key={count} value={count}>{count === 0 ? 'Nenhum (menos de 5 anos)' : `${count} (${count * 5} anos)`}</option>
                                    ))}
                                </select>
                            </label>
                            {periods > 0 && hazard && check('Quinquênio também sobre a insalubridade (só se o holerite mostrar)', onHazard, setOnHazard)}
                        </div>
                    )}
                    <MilitaryExtraDutyFields rules={rules} competence={competence} padrao={padrao} values={extras} onChange={setExtras} />
                    <label className="block">
                        <span className={styles.label}>Dependentes no IR</span>
                        <input type="number" min={0} step={1} inputMode="numeric" className={styles.input}
                            value={dependents} onChange={event => setDependents(event.target.value)} />
                    </label>
                    <div>
                        {check(rules.hazard_pay.label, hazard, setHazard)}
                        {check(rules.medical_assistance.label, medical, setMedical)}
                    </div>
                    <label className="block">
                        <span className={styles.label}>Outros descontos em folha (R$)</span>
                        <input type="text" inputMode="decimal" className={styles.input} placeholder="0,00"
                            value={discounts} onChange={event => setDiscounts(event.target.value)} />
                        <span className="mt-1 block text-body-xs text-neutral-600 dark:text-neutral-400">Consignados e similares. Não reduzem o IR.</span>
                    </label>
                </div>
            </form>

            <div className="min-w-0 space-y-4">
                {outcome.error && (
                    <p role="alert" className="rounded-xl border border-error-300 bg-error-50 p-4 text-body text-error-700 dark:border-error-800 dark:bg-error-900/20 dark:text-error-300">
                        {outcome.error}
                    </p>
                )}
                {result && (
                    <section className={styles.card} aria-labelledby={`${id}-payslip`}>
                        <h2 id={`${id}-payslip`} className={styles.sectionTitle}>Holerite estimado</h2>
                        <p role="status" className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                            <span className="text-body font-semibold text-neutral-700 dark:text-neutral-200">Líquido</span>
                            <strong className="font-mono text-h3 tabular-nums text-brand-ink dark:text-white">{formatCurrency(result.netSalary)}</strong>
                        </p>
                        <table className="w-full text-body-sm">
                            <thead>
                                <tr className="border-b border-neutral-300 text-left dark:border-neutral-700">
                                    <th scope="col" className="py-2 pr-2">Rubrica</th>
                                    <th scope="col" className="py-2 pr-2 text-right">Rendimentos</th>
                                    <th scope="col" className="py-2 text-right">Descontos</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map(row => (
                                    <tr key={row.label} className="border-b border-neutral-200/80 dark:border-neutral-800">
                                        <th scope="row" className="py-2 pr-2 text-left font-normal">{row.label}</th>
                                        <td className="py-2 pr-2 text-right font-mono tabular-nums">{row.credit ? formatCurrency(row.credit) : ''}</td>
                                        <td className="py-2 text-right font-mono tabular-nums text-error-700 dark:text-error-300">{row.debit ? formatCurrency(row.debit) : ''}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="font-bold">
                                    <th scope="row" className="py-2 pr-2 text-left">Total</th>
                                    <td className="py-2 pr-2 text-right font-mono tabular-nums">{formatCurrency(result.totalGross ?? 0)}</td>
                                    <td className="py-2 text-right font-mono tabular-nums">{formatCurrency(result.totalDeductions)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </section>
                )}
                {result && memory && tax && (
                    <details className={`${styles.formSection} text-body-sm`}>
                        <summary className="min-h-11 cursor-pointer font-bold">Memória de cálculo e fontes</summary>
                        <ul className="mt-3 space-y-2">
                            <li>{memory.pension.label}: {percent(memory.pension.rate)} sobre {formatCurrency(memory.pension.base)}. <a className="underline" href={memory.pension.source} target="_blank" rel="noreferrer">Norma</a></li>
                            {memory.medicalAssistance.amount > 0 && <li>{memory.medicalAssistance.label}: {percent(memory.medicalAssistance.rate)} sobre {formatCurrency(memory.medicalAssistance.base)}. <a className="underline" href={memory.medicalAssistance.source} target="_blank" rel="noreferrer">Norma</a></li>}
                            {memory.hazardPay.amount > 0 && <li>{memory.hazardPay.label}: valor fixo de {formatCurrency(memory.hazardPay.amount)}. <a className="underline" href={memory.hazardPay.source} target="_blank" rel="noreferrer">Norma</a></li>}
                            {memory.proLabore && <li>{memory.proLabore.label}: {percent(memory.proLabore.rate)} do padrão. <a className="underline" href={memory.proLabore.source} target="_blank" rel="noreferrer">Norma</a></li>}
                            {memory.serviceTime && <li>{memory.serviceTime.label}: {memory.serviceTime.periods} × {percent(memory.serviceTime.rate)} sobre {formatCurrency(memory.serviceTime.base)}. <a className="underline" href={memory.serviceTime.source} target="_blank" rel="noreferrer">Norma</a></li>}
                            {memory.serviceTime && memory.serviceTime.sixthAmount > 0 && <li>{memory.serviceTime.sixthLabel}: um sexto de {formatCurrency(memory.serviceTime.sixthBase)}.{memory.serviceTime.hazardInSixth ? ' A lei não cita a insalubridade nessa base; a folha pública a inclui.' : ''}</li>}
                            {memory.extra && <li>{memory.extra.label}: {memory.extra.notes.join(' ')} <a className="underline" href={memory.extra.source} target="_blank" rel="noreferrer">Norma</a></li>}
                            {memory.duty && <li>Extras do mês: {memory.duty.notes.join(' ')} {memory.duty.sources.map(item => <a key={item.source} className="underline mr-2" href={item.source} target="_blank" rel="noreferrer">{item.label}</a>)}</li>}
                            {memory.ceiling && <li>{memory.ceiling.label}: parcelas mensais de {formatCurrency(memory.ceiling.base)}, teto de {formatCurrency(memory.ceiling.limit)}, abate de {formatCurrency(memory.ceiling.amount)}.{memory.ceiling.excluded.length > 0 ? ` Ficaram fora da soma: ${memory.ceiling.excluded.join('; ')}.` : ''} <a className="underline" href={memory.ceiling.source} target="_blank" rel="noreferrer">Norma</a></li>}
                            <li>IRRF: base de {formatCurrency(tax.baseCalculo)}, alíquota de {percent(tax.aliquotaFaixa)}, redutor de {formatCurrency(tax.redutorValor)}.</li>
                            {ceiling && <li>Teto: {formatCurrency(ceiling.amount)}{ceiling.subcapLabel ? `, ${ceiling.subcapLabel}` : ''}.</li>}
                        </ul>
                    </details>
                )}
                {ceiling && !memory?.ceiling && (breakdown?.base ?? 0) > ceiling.amount && (
                    <p role="alert" className="rounded-xl border border-warning-300 bg-warning-50 p-4 text-body-sm text-warning-800 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-200">
                        A remuneração do mês passa do teto de {formatCurrency(ceiling.amount)}. O abate-teto da PM ainda não está ativado.
                    </p>
                )}
                <p className="rounded-xl border border-warning-300 bg-warning-50 p-4 text-body-sm text-warning-800 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-200">
                    Simulação em preparação, ainda sem conferência com holerite real. Alíquota da previdência, base de incidência e valor da insalubridade estão a conferir.
                </p>
            </div>
        </div>
    );
};
