import { formatPercent } from '../../services/agency/engine/modules/militaryRules';
import { resolveMonth } from '../../services/config/monthlyRule';
import type { MilitaryPayrollRules } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import type { MilitaryCardTopic } from './militaryHelpLinks';

const lines = (...items: Array<string | false | undefined>) => items.filter(Boolean).join('\n');
/** Trecho que só aparece quando a regra do mês traz o número. */
const when = <T,>(value: T | undefined, text: (value: T) => string) => (value === undefined || value === null ? '' : text(value));

/** Explicação de cada cartão. Uma linha por parágrafo; os números vêm da configuração da competência. */
export function militaryCardHelp(rules: MilitaryPayrollRules, competence: string, inactive = false): Record<MilitaryCardTopic, string> {
    const at = <T extends { valid_from: string; valid_to: string | null; source: string }>(versions: T[] | undefined) => resolveMonth<T>(versions, competence);
    const hazard = at(rules.hazard_pay.versions);
    const service = at(rules.service_time?.versions);
    const pension = at(rules.pension.versions);
    const medical = at(rules.medical_assistance.versions);
    const inactiveVersion = at(rules.inactive?.versions);
    const meal = at(rules.meal_allowance?.versions);
    const food = at(rules.food_allowance?.versions);
    const aviation = at(rules.organic_compensation?.versions);
    const margin = at(rules.consignable_margin?.versions);
    const funeral = at(rules.standalone_benefits?.funeral.versions);
    const indemnity = at(rules.standalone_benefits?.indemnity.versions);
    const retiredRate = when(inactiveVersion?.pension_rate, rate => ` de ${formatPercent(rate)}`);
    const sixthYears = when(service?.sixth_min_periods, periods => ` aos ${periods * 5} anos (${periods} quinquênios)`);
    const roles = Object.values(aviation?.roles ?? {});

    return {
        competencia: 'A competência é o mês da folha. Mudar o mês troca a tabela de vencimentos, as regras de cada verba e a tabela do Imposto de Renda. Os padrões vigentes desde abril de 2026 são os do Anexo III da Lei nº 18.441/2026, sobre a Lei Complementar nº 731/1993.',
        dados: lines(
            'O RETP é igual ao padrão, é pago sem ato de concessão e se incorpora aos vencimentos, inclusive na inatividade. Por causa dele não há adicional noturno (Súmula 35 do TJSP).',
            'O pro labore é pago a quem exerce função de direção, chefia ou comando, de batalhão para cima, e entra na base dos quinquênios e da sexta-parte. É mantido nos afastamentos previstos em lei, e o substituto também o recebe.',
            'Normas: Lei Complementar nº 731/1993, arts. 3º, 6º e 8º; Leis nº 18.441/2026 e nº 18.442/2026.',
        ),
        situacao: lines(
            'A situação define quais verbas entram, a base da previdência e a isenção do Imposto de Renda. Na reserva, reforma ou pensão, as verbas próprias da ativa saem do cálculo.',
            'Você pode montar os proventos pela tabela do posto ou informar o valor bruto do contracheque. A pensão é sempre a quota informada. O simulador não decide se há direito à reserva, à reforma ou à pensão.',
            'Normas: Decreto-Lei nº 260/1970; Lei Complementar nº 1.013/2007; Lei nº 452/1974.',
        ),
        acumulacao: lines(
            'Quem recebe mais de uma aposentadoria ou pensão tem um só limite sem previdência para a soma dos benefícios. Você escolhe em qual contracheque ele é usado primeiro.',
            'Na pensão, o benefício menor também pode ser reduzido por faixas, quando você marca essa opção. O simulador atende dois benefícios.',
            'Normas: Lei Complementar nº 1.013/2007, art. 8º, parágrafo único; Decreto nº 52.860/2008; Emenda Constitucional nº 103/2019, art. 24.',
        ),
        tempoServico: lines(
            `Cada quinquênio vale 5 anos de efetivo exercício${when(service?.period_rate, rate => ` e soma ${formatPercent(rate)}`)}, sem limite de quantidade e sem um incidir sobre o outro. A base reúne padrão, RETP e pro labore.`,
            `A sexta-parte entra automaticamente${sixthYears}${when(service?.sixth_divisor, divisor => ` e vale 1/${divisor}`)} sobre padrão, RETP, quinquênios e pro labore.`,
            'Por padrão, a insalubridade não entra no quinquênio (Tema 47 do IRDR do TJSP). Marque a opção só se o seu contracheque a inclui, por exemplo na rubrica de ATS por ação judicial ("A.JUD"). Na sexta-parte, ela já vem marcada, porque a folha a paga em linha própria; desmarque se o seu contracheque não a traz.',
            'Normas: Constituição do Estado, arts. 115, XVI, e 129; Lei Complementar nº 731/1993, art. 3º, II e III.',
        ),
        insalubridade: lines(
            'Escolha o grau fixado no laudo homologado, ou indique que não há concessão. Os valores são fixos, iguais para todos os postos e sem reajuste automático.'
                + when(hazard?.degrees, degrees => ` Mínimo ${formatCurrency(degrees.minimo)}, médio ${formatCurrency(degrees.medio)} e máximo ${formatCurrency(degrees.maximo)}.`),
            'É mantida em afastamentos previstos em lei, como férias, casamento, luto e licença para tratamento de saúde. A licença-prêmio não a mantém. Na inatividade, entra por avos, conforme o tempo recebido'
                + `${when(inactiveVersion?.hazard_full_months, months => ` nos últimos ${months} meses`)}.`,
            'Normas: Lei Complementar nº 432/1985, arts. 3º-A, 4º e 6º; Lei Complementar nº 1.361/2021.',
        ),
        compensacao: lines(
            'Gratificação da aviação policial (CAvPM), calculada sobre padrão e RETP. Exige ato de concessão, função e um mínimo anual de horas de voo em missão policial.'
                + (roles.length ? ` ${roles.map(role => `${role.label}: ${formatPercent(role.rate)} e ${role.min_annual_hours} h/ano`).join('; ')}.` : ''),
            'Não se acumula com a insalubridade e não entra em quinquênio nem sexta-parte. Entra no 13º, na previdência, na CBPM e no Imposto de Renda.',
            'Normas: Lei Complementar nº 745/1993 (alterada pela Lei Complementar nº 776/1994); Decreto nº 38.541/1994.',
        ),
        previdencia: inactive
            ? lines(
                `Na inatividade e na pensão, a contribuição${retiredRate} incide só sobre o que passa do teto do INSS, no mês e no 13º. Ela reduz a base do Imposto de Renda.`,
                'Normas: Lei Complementar nº 1.013/2007, arts. 8º e 9º; Decreto nº 52.860/2008; STF, Tema 1.177.',
            )
            : lines(
                `Na ativa, a contribuição militar tem alíquota única${when(pension?.rate, rate => ` de ${formatPercent(rate)}`)}, sem faixas progressivas, sobre a base de contribuição do mês. Ela reduz a base do Imposto de Renda. O terço de férias não sofre esse desconto.`,
                'Normas: Decreto-Lei nº 667/1969, art. 24-C (redação da Lei nº 13.954/2019); Lei Complementar nº 1.013/2007, art. 7º.',
            ),
        assistenciaMedica: lines(
            `Contribuição da assistência médico-hospitalar (CBPM)${when(medical?.rate, rate => `: ${formatPercent(rate)} da retribuição-base de quem é contribuinte`)}, menor para pensionistas. Representações, diárias, ajuda de custo e salário-família ficam fora da base.`,
            'Ela não reduz a base mensal do Imposto de Renda. A obrigatoriedade tem sido afastada judicialmente (STF, Tema 55): marque só se o desconto aparece no seu contracheque.',
            'Normas: Lei nº 452/1974, arts. 31 e 32 (redação da Lei Complementar nº 1.013/2007); Lei Complementar nº 1.353/2020.',
        ),
        dependentes: 'No militar, a contribuição à CBPM não reduz a base mensal do imposto. O sistema compara as deduções legais com o desconto simplificado e usa o mais vantajoso.',
        isencao: lines(
            'A parcela isenta por idade vale para proventos e pensão, no mês e no 13º, e é única por pessoa. A isenção por doença grave alcança todo o provento ou pensão e depende de laudo oficial. Créditos avulsos continuam tributados.',
            'Normas: Lei nº 7.713/1988, art. 6º, XIV, XV e XXI.',
        ),
        diariaAlimentacao: lines(
            'Indeniza o serviço de vigilância especial em jornada ininterrupta prolongada, em UFESPs, conforme a duração do turno. Você pode combinar faixas no mesmo mês, até o teto combinado'
                + `${when(meal?.max_monthly_units, units => ` de ${units} UFESPs/mês`)}.`,
            'Não é devida com alimentação fornecida, com diária de diligência no mesmo serviço nem em turno de DEJEM. É indenização: sem previdência e sem Imposto de Renda.',
            'Normas: Decreto nº 64.744/2020, art. 3º, parágrafo único.',
        ),
        auxilioAlimentacao: lines(
            `Pago por dia efetivamente trabalhado${when(food?.daily_value, value => ` (${formatCurrency(value)} por dia)`)}. Só recebe quem teve retribuição global no mês anterior${when(food?.income_limit_ufesp, limit => ` até ${limit} UFESPs do 1º dia útil do mês de referência`)}.`,
            'É indenização: não se incorpora, sem previdência e sem Imposto de Renda. Não é pago no turno de DEJEM.',
            'Normas: Lei nº 7.524/1991; Lei Complementar nº 1.425/2025, arts. 7º e 9º, II.',
        ),
        beneficiosAParte: lines(
            'Estimativas que não entram no contracheque nem no líquido. O direito depende de pedido e de apuração.',
            `Auxílio-funeral${when(funeral, rule => `: ${rule.months} mês de remuneração ou proventos, ou ${rule.in_service_months} se a morte veio de lesão em serviço`)}. Indenização por morte ou invalidez em serviço${when(indemnity?.amount, amount => `: até ${formatCurrency(amount)}, descontado o seguro recebido`)}. O salário-família tem limite de renda.`,
            'O auxílio-reclusão não é calculado, porque o critério de renda não está confirmado.',
            'Normas: Lei Complementar nº 1.013/2007, arts. 4º e 6º; Lei nº 14.984/2013; Decreto nº 59.532/2013.',
        ),
        margem: lines(
            'Calcula quanto pode ser comprometido com consignações: parcelas permanentes menos os descontos obrigatórios. Extras, indenizações, alimentação, 13º e férias ficam fora. As margens são separadas e não são descontadas do líquido.'
                + (margin ? ` ${margin.limits.map(limit => `${limit.label}: ${formatPercent(limit.rate)}`).join('; ')}.` : ''),
            'Normas: Decretos nº 60.435/2014 (arts. 2º e 3º), nº 61.750/2015, nº 61.948/2016 e nº 66.622/2022.',
        ),
    };
}
