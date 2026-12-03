import React from 'react';
import type { CalculatorState } from '../../../types';
import type { OccupationalPayInput } from '../../../types/occupationalPay';
import { OCCUPATIONAL_LABELS } from '../../../services/agency/engine/modules/occupationalPayCalculations';
import { FunprespClassification } from '../PensionRubricFields';
import { toReferenceMonthIndex } from '../referenceDateUtils';
import { funprespCheckboxClass, FunprespAdjustment, IR_OPTIONS, IR_SUMMARY, PSS_OPTIONS, TaxAdjustmentPanel, TaxChoices } from '../TaxAdjustmentPanel';

const dangerIrOptions = IR_OPTIONS.map(option => ({ ...option, disabled: option.value !== 'mensal' }));
const dangerPssOptions = PSS_OPTIONS.map(option => ({ ...option, disabled: option.value !== 'excluir' }));

interface Props {
    state: CalculatorState;
    update: (field: 'occupationalPayEntries', value: CalculatorState['occupationalPayEntries']) => void;
    entryId: string;
    careerBasicSalary?: number;
    styles: { checkboxLabel: string; label: string; input: string };
}

export function DangerPayCard({ state, update, entryId, styles, careerBasicSalary }: Props) {
    const [taxOpen, setTaxOpen] = React.useState(false);
    const entries = state.occupationalPayEntries ?? [];
    const entry = entries.find(item => item.id === entryId && item.modality === 'danger');
    const memory = state.occupationalPayMemories?.find(item => item.entryId === entryId);
    if (!entry) return <p role="status">Lançamento de periculosidade não vinculado. Remova e adicione o cartão novamente.</p>;
    const edit = (patch: Partial<OccupationalPayInput>) =>
        update('occupationalPayEntries', entries.map(item => item.id === entryId ? { ...item, ...patch } : item));
    const participates = (state.funprespParticipacao ?? 'nao') !== 'nao' ||
        state.funprespFacul > 0 || (state.funprespFaculValor ?? 0) > 0;
    const irRegime = entry.tax === 'excluir' ? 'excluir' : entry.competenciasEA !== undefined ? 'rra' : entry.tax ?? 'mensal';
    const optionDate = entry.funprespOptionDate ?? '';
    const competence = `${state.anoRef}-${String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0')}`;
    const partialOption = optionDate.slice(0, 7) === competence && optionDate.slice(8) !== '01';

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
                O simulador apura este adicional na folha mensal quando não houve opção de inclusão na base do PSS.
                {!entry.dangerNoPssOption && ' Se esse for o seu caso, selecione Sem incidência.'}
            </p>
            <FunprespAdjustment>
                <FunprespClassification>
                    <label className={styles.label}>Natureza da verba
                        <input className={styles.input} type="text" value={OCCUPATIONAL_LABELS.danger} readOnly />
                    </label>
                </FunprespClassification>
                <label className={styles.checkboxLabel}>
                    <input type="checkbox" className={funprespCheckboxClass} checked={entry.noFunprespOption === false}
                        disabled={!participates}
                        onChange={event => edit({ noFunprespOption: !event.target.checked })} />
                    <span>Incluir na base da Funpresp</span>
                </label>
                {!participates && <p className="text-body-xs">A participação na Funpresp é informada na etapa Previdência.</p>}
                {participates && entry.noFunprespOption === false && <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <label className={styles.label}>Data do protocolo da opção
                        <input className={styles.input} type="date" value={optionDate}
                            onChange={event => edit({ funprespOptionDate: event.target.value, funprespEligibleAmount: undefined })} />
                    </label>
                    <label className={styles.label}>Referência do protocolo ou documento da opção
                        <input className={styles.input} type="text" value={entry.funprespOptionReference ?? ''}
                            onChange={event => edit({ funprespOptionReference: event.target.value, funprespEligibleAmount: undefined })} />
                    </label>
                    {partialOption && <label className={styles.label}>Valor elegível a partir do protocolo (R$)
                        <input className={styles.input} type="number" min="0" step="0.01"
                            value={entry.funprespEligibleBasicSalary === careerBasicSalary ? entry.funprespEligibleAmount ?? '' : ''}
                            onChange={event => edit({
                                funprespEligibleAmount: event.target.value === '' ? undefined : event.target.valueAsNumber,
                                funprespEligibleBasicSalary: careerBasicSalary,
                            })} />
                        <span className="text-body-xs">Informe o valor documentado pelo órgão.</span>
                    </label>}
                    {state.funprespParticipacao === 'vinculado' && <p className="text-body-xs md:col-span-2">
                        Confira o salário de participação informado na etapa Previdência.
                    </p>}
                </div>}
                {participates && entry.noFunprespOption === undefined &&
                    <button type="button" className="min-h-11 text-body-xs font-semibold underline"
                        onClick={() => edit({ noFunprespOption: true })}>
                        Confirmar sem inclusão na Funpresp
                    </button>}
            </FunprespAdjustment>
        </TaxAdjustmentPanel>
        {memory?.status === 'pending' && <p role="status" className="text-body-sm text-warning-700">{memory.reason}</p>}
    </div>;
}
