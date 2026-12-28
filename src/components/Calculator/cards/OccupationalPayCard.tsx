import { specificCreditAmountsFromState, specificCreditParts } from '../../../utils/specificCredits';
import React from 'react';
import type { CalculatorState, CourtConfig } from '../../../types';
import type { FederalIonizingModality, OccupationalPayEntry, OccupationalPayInput, OccupationalTax } from '../../../types/occupationalPay';
import { buildOccupationalComposicaoBase, hasActiveOccupationalThirteenthReference, OCCUPATIONAL_LABELS, occupationalConfirmationKey, occupationalPeriodicReferenceKey, occupationalRraKey, usesCjfOccupationalRule } from '../../../services/agency/engine/modules/occupationalPayCalculations';
import { resolveOrgCapabilities } from '../../../services/config/orgCapabilities';
import { resolveMonth } from '../../../services/config/monthlyRule';
import { OccupationalBaseCustomizer, OccupationalBaseCustomizerButton, type OccupationalBaseDraft } from './OccupationalBaseCustomizer';
import { BaseIncomeTaxNotice } from './BaseCompositionRows';
import { toReferenceMonthIndex } from '../referenceDateUtils';
import { IrEaCompetencias } from '../IrEaCompetencias';
import { FunprespClassification } from '../PensionRubricFields';
import { funprespCheckboxClass, FunprespAdjustment, IR_OPTIONS, IR_SUMMARY, PSS_OPTIONS, TaxAdjustmentPanel, TaxChoices } from '../TaxAdjustmentPanel';

const occupationalPssOptions = PSS_OPTIONS.map(option => ({ ...option, disabled: option.value !== 'excluir' }));

export function OccupationalPayCard({ state, inputState = state, update, entryId = 'occupational-legacy', styles, courtConfig, competenciaReferencia, careerBasicSalary }: {
    state: CalculatorState;
    inputState?: CalculatorState;
    update: (field: keyof CalculatorState, input: any) => void;
    entryId?: string;
    styles: any;
    courtConfig: CourtConfig;
    competenciaReferencia: string;
    careerBasicSalary?: number;
}) {
    const entries: OccupationalPayEntry[] = Array.isArray(state.occupationalPayEntries)
        ? state.occupationalPayEntries
        : state.occupationalPay ? [{ ...state.occupationalPay, id: 'occupational-legacy' }] : [];
    const input = entries.find(entry => entry.id === entryId) ?? { id: entryId, modality: '' as const };
    const edit = (patch: Partial<OccupationalPayInput>) => {
        const next = entries.some(entry => entry.id === entryId)
            ? entries.map(entry => entry.id === entryId ? { ...entry, ...patch } : entry)
            : [...entries, { ...input, ...patch }];
        update('occupationalPayEntries', next);
        update('occupationalPay', entryId === 'occupational-legacy' ? { ...input, ...patch } : undefined);
    };
    const tax = input.tax ?? 'mensal';
    const id = React.useId();
    const [open, setOpen] = React.useState(tax !== 'mensal');
    const [draft, setDraft] = React.useState<OccupationalBaseDraft | null>(null);
    const cjf = usesCjfOccupationalRule(courtConfig);
    const { occupationalPay: occCaps } = resolveOrgCapabilities(courtConfig);
    const profile = state.commissionProfile;
    const requisitioned = cjf && profile?.kind === 'external';
    const autoBasicSalary = !profile && careerBasicSalary !== undefined && careerBasicSalary > 0 ? careerBasicSalary : undefined;
    const effectiveInput = requisitioned
        ? { ...input, basicSalary: profile?.originBasicSalary }
        : autoBasicSalary === undefined ? input : { ...input, basicSalary: autoBasicSalary };
    const participating = !profile && (state.funprespParticipacao !== 'nao' || state.funprespFacul > 0 || (state.funprespFaculValor ?? 0) > 0);
    const includedInFunpresp = input.noFunprespOption === false;
    const memory = state.occupationalPayMemories?.find(item => item && 'entryId' in item && item.entryId === entryId)
        ?? (state.occupationalPayMemory && 'entryId' in state.occupationalPayMemory && state.occupationalPayMemory.entryId === entryId
            ? state.occupationalPayMemory : Array.isArray(state.occupationalPayEntries) ? undefined : state.occupationalPayMemory);
    const competence = `${state.anoRef}-${String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0')}`;
    const ionizingRates = resolveMonth(courtConfig.federalOccupationalPay?.versions, competence)?.rates;
    const hasThirteenth = hasActiveOccupationalThirteenthReference(inputState);
    const periodicConfirmation = occupationalPeriodicReferenceKey(competence, courtConfig.orgSlug, input.modality);
    const confirmationInputs = entries.map(entry => !profile && careerBasicSalary && careerBasicSalary > 0
        ? { ...entry, basicSalary: careerBasicSalary }
        : requisitioned ? { ...entry, basicSalary: profile?.originBasicSalary } : entry);
    const confirmationKey = occupationalConfirmationKey(confirmationInputs.length ? confirmationInputs : [effectiveInput], competence, courtConfig, profile);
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
            effectiveInput.basicSalary ?? 0,
            input.composicaoBase,
        );

    return <div className="space-y-4">
        {!draft && <>
        <p className="text-body-sm">Informe a modalidade reconhecida em laudo ou ato de concessão.</p>
        <p className="text-body-xs">Cada cartão é um lançamento independente. Se repetir uma competência de origem, o valor integral desse mês será considerado em cada lançamento.</p>
        <div className={styles.field}>
            <label className={styles.label} htmlFor={id + '-modality'}>Grau ou modalidade reconhecida</label>
            <select className={styles.select ?? styles.input} id={id + '-modality'} value={input.modality}
                onChange={event => edit({ modality: event.target.value as OccupationalPayInput['modality'],
                    noFunprespOption: undefined,
                    ...(input.periodicReferenceExclusions && { periodicReferenceExclusions: undefined }),
                })}>
                <option value="">Selecione</option>
                <optgroup label="Insalubridade">
                    <option value="minimum">{OCCUPATIONAL_LABELS.minimum}</option>
                    <option value="medium">{OCCUPATIONAL_LABELS.medium}</option>
                    <option value="maximum">{OCCUPATIONAL_LABELS.maximum}</option>
                </optgroup>
                {occCaps.ionizingRadiationEnabled && (
                    <optgroup label="Irradiação ionizante (Decreto nº 877/1993)">
                        {(['ionizing_min', 'ionizing_med', 'ionizing_max'] satisfies FederalIonizingModality[]).map(modality => {
                            const rate = tax === 'mensal' ? ionizingRates?.[modality] : undefined;
                            const suffix = rate === undefined ? '' : ` (${rate.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 4 })})`;
                            return <option key={modality} value={modality}>{OCCUPATIONAL_LABELS[modality]}{suffix}</option>;
                        })}
                    </optgroup>
                )}
                <option value="xray">{OCCUPATIONAL_LABELS.xray}</option>
            </select>
        </div>
        {input.modality && hasThirteenth && <fieldset className="space-y-2">
            <legend className={styles.label}>Referência do 13º salário</legend>
            <p className="text-body-xs">Confira a composição do 13º no seu demonstrativo antes de confirmar.</p>
            <label className={styles.checkboxLabel}>
                <input type="checkbox" className={styles.checkbox}
                    checked={input.periodicReferenceExclusions?.thirteenth === periodicConfirmation}
                    onChange={event => edit({ periodicReferenceExclusions: event.target.checked
                        ? { thirteenth: periodicConfirmation } : undefined })} />
                <span>Confirmo que este lançamento fica fora da referência do 13º salário.</span>
            </label>
        </fieldset>}
        {requisitioned && <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={input.requisitionConfirmed === true}
                onChange={event => edit({ requisitionConfirmed: event.target.checked })} />
            O ato de concessão reconhece o vínculo como requisitado.
        </label>}
        {requisitioned && profile.pensionRegime === 'rgps' && <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={input.externalRgpsConfirmation === confirmationKey}
                onChange={event => edit({ externalRgpsConfirmation: event.target.checked ? confirmationKey : undefined })} />
            Confirmo que o INSS documentado na etapa Previdência considera esta parcela.
        </label>}
        <TaxAdjustmentPanel open={open} onToggle={setOpen} summary={`${state.irEaCurrentYearKeys?.includes(occupationalRraKey(entryId)) ? 'IR mensal · mesmo ano' : IR_SUMMARY[tax]} · Sem PSS`}>
            <TaxChoices title="Imposto de Renda (IR)" name={id + '-tax'} value={tax} options={IR_OPTIONS}
                onChange={value => {
                    if (value === 'rra') setOpen(true);
                    edit({ tax: value as OccupationalTax,
                        competenciasEA: value === 'rra' && input.competenciasEA === undefined ? [] : input.competenciasEA });
                }} />
            {(tax === 'rra' || input.competenciasEA !== undefined) && <>
                <p className="text-body-xs">Informe cada competência de origem em que a parcela foi reconhecida. O regime de IR não muda o valor bruto apurado.</p>
                <IrEaCompetencias compact tipo="rubrica" value={input.competenciasEA ?? []}
                    onChange={competenciasEA => edit({ competenciasEA })} suggestNextMonth={false}
                    styles={styles} competenciaReferencia={competenciaReferencia} />
            </>}
            {tax === 'excluir' && <div>
                <label htmlFor={id + '-exclusion'} className={styles.label}>Documento que fundamenta a exclusão de IR</label>
                <input id={id + '-exclusion'} className={styles.input} value={input.exclusionReference ?? ''}
                    onChange={event => edit({ exclusionReference: event.target.value })} />
            </div>}
            <TaxChoices title="Previdência (PSS)" name={id + '-pss'} value="excluir"
                options={occupationalPssOptions} onChange={() => {}} />
            <p className="text-body-xs text-neutral-700 dark:text-neutral-300">
                O simulador apura este adicional sem incidência na base do PSS.
            </p>
            <FunprespAdjustment expanded={includedInFunpresp}>
                <FunprespClassification>
                    <label className={styles.label}>Natureza da verba
                        <input className={styles.input} type="text"
                            value={input.modality ? OCCUPATIONAL_LABELS[input.modality] : 'Adicional de insalubridade'} readOnly />
                    </label>
                </FunprespClassification>
                <label className={styles.checkboxLabel}>
                    <input type="checkbox" className={funprespCheckboxClass} checked={includedInFunpresp}
                        disabled={!participating}
                        onChange={event => edit({ noFunprespOption: !event.target.checked })} />
                    <span>Incluir na base da Funpresp</span>
                </label>
                {!participating && <p className="text-body-xs">A participação na Funpresp é informada na etapa Previdência.</p>}
                {participating && includedInFunpresp && state.funprespParticipacao === 'vinculado' && (
                    <p className="text-body-xs">Confira o salário de participação informado na etapa Previdência.</p>
                )}
                {participating && input.noFunprespOption === undefined &&
                    <button type="button" className="min-h-11 text-body-xs font-semibold underline"
                        onClick={() => edit({ noFunprespOption: true })}>
                        Confirmar sem inclusão na Funpresp
                    </button>}
            </FunprespAdjustment>
        </TaxAdjustmentPanel>
        {tax !== 'excluir' && <BaseIncomeTaxNotice items={baseItems} choices={input.irPorVerba} />}
        <OccupationalBaseCustomizerButton onOpen={() => setDraft({ composicaoBase: input.composicaoBase, irPorVerba: input.irPorVerba })} />
        </>}
        <OccupationalBaseCustomizer
            title="Personalizar insalubridade"
            ariaLabel="Personalizar cálculo de Insalubridade"
            items={baseItems}
            draft={draft}
            untaxed={tax === 'excluir'}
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
