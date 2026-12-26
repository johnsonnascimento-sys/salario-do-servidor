import React from 'react';
import { acceptsDesignation } from '../../services/agency/engine/modules/militaryReserveDesignation';
import { inactiveStatusOf } from '../../services/agency/engine/modules/militaryInactive';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { MilitaryBenefitAccumulationInput, MilitaryInactiveConfig, MilitaryReserveDesignationInput } from '../../types/militaryInactive';
import type { MilitaryInputs, MilitaryPayrollMemory, MilitaryPayrollRules } from '../../types/militaryPayroll';
import { type EditorProps, Notes } from './MilitaryActiveCreditEditors';
import { MilitaryCard } from './MilitaryCard';
import { CheckField, Field, NumberField } from './MilitaryFields';
import { PresetGrossSummary } from './PresetGrossSummary';
import { styles } from './styles';

interface CardProps {
    rules: MilitaryPayrollRules;
    inputs: MilitaryInputs;
    competence: string;
    memory?: MilitaryPayrollMemory;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

const hint = 'text-body-xs text-neutral-600 dark:text-neutral-400';
type AccumulationVersion = NonNullable<MilitaryInactiveConfig['benefit_accumulation']>['versions'][number];
type DesignationVersion = NonNullable<MilitaryInactiveConfig['reserve_designation']>['versions'][number];

/** Outra aposentadoria ou pensão: limite único da previdência e redutor sobre o benefício menor. */
export const MilitaryAccumulationCard: React.FC<CardProps> = ({ rules, inputs, competence, memory, onChange }) => {
    const status = inactiveStatusOf(rules, inputs);
    const settings = rules.benefit_accumulation;
    if (!status || !settings) return null;
    const rule = resolveMonth<AccumulationVersion>(settings.versions, competence);
    const input = inputs.accumulation;
    const patch = (next: Partial<MilitaryBenefitAccumulationInput>) => onChange({ accumulation: { ...input, ...next } });
    const reducible = settings.reducible_statuses.includes(status.code);
    const result = memory?.inactive?.accumulation;
    return (
        <MilitaryCard id="acumulacao-beneficios" title={settings.label} source={rule?.source}
            help="Quem recebe mais de uma aposentadoria ou pensão tem um só limite sem previdência para a soma. Na pensão, o benefício menor também pode ser reduzido. O simulador atende dois benefícios.">
            <CheckField label="Recebo outra aposentadoria ou pensão" checked={Boolean(input)}
                onChange={checked => onChange({ accumulation: checked ? {} : undefined })} />
            {input && (
                <>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <NumberField label="Valor bruto do outro benefício (R$)" step="0.01" value={input.otherBenefit}
                            onChange={otherBenefit => patch({ otherBenefit })} />
                        <Field label="Onde o limite sem previdência é usado primeiro">
                            <select className={styles.input} value={input.limitPlacement ?? 'aqui'}
                                onChange={event => patch({ limitPlacement: event.target.value as MilitaryBenefitAccumulationInput['limitPlacement'] })}>
                                <option value="aqui">Neste holerite</option>
                                <option value="outro">No outro benefício</option>
                            </select>
                        </Field>
                    </div>
                    {reducible && (
                        <div className="space-y-1">
                            <CheckField label="Aplicar o redutor de quem acumula benefícios" checked={input.reduce} onChange={reduce => patch({ reduce })} />
                            <p className={hint}>
                                Informe os dois valores antes do redutor. O maior fica inteiro. Não marque se o direito aos dois surgiu até 13/11/2019.{' '}
                                {rule && <a className="underline" href={rule.reducer_source} target="_blank" rel="noreferrer">Norma</a>}
                            </p>
                        </div>
                    )}
                    {result && result.otherBenefit > 0 && (
                        <>
                            <PresetGrossSummary compact lines={[
                                ...(result.reduction ? [{ label: result.reduction.target === 'este' ? 'Sua quota depois do redutor' : 'Outro benefício depois do redutor', value: result.reduction.after, isDiscount: false }] : []),
                                { label: 'Limite sem previdência neste holerite', value: result.limitHere, isDiscount: false },
                                { label: 'Base que ainda contribui no outro benefício', value: result.otherContributionBase, isDiscount: false },
                            ]} />
                            {result.reduction?.target === 'outro' && <p className={hint}>O redutor recai no outro benefício. A sua quota não muda.</p>}
                        </>
                    )}
                </>
            )}
        </MilitaryCard>
    );
};

/** Diárias e 1/3 de férias do militar da reserva designado. */
export const MilitaryDesignationEditor: React.FC<EditorProps & { rules: MilitaryPayrollRules; competence: string }> = ({ inputs, rules, competence, memory, onChange }) => {
    const rule = resolveMonth<DesignationVersion>(rules.reserve_designation?.versions, competence);
    if (!acceptsDesignation(rules, inputs)) return null;
    const input = inputs.reserveDesignation ?? {};
    const patch = (next: Partial<MilitaryReserveDesignationInput>) => onChange({ reserveDesignation: { ...input, ...next } });
    return (
        <div className="space-y-3">
            <div className="grid gap-2 sm:grid-cols-2">
                {inputs.benefitMode === 'informado' && (
                    <Field label="Quadro">
                        <select className={styles.input} value={input.cargo ?? ''} onChange={event => patch({ cargo: event.target.value || undefined })}>
                            <option value="">Escolha</option>
                            {(rule?.coefficients ?? []).map(item => <option key={item.cargo} value={item.cargo}>{item.label}</option>)}
                        </select>
                    </Field>
                )}
                <NumberField label="Dias trabalhados no mês" max={rule?.max_monthly_days} value={input.days} onChange={days => patch({ days })} />
            </div>
            <CheckField label="Recebo o 1/3 de férias da designação neste mês" checked={input.vacationThird} onChange={vacationThird => patch({ vacationThird })} />
            {input.vacationThird && <p className={hint}>Se o mês foi todo de férias, informe {rule?.vacation_days} dias.</p>}
            <Notes memory={memory} />
        </div>
    );
};
