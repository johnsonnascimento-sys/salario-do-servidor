# Substituição de função

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) para as regras comuns.

Se a alteração afetar a remuneração de horas por função substituída, consulte [Horas extras](HORAS_EXTRAS.md).

### 4.4.1 Substituição de função

1. Cada função de cada card aceita três modos independentes: quantidade, períodos contínuos ou dias avulsos no calendário. Apenas o modo ativo entra no cálculo. Preservar as entradas ao alternar e reabrir a simulação. Registros antigos por data correspondem a um intervalo único. Períodos podem atravessar meses, incluem as duas extremidades e contam cada data uma só vez por função e card.
2. Para datas de exercício em mês anterior ao pagamento, o motor agrupa os dias por mês e vigência da tabela remuneratória do órgão. Usa os dados funcionais do holerite, o divisor configurado e o arredondamento existente, com datas, dias, tabela e subtotal de cada segmento na memória. Datas no mês do pagamento e entradas por quantidade usam a tabela da folha.
3. Seleção inválida, incompleta, invertida, posterior ao mês do pagamento ou sem tabela ou parâmetro necessário impede resultado definitivo quando o bruto depender das datas. O bruto documentado prevalece em qualquer regime de IR, inclusive zero. Usá-lo também se os dados funcionais da época eram diferentes dos informados na folha. Subtotais calculáveis são referência quando houver bruto documentado. Datas não alteram automaticamente IR, RRA ou PSS. Usar cards separados quando os lançamentos tiverem tratamentos tributários distintos.
4. Quando GAE ou GAS estiver marcada na simulação, o card de substituição exibe alerta sobre a vedação legal de acumulação com FC/CJ (Lei nº 11.416/2006, art. 16, § 2º para GAE; art. 17, § 2º com redação da Lei nº 15.285/2025 para GAS) e habilita por padrão a opção por card de descontar proporcionalmente a gratificação na base de abatimento da substituição (`descontarGratEspecifica !== false`). Quando desmarcada (como na exceção legal da GAS em unidades de segurança), o cálculo deixa de abater a gratificação na diferença de substituição.

**Justiça do Trabalho:** a [Resolução CSJT nº 165/2016](https://juslaboris.tst.jus.br/handle/20.500.12178/83793), art. 8º, § 3º, manda dividir pelos dias do mês, de 28 a 31. O motor divide por `month_day_divisor` (30). A diferença aparece só em meses que não têm 30 dias. Pendência em [LEVANTAMENTO.md](../justica-do-trabalho/LEVANTAMENTO.md).

**Justiça Eleitoral:** a Resolução TSE nº 20.703/2000 vale só para o TSE e não diz o divisor. Cada TRE tem regra própria. O motor divide por 30 e o card avisa (`org_capabilities.substitution.notice`).

**TJDFT:** a [Portaria GPR nº 718/2000](https://www.tjdft.jus.br/publicacoes/publicacoes-oficiais/portarias-gpr/2000/00718.html) paga a remuneração mais vantajosa nos primeiros 30 dias e, depois ou na vacância, a da substituição. Não diz o divisor. O motor divide por 30 e o card avisa.

**STJ:** a [Resolução STJ/GP nº 1/2017](https://bdjur.stj.jus.br/handle/2011/107341), art. 10, paga a remuneração mais vantajosa nos primeiros 30 dias e, depois ou na vacância, a da substituição. Não diz o divisor. O motor divide por 30 e o card avisa.

**STF:** o [Regulamento da Secretaria](https://atosnormativos-api.stf.jus.br/api/normativo/apresentacao/consolidado/3319), arts. 83 e 84, tem a mesma regra dos 30 primeiros dias e da vacância. Só recebe quem foi designado adjunto ou substituto. Não diz o divisor: o motor divide por 30 e o card avisa.
