# Plano de correções e melhorias da calculadora da PMESP

**Revisão de 24/12/2026 · Proposta para a ativa · Implementação pendente**

A primeira entrega deve corrigir a folha mensal e tornar auditáveis as bases de cada desconto. A ampliação do catálogo vem depois. **O abate-teto continua desligado até a homologação do recorte coberto.** A aprovação deste plano não habilita regras, não autoriza alterações em produção e não retira o simulador de `beta`.

A revisão usa *Mapa Consolidado das Principais Rubricas Remuneratórias e Indenizatórias da Polícia Militar do Estado de São Paulo*, terceira edição, revisão v3.3, arquivo `Remuneracao_e_Indenizacoes_PMESP_v3.3.docx` (SHA-256 `2AA49FA9F197D20E0C4E59D842EAC1C4AB27B8269959487DFA530610299E29E1`). O arquivo não está versionado no repositório. As referências de seção abaixo correspondem a essa edição. As figuras são ilustrativas. Ler as notas, a matriz do § 7.1, os cenários dos §§ 7.2 e 8, o dicionário do § 8.5 e o anexo de controle em conjunto. A v3.3 é base de trabalho, não catálogo oficial nem sistema homologado.

O [plano inicial](PLANO_PM_SP_2026-12-24.md) registra a implantação. O comportamento atual está em [Remuneração militar](regras/REMUNERACAO_MILITAR.md) e [Teto remuneratório](regras/TETO_REMUNERATORIO.md). Este documento organiza mudanças futuras sob as [regras do projeto](../../PROJECT_RULES.md). Substitui a sequência e as premissas da revisão anterior deste plano. As decisões de produto foram preservadas onde compatíveis com a revisão das fontes.

## Divergências já medidas no motor atual

Dezembro de 2026, sem dependentes, na `main` em `42d9f074`, com a configuração montada a partir das migrações. “Plano” são os cenários do § 5.

| Perfil e anos | Líquido atual | Líquido do plano | Diferença | Causa |
| --- | ---: | ---: | ---: | --- |
| Aluno-Soldado · 0 | 4.605,20 | 4.613,87 | −8,67 | O IRRF não compara o desconto simplificado (IR de 192,00 em vez de 183,33). |
| Soldado · 5 | 4.864,95 | 4.864,95 | 0,00 | Confere. |
| 1º Sargento · 20 | 7.661,33 | 7.578,99 | +82,34 | A sexta-parte inclui a insalubridade (1.533,94 em vez de 1.403,00). |
| Capitão · 15 | 12.846,19 | 12.846,19 | 0,00 | Confere. |
| Coronel · 30 | 20.722,55 | 20.640,20 | +82,35 | Mesma causa da sexta-parte (4.500,97 em vez de 4.370,02). |
| 1º Sargento · 30 | 8.176,01 | 8.093,66 | +82,35 | Mesma causa (1.650,86 em vez de 1.519,91). |

Corrigir a sexta-parte reverte a decisão registrada em [Remuneração militar](regras/REMUNERACAO_MILITAR.md), que segue a prática da folha pública. A redação do art. 3º, III, da LC nº 731/1993, conferida na ALESP nesta revisão, não inclui a insalubridade. Buscar um demonstrativo anonimizado antes de publicar a mudança.

A entrega 4 deve cobrir ainda três limitações do motor atual. Ele supõe um ano completo no 13º, exige escolher entre 13º e férias e não desconta CBPM no 13º nem previdência ou assistência no terço. Confirmar a exigibilidade e a base dessas contribuições antes de alterar os descontos.

## 1. Ordem de execução e critérios de saída

| Entrega | Depende de | Resultado verificável antes de avançar |
| --- | --- | --- |
| 0 · Evidências e regressão | Versão atual | Fontes acessíveis no repositório, dicionário de rubricas versionado, política decimal testada (incluindo `10,075`), pendências identificadas, divergências registradas e amostras anonimizadas para reabertura. |
| 1 · Folha mensal e eventos | 0 para as rubricas do núcleo | IRRF militar isolado de `calculateCareerIncomeTax` (regressão federal com diferença de R$ 0,00), bases independentes, temporais testados nas 4 combinações, eventos simultâneos representáveis, seis cenários do § 5 conciliados e teto apenas em ensaio. |
| 2 · Jornadas e alimentação | 1 e fontes do convênio ou benefício | Reconciliar data do serviço, pagamento, fonte, limites e conflitos por turno; ganho incremental da DEJEM conciliado, aviso de tributação e verificação por turno; preservar o lançamento municipal informado. |
| 3 · Gratificações e créditos | 1 e evidências de cada parcela. Viagens dependem do controle de turnos da entrega 2 | Liberação independente por modalidade (aviação, representação, aulas, bancas, comissões, BR e viagens), sem transferir incidências de aulas para bancas e comissões. Cada parcela deve passar pelos testes de incidência e exclusão antes de aparecer no catálogo. |
| 4 · 13º e férias | Contrato da entrega 1 e fichas das verbas habilitadas em 2 e 3 | Bases e retenções próprias por evento; histórico, avos e adiantamentos reconciliados; simular férias com 13º na mesma folha sem duplicar créditos, deduções de IRRF ou descontos. |
| 5 · Homologação e ativação | 1 a 4 no recorte a publicar | Evidências por competência confrontadas com demonstrativos anonimizados e instruções do pagador; reversão testada e ativação do abate-teto restrita ao recorte homologado. |

As entregas são unidades de revisão e admitem trabalho paralelo em parcelas independentes. Cada uma pode exigir mais de um PR. Testes, documentação, migrações necessárias e evidências acompanham cada mudança. Uma pendência local suspende apenas a automação que depende dela. Se uma verba entrar depois da entrega 4, repetir os testes de reflexos e teto antes de liberá-la. Manter os avisos de limitações enquanto houver resultados estimados; a saída de `beta` permanece decisão posterior à homologação.

#### Controle de liberação por parcela e competência

A tabela abaixo consolida as pendências conhecidas nesta versão do plano. Atualizar fontes e situação antes de iniciar cada implementação.

| Pendência | Trabalho que pode avançar | Evidência necessária para liberar |
| --- | --- | --- |
| Sexta-parte e insalubridade | Demais correções mensais e ensaios das quatro combinações | Demonstrativo anonimizado, fundamento e registro da divergência por competência. |
| Representação no MPSP | Estrutura de dados e registro de valor informado | Anexo oficial e republicação que confirmem funções, coeficientes e período de efeitos. |
| CDA-6 de novembro de 2026 | Competências já confirmadas | Tabela nominal, código e incidências da gratificação municipal. |
| Bancas e comissões | Fichas e lançamentos distintos das aulas | Critérios de agrupamento e incidências comprovados por modalidade. |
| CBPM no 13º | Referência, avos e adiantamento | Base, alíquota, momento da retenção e tratamento do contribuinte sem assistência. |
| Previdência e CBPM no terço | Composição e proporcionalidade das férias | Orientação aplicável ao militar e demonstrativo com as retenções. |
| UFESP de 2027 | Competências cobertas e testes da mudança de ano | Teor oficial do comunicado e vigência confirmados antes de retirar `pending_check`. |
| Teto de 2027 | Cálculos de períodos homologados | Lei publicada e efeitos financeiros conferidos. Não usar o projeto de lei como parâmetro. |
| Abate com incidências diferentes | Composição, teto e excesso conhecidos | Critério documentado do pagador para distribuir a redução e exemplo conciliado. |

**Regra de liberação por PR.** Cada PR de implementação deve identificar expressamente: a rubrica, o período/competência, a evidência normativa ou empírica, o impacto no líquido, o responsável pela conferência e o teste de desbloqueio. Se faltar um dado essencial, preservar a entrada e sinalizar o resultado afetado como pendente. Um crédito informado não resolve automaticamente sua tributação. Manter `abate_teto_activation` desligada até homologar as combinações cobertas.

### Entrega 0 · Como decidir o que pode ser automatizado

Usar a classificação da terceira edição. **[N]** identifica norma consultada, **[J]** delimita o entendimento judicial, **[C]** identifica cálculo reproduzível e **[P]** indica pendência ou condição individual. A classificação do DOCX orienta a pesquisa. Registrar separadamente o que o projeto efetivamente conferiu.

1. Partir da `main` atualizada, registrar o commit usado e reproduzir a referência de `42d9f074` para distinguir mudanças posteriores. Em seguida, comparar as configurações versionadas, as fichas em **Normas e vigências** (`/admin/normas`) e os módulos `militaryPayroll`, `militaryExtraPay`, `militaryExtraDuty` e `militaryCeiling`. Hoje os extras são somados depois dos descontos, a sexta inclui insalubridade, e o núcleo usa uma base comum antes dos créditos manuais. Congelar esses resultados em testes de compatibilidade.
2. Para cada rubrica, registrar órgão, regime, fato gerador, competência de aquisição e pagamento, fonte pagadora, dispositivo, URL oficial, vigência formal, efeitos financeiros, base, limites, arredondamento e incidências. Conferir as fontes primárias antes de alterar regras. Usar **A conferir** para lacunas, **Requer atualização** para divergências confirmadas e **Implementado** somente após teste e vínculo com a versão entregue.
3. Se faltar uma regra obrigatória, identificar a parcela e a competência afetadas. Preservar as entradas e suspender a conclusão definitiva que depender delas. Valor informado documenta o crédito, sem resolver por si só as incidências. Não inferir isenção, coeficiente zero, prorrogação ou exclusão do teto por falta de fonte.
4. Separar evidência normativa, acórdão, demonstrativo anonimizado e exemplo aritmético. Não publicar dados pessoais. Validar códigos de folha com o catálogo do pagador antes de apresentá-los como oficiais. Medianas e percentis do agregador ficam fora do motor e dos testes de aceite.

#### Referências reproduzíveis no repositório (`src/docs/pm-sp/`)

Como `Remuneracao_e_Indenizacoes_PMESP_v3.3.docx` não está versionado no repositório (identificado apenas por SHA-256), versionar na entrega 0 o conteúdo mínimo necessário para que qualquer revisor reproduza os exemplos e rastreie cada regra até a fonte oficial sem depender do DOCX externo:

| Arquivo em `src/docs/pm-sp/` | Conteúdo e finalidade |
| --- | --- |
| `FONTES_NORMATIVAS.md` | Relacionar as referências do DOCX a atos, dispositivos, URLs oficiais, vigências e efeitos financeiros, apontando para os registros em `/admin/normas`. |
| `DICIONARIO_RUBRICAS.json` | Registrar ID, código ou NC, regime, fórmula, condições, dependências, incidências, arredondamento, evidências e testes. |
| `MATRIZ_INCIDENCIAS.md` | Gerar a visualização a partir do dicionário para evitar duas versões manuais da mesma regra. |
| `CENARIOS_REFERENCIA.json` | Guardar entradas, premissas, resultados intermediários e saídas esperadas dos seis cenários mensais e dos seis cenários de DEJEM. |
| `PENDENCIAS_HOMOLOGACAO.md` | Identificar o que está bloqueado, por qual motivo e qual evidência permite a liberação. |

**Governança e aceite.** Esses arquivos atuam como documentação de revisão e fixtures de verificação: reaproveitar registros já existentes sempre que cobrirem a mesma finalidade, **sem substituir** o catálogo oficial `/admin/normas` (`normative_acts`) nem as camadas `*_config` e o `AgencyCalculationEngine` como fonte executável (`PROJECT_RULES.md`, §§ 1 e 6.1), e sem conflitar com `npm run validate:calculator-modules`. Separar norma **[N]**, jurisprudência **[J]**, cálculo derivado **[C]** e pendência **[P]**; `NC` significa não confirmado e não pode virar zero ou isenção.

#### Dicionário obrigatório por rubrica (§ 8.5 do DOCX)

Criar uma ficha por rubrica e versão de vigência, incluindo as existentes, as novas e as que aguardam validação. O dicionário orienta a configuração e os testes. Manter as fórmulas executáveis no motor oficial e os parâmetros nas camadas de configuração do projeto.

| Grupo | Campos obrigatórios |
| --- | --- |
| Identificação | ID estável, código oficial ou NC, descrição, órgão, beneficiário, regime e fonte pagadora. |
| Período | Vigência inicial e final, efeitos financeiros, competência de aquisição, referência e pagamento. |
| Cálculo | Fato gerador, elegibilidade, incompatibilidades, fórmula, base, dependências, unidade, limites e momento de arredondamento. |
| Incidências | Uma decisão para cada uma das bases de RETP, ATS, sexta, 13º, terço de férias, IRRF, SPPREV, CBPM e teto. Registrar incorporação separadamente. |
| Evidência | Ato, dispositivo, URL, classificação N/J/C/P, alcance de decisão judicial, situação no catálogo e teste associado. |

Cada incidência deve ser afirmativa, negativa, condicional ou não confirmada (NC). Para as condicionais, registrar o dado que decide a incidência, o resultado em cada hipótese e o tratamento da ausência do dado. Para NC, registrar a evidência faltante. Impedir que NC vire zero, isenção ou regra ativa. Antes de liberar a rubrica, testar ficha incompleta, vigências sobrepostas, condição sem resposta e cenário válido com memória rastreável.

#### Precisão e arredondamento

Usar aritmética decimal exata ou inteiros com escala suficiente para preservar coeficientes, quantidades e frações até o fechamento de cada rubrica. Aplicar `ROUND_HALF_UP` uma única vez nesse ponto e somar os valores fechados em centavos. Documentar na ficha qualquer exceção comprovada pelo pagador.

A expressão atual em ponto flutuante (`Math.round((valor + Number.EPSILON) * 100) / 100`) falha em casos como `10,075` (retorna `10,07` em vez de `10,08` em IEEE-754, porque `Number.EPSILON` é menor que metade de 1 ULP de `10,075`). Incluir obrigatoriamente na entrega 0 os casos de teste abaixo (e repetir com débito, aplicando o sinal contábil após o arredondamento do valor absoluto):

| Entrada | Resultado atual (`+ Number.EPSILON`) | Esperado (`ROUND_HALF_UP`) |
| ---: | ---: | ---: |
| 1,0049 | 1,00 | 1,00 |
| 1,0050 | 1,01 | 1,01 |
| 1,0051 | 1,01 | 1,01 |
| 10,075 | **10,07** *(falha)* | **10,08** |
| 791,155 | 791,16 | 791,16 |

**Casos de regressão.** Confirmar com demonstrativos se a folha fecha por turno, aula ou total do período na DEJEM, nos honorários e nos adicionais municipais. Pelo critério do § 8.5, dez turnos de oficial passam de R$ 3.688,30 (motor atual, por turno) para R$ 3.688,32, e dez horas-aula de 1% sobre R$ 7.911,55 resultam em R$ 791,16, não R$ 791,20.

## 2. Folha mensal e contrato de cálculo

### Entrega 1 · Enquadramento, vantagens e descontos

**Contrato de eventos antes de ampliar o catálogo.** O tipo `MilitaryPayMode` e a função `calculateMilitaryExtraPay` hoje selecionam um único modo. Modelar no estado, adaptador, motor e memória a folha mensal, o adiantamento ou acerto do 13º e o terço de férias como eventos identificáveis que possam coexistir. Cada evento deve registrar ID, exercício, período de referência, data de pagamento, fonte, parcelas, bases, retenções e vínculos com valores já pagos. Uma referência usada em dois cálculos não gera dois créditos mensais.

Na entrega 1, testar a representação simultânea dos eventos e a leitura de cada modo legado sem alterar o resultado salvo. Na entrega 4, habilitar o cálculo conjunto e a edição independente. Ao converter uma cópia para nova simulação, preservar o evento original uma única vez. Remover ou desfazer um evento deve manter os demais intactos.

- **Postos e cursos (§ 1.1).** Preservar as 19 chaves de `salary_bases` e os rótulos históricos. Resolver os nomes por competência em `career_catalog`, inclusive Aluno-Soldado, Soldado e Cadete do 1º ao 4º CFO. Usar PM 33 para o 1º ano: a Lei nº 18.442/2026 traz PM 33, e o PM 35 do Anexo III da Lei nº 18.441/2026 para o mesmo ano é erro tipográfico, com o mesmo valor de R$ 2.337,49. O Subcomandante (PM 39) não está em `salary_bases`; mantê-lo bloqueado até haver valor oficial, sem presumir o do PM 16 ou do PM 40. No regime novo, o QOS ingressa como **1º Tenente PM, padrão PM 12**. Distinguir editais anteriores, acesso do QOEM e ingresso no oficialato do QOE e QOM. CHOE, CHO-MUS e CFS preservam a remuneração anterior durante o curso. Testar a troca de tabela em 04/2026 separadamente da vigência das denominações. O escalonamento de Soldado para Cabo, de 15/12/2026 a 15/12/2028 (§ 8.4), depende de requisitos e atos: não promover ninguém automaticamente. [Lei nº 18.442/2026, arts. 4º, 8º e 27](https://www.al.sp.gov.br/repositorio/legislacao/lei/2026/lei-18442-02.04.2026.html)
- **RETP e pro labore (§§ 1.2 e 2.1).** Calcular RETP sobre o padrão. Para pro labore, exigir função exercida e designação compatível com a competência. Conferir as faixas de 8,3%, 11,6%, 12,4% e 16,5% sobre o padrão isolado. O posto de oficial por si só não concede a verba. A contribuição previdenciária sobre o pro labore é condicional (regime, opção e incorporabilidade): registrar a premissa. No Coronel do § 5, excluí-lo da base reduz a SPPREV em R$ 123,64, aumenta o IRRF em R$ 34,01 e o líquido em R$ 89,63 (§ 7.2.1). Testar Coronel sem função, função de 12,4% e comando de companhia, pelotão ou grupamento sem previsão no art. 6º. Não tratar proposta legislativa como ampliação vigente. [LC nº 731/1993, arts. 3º e 6º a 8º](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/compilacao-lei.complementar-731-26.10.1993.html)
- **Temporais (§ 1.2).** Calcular 5% por quinquênio completo sobre padrão, RETP e pro labore, sem capitalização. Aos 20 anos, calcular um sexto dessa base acrescida dos quinquênios arredondados. Apurar reflexos de vantagens incorporadas em separado, quando reconhecidos. Testar 3, 4 e mais de 9 quinquênios. Remover o limite de 9, que hoje está na configuração (`max_input_periods`) e faz o motor recusar valores maiores, sem criar teto legal. Usar tempo reconhecido, sem duplicar os 583 dias da pandemia nem gerar atrasados automáticos (referência B). Testar o dia anterior, a data de aquisição e o dia seguinte ao 5º e ao 20º ano de serviço reconhecido. Esperar 0/1/1 e 3/4/4 quinquênios, respectivamente. A sexta só começa na aquisição dos 20 anos. Repetir com interrupção que desloque a data de aquisição.
- **Insalubridade.** Oferecer ausência de concessão e graus mínimo, médio e máximo (R$ 196,38, R$ 392,81 e R$ 785,67 na referência). Exigir confirmação da concessão e conferir o fundamento aplicável ao militar, laudo e afastamentos. Verificar a mudança de 01/11/2021 para licença-prêmio e faltas abonadas. Excluir dos dois temporais por padrão nas novas simulações, mantendo conferência em demonstrativo anonimizado antes da publicação dessa mudança (enquanto estiver em conferência, liberar separadamente as correções independentes e indicar a regra usada em cada resultado). O [Tema 47 do TJSP](https://www.tjsp.jus.br/NugepNac/Irdr/DetalheTema?codigoNoticia=79054&pagina=1) trata **somente do quinquênio**; a sexta-parte segue o art. 3º, III, da LC nº 731/1993. Se a prática confirmada ou um título individual justificar tratamento diferente na sexta-parte, oferecer personalização explícita e independente do controle `militaryServiceOnHazard`, identificando a exceção na memória e nas exportações e preservando o resultado original dos holerites salvos. **Aceite:** testar as **quatro combinações** de inclusão direta da insalubridade no quinquênio e na sexta-parte (distinguindo o reflexo indireto que ocorre quando o quinquênio muda e passa a compor a sexta) e reconciliar no 1º Sargento com 20 anos a sexta atual de R$ 1.533,94 com a proposta de R$ 1.403,00 (diferença de **R$ 82,34** no líquido, já considerados os descontos). [LC nº 432/1985, arts. 3º-A e 4º](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1985/compilacao-lei.complementar-432-18.12.1985.html)
- **SPPREV e CBPM (§ 7.2).** Usar 10,5% para reproduzir os exemplos da ativa. Conferir a regra contributiva aplicável por verba, opção e período, em especial frente à LC nº 1.013/2007 e ao Decreto nº 52.860/2008. Para a assistência, identificar a situação do contribuinte e apurar 2% sobre a retribuição-base própria. Excluir representações de qualquer natureza, diárias, ajuda de custo, transporte, salário-família, auxílio-funeral e equivalentes. Afastamento da cobrança não gera devolução automática. [Lei nº 452/1974, art. 31](https://www.al.sp.gov.br/repositorio/legislacao/lei/1974/compilacao-lei-452-02.10.1974.html)
- **IRRF mensal (proteção do cálculo compartilhado).** A função `calculateCareerIncomeTax` (`src/services/agency/engine/payrollIncomeTax.ts`) é compartilhada com os módulos federais (JMU, CJF, demais órgãos do PJU e MPU) e **não deve ter seu comportamento padrão alterado**. Escolher as deduções **na camada militar** antes de chamar a função compartilhada: comparar o simplificado vigente (da configuração global da competência) com as deduções legais cabíveis de cada apuração (incluindo previdência e dependentes; CBPM não é dedução previdenciária), usar o mais vantajoso uma única vez e registrar os dois valores e a alternativa adotada na memória, junto com base líquida, tabela, redutor (calculado sobre o rendimento tributável antes das deduções) e imposto. **Aceite:** (a) registrar os resultados anteriores à mudança para JMU, CJF, demais órgãos do PJU e MPU e exigir diferença de **R$ 0,00** nas bases, retenções e líquidos dos cenários federais de referência; (b) na folha militar, testar empate entre métodos, ausência de imposto, dependentes e os limites de R$ 5.000,00 e R$ 7.350,00 com variação de um centavo para cada lado. [Receita Federal, tabela de 2026](https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto-de-renda/tabelas/2026)

### Matriz a validar por rubrica

A tabela traduz os §§ 7.1 e 7.2 em casos de teste para a ativa. “Sim” na CBPM pressupõe contribuinte. “P” exige evidência antes de automatizar. Na coluna de teto, “mensal” indica composição proposta para ensaio. As regras de 13º e férias são apuradas na entrega 4.

| Componente | SPPREV | CBPM | IRRF | Teto |
| --- | --- | --- | --- | --- |
| Padrão, RETP, ATS, sexta e insalubridade aplicáveis aos seis cenários | Sim [C] | Sim [C] | Sim | Mensal |
| Pro labore | Condicional por regime, opção e título. Incluído apenas no cenário principal do Coronel entre os seis exemplos | Sim | Sim | Mensal |
| Representação incorporada ou em exercício | P por regime e título | **Não** | Sim | Mensal |
| Compensação orgânica | Sim | Sim | Sim | Mensal |
| Aulas ministradas em cursos da PM | Sim pelo art. 9º, § 1º. Verificar controvérsia pós-2019 por regime e título [P] | Sim | Sim | Mensal |
| Bancas examinadoras | P | P | P | P |
| Comissões examinadoras | P | P | P | P |
| DEJEM | Não | Não | Sim [J] | P |
| Gratificação por Assistência Militar (Capital) | P | P, avaliar exclusão de representações | P | P |
| Atividade Delegada | Não no regime descrito | P por convênio | Sim [J], verificar fonte | P por regime |
| Bonificação por Resultados | Não | Conferir exclusão específica | Sim [J] | P |
| Auxílio e diária de alimentação, diárias de viagem regulares | Não | Não | Não | Excluídas no enquadramento indenizatório confirmado |
| Avulsas militares | Por lançamento | Por lançamento | Por lançamento | Fora da cobertura atual, examinar antes de concluir |

**Fluxo do motor.** Resolver versões e elegibilidade, calcular parcelas em centavos, identificar cada crédito uma vez e separar bases por rubrica, fonte e evento. Apurar o teto quando habilitado. Aplicar a redução atribuível a cada base antes das retenções. O líquido reconcilia todos os créditos menos todos os débitos, inclusive um único abate. Identificar pagamentos externos separadamente do depósito estadual. Evitar somar benefício outra vez no resumo.

**Teste de independência.** Adicionar R$ 1.000,00 de representação não incorporada ao cenário do Soldado sem atingir o teto. A CBPM permanece em R$ 120,13. O rendimento tributável aumenta R$ 1.000,00. Comparar hipóteses contributivas documentadas sem alterar RETP, ATS ou sexta. Desligar a assistência aumenta o líquido apenas pelo desconto removido.

## 3. Jornadas, benefícios e gratificações

### Entrega 2 · Serviço, pagamento e alimentação (§§ 4 e 5.3)

**Unidades por data.** Versionar UFESP e UBV separadamente. O DOCX indica UFESP de R$ 38,42 em 2026 e R$ 40,07 em 2027 (referência T, [Comunicado DICAR nº 89/2026](https://doe.sp.gov.br/executivo/secretaria-da-fazenda-e-planejamento/comunicado-dicar-n-89-de-17-de-dezembro-de-2026-2026121711283431992366645)). Anexar o teor oficial antes de retirar `pending_check`. A configuração cita o Comunicado DICAR nº 88/2025 para 2026. Recuperar a série de 07 a 12/2025 sem retroagir valores de 2026. A UBV de referência é R$ 126,71 desde 07/2025. Conferir a data-base de cada verba. Testar mudança de ano, falta de versão e sobreposição.

| Item | Trabalho e aceite |
| --- | --- |
| DEJEM | Separar serviço e crédito, que pode ocorrer até o segundo mês seguinte. Validar turno voluntário de 8 h fora da escala e limite de 10 por mês de serviço. A convocação é vedada em afastamentos, salvo durante licença-prêmio (§ 4.1). Testar 0, 1, 10 e 11, 8 UFESPs por praça e 9,6 por oficial. Confirmar enquadramento de praças especiais e alunos. Considerar IR como orientação ordinária do [PUIL 022/TJSP](https://portal.tjsp.jus.br/NugepNac/Precedentes/EntendimentosFirmadosView?codigoNoticia=95302&pagina=1), inclusive após a Lei nº 17.293/2020: hoje o motor não tributa. Registrar exceção individual. A ADI 7436 não decide diretamente esse IR, e o rejulgamento do Órgão Especial do TJSP de 09/09/2026 tratou de validade formal, sem isentar o imposto federal. Acompanhar a referência N. |
| Atividade Delegada | Manter valor informado por município e fonte. Confirmar convênio, portaria, período e pagador antes de automatizar. Distinguir retenção municipal, soma quando devida à mesma fonte e ausência de retenção comprovada. Não confundir falta de retenção com isenção. Informar possível ajuste anual. Somar horas entre convênios, testar 8 h/dia e 80 h/mês e aceitar 12 h/96 h somente com regra local comprovada. |
| Capital paulista | Conferir Leis municipais nº 14.977/2009 e nº 18.038/2023. Separar horas comuns, noturnas (22h–6h), estratégicas e simultâneas. Aplicar 0%, 20%, 30% ou 50% sobre a hora-base, sem multiplicar incentivos. Com 80 h e UFESP de 2026, esperar para praça R$ 3.073,60 / 3.688,32 / 3.995,68 / 4.610,40 e para oficial R$ 3.688,32 / 4.425,98 / 4.794,82 / 5.532,48 [C]. Impedir aplicação dessa tabela a outro município. |
| Auxílio-alimentação | Solicitar retribuição global do **mês anterior** e dias efetivamente elegíveis. Usar 240 UFESPs do primeiro dia útil do mês de referência do pagamento. Em 2026, R$ 9.220,80 passa no critério de renda e R$ 9.220,81 não passa. Renda desconhecida deixa elegibilidade pendente. Não estimar pela folha atual nem bloquear pelo posto. Testar dezembro/janeiro, 0 dias e 21 × R$ 12,00 = R$ 252,00 adicionais. [LC nº 1.425/2025, arts. 7º e 9º, II](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2025/lei.complementar-1425-02.06.2025.html) |
| Diária de alimentação | Conferir vigilância especial, alimentação fornecida e diária de diligência no mesmo serviço. Testar faixas de 8 a menos de 12 h, 12 a menos de 18 h e 18 a 24 h (1, 2 e 3 UFESPs). Validar limites isolados de 30, 15 e 10 turnos. Nas faixas combinadas, o total do mês não passa de 30 UFESPs (R$ 1.152,60 em 2026 e R$ 1.202,10 em 2027), conforme o [Decreto nº 64.744/2020, art. 3º, parágrafo único](https://www.al.sp.gov.br/repositorio/legislacao/decreto/2020/decreto-64744-15.01.2020.html), conferido nesta revisão. Hoje o motor aceita uma só duração por mês; permitir mais de uma com esse limite. |

**Imposto e ganho líquido incremental da DEJEM (§ 8.2).** Partindo do Soldado do § 5 (5 anos, dezembro de 2026, sem dependentes, sem abate-teto), com contribuições só sobre as parcelas originais:

| DEJEMs | Extra bruto | IRRF | Líquido |
| ---: | ---: | ---: | ---: |
| 0 | 0,00 | 390,74 | 4.864,95 |
| 1 | 307,36 | 516,18 | 5.046,87 |
| 2 | 614,72 | 641,63 | 5.228,78 |
| 4 | 1.229,44 | 892,53 | 5.592,60 |
| 8 | 2.458,88 | 1.245,81 | 6.468,76 |
| 10 | 3.073,60 | 1.414,86 | 6.914,43 |

No caso de 10 turnos: DEJEM bruta de **R$ 3.073,60** eleva o IRRF de **R$ 390,74** para **R$ 1.414,86** (acréscimo de **R$ 1.024,12**, porque o redutor diminui ou deixa de se aplicar acima de R$ 7.350,00), resultando em **ganho líquido incremental de R$ 2.049,48** (líquido passa de R$ 4.864,95 para R$ 6.914,43).

**Aceite da DEJEM.** Comparar duas apurações que diferem apenas pela DEJEM, exibindo a variação do imposto e do líquido no cartão e na memória de IRRF e explicando o efeito sobre o redutor. O acréscimo de R$ 1.024,12 já integra o IRRF mensal e **não pode gerar um segundo desconto** no holerite. Testar `0, 1, 2, 4, 8 e 10` turnos, além da reabertura de um holerite salvo anteriormente à mudança.

Cruzar identificador, data e turno. A DEJEM não gera nenhum dos dois benefícios de alimentação naquele turno. Permitir serviços distintos no mesmo mês. Se houver apenas totais agregados, pedir discriminação antes de afirmar que não há sobreposição.

### Entrega 3 · Pacotes independentes

**3A · Aviação (§ 3.1).** Validar designação, atividade e horas anuais de piloto, tripulante, manutenção em voo de teste e aprendizagem (50, 30, 20 e 30 h na referência). Aplicar 40% de padrão + RETP nos três primeiros casos e 20% no último. Impedir cumulação com insalubridade na interface e no motor, inclusive na reabertura. Não apagar silenciosamente dados em conflito. Sem reflexos em ATS e sexta. Integra o 13º. Mantém-se nos afastamentos previstos, com licença-saúde de até 45 dias. Não calcular novas frações de incorporação (1/10 por ano) sem validar o regime individual. Para Soldado, testar R$ 1.988,89 e R$ 994,44 e a retirada do grau efetivamente pago. Não estender a outras atividades de risco. [LC nº 745/1993, arts. 3º a 11](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/lei.complementar-745-29.12.1993.html)

Registrar o ato de concessão, a função e o período anual de apuração. Distinguir três momentos conforme os [arts. 1º a 3º do Decreto nº 38.541/1994](https://www.al.sp.gov.br/repositorio/legislacao/decreto/1994/decreto-38541-19.04.1994.html).

| Momento | Critério e teste |
| --- | --- |
| Aquisição inicial | Verificar designação, concessão e mínimo de voo em missão policial. Testar piloto antes de 50 h e ao completar 50 h. Não presumir concessão pelo posto ou pelas horas isoladamente. |
| Manutenção | Conferir o mínimo da função no período anual antecedente. Testar continuidade com o mínimo cumprido e poucas horas no começo do ciclo novo. |
| Cessação | Se o período anterior fechar abaixo do mínimo, cessar no início do ciclo seguinte. Testar a última competência coberta e a primeira descoberta, sem retirar valores de meses anteriores nem reativar insalubridade sem concessão válida. |

**3B · Representação (§ 2.2).** Separar função atual, diferença e décimos já incorporados (GRI). Exigir ato, órgão e período. Não gerar novas incorporações pela simples passagem do tempo. Conferir direito adquirido no marco de novembro de 2019, EC estadual nº 49/2020 e alcance do Tema 25/TJSP. Não incidir RETP. Reflexos em temporais somente na parcela incorporada reconhecida. Conferir opção previdenciária e regime antes de alterar a SPPREV. Excluir a representação da CBPM em ambos os casos.

- No Executivo, verificar os 17 grupos, anexos, designações e hipóteses especiais dos arts. 6º, 8º, 9º e 11 do [Decreto nº 53.966/2009](https://www.al.sp.gov.br/repositorio/legislacao/decreto/2009/decreto-53966-22.01.2009.html). Casos de cálculo com UBV de R$ 126,71 nos grupos III, VII e VIII resultam em R$ 1.634,56, R$ 1.054,23 e R$ 843,89.
- No MPSP, usar como referência a [Resolução nº 2.351/2026-PGJ](https://doe.sp.gov.br/executivo/ministerio-publico/resolucao-n-2351-2026-pgj-de-11-de-setembro-de-2026-202609111142112202119855), com efeitos desde 01/08/2026 [C/P]. Para Capitão, chefe de seção: **59,97 × R$ 126,71 = R$ 7.598,80**. A edição de 14/09/2026 trazia 59,57 (R$ 7.548,11), e a republicação de 05/10/2026 é indicada como correção; o inteiro teor não foi acessado. Demais coeficientes: Tenente-Coronel chefe 67,06 (R$ 8.497,17), Major 63,85 (R$ 8.090,43), Subtenente ou Sargento 30,12 (R$ 3.816,51) e Cabo ou Soldado 27,75 (R$ 3.516,20). Manter a **tabela automática suspensa** até conferir o anexo oficial. ALESP, TJ, TJM e demais órgãos exigem fontes próprias.
- Na Prefeitura de São Paulo, avaliar a **Gratificação por Assistência Militar** (Lei municipal nº 13.858/2004, redação da Lei nº 17.812/2022, referências AJ a AL), incompatível com vantagem de mesma natureza. Calcula-se sobre o CDA-6: 90% para Coronel e Tenente-Coronel, 80% Major, 70% Capitão e Tenente, 60% Subtenente, 50% Sargento, 40% Cabo e Soldado. Com o CDA-6 de 05/2026 (R$ 12.434,25) [C]: R$ 11.190,83 / 9.947,40 / 8.703,98 / 7.460,55 / 6.217,13 / 4.973,70. Para 11/2026, R$ 12.618,28 é projeção [C/P]: não ativar sem tabela nominal, código de folha e incidências. O § 1.1 e a matriz não definem posições para Aspirante e alunos: não presumir.

**3C · Aulas, bancas e comissões (§§ 3.2 e 7.1).** Criar três fichas e três tipos de lançamento repetível. Registrar data, curso ou certame, nível, quantidade e designação. Resolver o padrão de Capitão (PM 13) na competência, independentemente do posto do beneficiário. A referência de valor comum não determina as incidências.

- **Aulas.** Validar por nível 4,5%, 3,5%, 2,5%, 2% e 1%. Em CSP, uma hora vale R$ 323,65 em 03/2026 e R$ 356,02 em 04/2026 [C]. Somar aulas na semana (10 h/a para a ativa). Testar dois lançamentos de 6 e 5 na mesma semana e cinco semanas distintas. A projeção de 40 h/a não cria limite mensal. O [art. 9º da LC nº 731/1993](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/compilacao-lei.complementar-731-26.10.1993.html) prevê descontos previdenciário e assistencial e afasta RETP, ATS e sexta. Para períodos posteriores à reforma de novembro de 2019, conferir a controvérsia sobre contribuição e incorporabilidade, o regime e o título individual. Não conceder nem suprimir automaticamente frações de 1/30.
- **Bancas.** Identificar a banca e somar as horas destinadas ao exame. Testar lançamentos fracionados da mesma designação e bancas distintas.
- **Comissões.** Identificar a comissão e as atividades de elaboração, aplicação e correção de provas. Impedir a duplicação das mesmas horas em banca e comissão.

Para bancas e comissões, verificar a designação pelo Comandante-Geral e o alcance do máximo de 10 h/a previsto no [art. 3º do Decreto nº 38.542/1994](https://www.al.sp.gov.br/repositorio/legislacao/decreto/1994/decreto-38542-19.04.1994.html). Testar 10 e 11 h/a na mesma designação. Confirmar o agrupamento entre designações antes de automatizá-lo. Manter as incidências, reflexos e incorporação pendentes por ficha até conferir código e fundamento próprios. Em um mês com os três tipos, verificar que a regra de docência não se propaga aos outros dois e que a pendência fica identificada no resultado.

**3D · Bonificação por Resultados (§ 3.4).** Distinguir exercício avaliado, bimestre e pagamento. O [Decreto nº 70.482/2026](https://www.al.sp.gov.br/repositorio/legislacao/decreto/2026/decreto-70482-24.03.2026.html) trata do **exercício de 2025**. Conferir até seis cotas de 20 UBVs e 120 anuais, ou 30 e 180 no regime adicional comprovado, sem somar os dois tetos. Validar acumulado, metas e índice de exercício. Distinguir valor informado em reais ou UBVs de cálculo por índices. Testar 20 e 30 UBVs (R$ 2.534,20 e R$ 3.801,30), excesso anual e exercício sem ato.

Verificar participação mínima de 2/3 e exceção por licença-saúde ligada à atividade policial. Excluir formação inicial e lotação em assessoria com direito à gratificação específica. Uma GRI isolada não prova essa lotação. Testar abaixo e exatamente no mínimo, afastamentos e exclusões. Sem reflexos automáticos em 13º, férias ou licença-prêmio. Individualizar eventual decisão judicial. A BR é tributável (PUIL 015/TJSP); RRA exige enquadramento próprio. [LC nº 1.245/2014, arts. 2º e 8º a 10](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2014/compilacao-lei.complementar-1245-27.06.2014.html)

**3E · Viagens nacionais (§ 5.1).** Aplicar o [Decreto nº 48.292/2003, arts. 1º a 8º](https://www.al.sp.gov.br/repositorio/legislacao/decreto/2003/decreto-48292-02.12.2003.html) conforme a versão da viagem.

1. Selecionar 9 UFESPs de Coronel a Aspirante e 7 na faixa de Subtenente a Aluno Oficial 1º CFO. Conferir a correspondência das novas graduações, inclusive cadetes e Aluno-Soldado [P]. Aplicar uma faixa de destino de 100%, 80%, 70%, 50% ou zero. Na faixa de 50%, exigir simultaneamente população de pelo menos 200 mil habitantes e distância mínima de 70 km. Aplicar 25% de apoio ao Governador ou Vice sobre o valor já majorado. No DF, testar R$ 691,56 e R$ 537,88, e R$ 864,45 para oficial em apoio.
2. Com pernoite, testar integral e 50% com alojamento público. Sem pernoite, testar 5h59, 6h e 12h (zero, 20% e 40%). No regresso, testar 12h59, 13h e 19h nos mesmos percentuais. Não duplicar frações do mesmo deslocamento. Zerar se houver alojamento e alimentação públicos juntos, trânsito por remoção ou deslocamento inerente à rotina.
3. Agregar viagens do mês. Acima de 50% da retribuição, exigir autorização excepcional prévia válida. Impedir valor acima de 100% mesmo com autorização. Separar o máximo de 30 diárias antecipadas do total da missão. Mostrar prestação de contas e conferir conflitos com alimentação por período.

## 4. Fechamento e homologação

### Entrega 4 · 13º e terço de férias (§§ 1.2 e 7)

- **Adiantamento (§§ 1.2 e 8.5).** Desde 01/01/2026, usar o [Decreto nº 70.310/2025, arts. 1º, 2º, 4º, 5º e 7º](https://www.al.sp.gov.br/repositorio/legislacao/decreto/2025/decreto-70310-29.12.2025.html), aplicável no que couber à PM, que revogou o Decreto nº 42.564/1997. Preservar a série anterior. Simular 50% da remuneração integral permanente do mês anterior ao pagamento. O pagamento é automático no aniversário ou, por opção anual e irretratável pedida com 30 dias de antecedência, no mês de início das férias (primeiro período). Se o primeiro período ou o período único começar antes da disponibilização dos meios de solicitação ou nos 30 dias seguintes, aplicar o prazo transitório de 2026 de 30 dias contados da disponibilização. Testar reajuste entre referência e crédito.
- **Fechamento.** Separar permanentes, variáveis e exclusões conforme a [LC nº 644/1989, art. 1º, §§ 1º a 4º](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1989/compilacao-lei.complementar-644-26.12.1989.html) (usar o texto compilado, pois a referência AP do DOCX aponta para o original). No ano completo, para cada parcela variável, usar o maior entre 1/12 da quantidade do exercício, a valores de dezembro, e o recebido em dezembro sob o mesmo título. Entram pro labore, representação não incorporada, diferenças de substituição, insalubridade, aulas em cursos da PM e compensação orgânica. Para esta última, aplicar o tratamento de variável por determinação do [art. 10 da LC nº 745/1993](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/lei.complementar-745-29.12.1993.html). Testar duas verbas com resultados opostos nessa comparação. Sem histórico, identificar a hipótese de ano uniforme como estimativa.
- **Proporcionalidade.** Apurar avos por exercício e registrar períodos computáveis e excluídos. Na admissão, exoneração ou dispensa, contar 1/12 por mês de serviço e considerar integral a fração de pelo menos 15 dias. Testar frações de 14, 15 e 16 dias. Na exoneração ou dispensa, usar a remuneração do mês do evento. No afastamento com prejuízo de vencimentos, excluir o período e usar o último mês de efetivo exercício. Na hipótese específica do art. 4º da LC nº 644/1989, conferir a aplicação ao militar e considerar o último valor recebido e apenas meses remunerados. [LC nº 644/1989, arts. 2º a 4º](https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1989/compilacao-lei.complementar-644-26.12.1989.html)
- **Variáveis em ano incompleto.** Manter quantidades por título e mês elegível, valor unitário da referência aplicável e avos adquiridos. Separar a média das variáveis da proporcionalidade das parcelas permanentes. Verificar com o pagador o divisor, o confronto com a parcela do mês de referência e o tratamento do mês parcial em cada hipótese. Não aplicar avos novamente sobre uma parcela já proporcionalizada. Testar admissão em julho, saída antes de dezembro e afastamento sem remuneração com mudança de padrão. Se faltar histórico ou critério confirmado, sinalizar a limitação antes de concluir o valor definitivo.
- **Reconciliação.** Vincular o adiantamento efetivamente recebido e as retenções já feitas ao exercício. Para exoneração, dispensa, afastamento ou licença com perda de vantagens e beneficiários de servidor falecido, observar a compensação do art. 4º do Decreto nº 70.310/2025. Distinguir a referência dessa compensação da apuração dos avos. Para R$ 3.000,00 devidos antes dos descontos, testar adiantamentos de R$ 2.000,00, R$ 3.000,00 e R$ 3.500,00. Os dois primeiros deixam R$ 1.000,00 e zero a creditar. No terceiro, mostrar R$ 500,00 a compensar em separado, sem crédito negativo, desconto duplicado ou cobrança automática sem critério validado.
- **Aulas, bancas e comissões.** A v3.3 resolve a divergência anterior: aulas em cursos da PM integram o 13º (art. 1º, § 2º, item 18). Teste [C], com aula de 2,5% do PM 13, 24 aulas no ano e 3 em dezembro: a média de 2 aulas dá R$ 395,58 e dezembro dá R$ 593,37, que prevalece. Bancas e comissões não recebem a mesma regra sem fundamento próprio. Não há regra geral confirmada que leve aulas, bancas ou comissões ao terço de férias.
- **Descontos do 13º.** O art. 10 da LC nº 644/1989 manda descontar a previdência (IPESP, na redação da lei) e a Caixa Beneficente da PM. O motor desconta previdência e IRRF, mas não a CBPM. A v3.3 fala apenas em “descontos legais” e sua matriz do § 7.1 não tem coluna de CBPM. Confirmar alíquota, base, momento (antecipação ou dezembro) e o efeito do desligamento da assistência antes de habilitar. Reconciliar adiantamento e previdência já retida uma vez. Calcular o IR exclusivo do 13º na quitação sobre a referência total, com as deduções próprias e o redutor vigente.
- **Férias.** Usar a retribuição devida no início do gozo, inclusive vantagens incorporadas e as asseguradas nas férias, dividida por três e proporcional quando o período for inferior a 30 dias, conforme o [Decreto nº 29.439/1988, arts. 1º a 3º e 7º, I](https://www.al.sp.gov.br/repositorio/legislacao/decreto/1988/decreto-29439-28.12.1988.html). Não replicar a base do 13º. Testar 30, 20, 15 e 10 dias conforme direito e fracionamento confirmados para militares, sem presumir a redução por ausências do regime civil. Excluir indenizações e impedir que o terço componha o 13º.
- **Descontos do terço [P].** O art. 8º do mesmo decreto prevê contribuições ao IPESP, ao IAMSPE e à Caixa Beneficente Cruz Azul; a v3.3 não trata disso e o motor não desconta previdência nem CBPM. Antes de alterar o cálculo, conferir a vigência do artigo, qual assistência se aplica ao militar e o alcance do Tema 163/STF sobre a contribuição previdenciária, e comparar com demonstrativo anonimizado.

#### Retenções e eventos na mesma competência

Escolher as deduções na camada militar (sem alterar o comportamento padrão de `calculateCareerIncomeTax`), comparando o desconto simplificado vigente com as deduções legais próprias de **cada apuração de IRRF**, separadamente para folha mensal, férias e 13º. Usar a alternativa mais favorável em cada uma, sem acumular os dois métodos ou repetir a dedução por lançamento. Demonstrar os dois valores, a opção aplicada, o redutor cabível e o imposto por apuração. Testar um mês em que a dedução legal vença na folha mensal e o simplificado nas férias, inverter a vantagem em outro cenário, cobrir empate e ausência de imposto, e simular folha mensal + terço de férias + adiantamento do 13º (repetindo com o acerto do 13º) conferindo que memória, holerite, PDF e Excel reconciliam os valores sem duplicidade e que os cenários federais mantêm diferença de **R$ 0,00**. [Orientação oficial do eSocial sobre o desconto simplificado](https://www.gov.br/esocial/pt-br/empresas/perguntas-frequentes/perguntas-frequentes-producao-empresas-e-ambiente-de-testes)

| Cenário de integração | Resultado esperado |
| --- | --- |
| Folha mensal + primeiro período de férias + adiantamento solicitado | Exibir os três créditos uma vez, com referências próprias. Não antecipar a tributação exclusiva da quitação do 13º. |
| Segundo período de férias ou aniversário após adiantamento | Preservar o pagamento anterior sem gerar nova primeira parcela. |
| Dezembro com férias e acerto do 13º | Reconciliar o adiantamento uma vez, calcular as três apurações de IRRF independentemente e demonstrar totais por evento e da folha. |
| Edição, remoção, desfazer, salvar e reabrir | Preservar vínculos e valores dos demais eventos. Reconciliar memória, líquido, PDF e Excel. |

### Entrega 5 · Abate-teto e publicação (§§ 7.1 e 7.2)

1. Manter `abate_teto_activation` desligada em produção durante os ensaios. Resolver a referência estadual pela competência. Conferir R$ 36.301,53 para os exemplos de 2026 e a cobertura de cada período. Não retroagir a ativação a 07/2025. Em 2027, a configuração atual prorroga o valor de 2026 sem data final. O PL nº 964/2026 (autógrafo de 18/12/2026) não é parâmetro vigente: marcar o teto de 2027 como **A conferir** e versioná-lo após a publicação da lei. Versionar a matriz em `power_config` e a ativação em `org_config`.
2. Exigir classificação documentada para cada crédito positivo. Confirmar especialmente DEJEM, Atividade Delegada, BR, avulsas, 13º e terço. Eventualidade, rótulo indenizatório ou outro pagador, isoladamente, não justificam exclusão. Não reutilizar o bruto mensal abatido como base universal dos eventos.
3. Ensaiar soma abaixo, igual e um centavo acima do teto. O [Tema 639 do STF](https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=639) orienta a ordem de retenção. Não determina prioridade de redução de parcelas sem previdência. Na incidência mista, exigir orientação de imputação por rubrica e demonstrativo do pagador. Sem critério, mostrar composição e excesso conhecidos, mantendo pendentes as bases afetadas e o líquido definitivo.
4. **Caso misto [C].** Somar R$ 5.000,00 de representação sujeita ao teto ao Coronel do § 5. A soma chega a R$ 36.375,82 e o excesso a R$ 74,29. A representação não integra a CBPM. Não subtrair automaticamente R$ 74,29 de todas as bases. Conferir também um caso homogêneo com honorários, ativação desligada, versão ausente e verba sem classificação.
5. Exigir memória com fontes, parcelas e bases antes e depois, ausência de duplicidade em tela, PDF e Excel e conferência com holerites anonimizados da ativa. Registrar diferenças e aprovação por competência em Normas e vigências. Em caso de regressão, desabilitar a ativação afetada preservando histórico e snapshots. A saída de `beta` é decisão posterior.

## 5. Cenários de referência e validação de cada entrega

**Dezembro de 2026 [C], valores em reais.** Exemplos do § 7.2, sem dependentes, extras, benefícios ou avulsas. Considerar insalubridade máxima concedida, SPPREV de 10,5%, CBPM de 2% ativa, sem insalubridade nos temporais. Apenas o Coronel exerce função com pro labore de 12,4% (R$ 1.177,49). Arredondar por rubrica. Os exemplos validam a aritmética sob essas premissas e não substituem holerites reais.

| Perfil e anos | Padrão + RETP | ATS | Sexta | Bruto | SPPREV | CBPM | IRRF | Líquido |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Aluno-Soldado · 0 | 4.696,84 | 0,00 | 0,00 | 5.482,51 | 575,66 | 109,65 | 183,33 | 4.613,87 |
| Soldado · 5 | 4.972,22 | 248,61 | 0,00 | 6.006,50 | 630,68 | 120,13 | 390,74 | 4.864,95 |
| 1º Sargento · 20 | 7.014,98 | 1.403,00 | 1.403,00 | 10.606,65 | 1.113,70 | 212,13 | 1.701,83 | 7.578,99 |
| Capitão · 15 | 15.823,10 | 2.373,47 | 0,00 | 18.982,24 | 1.993,14 | 379,64 | 3.763,27 | 12.846,19 |
| Coronel · 30 | 18.991,84 | 6.050,80 | 4.370,02 | 31.375,82 | 3.294,46 | 627,52 | 6.813,64 | 20.640,20 |
| 1º Sargento · 30 (§ 8.1) | 7.014,98 | 2.104,49 | 1.519,91 | 11.425,05 | 1.199,63 | 228,50 | 1.903,26 | 8.093,66 |

Os seis cenários foram recalculados nesta revisão e conferem com o DOCX sob as premissas acima. A margem do Coronel até o teto é **R$ 4.925,71**, agora igual no DOCX. Conferir a escolha do simplificado de R$ 607,20 para Aluno-Soldado e das deduções legais para Soldado. Em cada linha, repetir sem CBPM e reconciliar o novo líquido.

### Integração, testes e documentação

- **Dados e motor.** Preservar a hierarquia `global_config` → `power_config` → `org_config.configuration`, seleção por capacidades e `military_payroll_rules`. Usar `valid_from` e `valid_to`, sem alterar migrações já aplicadas. Mapear regras em `mapEffectiveConfig`, tipos militares e `militaryStateToParams`. Concentrar os cálculos no `AgencyCalculationEngine`. Manter JMU, CJF, demais órgãos do PJU e MPU isolados. Não criar condicionais por slug.
- **Compatibilidade.** Versionar mudanças de premissas. Em `withMilitaryDefaults`, distinguir campo ausente de zero ou falso. Preservar a leitura do `payMode` legado, `hazardPay`, `delegatedActivity`, `manualRubrics`, `otherDiscounts` e chaves internas de Aluno-Oficial. Reabrir snapshots com estado e resultado originais, sem recalcular automaticamente pelo modelo novo. Testar cópia para nova simulação, troca de competência, cancelamento e exportação.
- **Interface.** Manter as 11 etapas. `MilitaryEventsSection.tsx` já possui 430 linhas (o alerta do projeto ocorre acima de 450 linhas); manter a extração dos editores por responsabilidade antes de ampliar o catálogo. Distribuir benefícios na etapa 4, gratificações na 5, memórias nas etapas 6 e 7, eventos na 8 e abate na 9. Verificar busca, links por hash, catálogo, repetição, edição, remoção, desfazer e reabertura sem perder eventos simultâneos, além de resumo, avisos e resultado em desktop e celular. Atualizar `militaryPayslip`, PDF e Excel com a mesma memória.
- **Evidência de entrega.** Cobrir configuração e motor em `scripts/test-pm-sp-config.mjs` e integração em `tests/militaryCalculator.test.tsx`. Atualizar [registro do módulo](modulos/remuneracao_militar.json), regras canônicas e `CHANGELOG.md` junto com cada implementação. Registrar atos, dispositivos e competências. Submeter mudanças de cálculo à revisão especializada antes do merge. Testar migrações em ambiente isolado. Implantação em produção requer autorização própria.
- **Verificação por PR de implementação.** Executar os comandos abaixo e registrar falhas, limitações e casos manuais. Conferir a checagem **Padrão dos módulos da calculadora** no commit atual do PR.

```powershell
npm run typecheck
npm run validate:calculator-modules
npm run catalog:validate
npm run test:pm-sp
npm run test:military
npm run test:abate-teto
npm run test:normative-catalog
npm run audit
npm run build
```

## 6. Escopo posterior e limites da ajuda

Manter fora deste ciclo reserva, reforma, pensão, reserva designada, abono de permanência, substituição, ajuda de custo, viagens internacionais, licença-prêmio e férias em pecúnia, JETON e benefícios assistenciais ou securitários. Entram também margem consignável (§ 8.3: não lançar como desconto automático), isenções individuais de IR, promoção escalonada a Cabo e acumulação de pensão. Auxílio-reclusão fica sem cálculo automático, porque o critério de renda está pendente. Os cenários de reserva e pensão do § 8.1 servem de teste só na retomada. Na retomada, separar regimes e transições, observar a modulação do Tema 1177/STF e a LC nº 1.438/2026 (referências P e Q). Para substituição, partir do Decreto nº 39.169/1994 (só quando o substituído é Capitão ou superior). Para abono de permanência, observar o PUIL 033 e o Tema 1233/STJ, este sobre servidores federais. Para ajuda de custo, revisar as quatro faixas de 25%, 50%, 75% e 100% e os respectivos fatos geradores (referência C).

Na ajuda sobre as verbas do § 6.3, distinguir rubrica extinta, absorvida, proposta legislativa e ausência de fundamento geral localizado. A Súmula 35/TJSP trata do adicional noturno, sem decidir por si só horas extras comuns. Conferir separadamente transporte (Súmula 36) e salário-esposa (ADPF 860). Não generalizar ALE 100%, URV, GAP ou reflexos judiciais da BR. Um crédito avulso não reproduz automaticamente reflexos históricos, incorporação ou recálculo do padrão.
