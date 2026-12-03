import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { CalculatorState } from '../../../types';
import type { OccupationalPayInput } from '../../../types/occupationalPay';
import { IR_OPTIONS, IR_SUMMARY, PSS_OPTIONS, TaxAdjustmentPanel, TaxChoices } from '../TaxAdjustmentPanel';

const dangerIrOptions = IR_OPTIONS.map(option => ({ ...option, disabled: option.value !== 'mensal' }));
const dangerPssOptions = PSS_OPTIONS.map(option => ({ ...option, disabled: option.value !== 'excluir' }));

interface Props {
    state: CalculatorState;
    update: (field: 'occupationalPayEntries', value: CalculatorState['occupationalPayEntries']) => void;
    entryId: string;
    styles: { checkbox: string; checkboxLabel: string };
}

export function DangerPayCard({ state, update, entryId, styles }: Props) {
    const [taxOpen, setTaxOpen] = React.useState(false);
    const entries = state.occupationalPayEntries ?? [];
    const entry = entries.find(item => item.id === entryId && item.modality === 'danger');
    const memory = state.occupationalPayMemories?.find(item => item.entryId === entryId);
    if (!entry) return <p role="status">Lançamento de periculosidade não vinculado. Remova e adicione o cartão novamente.</p>;
    const edit = (patch: Partial<OccupationalPayInput>) =>
        update('occupationalPayEntries', entries.map(item => item.id === entryId ? { ...item, ...patch } : item));
    const participates = state.funprespParticipacao !== 'nao' || state.funprespFacul > 0 || (state.funprespFaculValor ?? 0) > 0;
    const irRegime = entry.tax === 'excluir' ? 'excluir' : entry.competenciasEA !== undefined ? 'rra' : entry.tax ?? 'mensal';

    return <div className="space-y-3">
        <TaxAdjustmentPanel open={taxOpen} onToggle={setTaxOpen}
            summary={`${IR_SUMMARY[irRegime]} · ${entry.dangerNoPssOption ? 'Sem PSS' : 'PSS a confirmar'}`}>
            <TaxChoices title="Imposto de Renda (IR)" name={`danger-tax-${entryId}`} value={irRegime}
                options={dangerIrOptions} onChange={() => edit({
                    tax: 'mensal', competenciasEA: undefined, exclusionReference: undefined,
                })} />
            <TaxChoices title="Previdência (PSS)" name={`danger-pss-${entryId}`}
                value={entry.dangerNoPssOption ? 'excluir' : ''} options={dangerPssOptions}
                onChange={() => edit({ dangerNoPssOption: true })} />
            <p className="text-body-xs text-neutral-700 dark:text-neutral-300">
                O simulador apura este adicional na folha mensal. Se você não optou por incluí-lo na base do PSS, selecione Sem incidência.
            </p>
            {entry.dangerNoPssOption && <button type="button" className="min-h-11 text-body-xs font-semibold underline"
                onClick={() => edit({ dangerNoPssOption: false })}>
                Retirar confirmação de PSS
            </button>}
            <details className="group/funpresp border-t border-neutral-200 dark:border-neutral-700">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-body-xs font-semibold [&::-webkit-details-marker]:hidden">
                    Configurar Funpresp
                    <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400 group-open/funpresp:rotate-180" aria-hidden="true" />
                </summary>
                {participates ? <label className={styles.checkboxLabel}>
                    <input type="checkbox" className={styles.checkbox} checked={entry.noFunprespOption === true}
                        onChange={event => edit({ noFunprespOption: event.target.checked })} />
                    Não optei por incluir este adicional na base da Funpresp.
                </label> : <p className="text-body-xs">A participação na Funpresp é informada na etapa Previdência.</p>}
            </details>
        </TaxAdjustmentPanel>
        {memory?.status === 'pending' && <p role="status" className="text-body-sm text-warning-700">{memory.reason}</p>}
    </div>;
}
