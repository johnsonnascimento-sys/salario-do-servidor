/**
 * Roda os cenários da revisão independente no motor oficial (subfases 11c e 11d).
 *
 * Entradas: cenarios.json e a configuração do TJSP versionada em supabase/migrations, pela mesma montagem dos
 * testes (tests/fixtures/stateCivilConfig.ts). Saída: motor.json. A comparação com o recálculo é de divergencias.py.
 *
 *     node src/docs/tjsp/revisao/comparar.mjs
 *
 * Aqui só há tradução: campos do cenário para o motor e nomes de rubrica dos dois lados para um nome comum. Nenhuma
 * regra nem valor de folha é escrito neste arquivo. O que o motor não aceita ou não calcula sai em `fora_do_motor`;
 * o que ele recusa, em `recusas`, com a mensagem dele.
 */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, '../../../..');
const ler = caminho => readFileSync(resolve(RAIZ, caminho), 'utf8');
const lerJson = nome => JSON.parse(readFileSync(join(AQUI, nome), 'utf8'));

// ---------------------------------------------------------------------------------------------------------------
// Tradução das rubricas: nome comum -> ids do motor e nomes de recalculo.py. Quando um lado divide o que o outro
// soma, o nome comum reúne as partes.
// ---------------------------------------------------------------------------------------------------------------

const PARCELAS = {
    'Padrão': { motor: ['padrao'], script: ['Salário base', 'Salário base do cargo em comissão'] },
    'GJ': { motor: ['gj'], script: ['GJ', 'GJ do cargo efetivo'] },
    'Adicional da tabela': { motor: ['parcela_fixa'], script: ['Adicional da tabela'] },
    'Diferença de gabinete': { motor: ['diferenca_gabinete'], script: ['GJ de gabinete (local de trabalho)'] },
    'RETEJ': { motor: ['retej'], script: ['RETEJ'] },
    'Décimos': { motor: ['decimos'], script: ['Décimos incorporados'] },
    'Representação incorporada': { motor: [], script: ['Representação incorporada'] },
    'Comissão ou substituição': {
        motor: ['diferenca_comissao', 'substituicao', 'designacao'],
        script: ['Diferença de cargo em comissão', 'Diferença de substituição', 'GJ não incorporada',
            'Adicional da tabela (diferença da comissão)', 'GJ: diferença negativa da comissão'],
    },
    'GDAC': { motor: ['gdac'], script: ['GDAC'] },
    'Pesquisador': { motor: ['pesquisador'], script: ['Gratificação de Pesquisador'] },
    'Estenotipista': { motor: ['estenotipista'], script: ['Gratificação de Estenotipista'] },
    'Representação': { motor: ['representacao'], script: ['Representação não incorporada'] },
    'Representação incorporada': { motor: ['representacao_incorporada'], script: ['Representação incorporada'] },
    'Insalubridade': { motor: ['insalubridade'], script: ['Insalubridade'] },
    'AQ sobre permanentes': { motor: ['aq_permanente', 'aq_incorporado'], script: ['AQ sobre permanentes'] },
    'AQ sobre não incorporadas': { motor: ['aq_nao_incorporado'], script: ['AQ sobre não incorporadas'] },
    'Quinquênios sobre permanentes': { motor: ['quinquenio_permanente'], script: ['ATS sobre permanentes'] },
    'Quinquênios sobre não incorporadas': { motor: ['quinquenio_nao_incorporado'], script: ['ATS sobre não incorporadas'] },
    'Sexta-parte sobre permanentes': { motor: ['sexta_permanente'], script: ['Sexta-parte sobre permanentes'] },
    'Sexta-parte sobre não incorporadas': { motor: ['sexta_nao_incorporada'], script: ['Sexta-parte sobre não incorporadas'] },
    'Abono de permanência': { motor: ['abono_permanencia'], script: ['Abono de permanência'] },
    'Auxílio-alimentação': { motor: ['alimentacao'], script: ['Auxílio-alimentação'] },
    'Auxílio-transporte': { motor: ['transporte'], script: ['Auxílio-transporte'] },
    'Auxílio-saúde': { motor: ['saude'], script: ['Auxílio-saúde'] },
    'Auxílio-creche': { motor: ['creche'], script: ['Auxílio-creche'] },
    'Auxílio a filho com deficiência': { motor: ['filho_deficiencia'], script: ['Auxílio a filho com deficiência'] },
};
/** Créditos dos eventos: `script` é o começo do nome. O 13º do script sai por parcela; o do motor, em uma linha. */
const EVENTOS = {
    'Terço de férias': { motor: ['terco_ferias'], script: ['Terço de férias'] },
    'Licença-prêmio em dinheiro': { motor: ['pecunia_licenca'], script: ['Licença-prêmio em dinheiro'] },
    'Férias em dinheiro': { motor: ['pecunia_ferias'], script: ['Férias indeferidas em dinheiro'] },
    '13º devido': { motor: ['decimo_terceiro/acerto'], script: ['13º: '] },
    'Antecipação do 13º': { motor: ['decimo_terceiro/antecipacao'], script: ['Antecipação do 13º'] },
    'Abono sobre o 13º': { motor: [], script: ['Abono de permanência sobre o 13º'] },
};
/**
 * Descontos: `motor` é `pagamento/desconto`. O script junta em uma linha o IAMSPE do mês, do terço e das verbas em
 * dinheiro; o motor desconta em cada pagamento.
 */
const DO_IAMSPE = ['iamspe', 'iamspe_beneficiarios', 'iamspe_agregados'];
const em = (pagamentos, ids) => pagamentos.flatMap(pagamento => ids.map(id => `${pagamento}/${id}`));
const DINHEIRO = ['pecunia_licenca', 'pecunia_ferias'];
const DESCONTOS = {
    'Previdência': { motor: em(['mes'], ['spprev', 'inss']), script: ['SPPREV', 'INSS'] },
    'Previdência sobre o terço': { motor: em(['terco_ferias'], ['spprev', 'inss']), script: ['SPPREV sobre o terço', 'INSS sobre o terço'] },
    'Previdência sobre verbas em dinheiro': { motor: em(DINHEIRO, ['spprev', 'inss']), script: [] },
    'SP-PREVCOM': { motor: em(['mes'], ['previdencia_complementar']), script: ['SP-PREVCOM'] },
    'IAMSPE': { motor: em(['mes', 'terco_ferias', ...DINHEIRO], DO_IAMSPE), script: ['IAMSPE'] },
    'IRRF': { motor: em(['mes', ...DINHEIRO], ['irrf']), script: ['IRRF'] },
    'IRRF do terço': { motor: em(['terco_ferias'], ['irrf']), script: ['IRRF do terço (em separado)'] },
    'Pensão': { motor: em(['mes'], ['pensao_alimenticia']), script: ['Pensão alimentícia'] },
    'Pensão sobre o terço': { motor: em(['terco_ferias'], ['pensao_alimenticia']), script: ['Pensão alimentícia sobre o terço'] },
    'Pensão sobre verbas em dinheiro': { motor: em(DINHEIRO, ['pensao_alimenticia']), script: [] },
    'Antecipação já paga': { motor: em(['decimo_terceiro'], ['antecipacao_13']), script: ['Antecipação já paga'] },
    'Previdência sobre o 13º': { motor: em(['decimo_terceiro'], ['spprev', 'inss']), script: ['SPPREV sobre o 13º', 'INSS sobre o 13º'] },
    'SP-PREVCOM sobre o 13º': { motor: em(['decimo_terceiro'], ['previdencia_complementar']), script: ['SP-PREVCOM sobre o 13º'] },
    'IAMSPE sobre o 13º': { motor: em(['decimo_terceiro'], DO_IAMSPE), script: ['IAMSPE sobre o 13º'] },
    'IRRF sobre o 13º': { motor: em(['decimo_terceiro'], ['irrf']), script: ['IRRF sobre o 13º'] },
    'Pensão sobre o 13º': { motor: em(['decimo_terceiro'], ['pensao_alimenticia']), script: ['Pensão alimentícia sobre o 13º'] },
};
/** Diligências: o motor não dá id às linhas, só o rótulo. `script` é o começo do nome. */
const DILIGENCIAS = {
    'Mandados pagos com deslocamento': { motor: [/ com deslocamento$/], script: ['Mandados pagos com deslocamento'] },
    'Mandados pagos remotos': { motor: [/ sem deslocamento$/], script: ['Mandados pagos remotos'] },
    'Antecipação dos mandados gratuitos': { motor: [/^antecipação$/], script: ['Antecipação dos mandados gratuitos'] },
    'Cotas gratuitas com deslocamento': { motor: [/^cotas da justiça gratuita$/], script: ['Cotas gratuitas com deslocamento'] },
    'Cotas gratuitas remotas': { motor: [], script: ['Cotas gratuitas remotas'] },
    'Cotas de plantão': { motor: [], script: ['Cota adicional de plantão'] },
    'Cotas de acumulação': { motor: [], script: ['Cota adicional de acumulação'] },
};

// ---------------------------------------------------------------------------------------------------------------
// Tradução dos campos do cenário
// ---------------------------------------------------------------------------------------------------------------

const CAMPOS = {
    'servidor.vinculo': 'situation. efetivo; efetivo com comissao.forma nomeação = efetivo_em_comissao; somente comissão = so_comissao. aposentado: fora do motor',
    'servidor.cargo e lotacao': 'positionId, pelo rótulo do cadastro, e workplace. Quem só tem comissão usa o cargo, a lotação e o nível de `comissao`',
    'servidor.grau': 'step',
    'servidor.ingresso': 'pension.limitedToRgpsCeiling: verdadeiro a partir da data de corte escrita em REGRAS.md, R-18. No 13º, também o ano inteiro ou a data de ingresso',
    'servidor.quinquenios': 'serviceTime.periods',
    'servidor.sexta_parte': 'sem campo: o motor a deduz dos quinquênios. O comparador confere que os dois concordam',
    'servidor.titulo': 'qualification.title, com os padrões do cadastro. Com substituição no mês, o motor exige que a pessoa diga se o AQ incide sobre ela: resposta sim, com o não em `variantes`',
    'servidor.ingresso_com_nivel_superior': 'joinedBeforeRequirement: falso no cenário vira verdadeiro no motor. Campo novo da 11d',
    'servidor.decimos': 'incorporatedAmount. O motor só aceita o valor do contracheque, e não a quantidade: usa o valor da rubrica Décimos de resultados.json. A rubrica em si não é testada; os efeitos dela, sim',
    'servidor.base_ampliada': 'pension.includeOptionalParcels. Com a base limitada ao teto do INSS, a mesma opção leva as parcelas à SP-PREVCOM: em `variantes` do P03',
    'servidor.sp_prevcom': 'pension.complementaryPercent',
    'servidor.abono_de_permanencia': 'permanence',
    'servidor.proventos': 'fora do motor',
    'comissao (nomeação)': 'commission: positionId, workplace e step (nível)',
    'comissao (substituição)': 'substitutions: cargo, lotação, nível e dias; sem dias, todos os do mês. Os cenários são designação (código 011.002): designated verdadeiro. Com comissao.eventual, só no caso avulso Z10, falso',
    'iamspe': 'health: idade do titular, dos beneficiários e dos agregados. Sem o campo, contributes falso',
    'dependentes_irrf': 'dependents',
    'gratificacoes.gdac, pesquisador e estenotipista': 'gratifications',
    'gratificacoes.representacao': 'gratifications, com o valor em representationAmount. Campo novo da 11d',
    'gratificacoes.representacao_incorporada': 'incorporatedRepresentation. Campo novo da 11d',
    'gratificacoes.insalubridade': 'hazardPay.degree',
    'pensao.percentual, valor_fixo e decisao_judicial': 'alimony.mode, percent, amount e hasLegalTitle',
    'pensao.base': 'bruto: alimony.included com todos os abatimentos desligados. líquido: padrão do cadastro; em `variantes`, com todos os descontos legais abatidos',
    'pensao.sobre_terco e sobre_13': 'alimony.included.terco_ferias e decimo_terceiro',
    'auxilios': 'benefits: workedDays, presentialDays, healthAge, childcareChildren e disabledChildren',
    'auxilios.doenca_grave_ou_deficiencia': 'fora do motor: não há campo',
    'auxilios.filhos_nas_duas_condicoes': 'sem campo: o motor paga as duas quantidades informadas',
    'eventos.terco_de_ferias': 'vacation: integral pelos dias de direito, ou proporcional, no primeiro período, pelos dias_do_periodo',
    'eventos.licenca_premio_em_dinheiro': 'leaveCash.licenca_premio, por necessidade do serviço',
    'eventos.ferias_em_dinheiro': 'leaveCash.ferias, por necessidade do serviço e com o terço já pago (R-29)',
    'eventos.decimo_terceiro': 'thirteenth: antecipação ou acerto, com antecipacao_paga em advanceReceived',
    'variaveis_no_ano (insalubridade)': 'averages.insalubridade: meses e valor mensal, lido do cadastro do motor pelo grau',
    'variaveis_no_ano (substituição)': 'averages.designacao.total, a designação do código 011.002: o motor pede os reais recebidos no ano, e não os dias. O comparador usa o que o próprio motor paga por esses dias, contados até 30/11',
    'insalubridade no mês do 13º': 'averages.insalubridade.months = 1, o mês do cenário',
    'diligencias.pagos': 'warrants.deposits, com depósito no primeiro dia do mês',
    'diligencias.gratuitos_com_deslocamento': 'warrants.freeQuotas: uma cota por mandado',
    'diligencias.cumpriu_gratuito_no_mes_anterior': 'warrants.includesAdvance',
    'diligencias.gratuitos_remotos, grupos, plantões e acumulação': 'fora do motor: ele pede a quantidade de cotas pronta',
};

const NIVEIS = { graduação: 'graduacao', especialização: 'especializacao', mestrado: 'mestrado', doutorado: 'doutorado' };
const GRAUS_INSALUBRIDADE = { mínimo: 'minimo', médio: 'medio', máximo: 'maximo' };
const ABATIMENTOS = ['spprev', 'inss', 'previdencia_complementar', ...DO_IAMSPE, 'irrf'];
const todos = valor => Object.fromEntries(ABATIMENTOS.map(id => [id, valor]));
const RECUSAS = [ // campo retirado quando o motor recusa o direito, com a mensagem dele
    { campo: 'qualification', padrao: /o cargo já exige curso superior/ },
    { campo: 'permanence', padrao: /^Abono de permanência: vedado/ },
];

/**
 * Casos que os cenários da 11b não distinguem, no formato de cenarios.json. Servem só para saber que leitura o motor
 * segue; não entram na contagem. `decimos_como`: cenário que tem o mesmo valor de décimos.
 */
const escrevente = { vinculo: 'efetivo', cargo: 'Escrevente Técnico Judiciário', lotacao: 'geral', grau: 'G', ingresso: '2004-03-01', quinquenios: 4, sexta_parte: true };
const oficial = { ...escrevente, cargo: 'Oficial de Justiça', grau: 'M' };
const iamspe = { idade: 40, beneficiarios: [], agregados: [] };
const naComissao = (cargo, forma) => ({ cargo, lotacao: 'geral', nivel: 1, ...(forma && { forma }) });
const soDeComissao = { vinculo: 'somente comissão', ingresso: '2020-03-01', quinquenios: 0, sexta_parte: false };
const SONDAS = [
    { id: 'Z01', titulo: 'Terço de quem só tem comissão, abaixo do teto do INSS', competencia: '2026-07', servidor: soDeComissao,
        comissao: naComissao('Auxiliar Judiciário Encarregado'), iamspe, eventos: { terco_de_ferias: { dias_de_direito: 30 } } },
    { id: 'Z02', titulo: 'Graduação de quem só tem comissão de Auxiliar de Gabinete', competencia: '2026-09',
        servidor: { ...soDeComissao, titulo: 'graduação' }, comissao: naComissao('Auxiliar de Gabinete Judiciário'), iamspe },
    { id: 'Z03', titulo: 'Graduação de Escrevente nomeado Oficial de Gabinete', competencia: '2026-09',
        servidor: { ...escrevente, titulo: 'graduação' }, comissao: naComissao('Oficial de Gabinete Judiciário', 'nomeação'), iamspe },
    { id: 'Z04', titulo: 'Escrevente com 6/10 de Chefe de Seção substitui Chefe de Seção no mês inteiro', competencia: '2026-09',
        servidor: { ...escrevente, decimos: { quantidade: 6, cargo_de_origem: 'Chefe de Seção Judiciário', nivel: 1 } }, decimos_como: 'C02',
        comissao: naComissao('Chefe de Seção Judiciário', 'substituição'), iamspe },
    { id: 'Z05', titulo: 'Oficial de Justiça substitui Chefe de Seção Técnica no mês inteiro', competencia: '2026-09', servidor: oficial,
        comissao: naComissao('Chefe de Seção Técnica Judiciário', 'substituição'), iamspe },
    { id: 'Z06', titulo: 'Antecipação do 13º com GDAC', competencia: '2026-09', servidor: { ...escrevente, cargo: 'Agente Administrativo Judiciário' },
        gratificacoes: { gdac: true }, iamspe, eventos: { decimo_terceiro: { parcela: 'antecipação' } } },
    { id: 'Z07', titulo: 'AQ de Escrevente nomeado no nível 2', competencia: '2026-09', servidor: { ...escrevente, titulo: 'especialização' },
        comissao: { ...naComissao('Supervisor de Serviço', 'nomeação'), nivel: 2 }, iamspe },
    { id: 'Z08', titulo: 'AQ de quem só tem comissão, no nível 2', competencia: '2026-09', servidor: { ...soDeComissao, titulo: 'especialização' },
        comissao: { ...naComissao('Supervisor de Serviço'), nivel: 2 }, iamspe },
    { id: 'Z09', titulo: 'Graduação de quem só tem comissão de Auxiliar Judiciário Encarregado', competencia: '2026-09',
        servidor: { ...soDeComissao, titulo: 'graduação' }, comissao: naComissao('Auxiliar Judiciário Encarregado'), iamspe },
    { id: 'Z10', titulo: 'Escrevente em substituição eventual de Chefe de Seção por 10 dias', competencia: '2026-09', servidor: escrevente,
        comissao: { ...naComissao('Chefe de Seção Judiciário', 'substituição'), dias: 10, eventual: true }, iamspe },
];

const diasDoMes = competencia => new Date(Date.UTC(+competencia.slice(0, 4), +competencia.slice(5), 0)).getUTCDate();
const centavos = valor => Math.round(valor * 100);
const reais = valor => (valor / 100).toFixed(2);

function dataDeCorte() {
    const achado = readFileSync(join(AQUI, 'REGRAS.md'), 'utf8').match(/ingressou desde \*\*(\d{2})\/(\d{2})\/(\d{4})\*\*/);
    assert.ok(achado, 'data de corte da R-18 não encontrada em REGRAS.md');
    return `${achado[3]}-${achado[2]}-${achado[1]}`;
}

/** Entrada do motor para um cenário. */
function traduzir(cenario, { idDoCargo, corte, decimosDe, insalubridadeDe }) {
    const { servidor: s, comissao, gratificacoes: g = {}, auxilios: a, eventos: ev = {}, diligencias: d, pensao, competencia } = cenario;
    const fora = [];
    const variantes = [];
    if (s.vinculo === 'aposentado') return { fora: ['aposentado: a folha do motor é só de servidor ativo'] };

    const soComissao = s.vinculo === 'somente comissão';
    const nomeado = comissao?.forma === 'nomeação';
    const daComissao = comissao && { positionId: idDoCargo(comissao.cargo, 'comissao'), workplace: comissao.lotacao, step: String(comissao.nivel) };
    assert.equal(s.sexta_parte, s.quinquenios >= 4, `${cenario.id}: sexta-parte em desacordo com os quinquênios`);
    const entrada = {
        ...(soComissao ? { situation: 'so_comissao', ...daComissao }
            : { situation: nomeado ? 'efetivo_em_comissao' : 'efetivo', positionId: idDoCargo(s.cargo, 'efetivo'), workplace: s.lotacao, step: s.grau }),
        serviceTime: { periods: s.quinquenios },
        health: cenario.iamspe ? { contributes: true, age: cenario.iamspe.idade, beneficiaryAges: cenario.iamspe.beneficiarios, aggregateAges: cenario.iamspe.agregados }
            : { contributes: false },
    };
    if (!soComissao) {
        entrada.pension = {
            limitedToRgpsCeiling: s.ingresso >= corte,
            ...(s.base_ampliada && { includeOptionalParcels: true }),
            ...(s.sp_prevcom && { complementaryPercent: Number(s.sp_prevcom.percentual) }),
        };
        if (nomeado) entrada.commission = daComissao;
        else if (comissao) {
            entrada.substitutions = [{ id: 1, ...daComissao, designated: !comissao.eventual, period: { modo: 'dias' }, quantity: comissao.dias ?? diasDoMes(competencia) }];
        }
        if (s.decimos) entrada.incorporatedAmount = decimosDe(cenario.decimos_como ?? cenario.id);
        if (s.abono_de_permanencia) entrada.permanence = {};
    }
    if (s.titulo) {
        entrada.qualification = { title: NIVEIS[s.titulo] };
        if (entrada.substitutions) {
            const rubrica = comissao.eventual ? 'substituicao' : 'designacao';
            entrada.qualification.parcels = { [rubrica]: true };
            variantes.push({ nome: 'AQ não incide sobre a substituição', entrada: { qualification: { title: NIVEIS[s.titulo], parcels: { [rubrica]: false } } } });
        }
    }
    if ('ingresso_com_nivel_superior' in s) entrada.joinedBeforeRequirement = !s.ingresso_com_nivel_superior;

    if (s.sp_prevcom && !s.base_ampliada && comissao) {
        variantes.push({ nome: 'opção expressa pelas parcelas não incorporáveis', entrada: { pension: { ...entrada.pension, includeOptionalParcels: true } } });
    }

    const gratificacoes = ['gdac', 'pesquisador', 'estenotipista', 'representacao'].filter(id => g[id]);
    if (gratificacoes.length) entrada.gratifications = gratificacoes;
    if (g.representacao) entrada.representationAmount = Number(g.representacao);
    if (g.representacao_incorporada) entrada.incorporatedRepresentation = Number(g.representacao_incorporada);
    if (g.insalubridade) entrada.hazardPay = { degree: GRAUS_INSALUBRIDADE[g.insalubridade] };

    if (pensao) {
        const eventos = { terco_ferias: pensao.sobre_terco === true, decimo_terceiro: pensao.sobre_13 === true };
        const comum = { hasLegalTitle: pensao.decisao_judicial };
        if (pensao.valor_fixo) entrada.alimony = { mode: 'fixo', amount: Number(pensao.valor_fixo), ...comum };
        else {
            const percentual = included => ({ mode: 'percentual', amount: 0, percent: Number(pensao.percentual), ...comum, included: { ...eventos, ...included } });
            entrada.alimony = percentual(pensao.base === 'bruto' ? todos(false) : {});
            if (pensao.base === 'líquido') variantes.push({ nome: 'pensão com todos os descontos legais abatidos da base', entrada: { alimony: percentual(todos(true)) } });
        }
    }
    if (a) {
        entrada.benefits = {
            workedDays: a.dias_trabalhados, presentialDays: a.dias_presenciais, healthAge: a.saude_idade,
            ...(a.filhos_creche && { childcareChildren: a.filhos_creche }), ...(a.filhos_com_deficiencia && { disabledChildren: a.filhos_com_deficiencia }),
        };
        if (a.doenca_grave_ou_deficiencia) fora.push('auxilios.doenca_grave_ou_deficiencia: não há campo');
    }

    const { terco_de_ferias: terco, licenca_premio_em_dinheiro: licenca, ferias_em_dinheiro: ferias, decimo_terceiro: decimo } = ev;
    if (terco) {
        entrada.vacation = terco.dias_do_periodo ? { option: 'proporcional', entitledDays: terco.dias_de_direito, period: 1, days: terco.dias_do_periodo }
            : { option: 'integral', entitledDays: terco.dias_de_direito };
    }
    if (licenca || ferias) {
        entrada.leaveCash = {
            ...(licenca && { licenca_premio: { days: licenca.dias, serviceNeed: true } }),
            ...(ferias && { ferias: { days: ferias.dias, serviceNeed: true, thirdPaid: true } }),
        };
    }
    let substituicaoNoAno;
    if (decimo?.parcela === 'antecipação') entrada.thirteenth = { part: 'antecipacao', ...(s.ingresso.slice(0, 4) === competencia.slice(0, 4) && { startDate: s.ingresso }) };
    else if (decimo) {
        const anoInteiro = s.ingresso.slice(0, 4) < competencia.slice(0, 4);
        const medias = {};
        if (g.insalubridade) medias.insalubridade = { months: 1 };
        for (const v of decimo.variaveis_no_ano ?? []) {
            if (v.verba === 'insalubridade') medias.insalubridade = { months: v.meses, monthly: insalubridadeDe(GRAUS_INSALUBRIDADE[v.grau]) };
            else {
                substituicaoNoAno = { positionId: idDoCargo(v.cargo, 'comissao'), workplace: v.lotacao ?? 'geral', step: String(v.nivel), dias: v.dias };
                medias.designacao = {};
            }
        }
        entrada.thirteenth = {
            part: 'acerto', fullYear: anoInteiro, ...(!anoInteiro && { startDate: s.ingresso }),
            advanceReceived: Number(decimo.antecipacao_paga), ...(Object.keys(medias).length && { averages: medias }),
        };
        if (entrada.permanence) {
            variantes.push({ nome: 'abono de permanência também sobre a SPPREV do 13º', entrada: { thirteenth: { ...entrada.thirteenth, included: { abono_sobre_13: true } } } });
        }
    }
    if (d) {
        const pagos = { withDisplacement: d.pagos_com_deslocamento, withoutDisplacement: d.pagos_remotos };
        const aceitos = {
            ...(d.gratuitos_com_deslocamento && { freeQuotas: d.gratuitos_com_deslocamento }),
            ...(d.cumpriu_gratuito_no_mes_anterior && { includesAdvance: true }),
            ...((pagos.withDisplacement || pagos.withoutDisplacement) && { deposits: [{ id: 1, date: `${competencia}-01`, ...pagos }] }),
        };
        if (Object.keys(aceitos).length) entrada.warrants = { month: competencia, ...aceitos };
        for (const [campo, motivo] of [['gratuitos_remotos', 'cotas por lote'], ['grupos_mesmo_endereco', 'agrupamento por endereço'],
            ['plantoes', 'cota adicional de plantão'], ['mandados_em_acumulacao', 'cota adicional de acumulação']]) {
            if (d[campo]) fora.push(`diligencias.${campo}: o motor não calcula ${motivo}`);
        }
    }
    return { entrada: JSON.parse(JSON.stringify(entrada)), fora, variantes, substituicaoNoAno };
}

// ---------------------------------------------------------------------------------------------------------------
// Leitura do resultado do motor
// ---------------------------------------------------------------------------------------------------------------

/** Rubricas pelo nome comum, em reais com duas casas. Rubrica sem tradução interrompe a execução. */
function nomear(memoria) {
    const saida = {};
    const somar = (nome, valor) => { saida[nome] = (saida[nome] ?? 0) + centavos(valor); };
    const traduz = (mapa, id) => {
        const achado = Object.entries(mapa).find(([, { motor }]) => motor.includes(id));
        assert.ok(achado, `rubrica do motor sem tradução: ${id}`);
        return achado[0];
    };
    for (const parcela of memoria.parcels) somar(traduz(PARCELAS, parcela.id), parcela.amount);
    const eventos = memoria.events ?? [];
    for (const evento of eventos) somar(traduz(EVENTOS, evento.thirteenth ? `${evento.id}/${evento.thirteenth.part}` : evento.id), evento.gross);
    for (const { id, discounts } of [{ id: 'mes', discounts: memoria.discounts }, ...eventos]) {
        for (const desconto of discounts) if (desconto.amount !== 0) somar(`desconto: ${traduz(DESCONTOS, `${id}/${desconto.id}`)}`, desconto.amount);
    }
    for (const linha of memoria.warrants?.lines ?? []) {
        const achado = Object.entries(DILIGENCIAS).find(([, { motor }]) => motor.some(padrao => padrao.test(linha.label)));
        assert.ok(achado, `linha de diligência sem tradução: ${linha.label}`);
        somar(achado[0], linha.amount);
    }
    return Object.fromEntries(Object.entries(saida).map(([nome, valor]) => [nome, reais(valor)]));
}

function resumir({ netSalary, breakdown, incomeTaxMemory }) {
    const memoria = breakdown.stateCivilPayrollMemory;
    const eventos = memoria.events ?? [];
    const dois = valor => reais(centavos(valor));
    const baseDe = (descontos, ids) => descontos.find(item => ids.includes(item.id))?.base;
    const terco = eventos.find(item => item.id === 'terco_ferias');
    const decimo = eventos.find(item => item.id === 'decimo_terceiro');
    const doIamspe = [memoria.discounts, ...eventos.filter(item => item !== decimo).map(item => item.discounts)]
        .map(lista => baseDe(lista, ['iamspe'])).filter(valor => valor !== undefined);
    const doAq = ids => memoria.parcels.filter(item => ids.includes(item.id)).reduce((total, item) => total + centavos(item.percentBase), 0);
    const bases = {
        'Previdência': baseDe(memoria.discounts, ['spprev', 'inss']),
        'IAMSPE': doIamspe.length ? doIamspe.reduce((total, valor) => total + centavos(valor), 0) / 100 : undefined,
        'IRRF: rendimento': memoria.bases.irrf,
        'IRRF: base': baseDe(memoria.discounts, ['irrf']),
        'AQ sobre permanentes': doAq(PARCELAS['AQ sobre permanentes'].motor) / 100 || undefined,
        'AQ sobre não incorporadas': doAq(PARCELAS['AQ sobre não incorporadas'].motor) / 100 || undefined,
        'Terço': terco?.vacation.monthlyBase,
        'IRRF do terço: base': terco && baseDe(terco.discounts, ['irrf']),
        'Verbas em dinheiro': eventos.find(item => item.leaveCash)?.leaveCash.monthlyBase,
        ...(decimo && (decimo.thirteenth.part === 'antecipacao' ? { 'Antecipação do 13º': decimo.thirteenth.permanentBase } : {
            'Previdência do 13º': baseDe(decimo.discounts, ['spprev', 'inss']),
            'IAMSPE do 13º': baseDe(decimo.discounts, ['iamspe']),
            'IRRF do 13º: rendimento': decimo.bases.irrf,
            'IRRF do 13º: base': baseDe(decimo.discounts, ['irrf']),
        })),
    };
    return {
        rubricas: nomear(memoria),
        bases: Object.fromEntries(Object.entries(bases).filter(([, valor]) => valor !== undefined).map(([nome, valor]) => [nome, dois(valor)])),
        totais: { liquido: dois(netSalary), ...(memoria.warrants && { diligencias: dois(memoria.warrants.total) }) },
        teto: memoria.ceiling && { soma_sujeita: dois(memoria.ceiling.base), limite: dois(memoria.ceiling.limit), excesso: dois(memoria.ceiling.amount) },
        ...(decimo?.thirteenth.countedMonths && { avos: decimo.thirteenth.countedMonths.length }),
        irrf: { metodo: memoria.incomeTaxDeductions.metodo, reducao: dois(incomeTaxMemory.mensal.redutorValor ?? 0) },
        pendencias: [...new Set(memoria.pendencies.map(item => item.id))],
        parcelas_do_motor: memoria.parcels.map(({ id, nature, amount }) => `${id} (${nature}): ${dois(amount)}`),
    };
}

// ---------------------------------------------------------------------------------------------------------------

const servidorVite = await createServer({
    root: RAIZ, configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error',
});
try {
    const { stateCivilCourtConfig } = await servidorVite.ssrLoadModule('/tests/fixtures/stateCivilConfig.ts');
    const { AgencyCalculationEngine } = await servidorVite.ssrLoadModule('/src/services/agency/engine/AgencyCalculationEngine.ts');
    const configuracao = stateCivilCourtConfig(ler);
    const { rules, positions } = configuracao.stateCivilPayroll;
    const motor = new AgencyCalculationEngine();
    const calcular = (competencia, stateCivil, dependents = 0) =>
        motor.calculateTotal({ agencyConfig: configuracao, competencia, stateCivil, dependents });

    const cargos = positions.versions.flatMap(versao => versao.positions);
    const partida = Object.fromEntries(lerJson('resultados.json').cenarios.map(item => [item.id, item.partida]));
    const contexto = {
        idDoCargo(rotulo, tipo) {
            const cargo = cargos.find(item => item.label === rotulo && item.kind === tipo);
            assert.ok(cargo, `cargo sem cadastro no motor: ${rotulo}`);
            return cargo.id;
        },
        corte: dataDeCorte(),
        decimosDe: id => Number(partida[id].rubricas.find(item => item.rubrica === 'Décimos incorporados').valor),
        insalubridadeDe: grau => rules.hazard_pay.versions.at(-1).degrees[grau],
    };

    /** Calcula; se o motor negar o título ou o abono, repete sem o campo e guarda a mensagem. */
    async function rodar(competencia, entrada, dependentes) {
        const recusas = [];
        for (let atual = entrada; ;) {
            try {
                return { ...resumir(await calcular(competencia, atual, dependentes)), recusas };
            } catch (erro) {
                const recusa = RECUSAS.find(item => atual[item.campo] && item.padrao.test(erro.message));
                if (!recusa) throw erro;
                recusas.push(erro.message);
                atual = { ...atual, [recusa.campo]: undefined };
            }
        }
    }

    /** O que o motor paga pelos dias de substituição do ano, contados para trás a partir de 30/11. */
    async function totalSubstituido({ thirteenth: _t, ...entrada }, { dias, ...cargo }) {
        const fim = new Date(Date.UTC(2026, 10, 30));
        const inicio = new Date(fim.getTime() - (dias - 1) * 86_400_000);
        const [dataInicio, dataFim] = [inicio, fim].map(data => data.toISOString().slice(0, 10));
        const resultado = await calcular('2026-11', { ...entrada, substitutions: [{ id: 1, ...cargo, designated: true, period: { modo: 'datas', dataInicio, dataFim } }] });
        return resultado.breakdown.stateCivilPayrollMemory.parcels.find(item => item.id === 'designacao').amount;
    }

    const calcularTodos = async cenarios => {
        const saida = [];
        for (const cenario of cenarios) saida.push(await calcularUm(cenario));
        return saida;
    };
    async function calcularUm(cenario) {
        const { id, titulo, competencia } = cenario;
        const { entrada, fora, variantes = [], substituicaoNoAno } = traduzir(cenario, contexto);
        const comum = { id, titulo, competencia, fora_do_motor: fora };
        if (!entrada) return comum;
        if (substituicaoNoAno) entrada.thirteenth.averages.designacao.total = await totalSubstituido(entrada, substituicaoNoAno);
        const { recusas, ...resultado } = await rodar(competencia, entrada, cenario.dependentes_irrf);
        const calculadas = [];
        for (const { nome, entrada: troca } of variantes) {
            const { recusas: _r, pendencias: _p, parcelas_do_motor: _m, ...outro } = await rodar(competencia, { ...entrada, ...troca }, cenario.dependentes_irrf);
            calculadas.push({ nome, ...outro });
        }
        return { ...comum, recusas, entrada, dependentes: cenario.dependentes_irrf ?? 0, ...resultado, ...(calculadas.length && { variantes: calculadas }) };
    }
    const saida = await calcularTodos(lerJson('cenarios.json').cenarios);
    const sondas = (await calcularTodos(SONDAS)).map((item, i) => ({ ...item, cenario: SONDAS[i] }));

    const nomes = mapa => Object.fromEntries(Object.entries(mapa).map(([nome, { motor: ids, script }]) => [nome, { motor: ids.map(item => item.source ?? item), script }]));
    const cabecalho = {
        gerado_por: 'comparar.mjs, com o motor oficial e a configuração das migrations',
        traducao: { campos: CAMPOS, parcelas: nomes(PARCELAS), eventos: nomes(EVENTOS), descontos: nomes(DESCONTOS), diligencias: nomes(DILIGENCIAS) },
    };
    const linhas = lista => `[\n${lista.map(item => JSON.stringify(item)).join(',\n')}\n ]`;
    writeFileSync(join(AQUI, 'motor.json'),
        `${JSON.stringify(cabecalho, null, 1).slice(0, -2)},\n "cenarios": ${linhas(saida)},\n "sondas": ${linhas(sondas)}\n}\n`);
    console.log(`${saida.length} cenários e ${sondas.length} sondas; ${saida.filter(item => item.rubricas).length} cenários calculados pelo motor; `
        + `${saida.filter(item => item.fora_do_motor.length).length} com dado fora do motor; ${saida.filter(item => item.recusas?.length).length} com recusa`);
} finally {
    await servidorVite.close();
}
