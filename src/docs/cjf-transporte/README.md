# Proposta de transporte do CJF para revisão

A migração `supabase/migrations/20261207021000_cjf_transport_indemnity_guarded.sql` acrescenta uma única chave, `configuration.transport_indemnity`, ao registro `org_slug = 'cjf'`. Aplicada e verificada em produção em 07/12/2026 (`has_transport_indemnity = true`, `configuration_key_count = 10` e `original_serialized_configuration_preserved = true`). A migração histórica de 10/11/2026 continua como referência dos parâmetros compartilhados com os TRFs.

## Pré-imagem e proteção

A configuração de referência foi obtida por `SELECT` em transação PostgreSQL `REPEATABLE READ READ ONLY`, em 06/12/2026 às 23h03min44s, horário de Brasília. A pré-imagem está em `tests/fixtures/cjf-transport-reference.json`. A consulta encontrou exatamente um registro do CJF, vinculado ao PJU, com nove chaves e ausência de `transport_indemnity`.

A migração bloqueia a linha com `FOR UPDATE`, limita a espera por lock a cinco segundos e compara integralmente o JSONB das outras chaves com a pré-imagem. Essa comparação cobre `org_capabilities`, diárias, GECC, regras de folha, comissões, adicional noturno e ativações. A igualdade JSONB aceita a representação numérica equivalente de valores como `680.00` e `680`. O MD5 registrado documenta a serialização capturada e serve à conferência operacional.

Uma chave ausente é inserida. Uma chave igual à proposta encerra a operação sem `UPDATE`. Valor divergente, `null` explícito, mudança em outro campo da configuração, alteração do poder ou ausência do registro provocam aborto. As consultas de antes e depois estão em `verification.sql`, e o diff esperado está em `expected-configuration-diff.json`.

## Normas e vigências

A tabela `public.normative_acts`, consumida pela página `/admin/normas`, foi atualizada em 07/12/2026 durante a homologação autenticada do Painel Administrativo, com conferência final no filtro `CJF / Justiça Federal`. Os três vínculos anteriores da Resolução CJF nº 4/2008 (Insalubridade e raios X e Penosidade) foram preservados integralmente.

Os arts. 54 a 58 da Resolução CJF nº 4/2008 confirmam os beneficiários, o divisor de 20 dias, as exclusões e o pagamento no mês seguinte ao serviço. A versão oficial consolidada conserva o histórico dos dispositivos e identifica a revogação do antigo valor nominal do art. 58. [Resolução consolidada no CJF](https://www.cjf.jus.br/publico/biblioteca/Res%20004-2008.pdf)

A Portaria CJF nº 43/2025, arts. 1º e 3º, fixa R$ 2.289,21, com efeitos financeiros desde 01/01/2025 e publicação no DOU de 13/02/2025, Seção 1, página 146. Seu art. 3º, parágrafo único, condiciona a vigência à autorização da Corregedoria Nacional de Justiça. A comprovação dessa autorização continua pendente de revisão no acervo administrativo. [Publicação oficial da Portaria nº 43/2025](https://www.cjf.jus.br/publico/biblioteca/PPR_043-2025_publ_DOU.pdf)

A Portaria CJF nº 182/2026, arts. 1º a 3º, fixa R$ 2.391,30, revoga a Portaria nº 43/2025 e estabelece efeitos financeiros desde 01/01/2026, com publicação no DOU de 08/04/2026, Seção 1, página 130. [Publicação oficial da Portaria nº 182/2026](https://www.cjf.jus.br/publico/biblioteca/PPR_182-2026_publ_DOU.pdf)

As páginas 119 e 177 presentes nas referências do fallback foram corrigidas para 146 e 130. Os valores, divisores, incidências, modo de competência e intervalos de efeitos da proposta reproduzem os parâmetros já aplicados pelo fallback transitório. O cadastro realizado em `/admin/normas` em 07/12/2026 consolidou as fichas e os vínculos abaixo:

| Ficha ou vínculo cadastrado | Dispositivos | Efeitos no cálculo | Situação registrada em `/admin/normas` |
| --- | --- | --- | --- |
| Resolução CJF nº 4/2008, transporte, CJF | Arts. 54 a 58 | Regra geral, serviço externo e pagamento no mês seguinte (início em 19/03/2008) | Implementado (evidência da migração em produção) |
| Portaria CJF nº 43/2025, CJF | Arts. 1º a 3º e parágrafo único do art. 3º | Serviço de 01/01/2025 a 31/12/2025 (R$ 2.289,21), com reflexo nas folhas seguintes | A conferir (pendente comprovação da autorização da Corregedoria) |
| Portaria CJF nº 182/2026, CJF | Arts. 1º a 3º | Serviço desde 01/01/2026 (R$ 2.391,30), com reflexo nas folhas seguintes | Implementado (revoga a Portaria nº 43/2025; evidência da migração) |

## Ensaio isolado

O ensaio executa o SQL integral em PostgreSQL embarcado pelo PGlite, em memória, com uma tabela representativa de `org_config` e um trigger de auditoria de atualizações. Com `@electric-sql/pglite` registrado nas dependências de desenvolvimento, o comando pode ser executado diretamente na raiz do repositório:

```powershell
npm run test:cjf-transport-migration
```

Caso queira apontar para outra instalação local do PGlite, a opção `--pglite` continua disponível:

```powershell
node scripts/test-cjf-transport-migration.mjs --pglite '<caminho>/node_modules/@electric-sql/pglite/dist/index.js'
```

O relatório `rehearsal.json` registra os resultados de dez cenários SQL, 57 comparações do módulo e três comparações integrais do motor oficial. Os cenários SQL verificam inserção, reaplicação sem novo `UPDATE`, rejeição de regra divergente ou `null`, deriva da configuração, deriva das capacidades, troca do poder, configuração nula e ausência do registro. Os registros sentinela da JMU e do TRF1 são comparados integralmente antes e depois de cada ensaio.

Os cenários integrais reutilizam a fixture de novembro de 2026 como base sintética e comparam todos os campos retornados pelo motor entre o fallback e a configuração migrada. A referência da verba na virada do ano, com dez dias elegíveis, foi igual em ambas as origens.

| Folha | Serviço | Transporte |
| --- | --- | --- |
| Janeiro de 2026 | Dezembro de 2025 | R$ 1.144,61 |
| Fevereiro de 2026 | Janeiro de 2026 | R$ 1.195,65 |
| Dezembro de 2026 | Novembro de 2026 | R$ 1.195,65 |

O modo avulso também foi conferido com uma data em dezembro de 2025 e outra em janeiro de 2026, na folha de fevereiro de 2026, totalizando R$ 234,03. A folha de janeiro de 2025 permanece com serviço de dezembro de 2024 indisponível na configuração histórica atual.

O fallback foi removido do código depois da migração. Desde 26/12/2026, o teste confere a regra migrada com uma conta independente e com os valores gravados em `rehearsal.json`, que não é mais regerado.

## Pendências de revisão administrativa e histórico

A migração foi aplicada e conferida em produção em 07/12/2026 com a pré-imagem integralmente preservada, e a homologação autenticada do Admin e o cadastro/atualização das fichas do CJF em `/admin/normas` foram concluídos na mesma data. Permanecem pendentes apenas a confirmação documental externa da autorização da Corregedoria Nacional de Justiça prevista no parágrafo único do art. 3º da Portaria CJF nº 43/2025 e a eventual comparação com um snapshot histórico de produção anterior às cinco ondas. A pré-imagem desta proposta documenta o estado do CJF antes da inclusão de `transport_indemnity`.
