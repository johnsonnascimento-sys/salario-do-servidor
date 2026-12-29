# Levantamento para ativação do STJ

> Atualizado em 28/12/2026 por [src/docs/stj/LEVANTAMENTO.md](../../src/docs/stj/LEVANTAMENTO.md), que resolve os itens "A conferir" abaixo sobre adicional noturno, insalubridade e periculosidade.

Consulta realizada em 06/12/2026. Escopo: servidores do quadro do Superior Tribunal de Justiça. O levantamento não homologa o cálculo nem altera o status da ficha `stj`.

## Regras e fontes

| Assunto | Ato ou fonte oficial | Resultado da conferência |
| --- | --- | --- |
| Vencimento e GAJ | [Lei nº 11.416/2006, arts. 11 e 13 e Anexo II](https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2006/lei/l11416.htm), com redação da Lei nº 15.293/2025 | Vencimento básico e GAJ de 140%. A tabela do Anexo II tem efeitos a partir de julho de 2026. Reutilizar a configuração do PJU com o perfil de gratificação de atividade e validar as competências anteriores e posteriores à transição. |
| Alimentação e pré-escolar | [Portaria Conjunta nº 1/2026, arts. 1º e 2º](https://bdjur.stj.jus.br/server/api/core/bitstreams/6dc15d9a-03f0-4d89-90d6-8388aec8664a/content) | STJ é signatário. Conferir na configuração as verbas de R$ 1.860,51 e R$ 1.288,47, respectivamente, e a competência inicial. A concessão proporcional tem disciplina local no [ato sobre auxílio-alimentação consolidado até a Resolução STJ/GP nº 26/2021](https://bdjur.stj.jus.br/server/api/core/bitstreams/3744584a-e455-465f-90d3-cdecff8ec9fc/content). |
| Diárias | [Resolução STJ nº 1/2015, arts. 3º, 5º e 6º e Anexo, consolidação até a Resolução STJ/GP nº 18/2024](https://bdjur.stj.jus.br/bitstreams/84738750-fb62-4a79-998e-61cd9a5f9403/download) | O anexo adota a diária de ministro do STF como referência. A diária padrão do servidor corresponde a 60% da referência. Validar separadamente assistência direta, acompanhamento integral, equipe e descontos. Confirmar atos posteriores à consolidação e a vigência do valor monetário de referência. |
| Horas extras | [Resolução STJ nº 41/2012, arts. 12 a 14](https://bdjur.stj.jus.br/bitstreams/dfbe740c-0f8d-4244-8478-7e4a9514d7f4/download) | No texto consultado, o divisor é 175, com acréscimo de 50% em dias úteis e sábados e de 100% em domingos e feriados. A remuneração de substituição entra na base do período correspondente. Conferir alterações posteriores, limites por período e incidências antes de homologar. |
| Adicional noturno | [Ementário do STJ, IN nº 2 de 16/02/2016](https://stj.jus.br/webstj/RH/ementario/) | A conferir. O ementário identifica o ato. O acesso ao inteiro teor pelo link oficial retornou erro. Confirmar vigência, base, elegibilidade e tratamento do serviço extraordinário noturno. |
| Insalubridade e periculosidade | [Clipping oficial do STJ, IN STJ/GP nº 6 de 15/07/2026](https://stj.jus.br/webstj/Institucional/Biblioteca/Clipping/2ImprimirTodos.asp?data=10/07/2026) | A conferir. A publicação está indexada no DJe de 16/07/2026. O acesso ao inteiro teor pelo link oficial retornou erro. Confirmar dispositivos, início dos efeitos e transição das regras anteriores. |
| Teto federal | [Lei nº 14.520/2023, art. 1º](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14520.htm) | Reutilizar a referência federal. A homologação do abate mensal exige verificar a classificação das rubricas do STJ na competência coberta. |

## Dependências para a ativação

- A consulta em modo somente leitura à tabela usada por **Normas e vigências** localizou atos gerais do PJU, mas não fichas específicas do STJ. O formulário administrativo e a RPC `admin_save_normative_act` usam uma lista fechada que omite o STJ. A ampliação precisa preservar entradas de ramo, como PJU, e obter os órgãos do cadastro. Depois, registrar cada vínculo com o status de conferência adequado.
- A configuração efetiva de diárias do PJU inclui regras e calendário do STM. O cálculo de assistência também usa identificadores fixos para autoridades e a restauração de estado descarta identificadores novos. Antes de ativar o STJ, resolver autoridade, rótulo e tarifa pela configuração, preservar a restauração de JMU e CJF e testar o cálculo com a tabela local.
- Adicionar testes de cálculo por competência e aplicar a migration de ativação somente após conferir os atos locais e homologar os resultados. A ficha permanece em `coming_soon` nesta etapa.
- A série de reajustes do PJU consultada contém entradas em julho de 2027 e julho de 2028. O texto consolidado do Anexo II indica veto nesses períodos. Confrontar cada entrada e eventual legislação superveniente com a [Mensagem de Veto nº 1.877/2025](https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/msg/vep/vep-1877-25.htm) antes de homologar essas competências.
