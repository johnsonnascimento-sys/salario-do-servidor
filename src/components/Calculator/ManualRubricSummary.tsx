import React from 'react';
import type { Rubrica, RubricaTaxDetail } from '../../types';
import type { PensionParticipation } from '../../types/pension';
import { formatCurrency } from '../../utils/calculations';
import type { PresetGrossLine } from './dynamicPayrollForm.helpers';

interface ManualRubricSummaryOptions {
    calculationReady: boolean;
    rubricasTax?: Record<string, RubricaTaxDetail>;
    pensionMode: 'rpps' | 'rgps' | 'external';
    funprespParticipacao: PensionParticipation;
    irEaCurrentYearKeys?: string[];
    irEaEntryTax?: Record<string, number>;
}

export function getManualRubricLines(rubrica: Rubrica, index: number, {
    calculationReady, rubricasTax, pensionMode, funprespParticipacao, irEaCurrentYearKeys, irEaEntryTax
}: ManualRubricSummaryOptions): PresetGrossLine[] {
    const valor = Number(rubrica.valor) || 0;
    if (rubrica.tipo === 'D') {
        return [{ label: 'Total do desconto', value: valor, isDiscount: true }];
    }

    const label = (rubrica.descricao || '').trim() || `Crédito #${index + 1}`;
    const tax = calculationReady ? rubricasTax?.[rubrica.id] : undefined;
    const sharedPension = Boolean(
        rubrica.incideFunpresp &&
        (rubrica.funprespCompetenciaSeparada || funprespParticipacao !== 'nao')
    );
    const sharedHistoricalPss = Boolean(rubrica.pssCompetenciaSeparada);
    const sharedInss = pensionMode === 'rgps' && rubrica.incideINSS === true;
    const lines: PresetGrossLine[] = [
        { label: `${label} Bruto`, value: valor }
    ];

    if (tax) {
        const isRra = rubrica.isEA && !irEaCurrentYearKeys?.includes(`rubrica:${rubrica.id}`);
        const ir = isRra ? (irEaEntryTax?.[`rubrica:${rubrica.id}`] ?? 0) : tax.ir;
        if (ir > 0) {
            const irLabel = isRra ? `Desconto IR-EA (${label})` : `Desconto IR (${label})`;
            lines.push({ label: irLabel, value: ir, isDiscount: true });
            if (!isRra && tax.irMarginal !== undefined && Math.abs(tax.irMarginal - ir) > 0.001) {
                lines.push({ label: `Acréscimo efetivo no IR da folha (${label})`, value: tax.irMarginal, isDiscount: false });
            }
        }
        if (tax.pss > 0 && !sharedHistoricalPss) {
            lines.push({ label: `Desconto PSS (${label})`, value: tax.pss, isDiscount: true });
        }
        if (!sharedPension && !sharedHistoricalPss && !sharedInss && !(tax.funpresp > 0)) {
            lines.push({ label: `${label} Líquido`, value: tax.liquido, cardAmount: 'net' });
        }
    } else if (calculationReady && !sharedInss) {
        lines.push({ label: `${label} Líquido`, value: valor });
    }

    return lines;
}

interface ManualRubricNoticesProps extends Pick<ManualRubricSummaryOptions,
    'calculationReady' | 'rubricasTax' | 'pensionMode' | 'funprespParticipacao'> {
    rubrica: Rubrica;
    fixedTitle?: string;
    distributedValue: number;
    goToHistoricalPension: () => void;
}

export function ManualRubricNotices({ rubrica, fixedTitle, distributedValue, goToHistoricalPension,
    calculationReady, rubricasTax, pensionMode, funprespParticipacao }: ManualRubricNoticesProps) {
    const isCredito = rubrica.tipo === 'C';
    return (
        <>
            {pensionMode === 'rgps' && rubrica.tipo === 'C' && rubrica.incideINSS && <p className="text-body-xs text-neutral-600 dark:text-neutral-300">
                A contribuição ao INSS é apurada em conjunto na folha. Confira o desconto total no resultado.
            </p>}
            {pensionMode === 'rpps' && (rubrica.pssCompetenciaSeparada || (rubrica.incideFunpresp && rubrica.funprespCompetenciaSeparada)) && (
                <div className="text-body-xs text-neutral-600 dark:text-neutral-300">
                    <p>Apuração por competência: {formatCurrency(distributedValue)} de {formatCurrency(Number(rubrica.valor) || 0)} distribuídos.</p>
                    {!calculationReady && <p>A distribuição, por si só, não conclui a apuração previdenciária.</p>}
                    {!fixedTitle && <a className="font-semibold underline" href="#pension-retro-form" onClick={goToHistoricalPension}>Apurar por competência</a>}
                </div>
            )}

            {pensionMode === 'rpps' && rubrica.incideFunpresp && !rubrica.funprespCompetenciaSeparada && funprespParticipacao !== 'nao' && (
                <p className="text-body-xs text-neutral-600 dark:text-neutral-300">
                    {isCredito ? 'Esta rubrica integra a base compartilhada da Funpresp mensal.' : 'Esta rubrica reduz a base compartilhada da Funpresp mensal.'}
                    {' '}Confira a contribuição no resumo previdenciário.
                </p>
            )}

            {pensionMode === 'rpps' && rubrica.tipo === 'C' && (rubrica.pssCompetenciaSeparada || (rubrica.incideFunpresp &&
                (rubrica.funprespCompetenciaSeparada || funprespParticipacao !== 'nao'))) && (
                <p className="text-body-xs text-neutral-600 dark:text-neutral-300">
                    Líquido individual não apurado: consulte as contribuições previdenciárias no resumo compartilhado.
                </p>
            )}

            {rubrica.tipo === 'C' && (!fixedTitle || rubrica.valor > 0) && !calculationReady && (
                <p role="status" className="text-body-xs text-neutral-600 dark:text-neutral-300">
                    Resumo de descontos e líquido indisponível enquanto o cálculo não for concluído.
                </p>
            )}

            {rubrica.tipo === 'C' && (!fixedTitle || rubrica.valor > 0) && calculationReady && (!rubricasTax?.[rubrica.id] || (rubricasTax[rubrica.id].funpresp > 0)) && (
                <p role="status" className="text-body-xs text-neutral-600 dark:text-neutral-300">
                    Líquido individual indisponível para esta rubrica. Confira o cálculo atualizado da folha.
                </p>
            )}
        </>
    );
}
