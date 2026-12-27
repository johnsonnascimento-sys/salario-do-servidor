#!/usr/bin/env python3
"""Recálculo independente da folha do TJSP (subfase 11b).

Entradas: REGRAS.md (regras R-nn, lacunas L-nn e tabelas), os números de
../TABELAS_OFICIAIS.json (só para conferir os totais) e cenarios.json.
Saída: resultados.json.

Não importa nem consulta o motor. Uso:

    python3 recalculo.py              confere e calcula
    python3 recalculo.py --conferir   só confere os totais e exemplos oficiais
"""

import json
import re
import sys
from calendar import monthrange
from datetime import date
from decimal import ROUND_CEILING, ROUND_DOWN, ROUND_HALF_UP, Decimal, getcontext
from pathlib import Path

getcontext().prec = 34

AQUI = Path(__file__).resolve().parent
CENT = Decimal("0.01")
ZERO = Decimal(0)


def D(x):
    return Decimal(str(x))


def arred2(x):
    """REGRAS 1.2: segunda casa, meio centavo para cima."""
    return x.quantize(CENT, rounding=ROUND_HALF_UP)


def trunc2(x):
    """REGRAS 1.2: corta na segunda casa."""
    return x.quantize(CENT, rounding=ROUND_DOWN)


def pct(x):
    return D(x) / 100


# ---------------------------------------------------------------------------
# Tabelas, lidas do próprio REGRAS.md
# ---------------------------------------------------------------------------

GRAUS = "ABCDEFGHIJKLMNOPQR"


def br(texto):
    """'1.234,56' -> Decimal; '—' -> 0; 'fixo' -> None."""
    t = texto.strip()
    if t in ("—", ""):
        return ZERO
    if t == "fixo":
        return None
    return Decimal(t.replace(".", "").replace(",", "."))


def linhas_de_tabela(md, cabecalho):
    """Linhas da primeira tabela markdown cujo cabeçalho começa com `cabecalho`."""
    linhas = md.splitlines()
    inicio = next(i for i, l in enumerate(linhas) if l.startswith(cabecalho))
    saida = []
    for linha in linhas[inicio + 2 :]:
        if not linha.startswith("|"):
            break
        saida.append([c.strip() for c in linha.strip().strip("|").split("|")])
    return saida


class Tabelas:
    def __init__(self, md):
        # R-01: escalas dos cargos efetivos
        self.escalas = {}
        for c in linhas_de_tabela(md, "| Escala | Ref. |"):
            self.escalas[(c[0], c[1])] = dict(zip(GRAUS, map(br, c[2:])))
        # R-02: referências do cargo em comissão
        self.referencias = {
            c[0]: {1: br(c[1]), 2: br(c[2])} for c in linhas_de_tabela(md, "| Referência | Nível 1 |")
        }
        # R-07: cargos efetivos
        self.efetivos = {}
        for c in linhas_de_tabela(md, "| Cargo | Lotação | Ref. | Jornada |"):
            self.efetivos[(c[0], c[1])] = dict(
                ref=c[2], jornada=c[3], gj_pct=br(c[4]), gj_rs=br(c[5]), adic_pct=br(c[6]),
                adic_rs=br(c[7]), total_a=br(c[8]), total_r=br(c[9]),
            )
        # R-07: cargos em comissão
        self.comissao = {}
        for c in linhas_de_tabela(md, "| Cargo | Lotação | Ref. | GJ % |"):
            self.comissao[(c[0], c[1])] = dict(
                ref=c[2], gj_pct=br(c[3]), gj_rs=br(c[4]), adic_pct=br(c[5]),
                adic_rs=br(c[6]), total_n1=br(c[7]), total_n2=br(c[8]),
            )

    def escala_de(self, cargo, lotacao):
        e = self.efetivos[(cargo, lotacao)]
        if e["ref"] in ("11", "12", "13"):
            return self.escalas[("Saúde", e["ref"])]
        return self.escalas[(e["jornada"].replace("h", "") + "h", e["ref"])]


# ---------------------------------------------------------------------------
# Constantes das regras
# ---------------------------------------------------------------------------

P = D("972.37")  # REGRAS 1.2 (padrão 1-A, 40 h)
SAUDE_FIXO = D("392.81")  # R-05
AQ_PCT = {"doutorado": D("0.20"), "mestrado": D("0.15"), "especialização": D("0.10"), "graduação": D("0.075")}  # R-08
RETEJ_PCT = D("0.3174")  # R-06
TETO_EXATO = D("46366.19") * D("0.9025")  # R-36
TETO_RGPS = D("8475.55")  # R-18, R-20
CORTE_PREVCOM = date(2014, 6, 23)  # R-18

SPPREV_FAIXAS = [  # R-18
    (D("1621.00"), D("0.11")), (D("4174.58"), D("0.12")), (TETO_RGPS, D("0.14")), (None, D("0.16")),
]
INSS_FAIXAS = [  # R-20
    (D("1621.00"), D("0.075")), (D("2902.84"), D("0.09")), (D("4354.27"), D("0.12")), (TETO_RGPS, D("0.14")),
]
IRRF_FAIXAS = [  # R-23: (até, alíquota, parcela a deduzir)
    (D("2428.80"), D("0"), D("0")), (D("2826.65"), D("0.075"), D("182.16")),
    (D("3751.05"), D("0.15"), D("394.16")), (D("4664.68"), D("0.225"), D("675.49")),
    (None, D("0.275"), D("908.73")),
]
IRRF_DEPENDENTE = D("189.59")
IRRF_SIMPLIFICADO = D("607.20")

ALIMENTACAO_DIA = D("95.00")  # R-31
TRANSPORTE_DIA = D("18.80")  # R-32
SAUDE_IDADES = [(18, "783.00"), (23, "815.00"), (28, "826.00"), (33, "846.00"), (38, "854.00"),
                (43, "885.00"), (48, "901.00"), (53, "1338.00"), (58, "1368.00"), (999, "1450.00")]  # R-33
CRECHE = D("855.00")  # R-34
DEFICIENCIA = D("1282.50")  # R-34

UFESP = D("38.42")  # R-35
COTA_GRATUITA_OUT = D("97.83")  # R-35, outubro/2026
ANTECIPACAO_OUT = D("2604.81")  # R-35, outubro/2026

INSALUBRIDADE = {  # R-14 e L-06
    "a": {"mínimo": D("196.38"), "médio": D("392.81"), "máximo": D("785.67")},
    "b": {"mínimo": D("124.40"), "médio": D("248.80"), "máximo": D("497.60")},
}

# R-08 (escolaridade de ingresso)
EFETIVO_SUPERIOR = {
    "Administrador Judiciário", "Analista de Sistemas Judiciário",
    "Analista em Comunicação e Processamento de Dados Judiciário", "Arquiteto Judiciário",
    "Assistente Social Judiciário", "Bibliotecário Judiciário", "Cirurgião Dentista Judiciário",
    "Contador Judiciário", "Enfermeiro Judiciário", "Engenheiro Judiciário",
    "Executivo Público Judiciário", "Médico Judiciário", "Psicólogo Judiciário",
    # fora do Anexo VII, pela lei que criou o cargo: Lei 14.783/2012 e LC 1.235/2014, art. 1º, parágrafo único
    "Advogado Judiciário", "Estatístico Judiciário",
}
EFETIVO_SEM_LINHA = {"Auxiliar de Administração Pública Judiciário"}
COMISSAO_MEDIO = {"Auxiliar de Gabinete Judiciário", "Oficial de Gabinete Judiciário", "Chefe de Seção Judiciário"}
# Assistente Judiciário exige bacharelado em Direito: LC 1.172/2012, art. 3º, §1º, item 1
COMISSAO_SEM_LINHA = {"Auxiliar Judiciário Chefe", "Auxiliar Judiciário Encarregado", "Auxiliar Judiciário Encarregado Técnico"}
SUBSTITUIVEIS = {"Secretário", "Diretor", "Coordenador", "Supervisor de Serviço",
                 "Chefe de Seção Técnica Judiciário", "Chefe de Seção Judiciário", "Assistente Jurídico"}  # R-17C
SEM_ABONO = {"Agente de Serviços Judiciário", "Agente Operacional Judiciário", "Agente Administrativo Judiciário"}  # R-26
ABONO_DUVIDOSO = {"Auxiliar de Administração Pública Judiciário", "Executivo Público Judiciário",
                  "Auxiliar de Saúde Judiciário", "Enfermeiro Judiciário", "Médico Judiciário"}  # L-13


# ---------------------------------------------------------------------------
# Leituras. A primeira opção de cada uma é a da combinação de partida.
# A partida é só referência de comparação, não a resposta certa.
# ---------------------------------------------------------------------------

LEITURAS = {
    "L-01": {
        "a": "Base do AQ pela prática da folha (TUT): padrão, décimos, diferença de comissão e GJ",
        "a2": "Leitura (a) somando as demais parcelas: RETEJ, GDAC, Pesquisador, Estenotipista, representação e adicional da tabela",
        "b": "IRDR 40: padrão do cargo exercido (na comissão, a referência dela) e décimos",
        "b2": "IRDR 40 entendendo 'cargo exercido' como o efetivo: padrão efetivo e décimos",
        "c": "Letra da lei: parcelas permanentes da base de contribuição, sem ATS e sexta-parte",
        "c2": "Letra da lei com ATS e sexta-parte (calculados sem o AQ) dentro da base",
    },
    "L-01.grau": {"a": "Base do AQ com o padrão do grau atual", "b": "Base do AQ com o padrão do grau A (inicial)"},
    "L-02": {
        "a": "Adicional da tabela permanente, com reflexos",
        "b": "Adicional da tabela não incorporado, sem reflexos",
        "c": "Só área da saúde: os 392,81 são a insalubridade média (R-14)",
    },
    "L-03": {"a": "Prática: AQ entra em ATS, sexta-parte e SPPREV", "b": "Lei literal: AQ não entra em nenhum"},
    "L-04.oj": {"a": "Graduação gera AQ a Oficial de Justiça anterior à exigência de nível superior", "b": "Não gera"},
    "L-04.semlinha": {"a": "Cargo sem linha no Anexo VII: graduação gera AQ", "b": "Não gera"},
    "L-04.comissao": {"a": "Efetivo de nível médio em comissão de nível superior perde o AQ de graduação (letra)", "b": "Mantém"},
    "L-06": {"a": "Insalubridade pelos valores atuais citados (785,67; 392,81; 196,38)", "b": "Último valor escrito em lei (2012)"},
    "L-07": {"a": "Divisor por dia: 30 fixos", "b": "Divisor por dia: dias do mês civil"},
    "L-08.gj": {"a": "GJ da comissão: 004.800 é a do efetivo e 004.900 a diferença", "b": "Optante fica só com a GJ do efetivo"},
    "L-08.gabinete": {"a": "GJ de gabinete do efetivo é toda permanente", "b": "O que passa da GJ geral é parcela por local de trabalho"},
    "L-08.nivel": {"a": "Substituto usa o nível do substituído", "b": "Substituto usa o nível 1"},
    "L-08.retej": {"a": "RETEJ mantido na comissão", "b": "RETEJ não é pago na comissão"},
    "L-09.aq13": {"a": "AQ entra no 13º", "b": "AQ não entra no 13º"},
    "L-09.terco": {"a": "Terço sobre a remuneração inteira", "b": "Terço só sobre parcelas permanentes"},
    "L-09.terco_prev": {"a": "SPPREV não incide sobre o terço", "b": "Incide, somado à base do mês"},
    "L-09.abono_bases": {"a": "Abono não entra nas bases do 13º, terço, licença-prêmio e férias em dinheiro", "b": "Entra (PUIL 033)"},
    "L-09.abono13": {"a": "Há abono sobre a contribuição do 13º", "b": "Não há"},
    "L-09.dinheiro": {"a": "Licença-prêmio e férias em dinheiro sobre a remuneração inteira", "b": "Só parcelas permanentes"},
    # Lei 14.653, art. 29, §2º, item 2: vencimento e vantagens permanentes; as não incorporáveis, só por opção expressa
    "L-10.base": {"b": "SP-PREVCOM só sobre parcelas permanentes", "a": "Sobre toda a remuneração do mês, por opção expressa do servidor"},
    "L-10.decimo": {"a": "SP-PREVCOM incide sobre o 13º", "b": "Não incide"},
    "L-11": {"a": "IAMSPE pela letra: incide em saúde, creche, abono, licença-prêmio e férias em dinheiro", "b": "Não incide nessas verbas"},
    "L-12.auxilios": {"a": "IRRF: auxílios em dinheiro isentos", "b": "Auxílios tributados"},
    "L-12.dinheiro": {"a": "IRRF: licença-prêmio e férias em dinheiro isentas", "b": "Tributadas, somadas ao mês"},
    "L-12.terco": {"a": "IRRF do terço em separado", "b": "Terço somado ao mês"},
    "L-13": {"a": "Cargo em extinção recebe abono de permanência", "b": "Não recebe"},
    "L-14": {"a": "Média: soma das quantidades / 12 x valor de dezembro", "b": "Média dividida por 12 duas vezes"},
    "L-14.antecipacao_base": {"a": "Antecipação sobre as parcelas permanentes do mês anterior", "b": "Sobre toda a remuneração do mês anterior"},
    "L-14.antecipacao_avos": {"a": "Antecipação proporcional aos avos de quem entrou no ano", "b": "Antecipação de 50% sem proporção"},
    "L-16.faixa": {"a": "Previdência arredondada só no fim", "b": "Arredondada faixa a faixa"},
    "L-16.gdac": {"a": "GDAC arredondada", "b": "GDAC truncada"},
    "L-16.cota": {"a": "Cota de 95% somada e arredondada no fim", "b": "Cada cota arredondada", "c": "Cada cota truncada"},
    "L-16.teto": {"a": "Limite 41.845,49", "b": "Limite 41.845,48"},
    "L-18.saude": {"a": "Acréscimo de 50% do auxílio-saúde mantido", "b": "Acréscimo extinto"},
    "L-18.creche": {"a": "Creche e auxílio por deficiência acumulam para o mesmo filho", "b": "Só o auxílio por deficiência"},
    "L-19": {"a": "Gratuito remoto: só lotes completos de 10", "b": "A sobra conta como um lote", "c": "Cota proporcional à sobra"},
    "L-20.diligencias": {"a": "Cotas de diligência fora do teto", "b": "Cotas sujeitas ao teto"},
    "D-01": {"a": "Desconto simplificado vale no IRRF separado do 13º e do terço", "b": "Só deduções legais nesses cálculos"},
    "D-04": {"a": "Efetivo nomeado ou substituto recebe a diferença entre o adicional da tabela da comissão e o seu",
             "b": "Mantém só o adicional do cargo efetivo"},
    "D-05": {"a": "Representação não incorporada fora de ATS e sexta-parte", "b": "Dentro"},
    "D-09": {"a": "GJ da comissão menor que a do efetivo: o servidor fica com a sua",
             "b": "Passa a receber a GJ da comissão, menor"},
    "D-07": {"a": "GDAC, Pesquisador e Estenotipista entram no 13º", "b": "Não entram"},
}

PARTIDA = {chave: next(iter(opcoes)) for chave, opcoes in LEITURAS.items()}


# ---------------------------------------------------------------------------
# Funções das regras
# ---------------------------------------------------------------------------


def gj(percentual):
    """R-04: GJ = trunc2(P x percentual)."""
    return trunc2(P * pct(percentual))


def adicional_tabela(linha):
    """R-05 (e R-14 na área da saúde)."""
    if linha["adic_pct"] is None:
        return SAUDE_FIXO
    return trunc2(P * pct(linha["adic_pct"]))


def retej(padrao):
    """R-06."""
    return arred2(RETEJ_PCT * padrao)


def diferenca_comissao(padrao, referencia, decimos=ZERO):
    """R-17A: diferença não incorporada (nunca negativa)."""
    return max(ZERO, referencia - padrao - decimos)


def parcela_decimos(quantidade, padrao, referencia):
    """R-17A/R-17B: décimos = arred2(k/10 x diferença total)."""
    return arred2(D(quantidade) / 10 * max(ZERO, referencia - padrao))


def ats(quinquenios, base):
    """R-09 (sem arredondar)."""
    return D("0.05") * quinquenios * base


def sexta_parte(base, valor_ats):
    """R-10 (sem arredondar)."""
    return (base + valor_ats) / 6


def por_faixas(base, faixas, por_faixa=False):
    """R-18 e R-20: conta progressiva. Devolve (arredondado, exato)."""
    total = ZERO
    total_arred = ZERO
    piso = ZERO
    for teto, aliquota in faixas:
        topo = base if teto is None else min(base, teto)
        if topo > piso:
            parte = (topo - piso) * aliquota
            total += parte
            total_arred += arred2(parte)
        if teto is None:
            break
        piso = teto
    return (total_arred if por_faixa else arred2(total)), total


def irrf(tributavel, deducoes, simplificado=True):
    """R-23 a R-25. Devolve (imposto arredondado, exato, detalhes)."""
    usado = max(deducoes, IRRF_SIMPLIFICADO) if simplificado else deducoes
    base = max(ZERO, tributavel - usado)
    for ate, aliquota, parcela in IRRF_FAIXAS:
        if ate is None or base <= ate:
            break
    tabela = max(ZERO, base * aliquota - parcela)
    if tributavel <= D("5000.00"):
        reducao = min(tabela, D("312.89"))
    elif tributavel <= D("7350.00"):
        reducao = min(tabela, max(ZERO, D("978.62") - D("0.133145") * tributavel))
    else:
        reducao = ZERO
    exato = tabela - reducao
    detalhes = dict(rendimento=tributavel, deducoes_legais=deducoes,
                    usou_simplificado=simplificado and IRRF_SIMPLIFICADO > deducoes,
                    base=base, aliquota=aliquota, reducao=reducao)
    return arred2(exato), exato, detalhes


def aliquota_iamspe(info):
    """R-22: a idade é a de cada pessoa."""
    def taxa(idade, menor, maior):
        return D(maior) if idade >= 59 else D(menor)
    total = taxa(info["idade"], "0.02", "0.03")
    total += sum((taxa(i, "0.005", "0.01") for i in info.get("beneficiarios", [])), ZERO)
    total += sum((taxa(i, "0.02", "0.03") for i in info.get("agregados", [])), ZERO)
    return total


def avos_do_ano(admissao, ano):
    """R-27: fração de 15 dias ou mais vale um mês."""
    if admissao.year < ano:
        return 12
    meses = 0
    for m in range(admissao.month, 13):
        dias = monthrange(ano, m)[1]
        trabalhados = dias - admissao.day + 1 if m == admissao.month else dias
        meses += trabalhados >= 15
    return meses


# ---------------------------------------------------------------------------
# Folha
# ---------------------------------------------------------------------------


class Item:
    def __init__(self, nome, valor, regra, codigo=None, exato=None, natureza=None, leituras=(), **marcas):
        self.nome = nome
        self.valor = valor
        self.exato = valor if exato is None else exato
        self.regra = regra
        self.codigo = codigo
        self.natureza = natureza  # "permanente" ou "não incorporada"
        self.leituras = list(leituras)
        self.tipo = marcas.get("tipo")
        self.reflete = marcas.get("reflete", True)  # entra em ATS e sexta-parte


class Calculo:
    def __init__(self, tabelas, cenario, leituras):
        self.t = tabelas
        self.c = cenario
        self.L = leituras

    def lt(self, *chaves):
        return [f"{k}({self.L[k]})" for k in chaves]

    # ---- vencimentos -------------------------------------------------------

    def vencimentos(self):
        """R-01 a R-07, R-11 a R-14, R-17, R-17A a R-17C. Parcelas antes dos reflexos."""
        s, L, t = self.c["servidor"], self.L, self.t
        itens = []
        com = self.c.get("comissao")
        grat = self.c.get("gratificacoes", {})

        def add(nome, valor, regra, natureza, **kw):
            if valor:
                itens.append(Item(nome, arred2(valor), regra, exato=valor, natureza=natureza, **kw))

        if s["vinculo"] == "somente comissão":
            linha = t.comissao[(com["cargo"], com["lotacao"])]
            ref = t.referencias[linha["ref"]][com["nivel"]]
            add("Salário base do cargo em comissão", ref, "R-02, R-17", "permanente", tipo="padrao")
            add("GJ", gj(linha["gj_pct"]), "R-04", "permanente", tipo="gj")
            self._adicional(itens, adicional_tabela(linha), False, "permanente", add)
            self.padrao_base = ref
            self.padrao_inicial = t.referencias[linha["ref"]][com["nivel"]]
            self.referencia = ref
        else:
            cargo, lot = s["cargo"], s["lotacao"]
            linha = t.efetivos[(cargo, lot)]
            escala = t.escala_de(cargo, lot)
            padrao = escala[s["grau"]]
            self.padrao_base, self.padrao_inicial = padrao, escala["A"]
            self.referencia = None
            add("Salário base", padrao, "R-01", "permanente", codigo="001.001", tipo="padrao")

            # décimos (dado informado)
            decimos = ZERO
            dec = s.get("decimos")
            if dec:
                origem = t.comissao[(dec["cargo_de_origem"], dec.get("lotacao", "geral"))]
                decimos = parcela_decimos(dec["quantidade"], padrao, t.referencias[origem["ref"]][dec.get("nivel", 1)])
                add("Décimos incorporados", decimos, "R-17A, R-17B", "permanente", codigo="003.xxx", tipo="decimos")

            # GJ do efetivo
            gj_efetivo = gj(linha["gj_pct"])
            if lot == "gabinete" and L["L-08.gabinete"] == "b":
                gj_geral = gj(t.efetivos[(cargo, "geral")]["gj_pct"])
                add("GJ do cargo efetivo", gj_geral, "R-04", "permanente", codigo="004.800", tipo="gj",
                    leituras=self.lt("L-08.gabinete"))
                add("GJ de gabinete (local de trabalho)", gj_efetivo - gj_geral, "R-04", "não incorporada",
                    codigo="004.900", tipo="gj", leituras=self.lt("L-08.gabinete"))
            else:
                add("GJ do cargo efetivo", gj_efetivo, "R-04", "permanente", codigo="004.800", tipo="gj",
                    leituras=self.lt("L-08.gabinete") if lot == "gabinete" else [])

            adic_efetivo = adicional_tabela(linha) if (linha["adic_pct"] is None or linha["adic_pct"]) else ZERO
            saude = linha["adic_pct"] is None

            # RETEJ
            if cargo == "Oficial de Justiça" and not (com and L["L-08.retej"] == "b"):
                add("RETEJ", retej(padrao), "R-06", "permanente", codigo="004.856", tipo="retej",
                    leituras=self.lt("L-08.retej") if com else [])

            if adic_efetivo:
                self._adicional(itens, adic_efetivo, saude, "permanente", add)
            if com:
                linha_c = t.comissao[(com["cargo"], com["lotacao"])]
                nivel = com["nivel"]
                subst = com["forma"] == "substituição"
                if subst:
                    assert com["cargo"] in SUBSTITUIVEIS, f"cargo sem substituição: {com['cargo']}"
                    if L["L-08.nivel"] == "b":
                        nivel = 1
                ref = t.referencias[linha_c["ref"]][nivel]
                self.referencia = ref
                fator = D(1)
                leit = self.lt("L-08.nivel") if subst else []
                if subst and com.get("dias"):
                    ano, mes = map(int, self.c["competencia"].split("-"))
                    divisor = 30 if L["L-07"] == "a" else monthrange(ano, mes)[1]
                    fator = D(com["dias"]) / divisor
                    leit = leit + self.lt("L-07")
                dif = diferenca_comissao(padrao, ref, decimos)
                codigo = "011.002" if subst else "011.827"
                add("Diferença de substituição" if subst else "Diferença de cargo em comissão",
                    dif * fator, "R-17C" if subst else "R-17A", "não incorporada", codigo=codigo,
                    tipo="diferenca", leituras=leit)
                if L["L-08.gj"] == "a":
                    add("GJ não incorporada", max(ZERO, gj(linha_c["gj_pct"]) - gj_efetivo) * fator,
                        "R-04, R-17A", "não incorporada", codigo="004.900", tipo="gj_comissao",
                        leituras=self.lt("L-08.gj") + leit)
                    menor = gj(linha_c["gj_pct"]) - gj_efetivo
                    if menor < 0 and L["D-09"] == "b":
                        add("GJ: diferença negativa da comissão", menor * fator, "R-04, R-17A", "permanente",
                            codigo="004.800", tipo="gj", leituras=self.lt("D-09") + leit)
                if L["D-04"] == "a":
                    # como a GJ: o do efetivo segue como está e a comissão paga só a diferença
                    self._adicional(itens, max(ZERO, adicional_tabela(linha_c) - adic_efetivo) * fator,
                                    False, "não incorporada", add, comissao=True)

        # gratificações informadas
        if grat.get("gdac"):
            v = P * D("1.210")
            v = arred2(v) if L["L-16.gdac"] == "a" else trunc2(v)
            add("GDAC", v, "R-12", "não incorporada", codigo="004.925", tipo="gdac", leituras=self.lt("L-16.gdac"))
        if grat.get("pesquisador"):
            add("Gratificação de Pesquisador", arred2(P * D("1.234")), "R-11", "não incorporada",
                codigo="004.920", tipo="pesquisador")
        if grat.get("estenotipista"):
            add("Gratificação de Estenotipista", arred2(P * D("2.591")), "R-11", "não incorporada",
                codigo="004.918", tipo="estenotipista")
        if grat.get("representacao_incorporada"):
            add("Representação incorporada", D(grat["representacao_incorporada"]), "R-10, R-13",
                "permanente", codigo="005.001", tipo="representacao_inc")
        if grat.get("representacao"):
            add("Representação não incorporada", D(grat["representacao"]), "R-13 (valor informado, L-05)",
                "não incorporada", codigo="005.840", tipo="representacao",
                reflete=L["D-05"] == "b", leituras=self.lt("D-05"))
        if grat.get("insalubridade"):
            add("Insalubridade", INSALUBRIDADE[L["L-06"]][grat["insalubridade"]], "R-14",
                "não incorporada", codigo="012.08x", tipo="insalubridade", reflete=False,
                leituras=self.lt("L-06"))
        return itens

    def _adicional(self, itens, valor, saude, natureza, add, comissao=False):
        if not valor:
            return
        leit = self.lt("L-02") + (self.lt("D-04") if comissao else [])
        leitura = self.L["L-02"]
        if leitura == "c" and not saude:
            leitura = "b"
        nome = "Adicional da tabela (diferença da comissão)" if comissao else "Adicional da tabela"
        if leitura == "a":
            add(nome, valor, "R-05", natureza, tipo="adicional", leituras=leit)
        elif leitura == "b":
            add(nome, valor, "R-05", "não incorporada", tipo="adicional", reflete=False, leituras=leit)
        else:
            add(nome, valor, "R-05, R-14", "não incorporada", tipo="insalubridade", reflete=False,
                leituras=leit)

    # ---- AQ, ATS, sexta-parte ---------------------------------------------

    def percentual_aq(self):
        """R-08 e L-04."""
        s, L = self.c["servidor"], self.L
        titulo = s.get("titulo")
        if not titulo:
            return ZERO, []
        leit = []
        if titulo == "graduação":
            com = self.c.get("comissao")
            cargo = s.get("cargo") if s["vinculo"] != "somente comissão" else None
            cargo_com = com["cargo"] if com else None
            if cargo:
                if cargo == "Oficial de Justiça":
                    if s.get("ingresso_com_nivel_superior", True):
                        return ZERO, []
                    leit += self.lt("L-04.oj")
                    if L["L-04.oj"] == "b":
                        return ZERO, leit
                elif cargo in EFETIVO_SEM_LINHA:
                    leit += self.lt("L-04.semlinha")
                    if L["L-04.semlinha"] == "b":
                        return ZERO, leit
                elif cargo in EFETIVO_SUPERIOR:
                    return ZERO, []
            if cargo_com:
                if cargo_com in COMISSAO_SEM_LINHA:
                    leit += self.lt("L-04.semlinha")
                    if L["L-04.semlinha"] == "b":
                        return ZERO, leit
                elif cargo_com not in COMISSAO_MEDIO:
                    if cargo and cargo not in EFETIVO_SUPERIOR:
                        leit += self.lt("L-04.comissao")
                        if L["L-04.comissao"] == "a":
                            return ZERO, leit
                    else:
                        return ZERO, leit
        return AQ_PCT[titulo], leit

    def reflexos(self, itens):
        """R-08, R-09, R-10, separados em permanentes e não incorporadas."""
        s, L = self.c["servidor"], self.L
        taxa, leit_aq = self.percentual_aq()
        n = s.get("quinquenios", 0)
        seis = s.get("sexta_parte", False)
        naturezas = ("permanente", "não incorporada")

        def soma(nat, filtro):
            return sum((i.valor for i in itens if i.natureza == nat and filtro(i)), ZERO)

        def bloco(base):
            a = arred2(ats(n, base))
            return a, arred2(sexta_parte(base, a)) if seis else ZERO

        aq = {nat: ZERO for nat in naturezas}
        aq_exato = dict(aq)
        base_aq = dict(aq)
        if taxa:
            leitura = L["L-01"]
            for nat in naturezas:
                if leitura == "a":
                    base = soma(nat, lambda i: i.tipo in ("padrao", "decimos", "diferenca", "gj", "gj_comissao"))
                elif leitura == "a2":
                    base = soma(nat, lambda i: i.tipo != "insalubridade" and not (i.tipo == "adicional" and not i.reflete))
                elif leitura in ("b", "b2"):
                    tipos = ("padrao", "decimos", "diferenca") if leitura == "b" else ("padrao", "decimos")
                    base = soma(nat, lambda i: i.tipo in tipos)
                else:  # c e c2: base de contribuição (permanentes)
                    base = soma(nat, lambda i: True) if nat == "permanente" else ZERO
                    if leitura == "c2" and nat == "permanente":
                        base += sum(bloco(soma(nat, lambda i: i.reflete)), ZERO)
                if L["L-01.grau"] == "b" and nat == "permanente" and s["vinculo"] != "somente comissão":
                    base -= self.padrao_base - self.padrao_inicial
                base_aq[nat] = base
                aq_exato[nat] = taxa * base
                aq[nat] = arred2(aq_exato[nat])

        leit = leit_aq + (self.lt("L-01", "L-01.grau", "L-03") if taxa else [])
        for nat, cod_aq, cod_ats, cod_6p, sufixo in (
            ("permanente", "009.825", "009.823", "010.812", "permanentes"),
            ("não incorporada", "009.826", "009.824", "010.813", "não incorporadas"),
        ):
            if aq[nat]:
                itens.append(Item(f"AQ sobre {sufixo}", aq[nat], "R-08", cod_aq, aq_exato[nat], nat, leit,
                                  tipo="aq", reflete=L["L-03"] == "a"))
        for nat, cod_ats, cod_6p, sufixo in (
            ("permanente", "009.823", "010.812", "permanentes"),
            ("não incorporada", "009.824", "010.813", "não incorporadas"),
        ):
            base = soma(nat, lambda i: i.reflete and i.tipo not in ("ats", "sexta"))
            if not base:
                continue
            leit_ats = sorted({x for i in itens if i.natureza == nat and i.reflete for x in i.leituras})
            v_ats = arred2(ats(n, base))
            if v_ats:
                itens.append(Item(f"ATS sobre {sufixo}", v_ats, "R-09", cod_ats, ats(n, base), nat, leit_ats,
                                  tipo="ats", reflete=False))
            if seis:
                itens.append(Item(f"Sexta-parte sobre {sufixo}", arred2(sexta_parte(base, v_ats)), "R-10", cod_6p,
                                  sexta_parte(base, v_ats), nat, leit_ats, tipo="sexta", reflete=False))
        self.base_aq = base_aq
        return itens

    def parcelas(self):
        return self.reflexos(self.vencimentos())

    # ---- conta completa ----------------------------------------------------

    def bases_previdencia(self, itens):
        """R-18 e L-03: (base restrita, base ampliada)."""
        def entra(i):
            return not (i.tipo == "aq" and self.L["L-03"] == "b")
        restrita = sum((i.valor for i in itens if i.natureza == "permanente" and entra(i)), ZERO)
        ampliada = sum((i.valor for i in itens if entra(i)), ZERO)
        return restrita, ampliada

    def previdencia(self, base):
        """R-18 (efetivo) ou R-20 (só comissão). Devolve (valor, exato, base usada, nome, regra)."""
        s = self.c["servidor"]
        por_faixa = self.L["L-16.faixa"] == "b"
        if s["vinculo"] == "somente comissão":
            usada = min(base, TETO_RGPS)
            v, x = por_faixas(usada, INSS_FAIXAS, por_faixa)
            return v, x, usada, "INSS", "R-20"
        usada = base
        if date.fromisoformat(s.get("ingresso", "2005-01-01")) >= CORTE_PREVCOM:
            usada = min(base, TETO_RGPS)
        v, x = por_faixas(usada, SPPREV_FAIXAS, por_faixa)
        return v, x, usada, "SPPREV", "R-18"

    def base_prev_do_mes(self, itens):
        s = self.c["servidor"]
        if s["vinculo"] == "somente comissão":
            return sum((i.valor for i in itens), ZERO)  # R-20: total bruto dos vencimentos
        restrita, ampliada = self.bases_previdencia(itens)
        return ampliada if s.get("base_ampliada") else restrita

    def tem_abono(self):
        """R-26 e L-13."""
        s = self.c["servidor"]
        if not s.get("abono_de_permanencia") or s["vinculo"] != "efetivo":
            return False
        if s["cargo"] in SEM_ABONO:
            return False
        if s["cargo"] in ABONO_DUVIDOSO:
            return self.L["L-13"] == "a"
        return True

    def pensao_de(self, base_bruta, liquido_sem_pensao):
        """R-30. `liquido_sem_pensao(pensao)` devolve o líquido da parcela antes da pensão."""
        p = self.c.get("pensao")
        if p["base"] == "bruto":
            return arred2(pct(p["percentual"]) * base_bruta)
        valor = ZERO
        for _ in range(200):
            novo = arred2(pct(p["percentual"]) * max(ZERO, liquido_sem_pensao(valor)))
            if novo == valor:
                return valor
            valor = novo
        raise RuntimeError("pensão sobre o líquido não convergiu")

    def auxilios(self):
        """R-31 a R-34."""
        a = self.c.get("auxilios", {})
        L = self.L
        itens = []

        def add(nome, valor, regra, leit=()):
            if valor:
                itens.append(Item(nome, arred2(valor), regra, exato=valor, leituras=leit, tipo="auxilio"))

        add("Auxílio-alimentação", ALIMENTACAO_DIA * a.get("dias_trabalhados", 0), "R-31")
        add("Auxílio-transporte", TRANSPORTE_DIA * a.get("dias_presenciais", 0), "R-32")
        if "saude_idade" in a:
            valor = D(next(v for ate, v in SAUDE_IDADES if a["saude_idade"] <= ate))
            leit = []
            if a.get("doenca_grave_ou_deficiencia"):
                leit = self.lt("L-18.saude")
                if L["L-18.saude"] == "a":
                    valor *= D("1.5")
            add("Auxílio-saúde", valor, "R-33", leit)
        filhos_creche = a.get("filhos_creche", 0)
        filhos_def = a.get("filhos_com_deficiencia", 0)
        ambos = a.get("filhos_nas_duas_condicoes", 0)
        leit = self.lt("L-18.creche") if ambos else []
        if ambos and L["L-18.creche"] == "b":
            filhos_creche -= ambos
        add("Auxílio-creche", CRECHE * filhos_creche, "R-34", leit)
        add("Auxílio a filho com deficiência", DEFICIENCIA * filhos_def, "R-34")
        return itens

    def diligencias(self):
        """R-35 (outubro/2026). Pago fora da folha, sem descontos."""
        d = self.c.get("diligencias")
        if not d:
            return []
        L = self.L
        assert self.c["competencia"] == "2026-10", "só há tabela de diligências para outubro/2026"
        itens = []

        def cotas(nome, qtd, valor_exato, regra):
            if not qtd:
                return
            modo = L["L-16.cota"]
            if modo == "a":
                v = arred2(valor_exato * qtd)
            elif modo == "b":
                v = arred2(valor_exato) * qtd
            else:
                v = trunc2(valor_exato) * qtd
            itens.append(Item(f"{nome} ({qtd} cotas)", arred2(v), regra, exato=valor_exato * qtd,
                              leituras=self.lt("L-16.cota"), tipo="diligencia"))

        pagos = d.get("pagos_com_deslocamento", 0) - sum(g - 1 for g in d.get("grupos_mesmo_endereco", []))
        cotas("Mandados pagos com deslocamento", pagos, 3 * UFESP * D("0.95"), "R-35")
        cotas("Mandados pagos remotos", d.get("pagos_remotos", 0), UFESP * D("0.95"), "R-35")
        if d.get("cumpriu_gratuito_no_mes_anterior"):
            itens.append(Item("Antecipação dos mandados gratuitos", ANTECIPACAO_OUT, "R-35", tipo="diligencia"))

        def gratuitas(nome, qtd, leit=()):
            if qtd:
                v = COTA_GRATUITA_OUT * qtd
                itens.append(Item(nome, arred2(v), "R-35", exato=v, leituras=leit, tipo="diligencia"))

        gratuitas("Cotas gratuitas com deslocamento", d.get("gratuitos_com_deslocamento", 0))
        remotos = d.get("gratuitos_remotos", 0)
        if remotos:
            lotes, sobra = divmod(remotos, 10)
            qtd = D(lotes)
            if sobra and L["L-19"] == "b":
                qtd += 1
            elif sobra and L["L-19"] == "c":
                qtd += D(sobra) / 10
            gratuitas("Cotas gratuitas remotas (lotes de 10)", qtd, self.lt("L-19") if sobra else [])
        plantao = sum(1 if p["mandados"] <= 5 else 2 for p in d.get("plantoes", []) if p["mandados"])
        gratuitas("Cota adicional de plantão", plantao)
        acum = d.get("mandados_em_acumulacao", 0)
        if acum:
            gratuitas("Cota adicional de acumulação",
                      int((D(acum) / 5).to_integral_value(rounding=ROUND_CEILING)))
        return itens

    # ---- aposentado --------------------------------------------------------

    def aposentado(self):
        """R-19, R-22 e R-23 sobre proventos informados."""
        proventos = D(self.c["servidor"]["proventos"])
        exato = max(ZERO, proventos - TETO_RGPS) * D("0.16")
        spprev = arred2(exato)
        taxa = aliquota_iamspe(self.c["iamspe"])
        iamspe = arred2(proventos * taxa)
        ded = spprev + IRRF_DEPENDENTE * self.c.get("dependentes_irrf", 0)
        ir, ir_x, det = irrf(proventos, ded)
        itens = [Item("Proventos (informados)", proventos, "R-19")]
        descontos = [Item("SPPREV (inativo)", spprev, "R-19", exato=exato),
                     Item("IAMSPE", iamspe, "R-22", exato=proventos * taxa),
                     Item("IRRF", ir, "R-23", exato=ir_x)]
        liquido = proventos - spprev - iamspe - ir
        return dict(rubricas=itens, descontos=descontos, bases={"IRRF": det, "IAMSPE": proventos},
                    totais={"proventos": proventos, "descontos": spprev + iamspe + ir, "liquido": liquido},
                    teto=self.teto(proventos, []))

    def teto(self, sujeitas, dil):
        """R-36: só informação; não sai do líquido."""
        limite = D("41845.49") if self.L["L-16.teto"] == "a" else D("41845.48")
        if self.L["L-20.diligencias"] == "b":
            sujeitas += sum((i.valor for i in dil), ZERO)
        return {"soma_sujeita": sujeitas, "limite": limite, "excesso": max(ZERO, sujeitas - limite)}

    # ---- folha do mês ------------------------------------------------------

    def calcular(self):
        c, L = self.c, self.L
        s = c["servidor"]
        if s["vinculo"] == "aposentado":
            return self.aposentado()

        ano, mes = map(int, c["competencia"].split("-"))
        itens = self.parcelas()
        base_aq = self.base_aq
        remuneracao = sum((i.valor for i in itens), ZERO)
        permanentes = sum((i.valor for i in itens if i.natureza == "permanente"), ZERO)
        eventos = c.get("eventos", {})
        aux = self.auxilios()
        dil = self.diligencias()
        creditos, descontos, bases = [], [], {}

        # previdência e abono do mês
        base_prev = self.base_prev_do_mes(itens)
        prev, prev_x, base_usada, nome_prev, regra_prev = self.previdencia(base_prev)
        abono = prev if self.tem_abono() else ZERO
        abono_na_base = abono if L["L-09.abono_bases"] == "b" else ZERO

        # terço de férias (R-28)
        terco, prev_terco, terco_x = ZERO, ZERO, ZERO
        ferias = eventos.get("terco_de_ferias")
        if ferias:
            base_t = (remuneracao if L["L-09.terco"] == "a" else permanentes) + abono_na_base
            direito = ferias.get("dias_de_direito", 30)
            periodo = ferias.get("dias_do_periodo")
            leit = self.lt("L-09.terco", "L-09.abono_bases")
            if periodo:
                divisor = 30 if L["L-07"] == "a" else monthrange(ano, mes)[1]
                terco_x = base_t / 3 * D(periodo) / divisor
                leit += self.lt("L-07")
            else:
                terco_x = base_t / 3 * D(direito) / 30
            terco = arred2(terco_x)
            creditos.append(Item("Terço de férias", terco, "R-28", exato=terco_x, leituras=leit, tipo="terco"))
            bases["terço"] = base_t
            # INSS: Lei 8.212, art. 28, §9º, "d", só exclui o terço de férias indenizadas
            if L["L-09.terco_prev"] == "b" or s["vinculo"] == "somente comissão":
                total, total_x, _, _, _ = self.previdencia(base_prev + terco)
                prev_terco = total - prev

        # licença-prêmio e férias em dinheiro (R-29)
        em_dinheiro = ZERO
        for chave, nome in (("licenca_premio_em_dinheiro", "Licença-prêmio em dinheiro"),
                            ("ferias_em_dinheiro", "Férias indeferidas em dinheiro")):
            ev = eventos.get(chave)
            if not ev:
                continue
            limite = {"licenca_premio_em_dinheiro": (5, 6), "ferias_em_dinheiro": (4, 5)}[chave][mes >= 9]
            assert ev["dias"] <= limite, f"{nome}: {ev['dias']} dias acima do mensal ({limite})"
            base_d = (remuneracao if L["L-09.dinheiro"] == "a" else permanentes) + abono_na_base
            divisor = 30 if L["L-07"] == "a" else monthrange(ano, mes)[1]
            x = D(ev["dias"]) * base_d / divisor
            creditos.append(Item(f"{nome} ({ev['dias']} dias)", arred2(x), "R-29", exato=x,
                                 leituras=self.lt("L-07", "L-09.dinheiro", "L-09.abono_bases"), tipo="dinheiro"))
            em_dinheiro += arred2(x)
            bases[nome] = base_d

        # SP-PREVCOM (R-21)
        prevcom, prevcom_x = ZERO, ZERO
        pc = s.get("sp_prevcom")
        if pc:
            base_pc = remuneracao if L["L-10.base"] == "a" else permanentes
            prevcom_x = pct(pc["percentual"]) * max(ZERO, base_pc - TETO_RGPS)
            prevcom = arred2(prevcom_x)
            bases["SP-PREVCOM"] = base_pc

        # IAMSPE (R-22): o 13º vai em conta própria
        iamspe, iamspe_x, taxa = ZERO, ZERO, ZERO
        if c.get("iamspe"):
            taxa = aliquota_iamspe(c["iamspe"])
            base_iamspe = remuneracao + terco
            if L["L-11"] == "a":
                base_iamspe += abono + em_dinheiro + sum(
                    (i.valor for i in aux if i.nome.startswith(("Auxílio-saúde", "Auxílio-creche", "Auxílio a filho"))), ZERO)
            iamspe_x = base_iamspe * taxa
            iamspe = arred2(iamspe_x)
            bases["IAMSPE"] = base_iamspe

        # IRRF do mês e do terço
        aux_total = sum((i.valor for i in aux), ZERO)
        tributavel = remuneracao + abono
        if L["L-12.auxilios"] == "b":
            tributavel += aux_total
        if L["L-12.dinheiro"] == "b":
            tributavel += em_dinheiro
        terco_junto = L["L-12.terco"] == "b"
        if terco_junto:
            tributavel += terco
        deducoes = prev + prevcom + IRRF_DEPENDENTE * c.get("dependentes_irrf", 0)
        if terco_junto:
            deducoes += prev_terco

        # pensão (R-30)
        pensao = c.get("pensao")
        p_mes, p_terco = ZERO, ZERO
        judicial = bool(pensao) and pensao.get("decisao_judicial", False)
        simples_sep = L["D-01"] == "a"
        dep = IRRF_DEPENDENTE * c.get("dependentes_irrf", 0)

        def ir_mes(p):
            return irrf(tributavel, deducoes + (p if judicial else ZERO))

        def ir_terco(p):
            return irrf(terco, prev_terco + dep + (p if judicial else ZERO), simples_sep)

        if pensao:
            sobre_terco = bool(terco) and pensao.get("sobre_terco", False)
            if "valor_fixo" in pensao:
                p_mes = D(pensao["valor_fixo"])
            else:
                iam_mes = arred2(iamspe_x - terco * taxa)

                def liq_mes(p):
                    return remuneracao + abono - prev - prevcom - iam_mes - ir_mes(p)[0]

                p_mes = self.pensao_de(remuneracao, liq_mes)
                if sobre_terco:
                    def liq_terco(p):
                        return terco - prev_terco - arred2(terco * taxa) - ir_terco(p)[0]

                    p_terco = self.pensao_de(terco, liq_terco)

        if terco_junto:
            ir, ir_x, det = ir_mes(p_mes + p_terco)
            ir_t, ir_t_x, det_t = ZERO, ZERO, None
        else:
            ir, ir_x, det = ir_mes(p_mes)
            ir_t, ir_t_x, det_t = ir_terco(p_terco) if terco else (ZERO, ZERO, None)
        bases["IRRF"] = det
        if det_t:
            bases["IRRF do terço"] = det_t

        def desc(nome, valor, exato, regra, leit=()):
            if valor:
                descontos.append(Item(nome, valor, regra, exato=exato, leituras=leit))

        desc(nome_prev, prev, prev_x, regra_prev, self.lt("L-16.faixa"))
        desc(f"{nome_prev} sobre o terço", prev_terco, prev_terco, regra_prev,
             () if s["vinculo"] == "somente comissão" else self.lt("L-09.terco_prev"))
        desc("SP-PREVCOM", prevcom, prevcom_x, "R-21", self.lt("L-10.base"))
        desc("IAMSPE", iamspe, iamspe_x, "R-22", self.lt("L-11"))
        desc("IRRF", ir, ir_x, "R-23", self.lt("L-12.auxilios", "L-12.dinheiro", "L-12.terco"))
        desc("IRRF do terço (em separado)", ir_t, ir_t_x, "R-25", self.lt("L-12.terco", "D-01"))
        desc("Pensão alimentícia", p_mes, p_mes, "R-30")
        desc("Pensão alimentícia sobre o terço", p_terco, p_terco, "R-30")
        bases[nome_prev] = base_usada

        if abono:
            creditos.insert(0, Item("Abono de permanência", abono, "R-26", leituras=self.lt("L-13")
                                    if s.get("cargo") in ABONO_DUVIDOSO else []))

        total_desc = sum((i.valor for i in descontos), ZERO)
        total_creditos = sum((i.valor for i in creditos), ZERO)
        liquido = remuneracao + total_creditos + aux_total - total_desc
        resultado = dict(
            rubricas=itens, creditos=creditos, auxilios=aux, descontos=descontos, bases=bases,
            totais={"remuneracao": remuneracao, "creditos": total_creditos, "auxilios": aux_total,
                    "descontos": total_desc, "liquido": liquido},
            teto=self.teto(remuneracao, dil),
        )
        if base_aq and any(base_aq.values()):
            resultado["bases"]["AQ sobre permanentes"] = base_aq["permanente"]
            resultado["bases"]["AQ sobre não incorporadas"] = base_aq["não incorporada"]
        if terco:
            limite = resultado["teto"]["limite"]
            resultado["teto"]["excesso_do_terco"] = max(ZERO, terco - limite)

        if "decimo_terceiro" in eventos:
            resultado["decimo_terceiro"] = self.decimo_terceiro(itens)
            resultado["totais"]["liquido_13"] = resultado["decimo_terceiro"]["liquido"]
            resultado["totais"]["liquido_com_13"] = liquido + resultado["decimo_terceiro"]["liquido"]
        if dil:
            total_dil = sum((i.valor for i in dil), ZERO)
            resultado["diligencias"] = dil
            resultado["totais"]["diligencias"] = total_dil
        return resultado

    # ---- 13º ---------------------------------------------------------------

    def decimo_terceiro(self, itens_dezembro):
        """R-24 e R-27. `itens_dezembro` é a folha do mês do pagamento."""
        c, L = self.c, self.L
        s = c["servidor"]
        d13 = c["eventos"]["decimo_terceiro"]
        ano = int(c["competencia"][:4])
        admissao = date.fromisoformat(s.get("ingresso", "2005-01-01"))
        avos = avos_do_ano(admissao, ano)

        if d13["parcela"] == "antecipação":
            anterior = [i for i in itens_dezembro
                        if i.natureza == "permanente" or L["L-14.antecipacao_base"] == "b"]
            if L["L-09.aq13"] == "b":
                anterior = [i for i in anterior if i.tipo != "aq"]
            base = sum((i.valor for i in anterior), ZERO)
            if L["L-09.abono_bases"] == "b" and self.tem_abono():
                base += self.previdencia(self.base_prev_do_mes(itens_dezembro))[0]
            fator = D(avos) / 12 if L["L-14.antecipacao_avos"] == "a" else D(1)
            x = base * fator / 2
            valor = arred2(x)
            item = Item("Antecipação do 13º (50%)", valor, "R-27", exato=x, leituras=self.lt(
                "L-09.aq13", "L-09.abono_bases", "L-14.antecipacao_base", "L-14.antecipacao_avos"))
            return dict(rubricas=[item], descontos=[], bases={"antecipação": base}, avos=avos,
                        liquido=valor, excesso_teto=max(ZERO, valor - self.teto(ZERO, [])["limite"]))

        assert c["competencia"].endswith("-12"), "a quitação do 13º é em dezembro"
        variaveis_tipos = ("gdac", "pesquisador", "estenotipista")
        rubricas = []
        perm = ZERO
        nao_inc = ZERO
        aq13_perm, aq13_total = ZERO, ZERO
        for i in itens_dezembro:
            if i.tipo == "aq" and L["L-09.aq13"] == "b":
                continue
            if i.tipo in variaveis_tipos and L["D-07"] == "b":
                continue
            if i.tipo == "adicional" and not i.reflete:
                continue  # L-02(b): sem reflexos
            # R-27: §3º, a variável recebida em dezembro entra pelo maior valor; art. 2º, avos sobre tudo
            x = i.valor * avos / 12
            v = arred2(x)
            rubricas.append(Item(f"13º: {i.nome}", v, "R-27", exato=x, natureza=i.natureza,
                                 leituras=i.leituras, tipo=i.tipo))
            if i.natureza == "permanente":
                perm += v
            else:
                nao_inc += v
            if i.tipo == "aq":
                aq13_total += v
                aq13_perm += v if i.natureza == "permanente" else ZERO

        # variáveis recebidas no ano e não pagas em dezembro
        for var in d13.get("variaveis_no_ano", []):
            if var["verba"] == "substituição":
                com = dict(cargo=var["cargo"], lotacao=var.get("lotacao", "geral"), nivel=var["nivel"],
                           forma="substituição")
                base_c = {k: v for k, v in c.items() if k != "comissao"}
                sem = sum((i.valor for i in Calculo(self.t, base_c, L).parcelas()), ZERO)
                com_ = sum((i.valor for i in Calculo(self.t, dict(base_c, comissao=com), L).parcelas()), ZERO)
                divisor = 30 if L["L-07"] == "a" else 31
                mensal = com_ - sem
                quantidade = D(var["dias"]) / divisor
                leit = self.lt("L-07", "L-14", "L-08.nivel")
                nome = f"13º: média de substituição ({var['dias']} dias)"
            else:
                assert var["verba"] == "insalubridade"
                mensal = INSALUBRIDADE[L["L-06"]][var["grau"]]
                quantidade = D(var["meses"])
                leit = self.lt("L-06", "L-14")
                nome = f"13º: média de insalubridade ({var['meses']} meses)"
            x = mensal * quantidade / 12
            if L["L-14"] == "b":
                x = x / 12
            rubricas.append(Item(nome, arred2(x), "R-27", exato=x, natureza="não incorporada", leituras=leit))
            nao_inc += arred2(x)

        # previdência do 13º, em separado
        total = perm + nao_inc
        if L["L-09.abono_bases"] == "b" and self.tem_abono():
            prev_mes = self.previdencia(self.base_prev_do_mes(itens_dezembro))[0]
            x = prev_mes * avos / 12
            rubricas.append(Item("13º: parcela do abono", arred2(x), "R-27", exato=x,
                                 leituras=self.lt("L-09.abono_bases")))
            total += arred2(x)
        if s["vinculo"] == "somente comissão":
            base_prev = total
        else:
            base_prev = total if s.get("base_ampliada") else perm
            if L["L-03"] == "b":
                base_prev -= aq13_total if s.get("base_ampliada") else aq13_perm
        prev, prev_x, base_usada, nome_prev, regra_prev = self.previdencia(base_prev)
        abono = prev if (self.tem_abono() and L["L-09.abono13"] == "a") else ZERO

        prevcom = ZERO
        pc = s.get("sp_prevcom")
        if pc and L["L-10.decimo"] == "a":
            base_pc = total if L["L-10.base"] == "a" else perm
            prevcom = arred2(pct(pc["percentual"]) * max(ZERO, base_pc - TETO_RGPS))

        taxa = aliquota_iamspe(c["iamspe"]) if c.get("iamspe") else ZERO
        base_iamspe = total + (abono if L["L-11"] == "a" else ZERO)
        iamspe = arred2(base_iamspe * taxa)

        tributavel = total + abono
        dep = IRRF_DEPENDENTE * c.get("dependentes_irrf", 0)
        pensao = c.get("pensao")
        judicial = bool(pensao) and pensao.get("decisao_judicial", False)

        def ir13(p):
            return irrf(tributavel, prev + prevcom + dep + (p if judicial else ZERO), L["D-01"] == "a")

        p13 = ZERO
        if pensao and pensao.get("sobre_13") and "percentual" in pensao:
            p13 = self.pensao_de(total, lambda p: total + abono - prev - prevcom - iamspe - ir13(p)[0])
        ir, ir_x, det = ir13(p13)

        antecipado = D(d13.get("antecipacao_paga", "0"))
        if abono:
            rubricas.append(Item("Abono de permanência sobre o 13º", abono, "R-26", leituras=self.lt("L-09.abono13")))
        descontos = []
        for nome, valor, exato, regra in (
            ("Antecipação já paga", antecipado, antecipado, "R-27"),
            (f"{nome_prev} sobre o 13º", prev, prev_x, regra_prev),
            ("SP-PREVCOM sobre o 13º", prevcom, prevcom, "R-21"),
            ("IAMSPE sobre o 13º", iamspe, base_iamspe * taxa, "R-22"),
            ("IRRF sobre o 13º", ir, ir_x, "R-24"),
            ("Pensão alimentícia sobre o 13º", p13, p13, "R-30"),
        ):
            if valor:
                descontos.append(Item(nome, valor, regra, exato=exato,
                                      leituras=self.lt("D-01") if nome.startswith("IRRF") else []))
        creditos = total + abono
        liquido = creditos - sum((i.valor for i in descontos), ZERO)
        return dict(rubricas=rubricas, descontos=descontos, avos=avos, liquido=liquido,
                    bases={"13º devido": total, nome_prev: base_usada, "IAMSPE": base_iamspe, "IRRF": det},
                    excesso_teto=max(ZERO, total - self.teto(ZERO, [])["limite"]))


# ---------------------------------------------------------------------------
# Conferências obrigatórias
# ---------------------------------------------------------------------------


def conferir(t, oficiais):
    """Totais oficiais de todos os cargos e exemplos que estão em REGRAS.md."""
    feitas, falhas = [], []

    def ok(nome, obtido, esperado):
        if obtido != esperado:
            falhas.append(f"{nome}: obtido {obtido}, esperado {esperado}")

    def fim(nome, n):
        feitas.append({"conferencia": nome, "itens": n})

    n = 0
    for escala_json, escala_md in (("efetivos_40h", "40h"), ("efetivos_30h", "30h"), ("area_saude", "Saúde")):
        for ref, graus in oficiais["escalas"][escala_json].items():
            for g, v in graus.items():
                ok(f"escala {escala_md} ref {ref} grau {g}", t.escalas[(escala_md, ref)][g], arred2(D(v)))
                n += 1
    fim("Escalas transcritas em REGRAS.md iguais às de TABELAS_OFICIAIS.json", n)

    n = 0
    vistos = set()
    for linha in oficiais["cargos_efetivos"]:
        chave = (linha["cargo"], linha["lotacao"])
        vistos.add(chave)
        e, escala = t.efetivos[chave], t.escala_de(*chave)
        adic = adicional_tabela(e) if (e["adic_pct"] is None or e["adic_pct"]) else ZERO
        ok(f"{chave} GJ", gj(e["gj_pct"]), e["gj_rs"])
        ok(f"{chave} adicional", adic, e["adic_rs"])
        for g in GRAUS:
            total = escala[g] + gj(e["gj_pct"]) + adic
            if chave[0] == "Oficial de Justiça":
                total += retej(escala[g])
            ok(f"{chave} grau {g}", total, arred2(D(linha["graus"][g]["total_oficial"])))
            if g in "AR":
                ok(f"{chave} total {g} do REGRAS.md", total, e["total_" + g.lower()])
            n += 1
    ok("cargos efetivos presentes", vistos, set(t.efetivos))
    fim("Totais oficiais dos cargos efetivos recompostos (39 tabelas x 18 graus)", n)

    n = 0
    vistos = set()
    for linha in oficiais["cargos_comissao"]:
        chave = (linha["cargo"], linha["lotacao"])
        vistos.add(chave)
        e = t.comissao[chave]
        ok(f"{chave} GJ", gj(e["gj_pct"]), e["gj_rs"])
        ok(f"{chave} adicional", adicional_tabela(e), e["adic_rs"])
        for nivel in (1, 2):
            total = t.referencias[e["ref"]][nivel] + gj(e["gj_pct"]) + adicional_tabela(e)
            ok(f"{chave} N{nivel}", total, arred2(D(linha["niveis"][str(nivel)]["total_oficial"])))
            ok(f"{chave} N{nivel} do REGRAS.md", total, e[f"total_n{nivel}"])
            n += 1
    ok("cargos em comissão presentes", vistos, set(t.comissao))
    fim("Totais oficiais dos cargos em comissão recompostos (25 classes x 2 níveis)", n)

    oj = t.escala_de("Oficial de Justiça", "geral")
    ok("RETEJ grau A", retej(oj["A"]), D("831.21"))
    ok("RETEJ grau R", retej(oj["R"]), D("1102.49"))
    fim("RETEJ dos graus A e R (R-07)", 2)

    ok("efetivos com adicional",
       sum(1 for e in t.efetivos.values() if e["adic_pct"] is None or e["adic_pct"]), 24)
    ok("comissões com adicional", sum(1 for e in t.comissao.values() if e["adic_pct"]), 22)
    fim("Contagem de tabelas com adicional (L-02)", 2)

    # TUT, AQ com 5%
    ok("TUT AQ permanente", arred2(D("0.05") * (D(2000) + D(4000))), D("300.00"))
    ok("TUT AQ não incorporada", arred2(D("0.05") * D(1500)), D("75.00"))
    fim("Exemplo do TUT: AQ de 300,00 e 75,00 (R-08)", 2)

    # TUT completo, pela mesma função de reflexos dos cenários
    cen = {"servidor": {"vinculo": "efetivo", "cargo": "Escrevente Técnico Judiciário", "quinquenios": 4,
                        "sexta_parte": True, "titulo": "exemplo"}}
    AQ_PCT["exemplo"] = D("0.05")
    calc = Calculo(t, cen, PARTIDA)
    calc.padrao_base = calc.padrao_inicial = D(2000)
    itens = calc.reflexos([
        Item("Salário base", D(2000), "R-01", natureza="permanente", tipo="padrao"),
        Item("GJ", D(4000), "R-04", natureza="permanente", tipo="gj"),
        Item("GJ não incorporada", D(1500), "R-04", natureza="não incorporada", tipo="gj_comissao"),
    ])
    del AQ_PCT["exemplo"]
    obtido = {i.codigo: i.valor for i in itens if i.codigo}
    for cod, v in (("009.825", 300), ("009.826", 75), ("009.823", 1260), ("009.824", 315),
                   ("010.812", 1260), ("010.813", 315)):
        ok(f"TUT {cod}", obtido[cod], D(v))
    ok("TUT total", sum(i.valor for i in itens), D(11025))
    ok("TUT permanentes", sum(i.valor for i in itens if i.natureza == "permanente"), D(8820))
    fim("Exemplo completo do TUT: 8.820,00 + 2.205,00 = 11.025,00 (R-10)", 9)

    # TUT, Escrevente em Chefe de Seção N1
    ref = t.referencias["VI"][1]
    esc = t.escala_de("Escrevente Técnico Judiciário", "geral")
    for grau, k, dec, dif in (("G", 0, "0", "503.07"), ("G", 6, "301.84", "201.23"), ("H", 6, "282.19", "188.12")):
        d = parcela_decimos(k, esc[grau], ref)
        ok(f"TUT décimos {grau} {k}/10", d, D(dec))
        ok(f"TUT diferença {grau} {k}/10", diferenca_comissao(esc[grau], ref, d), D(dif))
        ok(f"TUT total {grau} {k}/10", esc[grau] + d + diferenca_comissao(esc[grau], ref, d), ref)
    ok("TUT sem diferença", diferenca_comissao(esc["A"], t.referencias["IV"][1]), ZERO)
    fim("Exemplos do TUT de comissão, com e sem décimos e sem diferença (R-17A)", 10)

    ok("SPPREV faixa 1", por_faixas(D("1621.00"), SPPREV_FAIXAS)[1], D("178.31"))
    ok("SPPREV faixa 2", por_faixas(D("4174.58"), SPPREV_FAIXAS)[1], D("484.7396"))
    ok("SPPREV faixa 3", por_faixas(TETO_RGPS, SPPREV_FAIXAS)[1], D("1086.8754"))
    ok("SPPREV UFESP", arred2(D("108.6563") * UFESP), D("4174.58"))
    for base, v in (("1621.00", "121.575"), ("2902.84", "236.9406"), ("4354.27", "411.1122"), ("8475.55", "988.0914")):
        ok(f"INSS {base}", por_faixas(D(base), INSS_FAIXAS)[1], D(v))
    fim("Contribuições acumuladas por faixa (R-18, R-20)", 8)

    ok("redução em 5.000,01", arred2(D("978.62") - D("0.133145") * D("5000.01")), D("312.89"))
    ok("redução em 7.350", arred2(D("978.62") - D("0.133145") * D("7350.00")), D("0.00"))
    fim("Redução do IRRF contínua nas bordas de 5.000,01 e 7.350,00 (R-23)", 2)

    ok("antecipação", trunc2(D("43982338.11") * D("0.2") / 3377), ANTECIPACAO_OUT)
    ok("cota", trunc2(D("43982338.11") * D("0.8") / 359654), COTA_GRATUITA_OUT)
    ok("teto", TETO_EXATO, D("41845.486475"))
    ok("GDAC", (arred2(P * D("1.21")), trunc2(P * D("1.21"))), (D("1176.57"), D("1176.56")))
    ok("Pesquisador", trunc2(P * D("1.234")), D("1199.90"))
    ok("Estenotipista", trunc2(P * D("2.591")), D("2519.41"))
    ok("Representação", trunc2(P * D("0.70")), D("680.65"))
    fim("Diligências de outubro, teto, GDAC e gratificações (R-11 a R-13, R-35, R-36)", 7)
    return feitas, falhas


def conferir_cenarios(t, oficiais, cenarios):
    """Cruza cada cenário com o total oficial e fecha o líquido, na combinação de partida."""
    falhas, tabela, liquidos = [], 0, 0
    totais = {(x["cargo"], x["lotacao"]): x for x in oficiais["cargos_efetivos"]}
    totais_c = {(x["cargo"], x["lotacao"]): x for x in oficiais["cargos_comissao"]}
    for cen in cenarios:
        r = Calculo(t, cen, PARTIDA).calcular()
        s, com = cen["servidor"], cen.get("comissao")
        if s["vinculo"] == "aposentado":
            continue
        soma_desc = sum((i.valor for i in r["descontos"]), ZERO)
        soma = sum((i.valor for b in ("rubricas", "creditos", "auxilios") for i in r[b]), ZERO)
        if soma - soma_desc != r["totais"]["liquido"]:
            falhas.append(f"{cen['id']}: líquido não fecha")
        liquidos += 1

        parcelas = sum((i.valor for i in r["rubricas"]
                        if i.tipo in ("padrao", "decimos", "diferenca", "gj", "gj_comissao", "adicional", "retej")), ZERO)
        if s["vinculo"] == "somente comissão":
            linha = totais_c[(com["cargo"], com["lotacao"])]
            esperado = D(linha["niveis"][str(com["nivel"])]["total_oficial"])
        elif not com and not s.get("decimos"):
            esperado = D(totais[(s["cargo"], s["lotacao"])]["graus"][s["grau"]]["total_oficial"])
        elif com and not com.get("dias"):
            ef = totais[(s["cargo"], s["lotacao"])]["graus"][s["grau"]]
            cm = totais_c[(com["cargo"], com["lotacao"])]["niveis"][str(com["nivel"])]
            esperado = (max(D(ef["padrao"]), D(cm["padrao"])) + max(D(ef["gj"]), D(cm["gj"]))
                        + max(D(ef["parcela_fixa"]), D(cm["parcela_fixa"])) + D(ef["retej"]))
        else:
            continue
        if parcelas != arred2(esperado):
            falhas.append(f"{cen['id']}: parcelas de tabela {parcelas}, oficial {esperado}")
        tabela += 1
    feitas = [
        {"conferencia": "Parcelas de tabela de cada cenário somam o total oficial (mês inteiro)", "itens": tabela},
        {"conferencia": "Líquido de cada cenário fecha com créditos e descontos", "itens": liquidos},
    ]
    return feitas, falhas


# ---------------------------------------------------------------------------
# Saída
# ---------------------------------------------------------------------------


def texto(x):
    return format(arred2(x), "f")


def exato_texto(x):
    s = format(x.quantize(Decimal("0.00000001"), rounding=ROUND_HALF_UP), "f").rstrip("0")
    inteiro, _, frac = s.partition(".")
    return f"{inteiro}.{frac.ljust(2, '0')}"


def serial_item(i):
    d = {"rubrica": i.nome, "valor": texto(i.valor), "regra": i.regra}
    if i.codigo:
        d["codigo"] = i.codigo
    if i.natureza:
        d["natureza"] = i.natureza
    if i.exato != i.valor:
        d["sem_arredondar"] = exato_texto(i.exato)
    if i.leituras:
        d["leituras"] = list(dict.fromkeys(i.leituras))
    return d


def serial(x):
    if isinstance(x, Item):
        return serial_item(x)
    if isinstance(x, Decimal):
        return exato_texto(x)
    if isinstance(x, dict):
        return {k: serial(v) for k, v in x.items()}
    if isinstance(x, list):
        return [serial(v) for v in x]
    return x


def achatar(r):
    """Resultado em pares chave -> valor, para comparar leituras."""
    saida = {}

    def junta(prefixo, itens):
        for i in itens:
            chave = prefixo + i.nome
            saida[chave] = saida.get(chave, ZERO) + i.valor

    for bloco in ("rubricas", "creditos", "auxilios", "descontos", "diligencias"):
        junta("" if bloco != "descontos" else "desconto: ", r.get(bloco, []))
    d13 = r.get("decimo_terceiro")
    if d13:
        junta("", d13["rubricas"])
        junta("desconto: ", d13["descontos"])
    for k, v in r["totais"].items():
        saida["total: " + k] = v
    saida["teto: excesso"] = r["teto"]["excesso"]
    return saida


def diferencas(partida, outra):
    a, b = achatar(partida), achatar(outra)
    mudou = {}
    for k in list(a) + [k for k in b if k not in a]:
        va, vb = a.get(k, ZERO), b.get(k, ZERO)
        if va != vb:
            mudou[k] = texto(vb)
    return mudou


def calcular_cenario(t, cen):
    partida = Calculo(t, cen, PARTIDA).calcular()
    variantes = []
    for chave, opcoes in LEITURAS.items():
        for opcao, descricao in list(opcoes.items())[1:]:
            outra = Calculo(t, cen, dict(PARTIDA, **{chave: opcao})).calcular()
            mudou = diferencas(partida, outra)
            # L-02(c) só se separa da (b) na área da saúde e no 13º
            if (chave, opcao) == ("L-02", "c") and any(
                    v["lacuna"] == "L-02" and v["muda"] == mudou for v in variantes):
                continue
            if mudou:
                variantes.append({"lacuna": chave, "leitura": opcao, "descricao": descricao, "muda": mudou})
    lacunas = sorted({v["lacuna"] for v in variantes})
    return {
        "id": cen["id"],
        "titulo": cen["titulo"],
        "competencia": cen["competencia"],
        "lacunas_que_afetam": lacunas,
        "sem_lacuna_de_base": all(x.startswith("L-16") for x in lacunas),
        "partida": serial(partida),
        "outras_leituras": variantes,
    }


REGRAS_DAS_BASES = {
    "SPPREV": "R-18, L-03 (restrita; ampliada se o cenário tiver a opção; teto do RGPS por data de ingresso)",
    "INSS": "R-20 (total bruto até o teto)",
    "IAMSPE": "R-22, L-11",
    "IRRF": "R-23, L-12",
    "IRRF do terço": "R-25, L-12, D-01",
    "AQ sobre permanentes": "R-08, L-01, L-01.grau",
    "AQ sobre não incorporadas": "R-08, L-01",
    "terço": "R-28, L-09",
    "SP-PREVCOM": "R-21, L-10",
    "Licença-prêmio em dinheiro": "R-29, L-09",
    "Férias indeferidas em dinheiro": "R-29, L-09",
    "antecipação": "R-27, L-14",
    "13º devido": "R-27, L-09, L-14",
}


def main():
    md = (AQUI / "REGRAS.md").read_text(encoding="utf-8")
    oficiais = json.loads((AQUI.parent / "TABELAS_OFICIAIS.json").read_text(encoding="utf-8"))
    t = Tabelas(md)
    feitas, falhas = conferir(t, oficiais)
    for f in feitas:
        print(f"conferido ({f['itens']}): {f['conferencia']}")
    if falhas:
        print(f"\n{len(falhas)} conferência(s) não fecharam:", *falhas[:40], sep="\n  ")
        return 1
    if "--conferir" in sys.argv:
        return 0

    cenarios = json.loads((AQUI / "cenarios.json").read_text(encoding="utf-8"))["cenarios"]
    ids = [c["id"] for c in cenarios]
    assert len(ids) == len(set(ids)), "id de cenário repetido"
    feitas_c, falhas = conferir_cenarios(t, oficiais, cenarios)
    for f in feitas_c:
        print(f"conferido ({f['itens']}): {f['conferencia']}")
    if falhas:
        print(f"\n{len(falhas)} conferência(s) não fecharam:", *falhas[:40], sep="\n  ")
        return 1
    feitas += feitas_c
    resultados = [calcular_cenario(t, c) for c in cenarios]
    saida = {
        "gerado_por": "recalculo.py, a partir de REGRAS.md e cenarios.json",
        "aviso": "A combinação de partida serve só de referência; não é a resposta certa.",
        "combinacao_de_partida": {k: {"leitura": v, "descricao": LEITURAS[k][v]} for k, v in PARTIDA.items()},
        "regras_das_bases": REGRAS_DAS_BASES,
        "conferencias": feitas,
        "cenarios": resultados,
    }
    # um cenário por linha deixa o arquivo pequeno e o diff legível
    cabecalho = {k: v for k, v in saida.items() if k != "cenarios"}
    corpo = json.dumps(cabecalho, ensure_ascii=False, indent=1)[:-2]
    linhas = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in resultados)
    (AQUI / "resultados.json").write_text(f'{corpo},\n "cenarios": [\n{linhas}\n ]\n}}\n', encoding="utf-8")
    print(f"\n{len(resultados)} cenários gravados em resultados.json")
    return 0


if __name__ == "__main__":
    sys.exit(main())
