import React from 'react';
import type {
    MilitaryInputs,
    MilitaryPayrollRules,
    MilitaryResultsBonusInput,
    MilitaryTravelDailyInput,
    MilitaryTravelDestinationTier,
} from '../../types/militaryPayroll';
import { formatPercent } from '../../services/agency/engine/modules/militaryRules';
import { resolveMonth } from '../../services/config/monthlyRule';
import { CheckField, ChoiceField, Field, NumberField, TextField } from './MilitaryFields';
import { newResultsBonus } from './militaryRuleTexts';
import { styles } from './styles';

const newId = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
const removeBtn = 'text-body-xs font-semibold text-error-700 hover:underline dark:text-error-400';
const addBtn =
    'inline-flex min-h-9 items-center rounded-lg border border-brand-blue/40 bg-brand-blue/5 px-3 py-1.5 text-body-xs font-semibold text-brand-blue hover:bg-brand-blue hover:text-white dark:border-brand-sky/40 dark:text-brand-sky';
const card = 'space-y-2 rounded-xl border border-neutral-200 p-3 dark:border-neutral-700';

interface EditorProps {
    rules: MilitaryPayrollRules;
    competence: string;
    inputs: MilitaryInputs;
    onChange: (change: Partial<MilitaryInputs>) => void;
}

/** Bonificação por Resultados: cota em UBVs, reais ou índice, acumulado do ano e exclusões. */
export const MilitaryResultsBonusEditor: React.FC<EditorProps> = ({ rules, competence, inputs, onChange }) => {
    const items = inputs.resultsBonuses ?? [];
    const rule = resolveMonth<NonNullable<MilitaryPayrollRules['results_bonus']>['versions'][number]>(rules.results_bonus?.versions, competence);
    const patch = (idx: number, next: Partial<MilitaryResultsBonusInput>) =>
        onChange({ resultsBonuses: items.map((it, i) => (i === idx ? { ...it, ...next } : it)) });
    return (
        <div className="space-y-3">
            {items.map((item, idx) => (
                <div key={item.id} className={card}>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <NumberField label="Exercício avaliado" value={item.evaluatedYear} onChange={evaluatedYear => patch(idx, { evaluatedYear: evaluatedYear ?? 0 })} />
                        <NumberField label="Bimestre (1 a 6)" max={6} value={item.bimester} onChange={bimester => patch(idx, { bimester: bimester ?? 0 })} />
                        <Field label="Forma de apuração">
                            <select className={styles.input} value={item.mode === 'ubvs' || item.mode === 'reais' ? item.mode : 'indexes'} onChange={e => patch(idx, { mode: e.target.value as MilitaryResultsBonusInput['mode'] })}>
                                <option value="ubvs">UBVs informadas</option>
                                <option value="reais">Valor em reais</option>
                                <option value="indexes">Índice de cumprimento de metas</option>
                            </select>
                        </Field>
                        {item.mode === 'ubvs' && <NumberField label="UBVs" step="0.01" value={item.informedUbvs} onChange={informedUbvs => patch(idx, { informedUbvs })} />}
                        {item.mode === 'reais' && <NumberField label="Valor (R$)" step="0.01" value={item.informedReais} onChange={informedReais => patch(idx, { informedReais })} />}
                        {item.mode !== 'ubvs' && item.mode !== 'reais' && (
                            <NumberField label="Índice de metas (0 a 1)" step="0.01" value={item.goalAchievementIndex} onChange={goalAchievementIndex => patch(idx, { goalAchievementIndex })} />
                        )}
                        <NumberField label="Participação no período (0 a 1)" step="0.01" max={1} value={item.effectiveDaysRatio} onChange={ratio => patch(idx, { effectiveDaysRatio: ratio ?? 0 })} />
                        <NumberField label="UBVs já recebidas no ano, fora desta folha" step="0.01" value={item.previousAnnualUbvs} onChange={previousAnnualUbvs => patch(idx, { previousAnnualUbvs })} />
                    </div>
                    <CheckField label={`Regime adicional comprovado${rule ? ` (${rule.additional_bimester_ubv} UBVs por bimestre, ${rule.additional_annual_ubv} no ano)` : ''}`} checked={item.additionalRegimeConfirmed} onChange={additionalRegimeConfirmed => patch(idx, { additionalRegimeConfirmed })} />
                    <CheckField label="Licença-saúde ligada à atividade policial" checked={item.policeActivityHealthLeave} onChange={policeActivityHealthLeave => patch(idx, { policeActivityHealthLeave })} />
                    <CheckField label="Em curso de formação inicial" checked={item.inInitialTraining} onChange={inInitialTraining => patch(idx, { inInitialTraining })} />
                    <CheckField label="Lotado em assessoria com gratificação específica" checked={item.inAdvisoryWithSpecificGratification} onChange={value => patch(idx, { inAdvisoryWithSpecificGratification: value })} />
                    <ChoiceField label="Recebe vantagem de mesma natureza da BR?" value={item.receivesSameNatureAdvantage}
                        onChange={receivesSameNatureAdvantage => patch(idx, { receivesSameNatureAdvantage })} options={['Não informado', 'Sim', 'Não']} />
                    <button type="button" className={removeBtn} onClick={() => onChange({ resultsBonuses: items.filter((_, i) => i !== idx) })}>Remover</button>
                </div>
            ))}
            <button type="button" className={addBtn} onClick={() => onChange({ resultsBonuses: [...items, newResultsBonus(rules, competence, newId('br'))] })}>
                + Adicionar cota de BR
            </button>
        </div>
    );
};

const toMinutes = (value: string) => {
    if (!value) return undefined;
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
};
const toTime = (value?: number) =>
    value === undefined ? '' : `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;

/** Diárias de viagem nacional (Decreto nº 48.292/2003). */
export const MilitaryTravelDailiesEditor: React.FC<EditorProps> = ({ rules, competence, inputs, onChange }) => {
    const items = inputs.travelDailies ?? [];
    const rule = resolveMonth<NonNullable<MilitaryPayrollRules['travel_dailies']>['versions'][number]>(rules.travel_dailies?.versions, competence);
    const extra = (rate: number | undefined) => (rate === undefined ? '' : ` (+${formatPercent(rate)})`);
    const largeCity = rule
        ? `Município ≥${(rule.large_city_min_population / 1000).toLocaleString('pt-BR')} mil e ≥${rule.large_city_min_distance_km} km`
        : 'Município grande e distante';
    const patch = (idx: number, next: Partial<MilitaryTravelDailyInput>) =>
        onChange({ travelDailies: items.map((it, i) => (i === idx ? { ...it, ...next } : it)) });
    return (
        <div className="space-y-3">
            {items.map((item, idx) => {
                const authorization = item.exceptionalAuthorization ?? { granted: false, act: '', date: '' };
                return (
                    <div key={item.id} className={card}>
                        <div className="grid gap-2 sm:grid-cols-2">
                            <TextField label="Destino" value={item.destination} onChange={destination => patch(idx, { destination })} />
                            <Field label="Faixa do destino">
                                <select className={styles.input} value={item.destinationTier} onChange={e => patch(idx, { destinationTier: e.target.value as MilitaryTravelDestinationTier })}>
                                    <option value="df_manaus">DF / Manaus{extra(rule?.destination_rates.df_manaus)}</option>
                                    <option value="capitais_80">Capitais do art. 3º, II{extra(rule?.destination_rates.capitais_80)}</option>
                                    <option value="outras_capitais_70">Outras capitais{extra(rule?.destination_rates.outras_capitais_70)}</option>
                                    <option value="municipio_grande_50">{largeCity}{extra(rule?.destination_rates.municipio_grande_50)}</option>
                                    <option value="base_0">Sem acréscimo</option>
                                </select>
                            </Field>
                            {item.destinationTier === 'municipio_grande_50' && (
                                <>
                                    <NumberField label="População do município" value={item.destinationPopulation} onChange={destinationPopulation => patch(idx, { destinationPopulation })} />
                                    <NumberField label="Distância (km)" value={item.distanceKm} onChange={distanceKm => patch(idx, { distanceKm })} />
                                </>
                            )}
                            <NumberField label="Pernoites" value={item.overnights} onChange={overnights => patch(idx, { overnights: overnights ?? 0 })} />
                            {item.overnights > 0 ? (
                                <TextField label="Horas no dia do regresso (hh:mm)" type="time" value={toTime(item.returnDayMinutes)} onChange={value => patch(idx, { returnDayMinutes: toMinutes(value) })} />
                            ) : (
                                <TextField label="Duração sem pernoite (hh:mm)" type="time" value={toTime(item.durationMinutesNoOvernight)} onChange={value => patch(idx, { durationMinutesNoOvernight: toMinutes(value) })} />
                            )}
                            <NumberField label="Diárias antecipadas" value={item.anticipatedDailiesCount} onChange={anticipatedDailiesCount => patch(idx, { anticipatedDailiesCount })} />
                            <NumberField label="UFESPs do posto, só se pendente [P]" step="0.1" value={item.pendingRankUfespConfirmed} onChange={pendingRankUfespConfirmed => patch(idx, { pendingRankUfespConfirmed })} />
                        </div>
                        <CheckField label="Alojamento público" checked={item.publicLodging} onChange={publicLodging => patch(idx, { publicLodging })} />
                        <CheckField label="Alimentação pública" checked={item.publicMeals} onChange={publicMeals => patch(idx, { publicMeals })} />
                        <CheckField label={`Apoio ao Governador/Vice${extra(rule?.governor_support_rate)}`} checked={item.governorOrViceSupport} onChange={governorOrViceSupport => patch(idx, { governorOrViceSupport })} />
                        <CheckField label="Trânsito por remoção" checked={item.isTransferTransit} onChange={isTransferTransit => patch(idx, { isTransferTransit })} />
                        <CheckField label="Deslocamento inerente à rotina" checked={item.isRoutineDisplacement} onChange={isRoutineDisplacement => patch(idx, { isRoutineDisplacement })} />
                        <CheckField label={`Autorização excepcional para passar ${rule ? `de ${formatPercent(rule.max_monthly_ratio_without_auth)}` : 'do limite'} da retribuição`} checked={authorization.granted} onChange={granted => patch(idx, { exceptionalAuthorization: { ...authorization, granted } })} />
                        {authorization.granted && (
                            <div className="grid gap-2 sm:grid-cols-2">
                                <TextField label="Ato da autorização" value={authorization.act} onChange={act => patch(idx, { exceptionalAuthorization: { ...authorization, act } })} />
                                <TextField label="Data da autorização" type="date" value={authorization.date} onChange={date => patch(idx, { exceptionalAuthorization: { ...authorization, date } })} />
                            </div>
                        )}
                        <button type="button" className={removeBtn} onClick={() => onChange({ travelDailies: items.filter((_, i) => i !== idx) })}>Remover</button>
                    </div>
                );
            })}
            <button type="button" className={addBtn} onClick={() => onChange({ travelDailies: [...items, { id: newId('viagem'), destination: '', destinationTier: 'df_manaus', overnights: 1 }] })}>
                + Adicionar viagem
            </button>
        </div>
    );
};
