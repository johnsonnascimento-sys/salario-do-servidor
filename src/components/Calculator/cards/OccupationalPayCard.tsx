import React from 'react';
import type { CalculatorState, CourtConfig } from '../../../types';
import type { OccupationalPayInput, OccupationalTax } from '../../../types/occupationalPay';
import { OCCUPATIONAL_LABELS, OCCUPATIONAL_RRA_KEY, occupationalConfirmationKey, usesCjfOccupationalRule } from '../../../services/agency/engine/modules/occupationalPayCalculations';
import { toReferenceMonthIndex } from '../referenceDateUtils';
import { IrEaCompetencias } from '../IrEaCompetencias';
import { IR_OPTIONS, IR_SUMMARY, TaxAdjustmentPanel, TaxChoices } from '../TaxAdjustmentPanel';

export function OccupationalPayCard({ state, update, styles, courtConfig, competenciaReferencia, careerBasicSalary }: {
    state: CalculatorState;
    update: (field: keyof CalculatorState, input: OccupationalPayInput) => void;
    styles: any;
    courtConfig: CourtConfig;
    competenciaReferencia: string;
    careerBasicSalary?: number;
}) {
    const input = state.occupationalPay ?? { modality: '' };
    const edit = (patch: Partial<OccupationalPayInput>) => update('occupationalPay', { ...input, ...patch });
    const tax = input.tax ?? 'mensal';
    const id = React.useId();
    const [open, setOpen] = React.useState(tax !== 'mensal');
    const cjf = usesCjfOccupationalRule(courtConfig);
    const profile = state.commissionProfile;
    const exclusive = cjf && profile?.kind === 'exclusive_cj';
    const requisitioned = cjf && profile?.kind === 'external';
    const autoBasicSalary = !profile && careerBasicSalary !== undefined && careerBasicSalary > 0 ? careerBasicSalary : undefined;
    const basicSalary = requisitioned ? profile?.originBasicSalary : autoBasicSalary ?? input.basicSalary;
    const effectiveInput = requisitioned
        ? { ...input, basicSalary: profile?.originBasicSalary }
        : autoBasicSalary === undefined ? input : { ...input, basicSalary: autoBasicSalary };
    const participating = !profile && (state.funprespParticipacao !== 'nao' || state.funprespFacul > 0 || (state.funprespFaculValor ?? 0) > 0);
    const memory = state.occupationalPayMemory;
    const competence = `${state.anoRef}-${String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0')}`;
    const confirmationKey = occupationalConfirmationKey(effectiveInput, competence, courtConfig, profile);

    return <div className="space-y-4">
        <p className="text-body-sm">Informe a modalidade reconhecida em laudo ou ato de concessão.</p>
        <div className={styles.field}>
            <label className={styles.label} htmlFor={id + '-modality'}>Grau ou modalidade reconhecida</label>
            <select className={styles.select ?? styles.input} id={id + '-modality'} value={input.modality}
                onChange={event => edit({ modality: event.target.value as OccupationalPayInput['modality'], noFunprespOption: undefined })}>
                <option value="">Selecione</option>
                <optgroup label="Insalubridade">
                    <option value="minimum">{OCCUPATIONAL_LABELS.minimum}</option>
                    <option value="medium">{OCCUPATIONAL_LABELS.medium}</option>
                    <option value="maximum">{OCCUPATIONAL_LABELS.maximum}</option>
                </optgroup>
                <option value="xray">{OCCUPATIONAL_LABELS.xray}</option>
            </select>
        </div>
        {exclusive ? <p className="text-body-sm">Cargo em comissão sem vínculo efetivo: a base é o vencimento básico do Analista Judiciário C13 na competência.</p>
            : requisitioned ? <div className={styles.field}>
                <p className={styles.label}>Vencimento básico do cargo ou emprego de origem</p>
                <p className="text-body-sm">{basicSalary && basicSalary > 0 ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(basicSalary) : 'Preencha nos Dados Básicos do vínculo.'}</p>
                <p className="text-body-xs">A base fica limitada ao vencimento básico do Analista Judiciário C13 da competência.</p>
            </div> : <div className={styles.field}>
                <p className={styles.label}>Vencimento básico do cargo efetivo</p>
                <p className="text-body-sm">{basicSalary && basicSalary > 0 ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(basicSalary) : 'Indisponível nos Dados Básicos para o cargo e a competência selecionados.'}</p>
                {basicSalary && basicSalary > 0 && <p className="text-body-xs">Obtido dos Dados Básicos para o cargo e a competência selecionados.</p>}
            </div>}
        {requisitioned && <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={input.requisitionConfirmed === true}
                onChange={event => edit({ requisitionConfirmed: event.target.checked })} />
            O ato de concessão reconhece o vínculo como requisitado.
        </label>}
        {cjf && <p className="text-body-xs">A insalubridade não se incorpora aos proventos de aposentadoria. Se também tiver direito à periculosidade, lance só o adicional escolhido.</p>}
        <p className="text-body-xs">A parcela fica fora do PSS.{exclusive ? ' O INSS é apurado na base mensal do cargo em comissão.' : ''}</p>
        {requisitioned && profile.pensionRegime === 'rgps' && <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={input.externalRgpsConfirmation === confirmationKey}
                onChange={event => edit({ externalRgpsConfirmation: event.target.checked ? confirmationKey : undefined })} />
            Confirmo que o INSS documentado na etapa Previdência considera esta parcela.
        </label>}
        {participating && <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={input.noFunprespOption === true}
                onChange={event => edit({ noFunprespOption: event.target.checked })} />
            Confirmo que não optei por incluir esta verba na base da Funpresp.
        </label>}
        <label className={styles.checkboxLabel}>
            <input type="checkbox" className={styles.checkbox} checked={input.competenciasEA !== undefined}
                onChange={event => edit({ competenciasEA: event.target.checked ? [] : undefined, historicalCeilingConfirmation: undefined })} />
            Calcular meses de origem
        </label>
        {input.competenciasEA !== undefined && <>
            <p className="text-body-xs">Informe os meses integrais reconhecidos no mesmo grau e com o mesmo vencimento. Cada mês usa a regra e o limite vigentes.</p>
            <IrEaCompetencias compact tipo="rubrica" value={input.competenciasEA} maxOriginMonth={competence}
                onChange={competenciasEA => edit({ competenciasEA, historicalCeilingConfirmation: undefined })} suggestNextMonth={false}
                styles={styles} competenciaReferencia={competenciaReferencia} />
            {courtConfig.powerName === 'PJU' && input.competenciasEA.some(month => month !== competence) && <label className={styles.checkboxLabel}>
                <input type="checkbox" className={styles.checkbox} checked={input.historicalCeilingConfirmation === confirmationKey}
                    onChange={event => edit({ historicalCeilingConfirmation: event.target.checked ? confirmationKey : undefined })} />
                Conferi o teto nas competências de origem e os valores são devidos integralmente.
            </label>}
        </>}
        <TaxAdjustmentPanel open={open} onToggle={setOpen} summary={state.irEaCurrentYearKeys?.includes(OCCUPATIONAL_RRA_KEY) ? 'IR mensal · mesmo ano' : IR_SUMMARY[tax]}>
            <TaxChoices title="Imposto de Renda (IR)" name={id + '-tax'} value={tax} options={IR_OPTIONS}
                onChange={value => edit({ tax: value as OccupationalTax })} />
            {tax === 'rra' && <p className="text-body-xs">Preencha os meses em Calcular meses de origem. O regime de IR não muda o valor bruto apurado.</p>}
            {tax === 'excluir' && <div>
                <label htmlFor={id + '-exclusion'} className={styles.label}>Documento que fundamenta a exclusão de IR</label>
                <input id={id + '-exclusion'} className={styles.input} value={input.exclusionReference ?? ''}
                    onChange={event => edit({ exclusionReference: event.target.value })} />
            </div>}
        </TaxAdjustmentPanel>
        {memory?.status === 'pending' && <p role="status" className="text-body-sm text-warning-700">{memory.reason}</p>}
    </div>;
}
