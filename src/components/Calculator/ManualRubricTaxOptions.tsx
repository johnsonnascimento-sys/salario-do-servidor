import React from 'react';
import type { PrevidenciaComplementarConfig, Rubrica } from '../../types';
import type { PensionParticipation, PensionRubricAssessment } from '../../types/pension';
import { IrEaCompetencias, getDefaultEaCompetencia } from './IrEaCompetencias';
import { PensionRubricFields } from './PensionRubricFields';
import { funprespCheckboxClass, FunprespAdjustment, IR_OPTIONS, IR_SUMMARY, PSS_OPTIONS, TaxAdjustmentPanel, TaxChoices } from './TaxAdjustmentPanel';

interface ManualRubricTaxOptionsProps {
    rubrica: Rubrica;
    styles: Record<string, string>;
    pensionMode: 'rpps' | 'rgps' | 'external';
    funprespParticipacao: PensionParticipation;
    classification?: PensionRubricAssessment['classification'];
    competencia: string;
    competenciaReferencia?: string;
    pensionConfig?: PrevidenciaComplementarConfig;
    taxOpen: boolean;
    onToggle: (open: boolean) => void;
    goToHistoricalPension: () => void;
    updateRubrica: (id: string, field: keyof Rubrica, value: any) => void;
}

export function ManualRubricTaxOptions({ rubrica, styles, pensionMode, funprespParticipacao,
    classification, competencia, competenciaReferencia, pensionConfig, taxOpen, onToggle,
    goToHistoricalPension, updateRubrica }: ManualRubricTaxOptionsProps) {
    const isCredito = rubrica.tipo === 'C';
    const historical = Boolean(
        rubrica.pssCompetenciaSeparada ||
        (rubrica.incideFunpresp && rubrica.funprespCompetenciaSeparada)
    );
    const irRegime = rubrica.isEA ? 'rra' : rubrica.incideIR ? 'mensal' : 'excluir';
    const eaCompetencias = rubrica.isEA && (
        <IrEaCompetencias
            compact
            tipo="rubrica"
            value={rubrica.competenciasEA}
            onChange={competencias => updateRubrica(rubrica.id, 'competenciasEA', competencias)}
            styles={styles}
            competenciaReferencia={competenciaReferencia}
        />
    );
    const funprespInclusion = (
        <label className={styles.checkboxLabel}>
            <input
                type="checkbox"
                className={funprespCheckboxClass}
                checked={Boolean(rubrica.incideFunpresp)}
                disabled={
                    !historical &&
                    ((classification === 'obrigatoria' && Boolean(rubrica.incideFunpresp)) ||
                        (classification === 'excluida' && !rubrica.incideFunpresp))
                }
                onChange={e => updateRubrica(rubrica.id, 'incideFunpresp', e.target.checked)}
            />
            <span>{isCredito ? 'Incluir na base da Funpresp' : 'Deduzir da base da Funpresp'}</span>
        </label>
    );
    const funprespHistory = (
        <label className={styles.checkboxLabel}>
            <input
                type="checkbox"
                className="h-4 w-4 shrink-0 accent-secondary-800 dark:accent-secondary-400"
                checked={Boolean(rubrica.funprespCompetenciaSeparada)}
                onChange={e => updateRubrica(rubrica.id, 'funprespCompetenciaSeparada', e.target.checked)}
            />
            <span>Funpresp por competência original retroativa</span>
        </label>
    );
    const pensionFields = (
        <PensionRubricFields
            rubrica={rubrica}
            competencia={competencia}
            config={pensionConfig}
            styles={styles}
            updateRubrica={updateRubrica}
        />
    );
    const showFunpresp = Boolean(
        rubrica.incideFunpresp || rubrica.funprespCompetenciaSeparada || rubrica.pensionRubricId ||
        rubrica.pensionOptionDate || rubrica.pensionOptionReference || rubrica.pensionOptionAmountConfirmed ||
        (isCredito && rubrica.valor > 0 && (funprespParticipacao !== 'nao' || rubrica.pssCompetenciaSeparada))
    );
    const pssRegime = rubrica.pssCompetenciaSeparada ? 'original' : rubrica.incidePSS ? 'mensal' : 'excluir';
    const pssSummary = pensionMode === 'rgps' ? (rubrica.incideINSS ? 'INSS mensal' : 'Sem INSS')
        : pensionMode === 'external' ? 'Previdência informada na folha'
        : pssRegime === 'original' ? 'PSS por competência original' : pssRegime === 'mensal' ? 'PSS mensal' : 'Sem PSS';
    return (
        <TaxAdjustmentPanel open={taxOpen} summary={`${IR_SUMMARY[irRegime]} · ${pssSummary}`}
            onToggle={onToggle}>
            <TaxChoices title={isCredito ? 'Imposto de Renda (IR)' : 'Dedução na base do Imposto de Renda (IR)'}
                name={`manual-tributacao-${rubrica.id}`} value={irRegime}
                options={IR_OPTIONS} onChange={value => {
                    updateRubrica(rubrica.id, 'isEA', value === 'rra');
                    updateRubrica(rubrica.id, 'incideIR', value === 'mensal');
                    if (isCredito && value === 'rra' && !rubrica.competenciasEA?.length) {
                        updateRubrica(rubrica.id, 'competenciasEA', [getDefaultEaCompetencia(competenciaReferencia)]);
                    }
                }} />
            {eaCompetencias}
            {!isCredito && rubrica.isEA && (
                <label className={styles.label}>
                    Fundamento e referência documental da dedução em RRA
                    <input type="text" required className={styles.input}
                        value={rubrica.fundamentoDeducaoEA ?? ''}
                        onChange={event => updateRubrica(rubrica.id, 'fundamentoDeducaoEA', event.target.value)} />
                </label>
            )}
            {pensionMode === 'rgps' && <label className={styles.checkboxLabel}>
                <input type="checkbox" className={styles.checkbox} checked={Boolean(rubrica.incideINSS)}
                    onChange={event => updateRubrica(rubrica.id, 'incideINSS', event.target.checked)} />
                <span>{isCredito ? 'Incluir na base do INSS mensal' : 'Deduzir da base do INSS mensal'}</span>
            </label>}
            {pensionMode === 'external' && <p className="text-body-xs">A contribuição previdenciária desta folha é informada na etapa Previdência.</p>}
            {pensionMode === 'rpps' && <><TaxChoices title={isCredito ? 'Previdência (PSS)' : 'Dedução na base da Previdência (PSS)'}
                name={`manual-pss-${rubrica.id}`} value={pssRegime}
                options={PSS_OPTIONS} onChange={value => {
                    updateRubrica(rubrica.id, 'incidePSS', value === 'mensal');
                    if (Boolean(rubrica.pssCompetenciaSeparada) !== (value === 'original')) {
                        updateRubrica(rubrica.id, 'pssCompetenciaSeparada', value === 'original');
                    }
                }} />
            {pssRegime === 'original' && (
                <a className="inline-flex min-h-11 items-center text-body-xs font-semibold underline"
                    href="#pension-retro-form" onClick={goToHistoricalPension}>
                    Distribuir PSS por competência original
                </a>
            )}
            <FunprespAdjustment expanded={showFunpresp}>
                {pensionFields}
                {funprespInclusion}
                {(rubrica.incideFunpresp || rubrica.funprespCompetenciaSeparada) && funprespHistory}
                {rubrica.incideFunpresp && rubrica.funprespCompetenciaSeparada && pssRegime !== 'original' && (
                    <a className="inline-flex min-h-11 items-center text-body-xs font-semibold underline"
                        href="#pension-retro-form" onClick={goToHistoricalPension}>
                        Distribuir Funpresp por competência original
                    </a>
                )}
            </FunprespAdjustment></>}
        </TaxAdjustmentPanel>
    );
}
