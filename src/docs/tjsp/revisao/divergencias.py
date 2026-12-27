#!/usr/bin/env python3
"""Compara motor.json com o recálculo independente (subfase 11c).

Rode antes comparar.mjs. Este arquivo importa recalculo.py e passa a ele a combinação de leituras do motor; não altera
a PARTIDA nem resultados.json. Tolerância de 1 centavo por rubrica, base e total.

    python3 divergencias.py             resumo: quantos batem, causas e leituras
    python3 divergencias.py --partida   cada diferença contra a partida
    python3 divergencias.py --leituras  cada diferença que sobra com as leituras do motor
    python3 divergencias.py C05 D01     só esses cenários, com as causas de cada um

Cada causa é uma leitura de lacuna, um ajuste no recálculo ou os dois. O ajuste NÃO corrige o script: imita o motor,
para provar que a causa explica a diferença inteira. Se todas as causas juntas reproduzem o motor em todos os
cenários, nada ficou sem explicação.
"""

import copy
import json
import sys
from decimal import Decimal
from pathlib import Path

sys.dont_write_bytecode = True
AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))

import recalculo as R  # noqa: E402

TOL = Decimal("0.01")
ZERO = Decimal(0)
P_NAO_INCORPORADAS = ("gdac", "pesquisador", "estenotipista")
DA_COMISSAO = ("Diferença de cargo em comissão", "Diferença de substituição", "GJ não incorporada",
               "Adicional da tabela (diferença da comissão)")

# ajustes que pedem a diferença da comissão ou da substituição em uma só parcela, como no motor
DIFERENCA_UNICA = {"substituicao", "retej", "gj_menor", "aq_grau", "gabinete", "decimos", "padrao_maior"}

# ---------------------------------------------------------------------------
# Causas: (código, resumo, leituras diferentes da partida, ajustes)
# ---------------------------------------------------------------------------

CAUSAS = [
    ("V-01", "Diferença de substituição fora dos quinquênios e da sexta-parte", {}, {"substituicao"}),
    ("V-02", "Mandados gratuitos remotos, plantão, acumulação e agrupamento", {}, {"diligencias"}),
    ("V-03", "Antecipação do 13º com a diferença de comissão na base", {}, {"antecipacao"}),
    ("V-04", "RETEJ do Oficial em comissão descontada da diferença", {}, {"retej"}),
    ("V-05", "Cargo com GJ de comissão menor: compara o total, não cada parcela", {}, {"gj_menor"}),
    ("V-06", "Oficial de Justiça anterior à exigência de curso superior sem AQ de graduação", {"L-04.oj": "b"}, set()),
    ("V-07", "Graduação recusada em cargo sem linha no Anexo VII", {"L-04.semlinha": "b"}, set()),
    ("V-08", "Representação incorporada sem campo próprio", {}, {"representacao_incorporada"}),
    ("V-09", "Sem abono sobre a contribuição do 13º", {"L-09.abono13": "b"}, set()),
    ("V-10", "AQ pelo grau inicial", {"L-01.grau": "b"}, {"aq_grau"}),
    ("V-11", "RETEJ e adicional da tabela na base do AQ", {"L-01": "a2"}, set()),
    ("V-12", "Excedente de gabinete não incorporado", {"L-08.gabinete": "b"}, {"gabinete"}),
    ("V-13", "Décimos somados à diferença inteira da comissão", {}, {"decimos"}),
    ("V-14", "GDAC, Pesquisador e Estenotipista na base da SPPREV", {}, {"t14"}),
    ("V-15", "Representação em valor fixo do cadastro", {}, {"representacao"}),
    ("V-16", "Padrão do efetivo maior que a referência da comissão", {}, {"padrao_maior"}),
    ("V-17", "Pensão: IAMSPE e SP-PREVCOM não abatem da base líquida", {}, {"pensao"}),
    ("V-18", "Acréscimo de 50% do auxílio-saúde", {"L-18.saude": "b"}, set()),
    ("V-19", "Antecipação do 13º de 50% sem proporção", {"L-14.antecipacao_avos": "b"}, set()),
    ("V-20", "IAMSPE não incide em saúde, creche e verbas em dinheiro", {"L-11": "b"}, {"iamspe_abono"}),
    ("V-21", "Insalubridade fora da base ampliada da SPPREV", {}, {"insalubridade_ampliada"}),
    # só as sondas mostram as duas seguintes
    ("V-22", "Escolaridade errada no cadastro: Auxiliar e Oficial de Gabinete", {}, {"escolaridade"}),
    ("V-23", "INSS sobre o terço de quem só tem comissão", {}, {"inss_terco"}),
]
CODIGOS = [c[0] for c in CAUSAS]


def leituras_de(codigos):
    leituras = dict(R.PARTIDA)
    for codigo, _, troca, _ in CAUSAS:
        if codigo in codigos:
            leituras.update(troca)
    return leituras


def ajustes_de(codigos):
    return frozenset(a for codigo, _, _, ajustes in CAUSAS if codigo in codigos for a in ajustes)


class Imitador(R.Calculo):
    """recalculo.Calculo com os ajustes de H ligados. Sem nenhum, é o próprio recálculo."""

    H = frozenset()

    def __init__(self, tabelas, cenario, leituras):
        cenario = copy.deepcopy(cenario)
        g, d = cenario.get("gratificacoes", {}), cenario.get("diligencias")
        if "representacao" in self.H and "representacao" in g:
            g["representacao"] = str(R.P)
        if "representacao_incorporada" in self.H:
            g.pop("representacao_incorporada", None)
        if "diligencias" in self.H and d:
            for campo in ("gratuitos_remotos", "grupos_mesmo_endereco", "plantoes", "mandados_em_acumulacao"):
                d.pop(campo, None)
        super().__init__(tabelas, cenario, dict(leituras))
        if "inss_terco" in self.H and cenario["servidor"]["vinculo"] == "somente comissão":
            self.L["L-09.terco_prev"] = "b"

    def vencimentos(self):
        itens = super().vencimentos()
        s, com, t = self.c["servidor"], self.c.get("comissao"), self.t
        self.graus = ZERO
        gab = "gabinete" in self.H
        if s["vinculo"] == "somente comissão":
            niveis = t.referencias[t.comissao[(com["cargo"], com["lotacao"])]["ref"]]
            self.graus = niveis[1] - niveis[com["nivel"]]
            geral = t.comissao.get((com["cargo"], "geral"))
            if gab and com["lotacao"] == "gabinete" and geral:
                cheio = sum((i.valor for i in itens if i.tipo in ("gj", "adicional")), ZERO)
                for i in itens:
                    if i.tipo == "gj":
                        i.valor = R.gj(geral["gj_pct"])
                    elif i.tipo == "adicional":
                        i.valor = R.adicional_tabela(geral) if geral["adic_pct"] else ZERO
                resto = cheio - sum((i.valor for i in itens if i.tipo in ("gj", "adicional")), ZERO)
                itens = [i for i in itens if i.valor]
                itens.append(R.Item("GJ de gabinete (local de trabalho)", resto, "R-04", natureza="não incorporada", tipo="gj"))
            return itens

        propria = t.efetivos[(s["cargo"], s["lotacao"])]
        geral = t.efetivos[(s["cargo"], "geral")]
        valores = lambda linha: (R.gj(linha["gj_pct"]), ZERO if linha["adic_pct"] == 0 else R.adicional_tabela(linha))  # noqa: E731
        gj_e, ad_e = valores(propria)
        nomeado = bool(com) and com["forma"] == "nomeação"
        if gab and s["lotacao"] == "gabinete":
            gj_g, ad_g = valores(geral)
            excedente = gj_e + ad_e - gj_g - ad_g
            for i in itens:
                if i.nome == "Adicional da tabela":
                    i.valor = ad_g
            itens = [i for i in itens if i.valor and i.nome != "GJ de gabinete (local de trabalho)"]
            if nomeado:  # o motor põe tudo na diferença da comissão
                gj_e, ad_e = gj_g, ad_g
            else:
                itens.append(R.Item("GJ de gabinete (local de trabalho)", excedente, "R-04", natureza="não incorporada", tipo="gj"))
        if not com or not self.H & DIFERENCA_UNICA:
            return itens

        # diferença da comissão ou da substituição, em uma só parcela
        linha = t.comissao[(com["cargo"], com["lotacao"])]
        L = self.L
        ref = t.referencias[linha["ref"]][1 if not nomeado and L["L-08.nivel"] == "b" else com["nivel"]]
        gj_c, ad_c = valores(linha)
        gj_c, ad_c = gj_c if L["L-08.gj"] == "a" else gj_e, ad_c if L["D-04"] == "a" else ad_e
        padrao = self.padrao_base
        dec = sum((i.valor for i in itens if i.tipo == "decimos"), ZERO)
        ret = sum((i.valor for i in itens if i.tipo == "retej"), ZERO)
        fator = R.D(com["dias"]) / 30 if com.get("dias") else R.D(1)
        dif = ref - padrao - (ZERO if "decimos" in self.H else dec)
        dif = dif if "padrao_maior" in self.H else max(ZERO, dif)
        if "gj_menor" in self.H:
            resto = gj_c - gj_e + ad_c - ad_e
        else:
            resto = max(ZERO, gj_c - gj_e) + max(ZERO, ad_c - ad_e)
        total = dif + resto - (ret if "retej" in self.H else ZERO)
        valor = R.arred2(max(ZERO, total) * fator)
        subst = not nomeado
        itens = [i for i in itens if i.nome not in DA_COMISSAO]
        if valor:
            itens.append(R.Item("Diferença de substituição" if subst else "Diferença de cargo em comissão", valor, "R-17A",
                                natureza="não incorporada", tipo="diferenca", reflete=not (subst and "substituicao" in self.H)))
            if nomeado:  # na substituição, o motor deixa a diferença no grau atual
                self.graus = padrao - self.padrao_inicial + t.referencias[linha["ref"]][1] - ref
        return itens

    def percentual_aq(self):
        com = self.c.get("comissao")
        if ("escolaridade" in self.H and self.c["servidor"].get("titulo") == "graduação" and com
                and com["cargo"] in ("Auxiliar de Gabinete Judiciário", "Oficial de Gabinete Judiciário")):
            return ZERO, []
        return super().percentual_aq()

    def reflexos(self, itens):
        if "aq_grau" not in self.H or self.L["L-01.grau"] != "b":
            return super().reflexos(itens)
        # RETEJ do grau A e comissão no nível 1, com a diferença contada desde o grau A, só na base do AQ
        ret = sum((i.valor for i in itens if i.tipo == "retej"), ZERO)
        marcas = []
        if ret:
            a_menos = R.retej(self.padrao_inicial) - ret
            marcas.append(R.Item("marca", a_menos, "", natureza="permanente", tipo="retej", reflete=False))
        if self.graus:
            natureza = "permanente" if self.c["servidor"]["vinculo"] == "somente comissão" else "não incorporada"
            marcas.append(R.Item("marca", self.graus, "", natureza=natureza, tipo="diferenca", reflete=False))
        itens.extend(marcas)
        return [i for i in super().reflexos(itens) if i.nome != "marca"]

    def bases_previdencia(self, itens):
        restrita, ampliada = super().bases_previdencia(itens)
        if "t14" in self.H:
            restrita += sum((i.valor for i in itens if i.tipo in P_NAO_INCORPORADAS), ZERO)
        if "insalubridade_ampliada" in self.H:
            ampliada -= sum((i.valor for i in itens if i.tipo == "insalubridade"), ZERO)
        return restrita, ampliada

    def pensao_de(self, base_bruta, liquido_sem_pensao):
        if "pensao" not in self.H:
            return super().pensao_de(base_bruta, liquido_sem_pensao)
        assert not self.c["servidor"].get("sp_prevcom")
        iamspe = R.arred2(base_bruta * R.aliquota_iamspe(self.c["iamspe"])) if self.c.get("iamspe") else ZERO
        return super().pensao_de(base_bruta, lambda p: liquido_sem_pensao(p) + iamspe)

    def decimo_terceiro(self, itens):
        itens = [copy.copy(i) for i in itens]
        if self.c["eventos"]["decimo_terceiro"]["parcela"] == "antecipação" and "antecipacao" in self.H:
            itens = [i for i in itens if i.tipo not in ("insalubridade", "representacao")]
            for i in itens:
                i.natureza = "permanente"
        elif "t14" in self.H:
            for i in itens:
                if i.tipo in P_NAO_INCORPORADAS:
                    i.natureza = "permanente"
        return super().decimo_terceiro(itens)

    def calcular(self):
        r = super().calcular()
        if "iamspe_abono" in self.H and self.L["L-11"] == "b" and self.c.get("iamspe"):
            abono = sum((i.valor for i in r.get("creditos", []) if i.nome == "Abono de permanência"), ZERO)
            if abono:  # o IAMSPE não abate do IRRF: basta trocar a linha e os totais
                assert not self.c.get("pensao")
                r["bases"]["IAMSPE"] += abono
                linha = next(i for i in r["descontos"] if i.nome == "IAMSPE")
                novo = R.arred2(r["bases"]["IAMSPE"] * R.aliquota_iamspe(self.c["iamspe"]))
                for total in ("liquido", "liquido_com_13"):
                    if total in r["totais"]:
                        r["totais"][total] -= novo - linha.valor
                linha.valor = novo
        return r


R.Calculo = Imitador  # o 13º do script cria outros Calculo por dentro


# ---------------------------------------------------------------------------
# Nomes comuns
# ---------------------------------------------------------------------------


class Tradutor:
    """Nome de rubrica do script -> nome comum, pela tradução gravada em motor.json."""

    def __init__(self, traducao):
        self.t = traducao

    def nome(self, blocos, nome):
        for bloco in blocos:
            for comum, lados in self.t[bloco].items():
                for alvo in lados["script"]:
                    if nome == alvo or (bloco in ("eventos", "diligencias") and nome.startswith(alvo)):
                        return comum
        raise KeyError(f"rubrica do script sem tradução: {nome}")

    def rubricas(self, r):
        saida = {}

        def soma(chave, valor):
            saida[chave] = saida.get(chave, ZERO) + valor

        d13 = r.get("decimo_terceiro", {"rubricas": [], "descontos": []})
        for i in r["rubricas"] + r.get("creditos", []) + r.get("auxilios", []) + d13["rubricas"]:
            soma(self.nome(("parcelas", "eventos"), i.nome), i.valor)
        for i in r["descontos"] + d13["descontos"]:
            soma("desconto: " + self.nome(("descontos",), i.nome), i.valor)
        for i in r.get("diligencias", []):
            soma(self.nome(("diligencias",), i.nome), i.valor)
        return saida


def bases_do_script(r):
    b, saida = r["bases"], {}
    for de, para in (("SPPREV", "Previdência"), ("INSS", "Previdência"), ("IAMSPE", "IAMSPE"),
                     ("AQ sobre permanentes", "AQ sobre permanentes"), ("AQ sobre não incorporadas", "AQ sobre não incorporadas"),
                     ("terço", "Terço"), ("Licença-prêmio em dinheiro", "Verbas em dinheiro"),
                     ("Férias indeferidas em dinheiro", "Verbas em dinheiro")):
        if b.get(de):
            saida[para] = b[de]
    saida["IRRF: rendimento"], saida["IRRF: base"] = b["IRRF"]["rendimento"], b["IRRF"]["base"]
    if "IRRF do terço" in b:
        saida["IRRF do terço: base"] = b["IRRF do terço"]["base"]
    d13 = r.get("decimo_terceiro")
    if d13:
        b = d13["bases"]
        if "antecipação" in b:
            saida["Antecipação do 13º"] = b["antecipação"]
        else:
            saida["Previdência do 13º"] = b.get("SPPREV", b.get("INSS"))
            saida["IAMSPE do 13º"] = b["IAMSPE"]
            saida["IRRF do 13º: rendimento"], saida["IRRF do 13º: base"] = b["IRRF"]["rendimento"], b["IRRF"]["base"]
    return {k: R.arred2(v) for k, v in saida.items()}


def achatar_script(trad, r):
    saida = {**trad.rubricas(r), **{"base: " + k: v for k, v in bases_do_script(r).items()}}
    t = r["totais"]
    saida["total: líquido"] = t.get("liquido_com_13", t["liquido"])
    if "diligencias" in t:
        saida["total: diligências"] = t["diligencias"]
    saida["teto: soma sujeita"], saida["teto: excesso"] = r["teto"]["soma_sujeita"], r["teto"]["excesso"]
    return saida


def achatar_motor(m):
    d = Decimal
    saida = {k: d(v) for k, v in m["rubricas"].items()}
    saida.update({"base: " + k: d(v) for k, v in m["bases"].items()})
    saida["total: líquido"] = d(m["totais"]["liquido"])
    if "diligencias" in m["totais"]:
        saida["total: diligências"] = d(m["totais"]["diligencias"])
    saida["teto: soma sujeita"], saida["teto: excesso"] = d(m["teto"]["soma_sujeita"]), d(m["teto"]["excesso"])
    return saida


def comparar(motor, script, tol=TOL):
    """{chave: (motor, script)} do que difere mais que a tolerância ou só existe de um lado."""
    chaves = list(motor) + [k for k in script if k not in motor]
    pares = {k: (motor.get(k, ZERO), script.get(k, ZERO)) for k in chaves}
    return {k: par for k, par in pares.items() if abs(par[0] - par[1]) > tol}


# ---------------------------------------------------------------------------


class Comparacao:
    def __init__(self):
        ler = lambda nome: json.loads((AQUI / nome).read_text(encoding="utf-8"))  # noqa: E731
        motor = ler("motor.json")
        self.trad = Tradutor(motor["traducao"])
        self.tabelas = R.Tabelas((AQUI / "REGRAS.md").read_text(encoding="utf-8"))
        self.cenarios = {c["id"]: c for c in ler("cenarios.json")["cenarios"]}
        self.sem_lacuna = {c["id"] for c in ler("resultados.json")["cenarios"] if c["sem_lacuna_de_base"]}
        self.fora = [m["id"] for m in motor["cenarios"] if "rubricas" not in m]
        self.motor = {m["id"]: m for m in motor["cenarios"] if "rubricas" in m}
        self.sondas = {m["id"]: m for m in motor["sondas"]}
        self.cenarios.update({m["id"]: m["cenario"] for m in motor["sondas"]})
        self.plano = {i: achatar_motor(m) for i, m in {**self.motor, **self.sondas}.items()}
        self.memo = {}

    def script(self, id_, codigos=(), leituras=None):
        leituras = leituras or leituras_de(codigos)
        chave = (id_, tuple(leituras.values()), ajustes_de(codigos))
        if chave not in self.memo:
            Imitador.H = ajustes_de(codigos)
            self.memo[chave] = achatar_script(self.trad, Imitador(self.tabelas, self.cenarios[id_], leituras).calcular())
        return self.memo[chave]

    def difere(self, id_, codigos=(), leituras=None):
        return comparar(self.plano[id_], self.script(id_, codigos, leituras))

    def causas_de(self, id_):
        """Causas sem as quais o cenário deixa de ser reproduzido."""
        cheio = self.script(id_, CODIGOS)
        return [c for c in CODIGOS if comparar(cheio, self.script(id_, [x for x in CODIGOS if x != c]))]

    def efeito(self, id_, codigo, chave="total: líquido"):
        """Quanto a causa muda o resultado do motor: com ela menos sem ela, mantidas as outras."""
        sem = self.script(id_, [x for x in CODIGOS if x != codigo])
        return self.script(id_, CODIGOS).get(chave, ZERO) - sem.get(chave, ZERO)


def mostrar(id_, titulo, difs):
    print(f"\n{id_}  {titulo}")
    for k, (x, y) in difs.items():
        print(f"    {k:<46} motor {x:>11}  script {y:>11}  {x - y:>+10}")


def resumo(c):
    ids = list(c.motor)
    batem = [i for i in ids if not c.difere(i)]
    sem = [i for i in ids if i in c.sem_lacuna]
    leituras = {k: v for k, v in leituras_de(CODIGOS).items() if v != R.PARTIDA[k]}
    so_leituras = [i for i in ids if not c.difere(i, leituras=leituras_de(CODIGOS))]
    completos = [i for i in ids if not c.difere(i, CODIGOS)]
    print(f"cenários: {len(ids) + len(c.fora)}; fora do motor: {', '.join(c.fora)}; comparados: {len(ids)}")
    print(f"iguais à partida: {len(batem)}; entre os {len(sem)} sem lacuna de base: {len([i for i in sem if i in batem])}")
    print(f"iguais com as leituras do motor {leituras}: {len(so_leituras)}")
    print(f"iguais com todas as causas: {len(completos)}; sem explicação: {[i for i in ids if i not in completos] or 'nenhum'}")
    print(f"sondas iguais com todas as causas: {sum(not c.difere(i, CODIGOS) for i in c.sondas)} de {len(c.sondas)}")

    print("\nCausas, pelo maior efeito no líquido (motor com a causa menos motor sem ela)")
    de = {i: c.causas_de(i) for i in [*ids, *c.sondas]}
    linhas = []
    for codigo, nome, _, _ in CAUSAS:
        casos = [i for i in de if codigo in de[i]]
        chave = "total: diligências" if codigo == "V-02" else "total: líquido"
        efeitos = {i: c.efeito(i, codigo, chave) for i in casos}
        maior = max(efeitos, key=lambda i: abs(efeitos[i]), default=None)
        linhas.append((abs(efeitos[maior]) if maior else ZERO, codigo, nome, maior, efeitos))
    for _, codigo, nome, maior, efeitos in sorted(linhas, key=lambda x: -x[0]):
        print(f"{codigo} {nome}: {len(efeitos)} casos; maior {maior} {efeitos[maior] if maior else ''}")
        print("      " + ", ".join(f"{i} {v:+}" for i, v in efeitos.items()))

    print("\nLeituras: opções que reproduzem o motor nos cenários em que só a lacuna muda, mantidas as demais causas")
    base = leituras_de(CODIGOS)
    for chave, opcoes in R.LEITURAS.items():
        grupos = {}
        for causas in (CODIGOS, ()):  # se um ajuste apaga a diferença entre as opções, compara só com as leituras
            for i in [*ids, *c.sondas]:
                por_opcao = {o: c.script(i, causas, dict(base, **{chave: o})) for o in opcoes}
                if any(comparar(por_opcao[o], por_opcao[base[chave]]) for o in opcoes):
                    servem = ", ".join(o for o in opcoes if not comparar(c.plano[i], por_opcao[o])) or "nenhuma"
                    grupos.setdefault(servem, []).append(i)
            if grupos:
                break
        nota = "" if causas else " [sem os ajustes]"
        texto = "; ".join(f"({o}) em {len(v)}: {' '.join(v[:6])}{' …' if len(v) > 6 else ''}" for o, v in grupos.items())
        print(f"{chave}: partida ({R.PARTIDA[chave]}), motor ({base[chave]}) | {texto + nota if texto else 'nenhum cenário distingue'}")


def main():
    c = Comparacao()
    pedidos = [a for a in sys.argv[1:] if not a.startswith("--")]
    todos = {**c.motor, **c.sondas}
    if pedidos:
        for i in pedidos:
            mostrar(i, c.cenarios[i]["titulo"] + " (contra a partida)", c.difere(i))
            print("    causas: " + (", ".join(f"{k} ({c.efeito(i, k):+})" for k in c.causas_de(i)) or "nenhuma"))
            sobra = c.difere(i, CODIGOS)
            if sobra:
                mostrar(i, "SEM EXPLICAÇÃO", sobra)
    elif "--partida" in sys.argv or "--leituras" in sys.argv:
        leituras = leituras_de(CODIGOS) if "--leituras" in sys.argv else None
        for i in todos:
            difs = c.difere(i, leituras=leituras)
            if difs:
                mostrar(i, c.cenarios[i]["titulo"], difs)
    else:
        resumo(c)


if __name__ == "__main__":
    main()
