import React from 'react';
import { priorRequirementOf, stateCivilTitlePositions, undecidedQualificationParcels } from '../../services/agency/adapters/stateCivilAddons';
import { stateCivilCompetence, stateCivilInputsOf, stateCivilParcelsOf } from '../../services/agency/adapters/stateCivilStateToParams';
import { isTitleAboveRequirement } from '../../services/agency/engine/modules/stateCivilQualification';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { StateCivilQualificationInput, StateCivilTitle } from '../../types/stateCivilPayroll';
import { formatPercentValue, STATE_CIVIL_TITLE_LABELS, stateCivilStepName } from '../../utils/stateCivilPayslip';
import { StateCivilCard, StateCivilParcelResult, StateCivilYesNo, stateCivilTextClass, type StateCivilSectionProps } from './StateCivilCard';
import { styles } from './styles';

const TITLES = Object.keys(STATE_CIVIL_TITLE_LABELS) as StateCivilTitle[];

/** Título do AQ, com as opções das regras ainda não confirmadas. */
export const StateCivilQualificationSection: React.FC<StateCivilSectionProps> = ({ courtConfig, state, memory, onChange }: StateCivilSectionProps) => {
    const { rules } = courtConfig.stateCivilPayroll!;
    const inputs = stateCivilInputsOf(state);
    const competence = stateCivilCompetence(state);
    // O título tem de superar o cargo efetivo e o cargo em comissão.
    const positions = stateCivilTitlePositions(courtConfig, competence, inputs);
    const prior = priorRequirementOf(courtConfig, competence, inputs);
    const joinedBefore = inputs.joinedBeforeRequirement;
    const accepts = (title: StateCivilTitle, before = joinedBefore) => positions.every(position => isTitleAboveRequirement(title, position, before));
    const education = positions.map(item => item.required_education);
    const rule = resolveMonth(rules.qualification.versions, competence);
    const parcels = stateCivilParcelsOf(state, courtConfig, memory);
    const { qualification } = inputs;
    const set = (patch: Partial<StateCivilQualificationInput>) => qualification && onChange({ qualification: { ...qualification, ...patch } });
    const gradeReference = qualification?.gradeReference ?? rules.qualification.grade_reference.default;
    const includesRetej = qualification?.includesRetej ?? rules.qualification.includes_retej.default;
    const stepName = stateCivilStepName(inputs.situation);
    const undecided = qualification ? undecidedQualificationParcels(courtConfig, competence, inputs) : [];

    return (
        <StateCivilCard id="adicional-qualificacao" title="Adicional de Qualificação" source={rule?.source} help={
            <>
                <p>O AQ paga um só título, o maior que estiver acima da escolaridade exigida no cargo. Ele vale desde o protocolo do diploma no Tribunal.</p>
                <p>A folha separa o AQ em rubricas: uma sobre as parcelas permanentes, outra sobre as incorporadas e outra sobre as não incorporadas.</p>
            </>
        }>
            {positions.length === 0 || !rule ? <p className={stateCivilTextClass}>Escolha o cargo em Dados básicos para ver os títulos que contam.</p> : (
                <>
                    {prior && (
                        <StateCivilYesNo name="ingresso-escolaridade" legend="Você entrou no cargo antes da exigência de curso superior?"
                            hint={`A regra atual vale desde ${prior.replaced_on.split('-').reverse().join('/')} e não alcança quem já estava no cargo nem os concursos abertos ou válidos naquela data. Confira o edital: ele pode já ter exigido curso superior.`}
                            value={joinedBefore} options={{ yes: 'Sim, meu concurso exigia ensino médio', no: 'Não, meu concurso exigia curso superior' }}
                            onChange={answer => onChange({ joinedBeforeRequirement: answer,
                                ...(qualification && !accepts(qualification.title, answer) && { qualification: undefined }) })} />
                    )}
                    <label className="block max-w-md">
                        <span className={styles.label}>Título que gera o AQ</span>
                        <select className={styles.input} value={qualification?.title ?? ''} onChange={event => onChange({
                            qualification: event.target.value ? { ...qualification, title: event.target.value as StateCivilTitle } : undefined,
                        })}>
                            <option value="">Não recebo AQ</option>
                            {TITLES.filter(title => accepts(title)).map(title => (
                                <option key={title} value={title}>{STATE_CIVIL_TITLE_LABELS[title]} - {formatPercentValue(rule.rates[title])}</option>
                            ))}
                        </select>
                        <span className="mt-1 block text-body-xs text-neutral-600 dark:text-neutral-400">
                            {education.includes('superior') && accepts('graduacao') ? 'A graduação conta para quem entrou antes da exigência de curso superior.'
                                : education.includes('superior') ? 'O cargo exige curso superior, por isso a graduação não conta.'
                                : education.includes(null) ? 'A escolaridade exigida neste cargo não está confirmada. Escolha só título acima dela.'
                                    : 'Escolha só título acima da escolaridade exigida no cargo.'}
                        </span>
                    </label>
                    {qualification && undecided.map(option => (
                        <StateCivilYesNo key={option.id} name={`aq-${option.id}`} legend={`O AQ também incide sobre: ${option.label}?`}
                            hint="Nenhuma norma lida responde. Compare com o valor do AQ no seu contracheque."
                            value={qualification.parcels?.[option.id]} options={{ yes: 'Sim, o AQ inclui essa parcela', no: 'Não inclui' }}
                            onChange={answer => set({ parcels: { ...qualification.parcels, [option.id]: answer } })} />
                    ))}
                    {qualification && (
                        <details className="rounded-xl border border-neutral-200 px-4 py-2 dark:border-neutral-800">
                            <summary className="min-h-11 cursor-pointer py-2.5 text-body-sm font-semibold text-neutral-800 dark:text-neutral-100">O valor não bate com o seu contracheque?</summary>
                            <div className="space-y-3 pb-2">
                                <label className="block max-w-md">
                                    <span className={styles.label}>{stepName === 'nível' ? 'Nível' : 'Grau'} usado na conta do AQ</span>
                                    <select className={styles.input} value={gradeReference}
                                        onChange={event => set({ gradeReference: event.target.value as StateCivilQualificationInput['gradeReference'] })}>
                                        <option value="initial">Inicial da tabela</option>
                                        <option value="current">O meu, atual</option>
                                    </select>
                                </label>
                                {parcels.some(parcel => parcel.id === 'retej') && (
                                    <label className={styles.checkboxLabel}>
                                        <input type="checkbox" className={styles.checkbox} checked={includesRetej} onChange={event => set({ includesRetej: event.target.checked })} />
                                        <span>Incluir a RETEJ na conta do AQ</span>
                                    </label>
                                )}
                                {inputs.situation !== 'so_comissao' && (
                                    <label className={styles.checkboxLabel}>
                                        <input type="checkbox" className={styles.checkbox} checked={qualification.outOfPension === true}
                                            onChange={event => set({ outOfPension: event.target.checked })} />
                                        <span>Tenho decisão judicial que tira o AQ da base da SPPREV</span>
                                    </label>
                                )}
                            </div>
                        </details>
                    )}
                    <StateCivilParcelResult parcels={parcels.filter(parcel => parcel.origin === 'qualificacao')} memory={memory} label="Adicional de Qualificação" />
                </>
            )}
        </StateCivilCard>
    );
};
