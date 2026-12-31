import React, { useId } from 'react';
import type { RegimeNet } from '../../hooks/calculator/useRegimeNets';
import { describePensionRegime, pensionRegimeGroup, type PensionRegimeAnswer, type PensionRegimeSource } from '../../utils/pensionRegimeStatus';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { HelpContentLinks } from './HelpContentLinks';
import { RegimeNets } from './RegimeNotice';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';

export const PENSION_REGIME_QUESTION_ID = 'regime-previdenciario';

const OPTIONS: Array<{ value: PensionRegimeAnswer; label: string; help: string }> = [
    { value: 'antigo', label: 'Sem limite do teto do INSS', help: 'O PSS incide sobre toda a base de contribuição.' },
    { value: 'rpc', label: 'Limitada ao teto do INSS', help: 'O PSS incide só até o teto do INSS.' },
    { value: 'nao_sei', label: 'Não sei', help: 'Mostra o líquido nos dois casos.' },
];

const PensionRegimeGuidance: React.FC = () => (
    <div className="space-y-2 text-body-sm text-neutral-700 dark:text-neutral-200">
        <p className="font-semibold">Como descobrir</p>
        <ul className="list-disc space-y-1 pl-5">
            <li><strong>Ingresso:</strong> em regra, a contribuição é limitada para quem ingressou a partir de 14/10/2013, início da previdência complementar no PJU e no MPU.</li>
            <li><strong>Vínculo anterior:</strong> se você já era servidor público e mudou de cargo sem interrupção, a data da posse no cargo atual pode não bastar.</li>
            <li><strong>Migração:</strong> quem ingressou antes e formalizou a migração para a previdência complementar também tem o limite.</li>
        </ul>
        <p>Na dúvida, confirme com a Gestão de Pessoas do seu órgão.</p>
    </div>
);

/** Pergunta unificada de regime previdenciário (etapa Previdência e abono e Simulação Rápida). */
export const PensionRegimeQuestion: React.FC<{
    state: PensionRegimeSource;
    nets: RegimeNet[] | null;
    onAnswer: (answer: PensionRegimeAnswer) => void;
    styles: any;
    disabled?: boolean;
    headingAs?: 'h2' | 'h4' | 'h5';
}> = ({ state, nets, onAnswer, styles, disabled = false, headingAs: Heading = 'h4' }) => {
    const id = useId();
    const status = describePensionRegime(state);
    if (!status || status.confirmation === 'nao_se_aplica') return null;
    const answer = status.unknown ? 'nao_sei' : status.confirmation === 'confirmado' ? pensionRegimeGroup(state.regimePrev) : null;
    return (
        <section id={PENSION_REGIME_QUESTION_ID} tabIndex={-1} aria-labelledby={`${id}-titulo`}
            className={`${styles.formSection} ${calculatorTargetClass} space-y-3`}>
            <CalculatorCardHeading help={{ label: 'Explicação sobre regime previdenciário', content: <>
                <p>O Regime Próprio de Previdência Social (RPPS) é a previdência do servidor público. O PSS é a contribuição para esse regime que aparece no contracheque. Selecione o limite que se aplica à sua contribuição na competência da folha.</p>
                <ul className="list-disc space-y-1 pl-5">
                    <li><strong>Sem limite do teto do INSS.</strong> O PSS é calculado sobre as parcelas que compõem a base do RPPS, sem aplicar o teto do INSS.</li>
                    <li><strong>Limitada ao teto do INSS.</strong> O PSS é calculado sobre a base do RPPS até o teto vigente na competência selecionada.</li>
                    <li><strong>Não sei.</strong> Mostra o líquido nos dois casos e orienta como descobrir seu enquadramento, mantendo o regime atual enquanto você não confirma.</li>
                </ul>
                <p>No Poder Judiciário da União (PJU) e no Ministério Público da União (MPU), <strong>14/10/2013</strong> é o marco de início do regime de previdência complementar. Em regra, o limite se aplica a quem ingressou sob o novo regime ou formalizou a migração. Se você veio de outro cargo público sem interrupção do vínculo, confirme seu enquadramento com a Gestão de Pessoas. A data da posse no cargo atual, por si só, pode ser insuficiente.</p>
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
            </> }}>
                <Heading id={`${id}-titulo`} className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">Regime previdenciário</Heading>
            </CalculatorCardHeading>
            <fieldset aria-describedby={`${id}-situacao`} className="space-y-2">
                <legend className="text-body text-neutral-700 dark:text-neutral-200">Como é a sua contribuição para a previdência (PSS)?</legend>
                {OPTIONS.map(option => (
                    <label key={option.value} className={styles.checkboxLabel}>
                        <input type="radio" name={`${id}-regime`} value={option.value} checked={answer === option.value}
                            disabled={disabled} aria-describedby={`${id}-${option.value}`} onChange={() => onAnswer(option.value)}
                            className="h-4 w-4 shrink-0 accent-brand-blue" />
                        <span className="min-w-0">
                            <span className="block font-semibold">{option.label}</span>
                            <span id={`${id}-${option.value}`} aria-hidden="true" className="block text-body-xs text-neutral-600 dark:text-neutral-400">{option.help}</span>
                        </span>
                    </label>
                ))}
            </fieldset>
            <p id={`${id}-situacao`} role="status" className="text-body-xs text-neutral-600 dark:text-neutral-300">
                {answer === null && `Ainda não confirmado. O cálculo usa o regime ${status.label}.`}
                {answer === 'nao_sei' && `Enquanto você não confirmar, o cálculo usa o regime ${status.label}.`}
                {status.confirmation === 'confirmado' && 'Regime confirmado.'}
                {status.funprespExcluded && ' A Funpresp não está incluída: se você participa, informe na etapa Previdência e abono.'}
            </p>
            {answer === 'nao_sei' && <>
                {nets && <RegimeNets nets={nets} tone="light" />}
                <PensionRegimeGuidance />
            </>}
        </section>
    );
};
