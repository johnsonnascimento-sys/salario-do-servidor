import React from 'react';
import { forecastMilitaryPromotion } from '../../services/agency/engine/modules/militaryPromotionNotice';
import type { MilitaryPromotionNoticeConfig } from '../../types/militaryActiveCredits';
import { formatCurrency } from '../../utils/calculations';
import { NumberField } from './MilitaryFields';

interface Props {
    config: MilitaryPromotionNoticeConfig;
    salaries: { from: number; to: number };
    gratificationRate: number;
    competence: string;
    admissionYear?: number;
    onChange: (admissionYear: number | undefined) => void;
}

/** Calendário de promoção por ano de ingresso. Só avisa: a graduação continua sendo escolha da pessoa. */
export const MilitaryPromotionNotice: React.FC<Props> = ({ config, salaries, gratificationRate, competence, admissionYear, onChange }) => {
    const forecast = forecastMilitaryPromotion(config, admissionYear, competence, salaries, gratificationRate);
    const { label, to_padrao: target, min_years: years, source } = config;
    return (
        <div id="promocao" tabIndex={-1} className="mt-3 space-y-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-700">
            <h4 className="text-body font-bold text-brand-ink dark:text-white">{label}</h4>
            <div className="max-w-xs">
                <NumberField label="Ano de ingresso na PM (opcional)" value={admissionYear} onChange={onChange} />
            </div>
            <div className="space-y-1 text-body-sm text-neutral-700 dark:text-neutral-200" aria-live="polite">
                {forecast?.date && (
                    <>
                        <p>
                            Data prevista: <strong>{forecast.date.split('-').reverse().join('/')}</strong>, para quem tem mais de {years} anos de efetivo exercício.
                            {' '}Na tabela deste mês, {target} recebe <strong>{formatCurrency(forecast.monthlyGain)}</strong> a mais de padrão e RETP.
                        </p>
                        {forecast.reached && <p>A data já chegou nesta folha. Se a sua promoção foi publicada, troque a graduação para {target}.</p>}
                    </>
                )}
                {forecast && !forecast.date && <p>O calendário não alcança este ano de ingresso. A regra geral pede {years} anos na graduação.</p>}
                <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                    É só um aviso: a simulação não muda a graduação.{' '}
                    <a className="underline" href={source} target="_blank" rel="noreferrer">Consultar a norma</a>
                </p>
            </div>
        </div>
    );
};
