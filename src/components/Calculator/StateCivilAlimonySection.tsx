import React from 'react';
import { missingStateCivilAnswers, stateCivilCompetence, stateCivilInputsOf } from '../../services/agency/adapters/stateCivilStateToParams';
import { ALIMONY_ID } from '../../services/agency/engine/modules/stateCivilAlimony';
import { resolveMonth } from '../../services/config/monthlyRule';
import { formatCurrency } from '../../utils/calculations';
import { stateCivilDiscountText } from '../../utils/stateCivilPayslip';
import { StateAlimonyEditor } from './alimony/StateAlimonyEditor';
import { StateCivilAmountList, StateCivilCard, StateCivilPendencyNotes, type StateCivilSectionProps } from './StateCivilCard';
import { styles } from './styles';

/** Pensão alimentícia: desconto do mês e, no percentual, dos eventos escolhidos. */
export const StateCivilAlimonySection: React.FC<StateCivilSectionProps> = ({ courtConfig, state, memory, onChange }: StateCivilSectionProps) => {
    const { rules } = courtConfig.stateCivilPayroll!;
    const inputs = stateCivilInputsOf(state);
    const { alimony } = inputs;
    const competence = stateCivilCompetence(state);
    const rule = resolveMonth(rules.alimony?.versions, competence);
    const problem = alimony && missingStateCivilAnswers(courtConfig, competence, inputs).find(item => item.id === 'pensao')?.message;
    const discounts = memory ? [...memory.discounts, ...(memory.events ?? []).flatMap(event => event.discounts)].filter(item => item.id === ALIMONY_ID) : [];

    return (
        <StateCivilCard id="pensao-alimenticia" title="Pensão alimentícia" source={rule?.source} help={
            <>
                <p>Siga a decisão judicial ou o acordo. No percentual, abra Personalizar e marque o que entra na base.</p>
                <p>O percentual também alcança o 13º e o terço de férias desta folha, cada um com a sua linha. O valor fixo sai só na folha do mês.</p>
                <p>Ela só reduz o Imposto de Renda quando há decisão judicial, acordo homologado ou escritura pública.</p>
            </>
        }>
            <label className={styles.checkboxLabel}>
                <input type="checkbox" className={styles.checkbox} checked={Boolean(alimony)}
                    onChange={event => onChange({ alimony: event.target.checked ? { mode: 'percentual', percent: 0, amount: 0 } : undefined })} />
                <span>Pago pensão alimentícia em folha</span>
            </label>
            {alimony && (
                <StateAlimonyEditor alimony={alimony} composition={memory?.alimony?.composition} ready={Boolean(memory) || Boolean(problem)}
                    deductionsHint="Marque os descontos que a decisão manda abater da base. A escolha vale também para o 13º e as férias."
                    onChange={patch => onChange({ alimony: { ...alimony, ...patch } })} />
            )}
            {problem && <p role="status" className="text-body-sm font-semibold text-warning-800 dark:text-warning-200">{problem}</p>}
            {discounts.length > 0 && (
                <div aria-live="polite" className="space-y-2">
                    <StateCivilAmountList label="Pensão alimentícia" lines={discounts.map(item => ({
                        label: item.label, detail: stateCivilDiscountText(item), value: `− ${formatCurrency(item.amount)}`,
                    }))} />
                    <StateCivilPendencyNotes memory={memory} subjects={[rules.alimony?.label ?? '']} />
                </div>
            )}
        </StateCivilCard>
    );
};
