import React from 'react';
import type { StateCivilCeilingMemory } from '../../types/stateCivilCeiling';
import { formatCurrency } from '../../utils/calculations';
import { CEILING_GROUPS } from '../../utils/militaryCeilingMemory';
import { STATE_CIVIL_CEILING_NOTICE, stateCivilCeilingBaseRows, stateCivilCeilingSeparateText } from '../../utils/stateCivilPayslip';
import { StateCivilAmountList, StateCivilCard, StateCivilNoteList, stateCivilTextClass, type StateCivilSectionProps } from './StateCivilCard';

const listTitleClass = 'text-body-sm font-semibold text-brand-ink dark:text-white';

/** O teto só merece destaque no resultado quando há, ou pode haver, excesso. */
export const hasStateCivilCeilingExcess = (ceiling?: StateCivilCeilingMemory) =>
    Boolean(ceiling && (ceiling.amount > 0 || ceiling.amountWithPending !== undefined || ceiling.separate.some(item => item.amount > 0)));

/** Conferência do abate-teto: soma, limite, excesso e o que ficou fora. Desligado, é só estimativa. */
export const StateCivilCeilingSection: React.FC<Pick<StateCivilSectionProps, 'courtConfig' | 'memory'>> = ({ courtConfig, memory }: Pick<StateCivilSectionProps, 'courtConfig' | 'memory'>) => {
    const ceiling = memory?.ceiling;
    if (!ceiling) {
        return (
            <StateCivilCard id="abate-teto" title="Abate-teto constitucional">
                <p className={stateCivilTextClass}>
                    {courtConfig.abateTetoRules && !memory ? 'A conferência aparece depois de responder às perguntas em aberto.' : 'Não há regra do teto cadastrada para este mês.'}
                </p>
            </StateCivilCard>
        );
    }
    const { applied, amount, amountWithPending, base, limit, limitLabel, components, separate, label, source } = ceiling;
    const bases = stateCivilCeilingBaseRows(ceiling);
    // O aviso do teto traz o nome dele no texto ou entre os itens a que se refere.
    const notes = memory.pendencies.filter(item => [item.message, ...item.subjects].some(text => text.startsWith(label)));
    return (
        <StateCivilCard id="abate-teto" title={label} source={source}
            help={<>
                <p>A soma das verbas do mês não pode passar do limite do Poder Judiciário do Estado. O 13º e o terço de férias são comparados sozinhos com o limite.</p>
                {!applied && <p>O abate-teto é só uma estimativa e não reduz o líquido.</p>}
            </>}>
            {!applied && <p className={stateCivilTextClass}><strong>{STATE_CIVIL_CEILING_NOTICE}</strong></p>}
            <div aria-live="polite" className="space-y-4">
                <StateCivilAmountList label="Conferência do teto" lines={[
                    { label: 'Verbas sujeitas ao teto', value: formatCurrency(base) },
                    { label: 'Limite do mês', detail: limitLabel, value: formatCurrency(limit) },
                    { label: applied ? 'Abate descontado' : 'Excesso estimado', value: formatCurrency(amount), emphasized: true },
                    ...(amountWithPending === undefined ? [] : [{ label: 'Excesso com as verbas sem norma confirmada', value: formatCurrency(amountWithPending) }]),
                ]} />
                {CEILING_GROUPS.filter(group => group.kind !== 'separate').map(({ kind, label: title }) => {
                    const items = components.filter(item => item.kind === kind);
                    return items.length > 0 && (
                        <div key={kind}>
                            <h4 className={listTitleClass}>{title}</h4>
                            <StateCivilAmountList label={title} lines={items.map(item => ({
                                label: item.label, detail: kind === 'monthly' ? undefined : item.provision, value: formatCurrency(item.amount),
                            }))} />
                        </div>
                    );
                })}
                {separate.length > 0 && (
                    <div>
                        <h4 className={listTitleClass}>Conferido à parte</h4>
                        <StateCivilAmountList label="Conferido à parte" lines={separate.map(item => ({
                            label: item.label, detail: stateCivilCeilingSeparateText(item, limit), value: formatCurrency(item.amount),
                        }))} />
                    </div>
                )}
                {bases.length > 0 && (
                    <div>
                        <h4 className={listTitleClass}>{applied ? 'Bases antes e depois do abate' : 'Bases, se o abate fosse aplicado'}</h4>
                        <StateCivilAmountList label="Bases dos descontos" lines={bases.map(row => ({
                            label: row.label, detail: `Sem o abate: ${formatCurrency(row.before)}`, value: formatCurrency(row.after),
                        }))} />
                    </div>
                )}
                <StateCivilNoteList notes={notes} />
            </div>
        </StateCivilCard>
    );
};
