import React, { useId } from 'react';
import type { ICalculationResult } from '../../services/agency/types';
import type { MilitaryPayrollMemory } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import type { MilitaryPayslipRow } from './militaryPayslipRows';
import { styles } from './styles';

interface Props {
    result?: ICalculationResult;
    rows: MilitaryPayslipRow[];
    ceiling?: { amount: number; subcapLabel?: string };
    notes: string;
}

export const percent = (rate: number) => `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

/** Holerite estimado, memória de cálculo com as fontes e observações. */
export const MilitaryResultStep: React.FC<Props> = (props: Props) => {
    const { result, rows, ceiling, notes } = props;
    const id = useId();
    const memory = result?.breakdown?.militaryPayrollMemory as MilitaryPayrollMemory | undefined;
    const tax = result?.incomeTaxMemory?.mensal;

    return (
        <div className="min-w-0 space-y-4">
            {result && (
                <section className={styles.card} aria-labelledby={`${id}-payslip`}>
                    <h3 id={`${id}-payslip`} className={styles.sectionTitle}>Holerite estimado</h3>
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
            {notes.trim() && (
                <section className={styles.formSection} aria-labelledby={`${id}-notes`}>
                    <h3 id={`${id}-notes`} className="text-h5 font-bold text-brand-ink dark:text-white">Observações / Notas</h3>
                    <p className="mt-2 whitespace-pre-wrap break-words text-body">{notes}</p>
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
        </div>
    );
};
