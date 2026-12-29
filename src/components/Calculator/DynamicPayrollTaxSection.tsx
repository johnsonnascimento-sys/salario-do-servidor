import { resolvePensionUrp, validateLinkedPensionSalary } from '../../services/agency/engine/modules/pensionUrp';
import { toReferenceMonthIndex } from './referenceDateUtils';
import React, { useEffect, useState } from 'react';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { HelpContentLinks } from './HelpContentLinks';
import { PensionRegimeSelect, pensionRegimeGroup } from './PensionRegimeSelect';
import type { PensionContext } from '../../services/agency/engine/modules/pensionContext';
import { PensionParticipationSelect } from './PensionParticipationSelect';
import { PENSION_HELP_CLASS } from './pensionHelp';
import { formatCurrency } from '../../utils/calculations';
import { ChevronDown } from 'lucide-react';
import { CalculatorState, CourtConfig } from '../../types';
import type { PensionCalculationMemory, PensionParticipation, PssBracketBreakdownItem } from '../../types/pension';
import type { IncomeTaxCalculationMemory } from '../../types/incomeTax';
import { toPercentLabel, toPositiveNumber } from './dynamicPayrollForm.helpers';
import { PresetGrossSummary } from './PresetGrossSummary';
import { PresetGrossLine } from './dynamicPayrollForm.helpers';
import { getPensionErrorFeedback } from '../../utils/pensionFeedback';
import { describePensionRegime, type PensionRegimeAnswer } from '../../utils/pensionRegimeStatus';
import { groupPayslipRowsForDisplay } from '../../utils/payslipRows';
import type { PayslipResultRow } from '../../types/user';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';
import { DecimalField, MoneyField } from './NumericTextField';

const formatEffectiveRate = (rate: number): string =>
    `${(rate * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

const formatBracketRate = (rate: number): string =>
    `${(rate * 100).toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}%`;

const formatBracketLabel = (bracket: PssBracketBreakdownItem): string => {
    const rateLabel = formatBracketRate(bracket.rate);
    const parcelaLabel = formatCurrency(bracket.parcela);
    if (!Number.isFinite(bracket.max)) {
        return `Faixa acima de ${formatCurrency(bracket.min)}: ${parcelaLabel} × ${rateLabel}`;
    }
    const minLabel = bracket.min === 0 ? formatCurrency(0) : formatCurrency(bracket.min + 0.01);
    return `Faixa ${minLabel} até ${formatCurrency(bracket.max)}: ${parcelaLabel} × ${rateLabel}`;
};

const renderRppsBreakdown = (
    memory: PensionCalculationMemory,
    labels: { base: string; effectiveRate: string; detailsTitle: string; total: string },
) => {
    const isCapped = memory.baseRppsIntegral > memory.baseRpps;
    return (
        <div className="space-y-1.5">
            <dl className="space-y-1.5">
                <div className="flex flex-wrap justify-between gap-2">
                    <dt>{labels.base}</dt>
                    <dd className="font-mono tabular-nums font-bold text-brand-ink dark:text-white">{formatCurrency(memory.baseRpps)}</dd>
                </div>
                {isCapped && (
                    <p className="text-neutral-600 dark:text-neutral-400">
                        Limitada ao teto do INSS ({formatCurrency(memory.teto)}).
                    </p>
                )}
                {memory.baseRpps > 0 && memory.aliquotaEfetivaRpps !== undefined && (
                    <div className="flex flex-wrap justify-between gap-2">
                        <dt>{labels.effectiveRate}</dt>
                        <dd className="font-mono tabular-nums font-medium text-brand-ink dark:text-white">
                            {`${formatEffectiveRate(memory.aliquotaEfetivaRpps)} (efetiva)`}
                        </dd>
                    </div>
                )}
            </dl>
            {memory.faixasRpps && memory.faixasRpps.length > 0 && (
                <details className="group/faixas rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900/40">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-2 select-none font-medium text-brand-ink dark:text-neutral-200">
                        <span>{labels.detailsTitle}</span>
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-neutral-500 transition-transform group-open/faixas:rotate-180 dark:text-neutral-400" aria-hidden="true" />
                    </summary>
                    <div className="mt-2 space-y-1.5 border-t border-neutral-200 pt-2 dark:border-neutral-800">
                        <dl className="space-y-1">
                            {memory.faixasRpps.map((bracket, index) => (
                                <div key={`${bracket.min}-${bracket.max}-${index}`} className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
                                    <dt>{formatBracketLabel(bracket)}</dt>
                                    <dd className="font-mono tabular-nums">{formatCurrency(bracket.valor)}</dd>
                                </div>
                            ))}
                        </dl>
                        <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-1.5 font-semibold text-brand-ink dark:border-neutral-800 dark:text-white">
                            <dt>{labels.total}</dt>
                            <dd className="font-mono tabular-nums">{formatCurrency(memory.contribuicaoRpps ?? 0)}</dd>
                        </div>
                    </div>
                </details>
            )}
        </div>
    );
};

const renderIncomeTaxBreakdown = (
    memory: IncomeTaxCalculationMemory,
    labels: { base: string; detailsTitle: string; total: string },
) => {
    const rateLabel = formatBracketRate(memory.aliquotaFaixa);
    const hasSimplified = Boolean(memory.deducoes.descontoSimplificado);
    const deductionRows: Array<[string, number]> = hasSimplified
        ? [['(−) Desconto simplificado', memory.deducoes.total]]
        : ([
            ['(−) Previdência oficial (PSS)', memory.deducoes.pss ?? 0],
            ['(−) Previdência oficial (INSS)', memory.deducoes.inss ?? 0],
            ['(−) Previdência complementar (Funpresp)', memory.deducoes.funpresp ?? 0],
            ['(−) Dependentes (IR)', memory.deducoes.dependentes ?? 0],
            ['(−) Pensão alimentícia', memory.deducoes.pensaoAlimenticia ?? 0],
            ['(−) Previdência retroativa', memory.deducoes.retroativos ?? 0],
        ] as Array<[string, number]>).filter(([, value]) => value > 0);
    const tableLabel = memory.aliquotaFaixa === 0
        ? 'Imposto pela tabela (faixa isenta)'
        : `Imposto pela tabela: base × ${rateLabel} − ${formatCurrency(memory.parcelaDeduzir)}`;
    const reductionLabel = memory.redutorValor === 0 && memory.redutorLimiteSuperior
        ? `(−) Redutor Lei 15.270/2025 (rendimentos acima de ${formatCurrency(memory.redutorLimiteSuperior)}: sem redução)`
        : '(−) Redutor Lei 15.270/2025';

    return (
        <div className="space-y-1.5">
            <dl className="space-y-1.5">
                <div className="flex flex-wrap justify-between gap-2">
                    <dt>{labels.base}</dt>
                    <dd className="font-mono tabular-nums font-bold text-brand-ink dark:text-white">{formatCurrency(memory.baseCalculo)}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                    <dt>Alíquota da faixa</dt>
                    <dd className="font-mono tabular-nums font-medium text-brand-ink dark:text-white">{rateLabel}</dd>
                </div>
                {memory.rendimentosTributaveis > 0 && (
                    <div className="flex flex-wrap justify-between gap-2">
                        <dt>Alíquota efetiva</dt>
                        <dd className="font-mono tabular-nums font-medium text-brand-ink dark:text-white">
                            {`${formatEffectiveRate(memory.aliquotaEfetiva)} (efetiva)`}
                        </dd>
                    </div>
                )}
            </dl>
            <details className="group/ir rounded-lg border border-neutral-200 bg-neutral-50/70 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900/40">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 select-none font-medium text-brand-ink dark:text-neutral-200">
                    <span>{labels.detailsTitle}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-neutral-500 transition-transform group-open/ir:rotate-180 dark:text-neutral-400" aria-hidden="true" />
                </summary>
                <div className="mt-2 space-y-1.5 border-t border-neutral-200 pt-2 dark:border-neutral-800">
                    <p className="text-neutral-600 dark:text-neutral-400">Fórmula: Base × alíquota da faixa − parcela a deduzir</p>
                    <dl className="space-y-1">
                        <div className="flex flex-wrap justify-between gap-2 font-medium text-brand-ink dark:text-neutral-200">
                            <dt>Rendimentos tributáveis</dt>
                            <dd className="font-mono tabular-nums">{formatCurrency(memory.rendimentosTributaveis)}</dd>
                        </div>
                        {deductionRows.map(([label, value]) => (
                            <div key={label} className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
                                <dt>{label}</dt>
                                <dd className="font-mono tabular-nums">{formatCurrency(value)}</dd>
                            </div>
                        ))}
                        <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-1 font-medium text-brand-ink dark:border-neutral-800 dark:text-neutral-200">
                            <dt>Base de cálculo</dt>
                            <dd className="font-mono tabular-nums">{formatCurrency(memory.baseCalculo)}</dd>
                        </div>
                        <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
                            <dt>{tableLabel}</dt>
                            <dd className="font-mono tabular-nums">{formatCurrency(memory.impostoTabela)}</dd>
                        </div>
                        {memory.redutorAplicavel && (
                            <div className="flex flex-wrap justify-between gap-2 text-neutral-600 dark:text-neutral-300">
                                <dt>{reductionLabel}</dt>
                                <dd className="font-mono tabular-nums">{formatCurrency(memory.redutorValor)}</dd>
                            </div>
                        )}
                    </dl>
                    <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-1.5 font-semibold text-brand-ink dark:border-neutral-800 dark:text-white">
                        <dt>{labels.total}</dt>
                        <dd className="font-mono tabular-nums">{formatCurrency(memory.impostoRetido)}</dd>
                    </div>
                </div>
            </details>
        </div>
    );
};

interface DynamicPayrollTaxSectionProps {
    activeSection: 'pension' | 'incomeTax';
    resultRows: PayslipResultRow[];
    styles: Record<string, string>;
    state: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    handleRegimePrevChange: (value: string) => void;
    /** Resposta compartilhada com a pergunta de Dados básicos. */
    handleRegimeAnswer?: (answer: PensionRegimeAnswer) => void;
    showFunprespSection: boolean;
    previdenciaComplementar: CourtConfig['previdenciaComplementar'];
    funprespNormalOptions: number[];
    handleFunprespParticipacaoChange: (value: PensionParticipation) => void;
    funprespValidationError?: string;
    funprespAdditionalValidationError?: string;
    calculationError?: string | null;
    pensionContext?: PensionContext | null;
    selectionRequired?: boolean;
    calculationReady?: boolean;
    deducaoPorDependente?: number;
    abonoGrossLines: PresetGrossLine[];
}

export const DynamicPayrollTaxSection: React.FC<DynamicPayrollTaxSectionProps> = ({
    activeSection, resultRows, styles, state, update, handleRegimePrevChange, handleRegimeAnswer, showFunprespSection,
    previdenciaComplementar: config, funprespNormalOptions, handleFunprespParticipacaoChange,
    funprespValidationError, funprespAdditionalValidationError, calculationError, pensionContext, selectionRequired, calculationReady, deducaoPorDependente, abonoGrossLines
}) => {
    const fieldId = React.useId();
    const participates = state.funprespParticipacao !== 'nao';
    const urp = state.funprespParticipacao === 'vinculado' ? resolvePensionUrp(config,
        `${state.anoRef}-${String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0')}`, state.funprespVinculadaInicio ?? '') : null;
    const linkedError = urp?.reference ? validateLinkedPensionSalary(state.funprespBaseIntegral, urp.reference, pensionContext?.base) : urp?.error;
    const linkedFeedback = getPensionErrorFeedback(linkedError);
    const optionalItems = [
        ['fc', 'funprespIncluirFC', 'FC/CJ'], ['gas', 'funprespIncluirGAS', 'GAS'],
        ['gae', 'funprespIncluirGAE', 'GAE'], ['aqTreino', 'funprespIncluirAQTreino', 'AQ de treinamento']
    ] as const;
    const pensionEngineError = /previdência/i.test(calculationError ?? '') ? calculationError : null;
    const pendingOptions = Boolean((pensionEngineError && !linkedFeedback?.configuration) || (participates && (state.funprespRevisarOpcoes || funprespAdditionalValidationError)));
    const [optionsOpen, setOptionsOpen] = useState(pendingOptions);
    useEffect(() => {
        if (pendingOptions) setOptionsOpen(true);
    }, [pendingOptions, funprespAdditionalValidationError, pensionEngineError]);
    const activeFunprespOptions = optionalItems.filter(([rule, field]) => config?.incidenceRules?.[rule] && state[field]).length +
        Number(state.funprespFacul > 0) + Number((state.funprespFaculValor ?? 0) > 0);
    const irDiscountRows = calculationReady
        ? groupPayslipRowsForDisplay(resultRows, state).filter(row => row.type === 'D' && row.label.startsWith('IMPOSTO DE RENDA'))
        : [];
    const irDiscountTotal = irDiscountRows.reduce((total, row) => total + row.value, 0);
    const pensionDiscountRows = calculationReady
        ? groupPayslipRowsForDisplay(resultRows, state).filter(row => row.type === 'D' &&
            (row.label.startsWith('CONTRIBUIÇÃO RPPS') || row.label.startsWith('FUNPRESP-JUD')))
        : [];
    const pensionDiscountTotal = pensionDiscountRows.reduce((total, row) => total + row.value, 0);
    const hasSavedSubstitutionPss = state.substitutionEntries.length > 0
        ? state.substitutionEntries.some(entry => entry.pssIsEA)
        : state.substPssIsEA;
    const unavailableSavedOptions = optionalItems.filter(([rule, field]) => state[field] && !config?.incidenceRules?.[rule]);
    const savedOptionsToReview = unavailableSavedOptions.length > 0 && (
        <fieldset className="mt-3 space-y-2">
            <legend className={styles.label}>Opções salvas que precisam de revisão</legend>
            <p className={PENSION_HELP_CLASS}>A configuração atual não permite estas inclusões. Desmarque-as para continuar, ou confira a configuração e a competência desta simulação.</p>
            {unavailableSavedOptions.map(([, field, label]) => <label key={field} className={styles.checkboxLabel}>
                <input type="checkbox" className={styles.checkbox} checked onChange={event => { if (!event.target.checked) update(field, false); }} />
                <span>{label} — inclusão salva</span>
            </label>)}
        </fieldset>
    );
    const regimeStatus = describePensionRegime(state);
    return <div className="space-y-4">
        {activeSection === 'pension' && <>
        <section id="regime-previdenciario" tabIndex={-1} aria-labelledby={`${fieldId}-regime-titulo`} className={`${styles.formSection} ${calculatorTargetClass} space-y-3`}>
            <CalculatorCardHeading help={{ label: 'Explicação sobre regime previdenciário', content: <>
                <p>O Regime Próprio de Previdência Social (RPPS) é a previdência do servidor público. O PSS é a contribuição para esse regime que aparece no contracheque. Selecione o limite que se aplica à sua contribuição na competência da folha.</p>
                <ul className="list-disc space-y-1 pl-5">
                    <li><strong>Sem limite do teto do INSS.</strong> O PSS é calculado sobre as parcelas que compõem a base do RPPS, sem aplicar o teto do INSS.</li>
                    <li><strong>Limitada ao teto do INSS.</strong> O PSS é calculado sobre a base do RPPS até o teto vigente na competência selecionada.</li>
                </ul>
                <p>No Poder Judiciário da União, <strong>14/10/2013</strong> é o marco de início do regime de previdência complementar. Em regra, o limite se aplica a quem ingressou sob o novo regime ou formalizou a migração. Se você veio de outro cargo público sem interrupção do vínculo, confirme seu enquadramento com a Gestão de Pessoas. A data da posse no cargo atual, por si só, pode ser insuficiente.</p>
                <p>As alíquotas progressivas do RPPS da União incidem por faixas de remuneração, conforme o art. 11 da Emenda Constitucional nº 103/2019.</p>
                <p>Para reproduzir a inclusão de FC/CJ na base do PSS mensal do seu contracheque, marque a opção em Dados básicos, abaixo da seleção da função.</p>
                <p className="space-x-1">
                    <strong>Fundamentos legais</strong>{' '}
                    <a className="underline" href="https://portal.stf.jus.br/constituicao-supremo/artigo.asp?abrirArtigo=40&amp;abrirBase=CF" target="_blank" rel="noreferrer">Constituição Federal, art. 40, caput e §§ 14 a 16</a>{' · '}
                    <a className="underline" href="https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc103.htm" target="_blank" rel="noreferrer">Emenda Constitucional nº 103/2019, art. 11</a>{' · '}
                    <a className="underline" href="https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l10.887.htm" target="_blank" rel="noreferrer">Lei nº 10.887/2004, art. 4º</a>{' · '}
                    <a className="underline" href="https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12618.htm" target="_blank" rel="noreferrer">Lei nº 12.618/2012, arts. 1º e 3º</a>{' · '}
                    <a className="underline" href="https://www.funprespjud.com.br/wp-content/uploads/2022/02/portaria_559_11-10-2013_dou_14102013.pdf" target="_blank" rel="noreferrer">Portaria Previc nº 559/2013, publicada em 14/10/2013</a>
                </p>
                <HelpContentLinks guides={['contribuicao-previdenciaria-pss-funpresp']} tables={['pss']} />
            </>}}>
                <h5 id={`${fieldId}-regime-titulo`} className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">Regime previdenciário</h5>
            </CalculatorCardHeading>
            <PensionRegimeSelect className={styles.input} labelClassName={styles.label} compact
                label="Base de cálculo da contribuição"
                value={state.regimePrev} onChange={handleRegimePrevChange} disabled={!pensionContext}
                answer={handleRegimeAnswer && { confirmation: state.regimePrevConfirmacao, onAnswer: handleRegimeAnswer }} />
            {handleRegimeAnswer && regimeStatus?.confirmation === 'nao_confirmado' && <p className={PENSION_HELP_CLASS}>
                Regime não confirmado. O cálculo usa o regime {regimeStatus.label}. Esta é a mesma resposta da etapa Dados básicos.
            </p>}
        </section>
        <section id="abono-permanencia" tabIndex={-1} aria-labelledby={`${fieldId}-abono-titulo`} className={`${styles.formSection} ${calculatorTargetClass} space-y-3`}>
            <CalculatorCardHeading help={{ label: 'Explicação sobre abono de permanência', content: <>
                <p>O abono de permanência é devido ao servidor que já cumpriu os requisitos para aposentadoria voluntária e opta por permanecer em atividade. Nesta simulação, o valor corresponde à contribuição previdenciária (PSS) e é lançado como crédito na competência.</p>
                <p>Fundamento constitucional: art. 40, § 19, da Constituição Federal, conforme a regra de aposentadoria aplicável ao servidor. Para servidores que preencheram os requisitos até a entrada em vigor da EC nº 103/2019, aplica-se também o art. 3º, § 3º, da emenda, que preserva os critérios anteriores, inclusive o abono de permanência.</p>
                <p><a className="underline" href="https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm#art40" target="_blank" rel="noreferrer">Constituição Federal, art. 40, § 19</a>{' · '}<a className="underline" href="https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc103.htm" target="_blank" rel="noreferrer">Emenda Constitucional nº 103/2019, art. 3º, § 3º</a></p>
                <HelpContentLinks guides={['contribuicao-previdenciaria-pss-funpresp']} tables={['pss']} />
            </>}}>
                <h5 id={`${fieldId}-abono-titulo`} className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">Abono de permanência</h5>
            </CalculatorCardHeading>
            <label className={styles.checkboxLabel}>
                <input type="checkbox" className={styles.checkbox} checked={state.recebeAbono}
                    onChange={event => {
                        update('recebeAbono', event.target.checked);
                        if (event.target.checked) {
                            update('gaactaIncideAbono', true);
                            update('decimoIncideAbono', true);
                            update('feriasIncideAbono', true);
                        }
                    }} />
                <span>Recebo abono de permanência nesta competência</span>
            </label>
            {state.recebeAbono && <PresetGrossSummary compact lines={abonoGrossLines} />}
        </section>
        {!(showFunprespSection && config) && savedOptionsToReview}
        {showFunprespSection && config && <section id="funpresp-settings" tabIndex={-1} aria-labelledby={`${fieldId}-funpresp-title`} className={`${styles.formSection} ${calculatorTargetClass} space-y-3`}>
            <CalculatorCardHeading help={{ label: 'Explicação sobre Funpresp-Jud', content: <>
                <p>A Funpresp-Jud administra o plano de previdência complementar <strong>JusMP-Prev</strong>. O limite do RPPS e a inscrição no plano são informações distintas. Para reproduzir seu contracheque, selecione a modalidade e a alíquota que estavam vigentes no seu cadastro do plano no mês da folha.</p>
                {pensionContext?.unavailableReasons && Object.entries(pensionContext.unavailableReasons).map(([key, reason]) => <p key={key}>{key === 'patrocinado' ? 'Participação patrocinada indisponível' : 'Participação vinculada indisponível'}: {reason}</p>)}
                <ul className="list-disc space-y-1 pl-5">
                    <li><strong>Patrocinada.</strong> Para participantes com RPPS limitado ao teto do INSS e remuneração elegível acima desse teto. A contribuição normal é calculada sobre a parcela elegível que excede o teto. O órgão contribui com valor igual ao da contribuição normal do participante, até o limite previsto.</li>
                    <li><strong>Vinculada.</strong> Pode se aplicar a quem mantém o RPPS sem o limite do teto ou a quem, mesmo sujeito ao teto, tem remuneração igual ou inferior a ele, conforme as regras do plano. A contribuição incide sobre a base escolhida dentro dos limites do plano, sem contrapartida do órgão. No campo <strong>Base de contribuição escolhida no plano</strong>, informe o valor sobre o qual a alíquota é aplicada.</li>
                </ul>
                <p>Se você optou por incluir a <strong>FC/CJ</strong> na base do plano, confira essa escolha em <strong>Opções adicionais da Funpresp</strong>. Ela é independente da opção de incluir a mesma parcela no PSS em Dados básicos.</p>
                <p className="space-x-1">
                    <strong>Fundamentos legais</strong>{' '}
                    <a className="underline" href="https://portal.stf.jus.br/constituicao-supremo/artigo.asp?abrirArtigo=40&amp;abrirBase=CF" target="_blank" rel="noreferrer">Constituição Federal, art. 40, §§ 14 e 15</a>{' e '}
                    <a className="underline" href="https://portal.stf.jus.br/constituicao-supremo/artigo.asp?abrirArtigo=202&amp;abrirBase=CF" target="_blank" rel="noreferrer">art. 202</a>{' · '}
                    <a className="underline" href="https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12618.htm" target="_blank" rel="noreferrer">Lei nº 12.618/2012, arts. 1º, 13 e 16</a>{' · '}
                    <a className="underline" href="https://www.funprespjud.com.br/wp-content/uploads/2021/09/Plano-de-Beneficios-FunprespJud_2018.pdf" target="_blank" rel="noreferrer">Regulamento do plano JusMP-Prev</a>{' · '}
                    <a className="underline" href="https://www.funprespjud.com.br/adesao/" target="_blank" rel="noreferrer">Informações de adesão e contribuição</a>
                </p>
                <HelpContentLinks guides={['contribuicao-previdenciaria-pss-funpresp']} tables={['pss']} />
            </>}}>
                <h5 id={`${fieldId}-funpresp-title`} className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">Funpresp-Jud</h5>
            </CalculatorCardHeading>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <PensionParticipationSelect className={styles.input} labelClassName={styles.label} compact
                    value={state.funprespParticipacao} onChange={handleFunprespParticipacaoChange}
                    disabled={!pensionContext}
                    allowed={pensionContext?.allowed ?? []} unavailableReasons={pensionContext?.unavailableReasons} />
                {participates && <label className={styles.label}>Alíquota {state.funprespParticipacao === 'vinculado' ? 'vinculada' : 'normal patrocinada'}
                    <select id={`${fieldId}-funprespAliq`} aria-invalid={!funprespNormalOptions.includes(state.funprespAliq)} aria-describedby={!funprespNormalOptions.includes(state.funprespAliq) ? `${fieldId}-rate-help` : undefined} className={styles.input} value={state.funprespAliq} onChange={e => update('funprespAliq', Number(e.target.value))}>
                        {!funprespNormalOptions.includes(state.funprespAliq) && <option value={state.funprespAliq}>Selecione a alíquota</option>}
                        {funprespNormalOptions.map(rate => <option key={rate} value={rate}>{toPercentLabel(rate)}</option>)}
                    </select>
                    {!funprespNormalOptions.includes(state.funprespAliq) && <span id={`${fieldId}-rate-help`} className="block mt-1 text-body-xs text-error-600 dark:text-error-400">Selecione o percentual da sua adesão entre as alíquotas permitidas.</span>}
                </label>}
                {state.funprespParticipacao === 'vinculado' && <label className={styles.label}>Base de contribuição escolhida no plano (R$)
                    <MoneyField id={`${fieldId}-funprespBaseIntegral`} className={styles.input} aria-describedby="funpresp-urp-reference" aria-invalid={Boolean(linkedError && !linkedFeedback?.configuration)} value={state.funprespBaseIntegral} onValue={value => update('funprespBaseIntegral', value ?? 0)} aria-label="Base de contribuição escolhida no plano (R$)" />
                    <span className={PENSION_HELP_CLASS}>É o valor sobre o qual a alíquota será aplicada. Não informe aqui o desconto mensal do contracheque.</span>
                </label>}
                {state.funprespParticipacao === 'vinculado' && <label className={styles.label}>Mês e ano da inscrição ou alteração da base
                    <input id={`${fieldId}-funprespVinculadaInicio`} type="month" className={styles.input} aria-describedby="funpresp-date-help" value={state.funprespVinculadaInicio ?? ''} onChange={e => update('funprespVinculadaInicio', e.target.value)} />
                </label>}
            </div>
            {urp?.reference && <p id="funpresp-urp-reference" className={PENSION_HELP_CLASS}>
                Menor base permitida: <strong>{formatCurrency(urp.reference.minimo)}</strong>.
                {' '}Referência: {urp.reference.competencia}.
                {' '}<a href={/^https?:\/\//i.test(urp.reference.fonte) ? urp.reference.fonte : undefined} target="_blank" rel="noopener noreferrer" className="underline">Fonte oficial</a>
                {pensionContext && <> Máximo pela base elegível: {formatCurrency(pensionContext.base)}.</>}
            </p>}
            {urp?.reference && pensionContext && urp.reference.minimo <= pensionContext.base && <button type="button" className="text-body-xs font-semibold text-brand-blue underline decoration-brand-blue/40 hover:decoration-brand-blue dark:text-brand-sky dark:decoration-brand-sky/40 dark:hover:decoration-brand-sky" onClick={() => update('funprespBaseIntegral', urp.reference!.minimo)}>
                Usar menor base permitida
            </button>}
            {urp?.reference && <p className={PENSION_HELP_CLASS}>Use a menor base somente se ela corresponder à sua adesão ao plano.</p>}
            {state.funprespParticipacao === 'vinculado' && <p id="funpresp-date-help" className={PENSION_HELP_CLASS}>
                Use a inscrição ou alteração que já estava valendo no mês deste holerite.
                Uma alteração solicitada em novembro pode começar a valer somente em janeiro. Confira essa informação no cadastro do plano.
            </p>}
            {!pensionContext && <p role="status" className={PENSION_HELP_CLASS}>Aguarde a base previdenciária ou confira os dados salariais para escolher sua participação.</p>}
            {!selectionRequired && (linkedError || funprespValidationError) && (linkedFeedback?.configuration ?
                <div id="funpresp-urp-reference" role="status" className="rounded-lg border border-warning-300 bg-warning-50 p-4 text-body-xs text-warning-800 dark:bg-warning-900/20 dark:text-warning-200">
                    <p className="font-semibold">{linkedFeedback.title}</p>
                    <p className="mt-2">{linkedFeedback.message}</p>
                    <p className="mt-2">O resultado completo ficará disponível depois dessa atualização. Você pode continuar preenchendo as outras verbas; seu rascunho será mantido.</p>
                    <details className="mt-2"><summary className="cursor-pointer underline">Informações para suporte</summary><p className="mt-2 break-words">{linkedError}</p></details>
                </div> : <p id={urp?.reference ? undefined : "funpresp-urp-reference"} role="alert" className="text-body-xs text-error-600 dark:text-error-400">{linkedFeedback?.message || linkedError || funprespValidationError}</p>)}
            {savedOptionsToReview}
            {participates && <details className="space-y-3 border-t border-neutral-200 pt-3 dark:border-neutral-800"
                open={optionsOpen} id={`${fieldId}-options`} onToggle={event => setOptionsOpen(event.currentTarget.open)}>
                <summary className="cursor-pointer min-h-11 py-2 text-body font-bold text-brand-ink dark:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                    Opções adicionais da Funpresp ({activeFunprespOptions} {activeFunprespOptions === 1 ? 'ativa' : 'ativas'})
                </summary>
                {state.funprespRevisarOpcoes && <div role="alert" className="rounded-xl border border-warning-300 bg-warning-50 p-3.5 text-body-xs text-warning-900 dark:border-warning-700/60 dark:bg-warning-900/20 dark:text-warning-200">
                    <p>Esta simulação foi salva com a base antiga da Funpresp. Confira as opções de inclusão antes de recalcular.</p>
                    <button type="button" className="mt-2 font-semibold underline" onClick={() => update('funprespRevisarOpcoes', false)}>Confirmar opções da Funpresp</button>
                </div>}
                <fieldset className="space-y-2">
                    <legend className={styles.label}>Opções de inclusão na base da Funpresp</legend>
                    <p className="text-body-xs">Marque somente parcelas cuja inclusão você optou no plano. Estas escolhas são independentes da incidência no RPPS.</p>
                    <div className="flex flex-wrap gap-4">
                        {optionalItems.filter(([rule]) => config.incidenceRules?.[rule]).map(([, field, label]) => <label key={field} className={styles.checkboxLabel}>
                            <input type="checkbox" className={styles.checkbox} checked={Boolean(state[field])} onChange={e => update(field, e.target.checked)} />
                            <span>{label}</span>
                        </label>)}
                    </div>
                </fieldset>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <label className={styles.label}>Facultativa regular (%)
                        <DecimalField id={`${fieldId}-funprespFacul`} className={styles.input} value={Number((state.funprespFacul * 100).toFixed(6))} onValue={value => update('funprespFacul', (value ?? 0) / 100)} aria-label="Facultativa regular (%)" />
                    </label>
                    <label className={styles.label}>Aporte esporádico (R$)
                        <MoneyField id={`${fieldId}-funprespFaculValor`} className={styles.input} value={state.funprespFaculValor ?? 0} onValue={value => update('funprespFaculValor', value ?? 0)} aria-label="Aporte esporádico (R$)" />
                    </label>
                    <label className={styles.label}>Pagamento das facultativas e do aporte
                        <select id={`${fieldId}-funprespFaculForma`} className={styles.input} value={state.funprespFaculForma ?? 'folha'} onChange={e => update('funprespFaculForma', e.target.value)}>
                            <option value="folha">Desconto em folha</option>
                            <option value="externo">Pagamento externo</option>
                        </select>
                    </label>
                </div>
                <p className="text-body-xs text-neutral-600 dark:text-neutral-300">O desconto normal da Funpresp é calculado pela alíquota e pela base escolhidas. O aporte esporádico é um valor adicional: não informe nele o desconto normal do holerite.</p>
                <p className="text-body-xs text-neutral-600 dark:text-neutral-300">Contribuições facultativas não recebem contrapartida patronal. Pagamentos externos aparecem na memória e não reduzem o líquido da folha; a dedução anual será informada separadamente.</p>
                {funprespAdditionalValidationError && <p role="alert" className="text-body-xs text-error-600 dark:text-error-400">{funprespAdditionalValidationError}</p>}
            </details>}
        </section>}
        {hasSavedSubstitutionPss && (
            <p className={`${styles.formSection} text-body-xs text-neutral-600 dark:text-neutral-300`}>
                Esta simulação anterior tem PSS sobre substituição de função. O cálculo mantém a incidência registrada.
            </p>
        )}
        <details aria-label="Contribuições previdenciárias" className={`${styles.formSection} group`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none">
                <span className="text-label font-bold uppercase tracking-wide text-brand-ink dark:text-neutral-200">Contribuições previdenciárias</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-neutral-500 transition-transform group-open:rotate-180 dark:text-neutral-400" aria-hidden="true" />
            </summary>
            <div className="space-y-1.5 pt-3 text-body-xs text-neutral-700 dark:text-neutral-200">
                <dl className="space-y-1.5">
                    <div className="flex flex-wrap justify-between gap-2"><dt>Regime previdenciário</dt><dd className="font-medium text-brand-ink dark:text-white">{pensionRegimeGroup(state.regimePrev) === 'rpc' ? 'Limitado ao teto do INSS' : 'Sem limite do teto do INSS'}</dd></div>
                    <div className="flex flex-wrap justify-between gap-2"><dt>FC/CJ na base do PSS mensal</dt><dd className="font-medium text-brand-ink dark:text-white">{state.pssSobreFC ? 'Incluída' : 'Não incluída'}</dd></div>
                    {showFunprespSection && <div className="flex flex-wrap justify-between gap-2"><dt>Participação na Funpresp</dt><dd className="font-medium text-brand-ink dark:text-white">{state.funprespParticipacao === 'nao' ? 'Não participa' : state.funprespParticipacao === 'patrocinado' ? 'Patrocinada — com contrapartida' : 'Vinculada — sem contrapartida'}</dd></div>}
                </dl>
                {calculationReady ? <>
                    {(state.pensionMemory?.mensal || (state.pensionMemory?.thirteenth && state.pensionMemory.thirteenth.baseRpps > 0 && (state.pensionMemory.thirteenth.contribuicaoRpps ?? 0) > 0)) && (
                        <div className="space-y-3 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                            {state.pensionMemory?.mensal && renderRppsBreakdown(state.pensionMemory.mensal, {
                                base: 'Base de contribuição RPPS mensal',
                                effectiveRate: 'Alíquota efetiva RPPS mensal',
                                detailsTitle: 'Detalhamento por faixas (EC nº 103/2019)',
                                total: 'Contribuição ao RPPS (mensal)',
                            })}
                            {state.pensionMemory?.thirteenth && state.pensionMemory.thirteenth.baseRpps > 0 && (state.pensionMemory.thirteenth.contribuicaoRpps ?? 0) > 0 && (
                                <div className={state.pensionMemory?.mensal ? 'border-t border-neutral-200 pt-2.5 dark:border-neutral-800' : ''}>
                                    {renderRppsBreakdown(state.pensionMemory.thirteenth, {
                                        base: 'Base de contribuição RPPS (13º salário)',
                                        effectiveRate: 'Alíquota efetiva RPPS (13º salário)',
                                        detailsTitle: 'Detalhamento por faixas do 13º (EC nº 103/2019)',
                                        total: 'Contribuição ao RPPS (13º salário)',
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                    {pensionDiscountRows.length > 0 ? <div className="space-y-2 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                        {pensionDiscountRows.map(row => <div key={row.label} className="space-y-1">
                            <div className="flex flex-wrap justify-between gap-2"><dt>{row.label}</dt><dd className="font-mono tabular-nums font-bold text-error-600 dark:text-error-400">{formatCurrency(row.value)}</dd></div>
                            {row.details?.map((detail, index) => <div key={`${row.label}-${detail.label}-${index}`} className="flex flex-wrap justify-between gap-2 pl-3 text-neutral-600 dark:text-neutral-300">
                                <dt>{detail.label}</dt><dd className="font-mono tabular-nums">{formatCurrency(detail.value)}</dd>
                            </div>)}
                        </div>)}
                        <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-2.5 font-bold text-brand-ink dark:border-neutral-800 dark:text-white"><dt>Total de descontos previdenciários</dt><dd className="font-mono tabular-nums text-error-600 dark:text-error-400">{formatCurrency(pensionDiscountTotal)}</dd></div>
                    </div> : <p className="border-t border-neutral-200 pt-2.5 text-neutral-600 dark:border-neutral-800 dark:text-neutral-300">Não há descontos previdenciários nesta simulação.</p>}
                    <p className="text-neutral-600 dark:text-neutral-400">Os valores e detalhamentos seguem as mesmas rubricas previdenciárias do detalhamento final do holerite, incluindo PSS e Funpresp quando aplicáveis.</p>
                </> : <p role="status" className="pt-2 text-neutral-600 dark:text-neutral-300">{calculationError ? 'Resolva as pendências da simulação para consultar os valores deste resumo.' : 'Aguardando o cálculo atual para exibir a contribuição.'}</p>}
            </div>
        </details>
        </>
        }
        {activeSection === 'incomeTax' && <>
        <section id="dependentes-ir" tabIndex={-1} aria-labelledby={`${fieldId}-dependentes-titulo`} className={`${styles.formSection} ${calculatorTargetClass} space-y-3`}>
            <CalculatorCardHeading help={{ label: 'Explicação sobre dependentes para IR', content: <>
                <p>Informe a quantidade de dependentes legais cadastrados para fins de Imposto de Renda Retido na Fonte (IRRF). A dedução mensal por dependente é aplicada automaticamente conforme a tabela vigente na competência selecionada.</p>
                <p>Podem ser considerados dependentes, nos termos da legislação tributária, o cônjuge ou companheiro(a), filhos ou enteados até 21 anos (ou até 24 anos se cursando ensino superior ou escola técnica de segundo grau, ou de qualquer idade quando incapacitados física ou mentalmente para o trabalho), além das demais hipóteses previstas em lei.</p>
                <p>A partir de janeiro de 2026, aplica-se automaticamente o redutor mensal do IRRF instituído pela <strong>Lei nº 15.270/2025</strong> (art. 3º-A da Lei nº 9.250/1995): isenção integral para rendimentos tributáveis mensais até o limite de isenção vigente, redução gradual na faixa de transição e nenhuma redução acima do teto superior, conforme a tabela configurada para a competência.</p>
                <p className="space-x-1">
                    <strong>Fundamentos legais</strong>{' '}
                    <a className="underline" href="https://www.planalto.gov.br/ccivil_03/leis/l9250.htm" target="_blank" rel="noreferrer">Lei nº 9.250/1995, arts. 4º, III, e 35</a>{' · '}
                    <a className="underline" href="https://www.planalto.gov.br/ccivil_03/_Ato2023-2026/2025/Lei/L15270.htm" target="_blank" rel="noreferrer">Lei nº 15.270/2025 (redutor do IRRF)</a>{' · '}
                    <a className="underline" href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm" target="_blank" rel="noreferrer">Decreto nº 9.580/2018 (RIR/2018), arts. 71 e 90</a>{' · '}
                    <a className="underline" href="https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/57670" target="_blank" rel="noreferrer">IN RFB nº 1.500/2014, arts. 52 e 90</a>
                </p>
                <HelpContentLinks guides={['imposto-de-renda-servidor-publico']} tables={['irrf']} />
            </>}}>
                <h5 id={`${fieldId}-dependentes-titulo`} className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">Dependentes para IR</h5>
            </CalculatorCardHeading>
            <div className="max-w-xs">
            <div>
                <label htmlFor={`${fieldId}-dependentes`} className={styles.label}>Dependentes (IR)</label>
                <div className="flex items-stretch gap-2">
                    <button type="button" aria-label="Remover dependente" disabled={state.dependentes <= 0} onClick={() => update('dependentes', Math.max(0, state.dependentes - 1))} className="min-h-11 min-w-11 rounded-xl border border-neutral-300 bg-white text-h4 font-bold text-brand-ink transition-colors hover:border-brand-blue/50 hover:bg-brand-blue/5 hover:text-brand-blue disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky/50 dark:hover:text-brand-sky">−</button>
                    <input id={`${fieldId}-dependentes`} type="number" min={0} step={1} className={`${styles.input} text-center font-mono tabular-nums font-semibold`} value={state.dependentes} onChange={e => update('dependentes', Math.floor(toPositiveNumber(e.target.value)))} />
                    <button type="button" aria-label="Adicionar dependente" onClick={() => update('dependentes', state.dependentes + 1)} className="min-h-11 min-w-11 rounded-xl border border-neutral-300 bg-white text-h4 font-bold text-brand-ink transition-colors hover:border-brand-blue/50 hover:bg-brand-blue/5 hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky/50 dark:hover:text-brand-sky">+</button>
                </div>
            </div>
            </div>
            <div className="pt-1">
                <PresetGrossSummary compact lines={[
                    { label: 'Abatimento mensal dos dependentes (IR)', value: state.dependentes * (deducaoPorDependente ?? 0), isDiscount: false }
                ]} />
            </div>
        </section>
        <details aria-label="Descontos de Imposto de Renda" className={`${styles.formSection} group`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 select-none">
                <span className="text-label font-bold uppercase tracking-wide text-brand-ink dark:text-neutral-200">Descontos de Imposto de Renda</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-neutral-500 transition-transform group-open:rotate-180 dark:text-neutral-400" aria-hidden="true" />
            </summary>
            <div className="space-y-1.5 pt-3 text-body-xs text-neutral-700 dark:text-neutral-200">
                {calculationReady ? <>
                    {(() => {
                        const irMensal = state.incomeTaxMemory?.mensal;
                        const ir13 = state.incomeTaxMemory?.thirteenth;
                        const irVacation = state.incomeTaxMemory?.vacation;
                        const showMensal = Boolean(irMensal && (irMensal.rendimentosTributaveis > 0 || irMensal.impostoRetido > 0));
                        const show13 = Boolean(ir13 && ir13.rendimentosTributaveis > 0 && (ir13.impostoRetido > 0 || ir13.impostoTabela > 0));
                        const showVacation = Boolean(irVacation && irVacation.rendimentosTributaveis > 0 && (irVacation.impostoRetido > 0 || irVacation.impostoTabela > 0));
                        if (!showMensal && !show13 && !showVacation) return null;
                        return (
                            <div className="space-y-3 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                                {showMensal && irMensal && renderIncomeTaxBreakdown(irMensal, {
                                    base: 'Base de cálculo IRRF mensal',
                                    detailsTitle: 'Memória de cálculo do IRRF (mensal)',
                                    total: 'Imposto retido (mensal)',
                                })}
                                {show13 && ir13 && (
                                    <div className={showMensal ? 'border-t border-neutral-200 pt-2.5 dark:border-neutral-800' : ''}>
                                        {renderIncomeTaxBreakdown(ir13, {
                                            base: 'Base de cálculo IRRF (13º salário)',
                                            detailsTitle: 'Memória de cálculo do IRRF (13º salário)',
                                            total: 'Imposto retido (13º salário)',
                                        })}
                                    </div>
                                )}
                                {showVacation && irVacation && (
                                    <div className={(showMensal || show13) ? 'border-t border-neutral-200 pt-2.5 dark:border-neutral-800' : ''}>
                                        {renderIncomeTaxBreakdown(irVacation, {
                                            base: 'Base de cálculo IRRF (férias)',
                                            detailsTitle: 'Memória de cálculo do IRRF (férias)',
                                            total: 'Imposto retido (férias)',
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })()}
                    {irDiscountRows.length > 0 ? <div className="space-y-2 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
                        {irDiscountRows.map(row => <div key={row.label} className="space-y-1">
                            <div className="flex flex-wrap justify-between gap-2"><dt>{row.label}</dt><dd className="font-mono tabular-nums font-bold text-error-600 dark:text-error-400">{formatCurrency(row.value)}</dd></div>
                            {row.details?.map((detail, index) => <div key={`${row.label}-${detail.label}-${index}`} className="flex flex-wrap justify-between gap-2 pl-3 text-neutral-600 dark:text-neutral-300">
                                <dt>{detail.label}</dt><dd className="font-mono tabular-nums">{formatCurrency(detail.value)}</dd>
                            </div>)}
                        </div>)}
                        <div className="flex flex-wrap justify-between gap-2 border-t border-neutral-200 pt-2.5 font-bold text-brand-ink dark:border-neutral-800 dark:text-white"><dt>Total de descontos de IR</dt><dd className="font-mono tabular-nums text-error-600 dark:text-error-400">{formatCurrency(irDiscountTotal)}</dd></div>
                    </div> : <p className="border-t border-neutral-200 pt-2.5 text-neutral-600 dark:border-neutral-800 dark:text-neutral-300">Não há descontos de IR nesta simulação.</p>}
                    <p className="text-neutral-600 dark:text-neutral-400">Os valores e detalhamentos seguem as mesmas rubricas do detalhamento final do holerite, incluindo exercício corrente, exercícios anteriores, férias e 13º quando aplicáveis.</p>
                </> : <p role="status" className="pt-2 text-neutral-600 dark:text-neutral-300">{calculationError ? 'Resolva as pendências da simulação para consultar os valores deste resumo.' : 'Aguardando o cálculo atual para exibir as bases e os descontos.'}</p>}
            </div>
        </details>
        </>}
    </div>;
};
