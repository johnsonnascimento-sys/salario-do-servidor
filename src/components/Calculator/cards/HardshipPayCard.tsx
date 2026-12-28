import { specificCreditAmountsFromState, specificCreditParts } from '../../../utils/specificCredits';
import React from 'react';
import type { CalculatorState, CourtConfig } from '../../../types';
import type { OccupationalPayInput } from '../../../types/occupationalPay';
import { buildOccupationalComposicaoBase, OCCUPATIONAL_LABELS, occupationalConfirmationKey, usesCjfOccupationalRule } from '../../../services/agency/engine/modules/occupationalPayCalculations';
import { resolveMonth } from '../../../services/config/monthlyRule';
import { OccupationalBaseCustomizer, OccupationalBaseCustomizerButton, type OccupationalBaseDraft } from './OccupationalBaseCustomizer';
import { BaseIncomeTaxNotice } from './BaseCompositionRows';
import { toReferenceMonthIndex } from '../referenceDateUtils';
import { FunprespClassification } from '../PensionRubricFields';
import { funprespCheckboxClass, FunprespAdjustment, IR_OPTIONS, IR_SUMMARY, PSS_OPTIONS, TaxAdjustmentPanel, TaxChoices } from '../TaxAdjustmentPanel';

const hardshipIrOptions = IR_OPTIONS.map(option => ({ ...option, disabled: option.value !== 'mensal' }));
const hardshipPssOptions = PSS_OPTIONS.map(option => ({ ...option, disabled: option.value !== 'excluir' }));

interface Props {
    state: CalculatorState;
    update: (field: 'occupationalPayEntries', value: CalculatorState['occupationalPayEntries']) => void;
    entryId: string;
    courtConfig: CourtConfig;
    careerBasicSalary?: number;
    styles: { checkboxLabel: string; label: string; input: string; checkbox?: string };
}

export function HardshipPayCard({ state, update, entryId, courtConfig, careerBasicSalary, styles }: Props) {
    const [taxOpen, setTaxOpen] = React.useState(false);
    const [draft, setDraft] = React.useState<OccupationalBaseDraft | null>(null);
    const entries = state.occupationalPayEntries ?? [];
    const entry = entries.find(item => item.id === entryId && item.modality === 'hardship');
    const memory = state.occupationalPayMemories?.find(item => item.entryId === entryId);
    if (!entry) return <p role="status">Lançamento de penosidade não vinculado. Remova e adicione o cartão novamente.</p>;

    const edit = (patch: Partial<OccupationalPayInput>) =>
        update('occupationalPayEntries', entries.map(item => item.id === entryId ? { ...item, ...patch } : item));
    const cjf = usesCjfOccupationalRule(courtConfig);
    const profile = state.commissionProfile;
    const requisitioned = cjf && profile?.kind === 'external';
    const exclusiveCj = cjf && profile?.kind === 'exclusive_cj';
    const competence = `${state.anoRef}-${String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0')}`;
    const c13Amount = resolveMonth(courtConfig.analystC13Salary?.versions, competence)?.amount;
    const effectiveBasicSalary = exclusiveCj
        ? (c13Amount ?? 0)
        : requisitioned
            ? Math.min(profile?.originBasicSalary ?? 0, c13Amount ?? Infinity)
            : (careerBasicSalary ?? entry.basicSalary ?? 0);

    const confirmationInputs = entries.map(item => !profile && careerBasicSalary && careerBasicSalary > 0
        ? { ...item, basicSalary: careerBasicSalary }
        : requisitioned ? { ...item, basicSalary: profile?.originBasicSalary } : item);
    const confirmationKey = occupationalConfirmationKey(confirmationInputs.length ? confirmationInputs : [entry], competence, courtConfig, profile);

    const participates = !profile && ((state.funprespParticipacao ?? 'nao') !== 'nao' ||
        state.funprespFacul > 0 || (state.funprespFaculValor ?? 0) > 0);
    const irRegime = entry.tax === 'excluir' ? 'excluir' : entry.competenciasEA !== undefined ? 'rra' : entry.tax ?? 'mensal';
    const noPssSelected = entry.hardshipNoPssOption !== false;
    const includedInFunpresp = entry.noFunprespOption === false;
    const specificCredits = specificCreditAmountsFromState(state);
    const specificValues = new Map(specificCreditParts(specificCredits).map(part => [String(part.key), part.valor]));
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
            effectiveBasicSalary,
            entry.composicaoBase,
        );

    return <div className="space-y-3">
        {!draft && <>
        {requisitioned && <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox ?? funprespCheckboxClass} checked={entry.requisitionConfirmed === true}
                onChange={event => edit({ requisitionConfirmed: event.target.checked })} />
            O ato de concessão reconhece o vínculo como requisitado.
        </label>}
        {requisitioned && profile.pensionRegime === 'rgps' && <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox ?? funprespCheckboxClass} checked={entry.externalRgpsConfirmation === confirmationKey}
                onChange={event => edit({ externalRgpsConfirmation: event.target.checked ? confirmationKey : undefined })} />
            Confirmo que o INSS documentado na etapa Previdência considera esta parcela.
        </label>}
        <TaxAdjustmentPanel open={taxOpen} onToggle={setTaxOpen}
            summary={`${IR_SUMMARY[irRegime]} · ${noPssSelected ? 'Sem incidência (PSS)' : 'PSS a confirmar'}`}>
            <TaxChoices title="Imposto de Renda (IR)" name={`hardship-tax-${entryId}`} value={irRegime}
                options={hardshipIrOptions} onChange={() => edit({
                    tax: 'mensal', competenciasEA: undefined, exclusionReference: undefined,
                })} />
            <TaxChoices title="Previdência (PSS)" name={`hardship-pss-${entryId}`}
                value={noPssSelected ? 'excluir' : ''} options={hardshipPssOptions}
                onChange={() => edit({ hardshipNoPssOption: true })} />
            <p className="text-body-xs text-neutral-700 dark:text-neutral-300">
                Conforme o art. 4º da Resolução CJF nº 954/2025, o Adicional de Atividade Penosa não se incorpora aos proventos e não integra a base de cálculo da contribuição previdenciária (PSS).
            </p>
            {!profile && (
                <FunprespAdjustment expanded={includedInFunpresp}>
                    <FunprespClassification>
                        <label className={styles.label}>Natureza da verba
                            <input className={styles.input} type="text" value={OCCUPATIONAL_LABELS.hardship} readOnly />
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
            )}
        </TaxAdjustmentPanel>
        {irRegime !== 'excluir' && <BaseIncomeTaxNotice items={baseItems} choices={entry.irPorVerba} />}
        <OccupationalBaseCustomizerButton onOpen={() => setDraft({ composicaoBase: entry.composicaoBase, irPorVerba: entry.irPorVerba })} />
        </>}
        <OccupationalBaseCustomizer
            title="Personalizar penosidade"
            ariaLabel="Personalizar cálculo de Penosidade"
            items={baseItems}
            draft={draft}
            untaxed={irRegime === 'excluir'}
            onChangeDraft={setDraft}
            onCancel={() => setDraft(null)}
            onApply={() => {
                if (draft) edit(draft);
                setDraft(null);
            }}
            styles={styles}
        />
        {memory?.status === 'pending' && <p role="status" className="text-body-sm text-warning-700">{memory.reason}</p>}
    </div>;
}
