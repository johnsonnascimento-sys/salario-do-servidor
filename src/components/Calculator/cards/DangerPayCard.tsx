import { specificCreditAmountsFromState, specificCreditParts } from '../../../utils/specificCredits';
import React from 'react';
import type { CalculatorState, CourtConfig } from '../../../types';
import type { OccupationalPayInput } from '../../../types/occupationalPay';
import { buildOccupationalComposicaoBase, OCCUPATIONAL_LABELS } from '../../../services/agency/engine/modules/occupationalPayCalculations';
import { resolveOrgCapabilities } from '../../../services/config/orgCapabilities';
import { OccupationalBaseCustomizer, OccupationalBaseCustomizerButton } from './OccupationalBaseCustomizer';
import { DangerPayCumulationNotice } from './DangerPayCumulationNotice';
import { FunprespClassification } from '../PensionRubricFields';
import { funprespCheckboxClass, FunprespAdjustment, IR_OPTIONS, IR_SUMMARY, PSS_OPTIONS, TaxAdjustmentPanel, TaxChoices } from '../TaxAdjustmentPanel';

const dangerIrOptions = IR_OPTIONS.map(option => ({ ...option, disabled: option.value !== 'mensal' }));
const dangerPssOptions = PSS_OPTIONS.map(option => ({ ...option, disabled: option.value !== 'excluir' }));

interface Props {
    state: CalculatorState;
    update: (field: 'occupationalPayEntries', value: CalculatorState['occupationalPayEntries']) => void;
    entryId: string;
    courtConfig?: CourtConfig;
    careerBasicSalary?: number;
    styles: { checkboxLabel: string; label: string; input: string };
}

export function DangerPayCard({ state, update, entryId, courtConfig, careerBasicSalary, styles }: Props) {
    const [taxOpen, setTaxOpen] = React.useState(false);
    const [draft, setDraft] = React.useState<Record<string, boolean> | null>(null);
    const entries = state.occupationalPayEntries ?? [];
    const entry = entries.find(item => item.id === entryId && item.modality === 'danger');
    const memory = state.occupationalPayMemories?.find(item => item.entryId === entryId);
    if (!entry) return <p role="status">Lançamento de periculosidade não vinculado. Remova e adicione o cartão novamente.</p>;
    const occupationalNotice = resolveOrgCapabilities(courtConfig).occupationalPay.notice;
    const edit = (patch: Partial<OccupationalPayInput>) =>
        update('occupationalPayEntries', entries.map(item => item.id === entryId ? { ...item, ...patch } : item));
    const participates = (state.funprespParticipacao ?? 'nao') !== 'nao' ||
        state.funprespFacul > 0 || (state.funprespFaculValor ?? 0) > 0;
    const irRegime = entry.tax === 'excluir' ? 'excluir' : entry.competenciasEA !== undefined ? 'rra' : entry.tax ?? 'mensal';
    const includedInFunpresp = entry.noFunprespOption === false;
    const specificCredits = specificCreditAmountsFromState(state);
    const specificValues = new Map(specificCreditParts(specificCredits, courtConfig).map(part => [String(part.key), part.valor]));
    const baseItems = (memory?.status === 'ready' && memory.composicaoBase)
        ? memory.composicaoBase.map(part => ({
            ...part, valor: specificValues.get(part.key) ?? part.valor,
        }))
        : buildOccupationalComposicaoBase(
            {
                agencyConfig: courtConfig,
                cargo: state.cargo,
                padrao: state.padrao,
                periodo: state.periodo,
                performancePoints: state.performancePoints,
                commissionProfile: state.commissionProfile,
                funcaoValor: state.commissionProfile ? state.funcaoValor : undefined,
                funcao: state.funcao,
                aqTituloPerc: state.aqTituloPerc,
                aqTituloVR: state.aqTituloVR,
                aqTreinoPerc: state.aqTreinoPerc,
                aqTreinoVR: state.aqTreinoVR,
                gratEspecificaTipo: state.gratEspecificaTipo,
                abonoPermanencia: state.abonoPermanencia,
                rubricasExtras: state.rubricasExtras,
                specificCreditAmounts: specificCredits,
            },
            careerBasicSalary ?? entry.basicSalary ?? 0,
            entry.composicaoBase,
        );

    return <div className="space-y-3">
        {!draft && <>
        <DangerPayCumulationNotice state={state} courtConfig={courtConfig} />
        {occupationalNotice && <p className="text-body-xs text-neutral-500 dark:text-neutral-400">{occupationalNotice}</p>}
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
            <FunprespAdjustment expanded={includedInFunpresp}>
                <FunprespClassification>
                    <label className={styles.label}>Natureza da verba
                        <input className={styles.input} type="text" value={OCCUPATIONAL_LABELS.danger} readOnly />
                    </label>
                </FunprespClassification>
                <label className={styles.checkboxLabel}>
                    <input type="checkbox" className={funprespCheckboxClass} checked={includedInFunpresp}
                        disabled={!participates}
                        onChange={event => edit({
                            noFunprespOption: !event.target.checked,
                            funprespOptionDate: undefined,
                            funprespOptionReference: undefined,
                            funprespEligibleAmount: undefined,
                            funprespEligibleBasicSalary: undefined,
                        })} />
                    <span>Incluir na base da Funpresp</span>
                </label>
                {!participates && <p className="text-body-xs">A participação na Funpresp é informada na etapa Previdência.</p>}
                {participates && includedInFunpresp && state.funprespParticipacao === 'vinculado' && (
                    <p className="text-body-xs">Confira o salário de participação informado na etapa Previdência.</p>
                )}
                {participates && entry.noFunprespOption === undefined &&
                    <button type="button" className="min-h-11 text-body-xs font-semibold underline"
                        onClick={() => edit({ noFunprespOption: true })}>
                        Confirmar sem inclusão na Funpresp
                    </button>}
            </FunprespAdjustment>
        </TaxAdjustmentPanel>
        <OccupationalBaseCustomizerButton onOpen={() => setDraft({ ...(entry.composicaoBase ?? {}) })} />
        </>}
        <OccupationalBaseCustomizer
            title="Personalizar periculosidade"
            ariaLabel="Personalizar cálculo de Periculosidade"
            items={baseItems}
            draft={draft}
            onChangeDraft={setDraft}
            onCancel={() => setDraft(null)}
            onApply={() => {
                edit({ composicaoBase: draft ?? undefined });
                setDraft(null);
            }}
            styles={styles}
        />
        {memory?.status === 'pending' && <p role="status" className="text-body-sm text-warning-700">{memory.reason}</p>}
    </div>;
}
