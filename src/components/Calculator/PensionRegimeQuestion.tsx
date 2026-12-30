import React, { useId } from 'react';
import type { RegimeNet } from '../../hooks/calculator/useRegimeNets';
import { describePensionRegime, pensionRegimeGroup, type PensionRegimeAnswer, type PensionRegimeSource } from '../../utils/pensionRegimeStatus';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { HelpContentLinks } from './HelpContentLinks';
import { RegimeNets } from './RegimeNotice';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';

export const PENSION_REGIME_QUESTION_ID = 'pergunta-regime-previdenciario';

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

/** Pergunta de "Dados básicos". Usa a mesma resposta da etapa de Previdência. */
export const PensionRegimeQuestion: React.FC<{
    state: PensionRegimeSource;
    nets: RegimeNet[] | null;
    onAnswer: (answer: PensionRegimeAnswer) => void;
    styles: any;
    intro?: string;
    headingAs?: 'h2' | 'h4';
}> = ({ state, nets, onAnswer, styles, intro, headingAs: Heading = 'h4' }) => {
    const id = useId();
    const status = describePensionRegime(state);
    if (!status || status.confirmation === 'nao_se_aplica') return null;
    const answer = status.unknown ? 'nao_sei' : status.confirmation === 'confirmado' ? pensionRegimeGroup(state.regimePrev) : null;
    return (
        <section id={PENSION_REGIME_QUESTION_ID} tabIndex={-1} aria-labelledby={`${id}-titulo`}
            className={`${styles.formSection} ${calculatorTargetClass} space-y-3`}>
            <CalculatorCardHeading help={{ label: 'Como saber seu regime previdenciário', content: <>
                <PensionRegimeGuidance />
                <HelpContentLinks guides={['contribuicao-previdenciaria-pss-funpresp']} tables={['pss']} />
            </> }}>
                <Heading id={`${id}-titulo`} className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">Regime previdenciário</Heading>
            </CalculatorCardHeading>
            {intro && <p className="text-body-sm text-neutral-700 dark:text-neutral-300">{intro}</p>}
            <fieldset aria-describedby={`${id}-situacao`} className="space-y-2">
                <legend className="text-body text-neutral-700 dark:text-neutral-200">Como é a sua contribuição para a previdência (PSS)?</legend>
                {OPTIONS.map(option => (
                    <label key={option.value} className={styles.checkboxLabel}>
                        <input type="radio" name={`${id}-regime`} value={option.value} checked={answer === option.value}
                            aria-describedby={`${id}-${option.value}`} onChange={() => onAnswer(option.value)}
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
