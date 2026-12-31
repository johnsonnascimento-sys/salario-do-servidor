# Previdência

Regras funcionais canônicas do módulo. Leia também [PROJECT_RULES.md](../../../PROJECT_RULES.md) e os módulos relacionados quando a mudança os afetar.

## Apurações compartilhadas de Funpresp e PSS

A Funpresp deve ser apresentada em resumo compartilhado por folha mensal, 13º e competência histórica, usando a memória do motor, sem rateio individual. O PSS por competência original também deve aparecer no grupo histórico, sem estimativa individual pela taxa mensal. Quando a rubrica participar dessas apurações compartilhadas, não apresentar líquido individual definitivo.

## Regime previdenciário: confirmação e indicação

1. Todo líquido calculado de PJU e MPU informa o regime usado, na tela, no PDF e no Excel. Na calculadora, nos holerites salvos e nas exportações, informa também se ele foi confirmado. O texto vem de `pensionRegimeStatus.ts`.
2. A resposta fica em `regimePrevConfirmacao` (`confirmado` ou `nao_sei`), separada de `regimePrev`. Não entra nos parâmetros do motor e não muda valor. Campo ausente ou inválido é regime não confirmado: nunca deduzir a confirmação do regime salvo, da data de ingresso ou da participação na Funpresp.
3. Holerite salvo sem a resposta abre com o mesmo código de regime (`antigo`, `novo_antigo`, `migrado` ou `rpc`) e os mesmos valores.
4. A pergunta de regime previdenciário fica em **Previdência e abono** (e na simulação rápida) e grava a resposta pelo caminho único `handleRegimeAnswer`, que muda o regime e a confirmação juntos. “Não sei” mantém o regime em uso.
5. Com “Não sei”, o líquido do outro regime sai do mesmo motor, sem fórmula própria. Participação na Funpresp incompatível com o outro regime conta como não participação, como na troca feita pela pessoa. Sem cálculo possível, o valor não aparece.
6. “Funpresp não incluída” aparece no regime limitado ao teto, sem participação informada.
7. Só comissionado e cedido ou requisitado de fora veem o INSS ou o regime de origem, sem pergunta. A regra não vale para as folhas estaduais.

## Faixas da contribuição ao RPPS da União

A contribuição progressiva conta cada faixa a partir do limite inferior publicado no Anexo III da portaria anual, um centavo acima do fim da anterior, e arredonda só o total. É o que a folha paga: holerites da JMU de 10/2025 (base de R$ 14.017,09, contribuição de R$ 1.802,23) e de 10/2026 (base de R$ 16.222,82, contribuição de R$ 2.145,61). CJF, PJU e MPU usam a mesma tabela, ainda sem holerite que confirme. `calculatePssBreakdown` é a única fonte dessa conta.

Cada tabela de `global_config.pss_tables` informa a vigência (`valid_from`, `valid_to` e `reference`): 2025 pela Portaria Interministerial MPS/MF nº 6/2025, e 2026 pela nº 13/2026. O resultado mostra essa vigência; para quem é só comissionado, a do INSS (`rgps_tables`). Cedido ou requisitado informa o desconto da origem, sem tabela. A vigência não escolhe a tabela nem muda o cálculo.

Em mês posterior a todas as versões de `rgps_tables`, o INSS do comissionado sem vínculo efetivo e o teto do INSS da inatividade militar usam a última publicada, e o resultado diz isso, como na folha civil estadual. Mês anterior à primeira versão, ou em lacuna entre elas, continua recusado. A regra não vale para as apurações históricas por competência original.

## Rubricas e competências originais

1. Rubricas com valor positivo, inclusão na Funpresp e competência original exigem distribuição integral em vínculos históricos verificáveis. No novo fluxo, a distribuição também deve cobrir as rubricas com PSS por competência original; cada incidência permanece independente. Ajustes legados sem vínculo não resolvem essa pendência. A marcação de competência original sozinha não cria incidência complementar.
2. Pendências preservam as entradas e impedem a apresentação, exportação e salvamento de um resultado definitivo. Snapshots já salvos permanecem preservados; não preencher automaticamente o regime ou a participação histórica dos novos lançamentos a partir da seleção mensal.
3. A apuração vinculada consolida as rubricas por competência e espécie (mensal ou 13º), deriva as bases corrigidas das bases originais e dos valores distribuídos e calcula a contribuição devida menos a já recolhida. Distribuição incompleta, divergências, duplicações e restituições a tratar permanecem pendentes, sem omissão ou compensação automática.
4. Novas apurações exigem regra histórica cadastrada com identificador, fonte, tabela PSS e vigência aplicáveis à competência original. Não substituir lacunas pela configuração complementar atual. Créditos positivos com PSS por competência original exigem vínculos mesmo sem participação complementar atual; ajustes legados isolados não liberam essas rubricas.
5. A natureza previdenciária da rubrica manual vem de catálogo com fonte e vigência, distinguindo inclusão obrigatória, facultativa, exclusão e enquadramento pendente. Créditos positivos de participantes exigem classificação mesmo com o checkbox desmarcado. No histórico, aplicar o catálogo próprio da competência; PSS histórico não dispensa a validação da Funpresp mensal quando selecionada.
6. Inclusão facultativa exige data real e referência da opção expressa. Se a opção começa após o primeiro dia da competência, exigir confirmação do valor elegível desde o protocolo, sem prorrata automática. Alterações em valor, natureza, data ou distribuição histórica invalidam essa confirmação. Memória e exportação registram classificação, fonte, competência e dados da opção, sem rateio previdenciário individual.
7. Ausência de catálogo, regra, enquadramento ou parâmetro oficial impede resultado definitivo quando necessário à apuração. O candidato local da etapa 3 cobre catálogo de 2026 e regras históricas de abril a dezembro/2026; períodos e verbas não comprovados continuam pendentes. Cadastro preparado não significa aplicação em produção.

## Regras administrativas previdenciárias

No serviço administrativo, configurações previdenciárias publicadas exigem versionamento, preservando conteúdo das regras anteriores. Regra aberta só pode ser encerrada na fronteira mensal da nova vigência com sucessora explícita. Não permitir versão futura ou originada de registro encerrado. Catálogo e histórico são governados em `power_config`; o editor de órgão não pode criar, remover ou reescrever esses arrays locais. Estas validações do serviço não substituem restrições de acesso do banco.

## Folha civil estadual

SPPREV, INSS, SP-PREVCOM e abono de permanência do TJSP seguem regra própria, em [Remuneração de servidor civil estadual](REMUNERACAO_CIVIL_ESTADUAL.md#abono-de-permanência).
