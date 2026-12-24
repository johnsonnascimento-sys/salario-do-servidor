import React from 'react';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';
import { styles } from './styles';

interface Props {
    id: string;
    title: string;
    /** Texto do botão de ajuda; a norma vem da configuração. */
    help?: React.ReactNode;
    source?: string;
    children: React.ReactNode;
}

/** Cartão de etapa com título e ajuda, no padrão da folha federal. */
export const MilitaryCard: React.FC<Props> = (props: Props) => {
    const { id, title, help, source, children } = props;
    return (
        <section id={id} tabIndex={-1} aria-labelledby={`${id}-titulo`} className={`${styles.formSection} ${calculatorTargetClass} space-y-4`}>
            <CalculatorCardHeading help={help ? { label: `Explicação sobre ${title}`, content: <MilitaryHelp source={source}>{help}</MilitaryHelp> } : undefined}>
                <h3 id={`${id}-titulo`} className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">{title}</h3>
            </CalculatorCardHeading>
            {children}
        </section>
    );
};

export const MilitaryHelp: React.FC<{ source?: string; children: React.ReactNode }> = (props: { source?: string; children: React.ReactNode }) => (
    <>
        <p>{props.children}</p>
        {props.source && <p><a className="underline" href={props.source} target="_blank" rel="noreferrer">Consultar a norma</a></p>}
    </>
);
