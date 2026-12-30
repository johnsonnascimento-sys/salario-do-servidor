# Especificação de Privacidade — Entrega 7: Comparar com o contracheque

**Data:** 30/12/2026  
**Status:** Especificação revisada com decisões do proprietário em 30/12/2026 — **Entrega 7 não iniciada** no plano.  
**Escopo deste documento:** apenas especificação de privacidade e governança antes de qualquer código, migration ou alteração na página de Privacidade.  
**Documentos relacionados:** [Regras do projeto](../../PROJECT_RULES.md) · [Plano de evolução da usabilidade PJU/MPU](PLANO_EVOLUCAO_USABILIDADE_PJU_MPU.md) · [Plano de segurança](PLANO_SEGURANCA.md) · [Plano de foco PJU/MPU](PLANO_FOCO_PJU_MPU_2026-12-28.md) · [Página de Privacidade atual](../pages/Privacy.tsx)

> **Como ler as marcações deste documento**
>
> - **[Fato do projeto]**: o que já existe hoje no código, no banco, nos serviços ou nos documentos do repositório.
> - **[Decisão do proprietário — 30/12/2026]**: regra já definida pelo proprietário do projeto.
> - **[Proposta]**: detalhamento técnico recomendado para cumprir as decisões do proprietário.
> - **[Dúvida / Confirmação jurídica]**: pontos em aberto que dependem de verificação técnica no painel dos provedores ou de validação jurídica antes do lançamento.

---

## 0. Resumo da funcionalidade e contexto do projeto

Na função **"Comparar com o contracheque"**, a pessoa digita os valores do contracheque real ao lado dos valores simulados, vê as diferenças item por item e as causas prováveis no próprio navegador e, **se quiser**, envia o resultado da conferência — **com diferenças ou mesmo sem nenhuma diferença** (informando apenas quais rubricas conferidas bateram, sem valores) — para ajudar a conferir as regras de cada órgão.

O envio é feito **sem seu nome e sem ligação com sua conta**. Mesmo assim, em algumas situações pode existir risco de identificação indireta (explicado na seção 4), motivo pelo qual aplicamos coleta mínima, regras mais rígidas para órgãos pequenos e prazo curto de guarda.

**[Fato do projeto]**
- O site é hospedado na **Vercel** (plano Hobby), com publicação apenas a partir da branch `main` e medição de acessos pelo **Vercel Web Analytics** (sem cookies, contando apenas caminhos de página, sem valores simulados).
- O banco de dados e a autenticação ficam no **Supabase** (PostgreSQL, projeto `govzmfpwrbsmqgzjtfmt`), no **plano gratuito (Free)**, na região **São Paulo (`sa-east-1`)**, ambos confirmados em 30/12/2026.
- O acesso administrativo usa `admin_allowlist` vinculada ao UUID do usuário e exige segundo fator validado (`aal2`) via `is_admin_user()` (conforme o [Plano de segurança](PLANO_SEGURANCA.md), item 04).
- Hoje **não existem** Vercel Functions (`api/`) nem Supabase Edge Functions (`supabase/functions/`) no repositório.
- A política de segurança de conteúdo (CSP) em `vercel.json` restringe scripts a `'self'` e conexões a `'self'`, `https://*.supabase.co` e `wss://*.supabase.co`.
- O foco atual do site é exclusivamente **PJU e MPU**: órgãos ativos (`jmu`, `cjf`, `pju-geral`) e em beta (`mpu`, Justiça do Trabalho/`tst`, Justiça Eleitoral/`tse`, `tjdft`, `stj`, `stf`, além do CNJ previsto).
- Os rascunhos atuais da calculadora ficam só na aba aberta (`sessionStorage`, chaves `sds_calculator_tab_draft_v1` e `sds_quick_simulation_tab_draft_v1`), excluindo `DRAFT_PRIVATE_FIELDS`, sem resultados calculados, com marca curta da conta e limpeza automática em todas as abas ao sair, expirar ou trocar de conta.
- O e-mail de contato publicado na página de Privacidade é `contato@salariodoservidor.com.br`.

---

## 1. O que fica só no navegador, onde e até quando

**Regra inegociável:** comparar com o contracheque **nunca exige cadastro, login nem envio**. Todo o cálculo de diferenças e causas prováveis acontece localmente no navegador da pessoa.

**[Fato do projeto]**
- A simulação já roda localmente no navegador.
- O `localStorage` é usado apenas para tema (claro/escuro) e sessão autenticada da Minha Área.
- O `sessionStorage` guarda apenas os rascunhos da simulação (avançada e rápida), sem resultados e sem os campos privados de `DRAFT_PRIVATE_FIELDS`.

**[Decisão do proprietário — 30/12/2026 (1A)]**
- Os **valores reais digitados do contracheque** e o **resultado da comparação** (diferenças e causas prováveis) ficam **somente na memória da página (estado React)** enquanto a tela está aberta.
- **Até quando ficam:** somem imediatamente quando a pessoa:
  - recarrega a página;
  - fecha a aba;
  - sai da tela de comparação;
  - troca de órgão;
  - clica em "Limpar"; ou
  - sai da conta / troca de conta / tem a sessão expirada.
- **Onde nunca são gravados:**
  - nunca em `localStorage`;
  - nunca em `sessionStorage` (nem no rascunho atual da calculadora nem em chave separada);
  - nunca na URL (parâmetros ou hash);
  - nunca nos holerites salvos da Minha Área (`user_payslips`);
  - nunca no Vercel Web Analytics.

---

## 2. O que é enviado, campo por campo (coleta mínima)

**Nada é enviado automaticamente.** O envio só acontece se a pessoa clicar em enviar, conferir todos os campos na pré-visualização, marcar a autorização e confirmar.

É permitido enviar tanto casos **com diferença** quanto casos **sem nenhuma diferença** (`itens_divergentes` vazio `[]`, desde que haja ao menos uma rubrica em `rubricas_conferidas`).

> **Órgãos pequenos definidos pelo proprietário em 30/12/2026:** **`jmu`**, **`stf`**, **`stj`** e **`cnj`**. Neles — **e também sempre que `tribunal_regional` for informado em `tst` ou `tse`** — aplicam-se regras extras de redução de risco: apenas o código da rubrica e a diferença arredondada em reais inteiros, sem valores exatos, sem `padrao` e sem `nivel_funcao` (ver tabela abaixo e seção 4).

### 2.1 Campos enviados pelo navegador

**[Proposta alinhada às decisões 2A, 3A e correções de 30/12/2026]**

| Campo | Exemplo | Motivo | Obrigatório? |
| --- | --- | --- | --- |
| `org_slug` | `"mpu"` | Saber qual simulador ou ramo está sendo conferido. | Sim |
| `competencia` | `"2026-12"` | Saber qual vigência das tabelas (salário, PSS, IR, auxílios) foi aplicada. | Sim |
| `tipo_folha` | `"mes_comum"`, `"ferias"` ou `"decimo_terceiro"` | Verificar a cobertura de mês comum, férias e 13º na conferência do órgão (seção 9). | Sim |
| `cargo` | `"analista"` | Definir tabela salarial e incidências da carreira. | Sim |
| `vinculo` | `"efetivo"` | Distinguir servidor efetivo, comissionado puro ou cedido. | Sim |
| `regime_previdenciario` | `"teto_inss"` | Explicar diferenças de PSS, Funpresp e IRRF. | Sim |
| `tem_funcao` | `true` ou `false` | Saber se o caso é com ou sem função (**sem o nível**), permitindo verificar a cobertura na seção 9 mesmo quando `nivel_funcao` não vai. | Sim |
| `padrao` | `"C13"` | Conferir vencimento, GAJ/GAMPU e faixas progressivas. **Só vai** quando alguma rubrica divergente depender do padrão. **Nunca** vai em `jmu`, `stf`, `stj` e `cnj`. **Nunca** vai junto com `tribunal_regional`. | Condicional |
| `nivel_funcao` | `"FC-3"` | Conferir base de IR, PSS ou substituição. **Só vai** se houver função e alguma divergência ligada a ela. **Nunca** vai em `jmu`, `stf`, `stj` e `cnj`. **Nunca** vai junto com `tribunal_regional`. | Condicional |
| `tribunal_regional` | `"TRT2"` ou `"TRE-SP"` | Verificar cobertura em pelo menos 2 regionais distintos (seção 9). **Opcional e só permitido** na Justiça do Trabalho (`tst`) e na Justiça Eleitoral (`tse`). **Quando informado, valem as regras dos órgãos pequenos:** **nunca** vai junto com `padrao`, `nivel_funcao` ou valores exatos (em `itens_divergentes`, envia só o código da rubrica e a diferença arredondada em reais inteiros). | Condicional (opcional) |
| `rubricas_conferidas` | `["vencimento_basico", "gampu", "auxilio_alimentacao"]` | Lista apenas dos **códigos** das rubricas conferidas que bateram, **sem valores**. Permite envio sem nenhuma diferença. | Condicional (obrigatório se `itens_divergentes` for vazio) |
| `itens_divergentes` | **Regra geral (sem regional):** `[{ "codigo": "pss_mensal", "simulado": 1842.30, "real": 1890.15, "diferenca": 47.85 }]` <br> **Órgãos pequenos (`jmu`, `stf`, `stj`, `cnj`) ou quando `tribunal_regional` for informado:** `[{ "codigo": "pss_mensal", "diferenca_arredondada": 48 }]` | Apontar em qual rubrica padronizada do motor houve diferença. **Pode ficar vazio (`[]`)** quando todas as rubricas conferidas bateram. Em `jmu`, `stf`, `stj`, `cnj` **e quando `tribunal_regional` for informado**, envia **só o código e a diferença arredondada em reais inteiros** (sem valores exatos nem centavos). | Condicional (obrigatório se `rubricas_conferidas` for vazio) |
| `causa_provavel` | `"base_calculo_diferente"` | Ajudar a triagem usando uma **lista fechada** de códigos (sem texto livre). Só se aplica quando há divergência. | Não |
| `versao_app` | `"2026.12.30"` | Saber qual versão do motor gerou a simulação. | Sim (automático) |
| `versao_termo_envio` | `"2026-12-30-v1"` | Identificar exatamente qual texto de autorização foi exibido e aceito pela pessoa. **Enviada pelo navegador e conferida pelo servidor.** | Sim (automático) |

### 2.2 Campos gerados exclusivamente no servidor (nunca enviados pelo navegador)

| Campo | Exemplo | Motivo | Obrigatório? |
| --- | --- | --- | --- |
| `consentimento_em` | `"2026-12-30T19:00:00Z"` | Guardar a data e a hora do aceite para comprovação do consentimento (Art. 8º, § 2º, da LGPD), sem nenhum dado que identifique a pessoa. | Sim (gerado no servidor) |
| `codigo_exclusao_hash` | `"9f86d0..."` (hash SHA-256) | O **servidor gera** o código único de exclusão, devolve uma única vez para exibição na tela e grava **apenas o hash** no banco. **O navegador não gera nem envia hash.** | Sim (gerado no servidor) |

### 2.3 Observações e limitações importantes

- **[Proposta]** Transparência matemática (regra geral): `valor_simulado + diferenca = valor_real`. Mostrar os três números na pré-visualização facilita a leitura antes de confirmar.
- **[Decisão do proprietário — 30/12/2026 (2A com ajuste)]** Em `jmu`, `stf`, `stj` e `cnj` — **e sempre que `tribunal_regional` for informado em `tst` ou `tse`** —, o servidor **só aceita** `codigo` e `diferenca_arredondada` (em reais inteiros) dentro de `itens_divergentes`, rejeitando `simulado`, `real`, valores com centavos, `padrao` e `nivel_funcao`.
- **[Proposta]** Rubricas manuais criadas pela pessoa e descontos estritamente pessoais (pensão alimentícia, consignado, sindicato, plano de saúde por faixa etária) **ficam fora** tanto de `itens_divergentes` quanto de `rubricas_conferidas`.
- **[Proposta — limitação do Imposto de Renda]** Diferenças de **Imposto de Renda (IRRF)** podem depender da quantidade de **dependentes** e de **pensão alimentícia dedutível**. **Esses dois dados não são enviados** (e não serão coletados) para manter a coleta mínima e evitar novos quase-identificadores. A tela e a triagem devem lembrar essa limitação sempre que houver diferença no IRRF.

---

## 3. O que nunca é enviado

**[Proposta alinhada às decisões de 30/12/2026]** — lista explícita de bloqueio (a interface **não coleta**, o navegador **não envia** e o servidor **rejeita** se receber):

- Nome, apelido, CPF, matrícula/SIAPE, e-mail, telefone ou dados bancários.
- Quantidade de dependentes e valor/existência de pensão alimentícia.
- Lotação, vara, procuradoria ou seção judiciária específica.
- `tribunal_regional` fora da Justiça do Trabalho (`tst`) e da Justiça Eleitoral (`tse`), ou **combinado com `padrao` ou `nivel_funcao`**.
- `padrao`, `nivel_funcao` e valores exatos (ou centavos) nos órgãos pequenos (**`jmu`, `stf`, `stj` e `cnj`**) **e sempre que `tribunal_regional` for informado** (`tst` ou `tse`).
- Observações, notas, justificativas, fundamentos ou números de processo/documento (campos de `DRAFT_PRIVATE_FIELDS` em `src/utils/calculatorDraft.ts`).
- Qualquer campo de **texto livre** (nem descrição aberta do problema, nem nomes de rubricas manuais digitadas pela pessoa).
- Arquivo, PDF, Excel, foto ou captura de tela do contracheque.
- Identificador da conta (`user_id` / `auth.uid()`) ou vínculo com holerites salvos da Minha Área.
- Hash do código de exclusão vindo do navegador (gerado apenas no servidor).

---

## 4. Risco de identificação indireta e como reduzir

### 4.1 Por que um envio sem nome ainda pode identificar alguém

**[Proposta — análise de risco]** Mesmo sem nome, CPF ou matrícula, juntar vários dados comuns — os chamados *quase-identificadores* — pode apontar para uma única pessoa:

`órgão (ou regional) + cargo + padrão + função (FC/CJ) + mês + valores exatos em centavos`

Esse risco é **ainda maior** por dois motivos reais do setor público:
1. **Órgãos pequenos ou cargos/funções raros:** em órgãos menores (como `jmu`, `stf`, `stj` e `cnj`) ou em funções específicas (como um CJ alto ou combinação rara de cargo + padrão + função), poucas pessoas têm o mesmo perfil.
2. **Cruzamento com portais de transparência:** contracheques do PJU e do MPU são publicados mensalmente com nome, órgão e valores. Valores exatos em centavos somados a órgão e mês podem permitir cruzar o envio com a folha pública.

Por esse motivo, este documento **não trata nem chama** o envio de "anônimo": ele é **sem seu nome e sem ligação com sua conta**, mantendo sempre o aviso claro sobre identificação indireta.

### 4.2 Como reduzir o risco

**[Decisões do proprietário — 30/12/2026 (2A e 3A com ajustes) + Proposta]** — camadas de proteção:
1. **Regras extras para órgãos pequenos (`jmu`, `stf`, `stj` e `cnj`):** enviar **apenas** o código da rubrica e a diferença arredondada em reais inteiros (sem `simulado`, sem `real` e sem centavos), e **nunca** enviar `padrao` nem `nivel_funcao`.
2. **Mesma proteção ao informar `tribunal_regional`:** na Justiça do Trabalho (`tst`) e na Justiça Eleitoral (`tse`), informar o regional é **opcional**. Quando a pessoa escolhe informá-lo, valem **automaticamente as mesmas regras dos órgãos pequenos**: **sem `padrao`, sem `nivel_funcao` e sem valores exatos** — envia-se apenas o código da rubrica e a diferença arredondada em reais inteiros. Vara, procuradoria ou seção judiciária nunca são coletadas.
3. **Só rubricas padronizadas:** não enviar o contracheque inteiro nem itens pessoais/variáveis (como pensão, consignado ou plano de saúde) que criem uma "impressão digital" do salário.
4. **Condicionar `padrao` e `nivel_funcao` nos demais órgãos:** mesmo fora dos órgãos pequenos e sem `tribunal_regional`, omitir `padrao` e `nivel_funcao` sempre que a rubrica divergente não depender deles. Quando só for necessário saber se existe função, vai apenas `tem_funcao` (`true`/`false`), sem o nível.
5. **Envios sem diferença sem valores:** quando tudo bater, enviar apenas os códigos em `rubricas_conferidas`, sem nenhum valor em reais.
6. **Retenção curta:** apagar os envios individuais assim que a conferência for consolidada em resumo agregado, reduzindo a janela de exposição.

### 4.3 Conta do usuário (quem está logado na Minha Área)

**[Decisão do proprietário — 30/12/2026 (4A)]**
- Qualquer pessoa pode enviar, e o envio é **sempre sem nome e sem ligação com a conta** — mesmo que a pessoa esteja logada na Minha Área.
- O cliente **não envia** o token de sessão (`Authorization`) do usuário no pedido de envio, e o servidor **não grava** `auth.uid()` nem qualquer relação com `user_profiles` ou `user_payslips`.
- Motivo: se houvesse vínculo, seria possível ligar o contracheque ao CPF e ao e-mail cadastrados na conta.

### 4.4 Endereço IP e registros técnicos dos serviços usados

**[Fato do projeto]**
- O banco de produção (`govzmfpwrbsmqgzjtfmt`) está localizado em **São Paulo (`sa-east-1`)** e opera no **plano gratuito (Free) do Supabase** — ambos confirmados em 30/12/2026. A localização no Brasil **não elimina** a análise de transferência internacional (seção 8), por causa da Vercel (rede global), dos registros técnicos e do suporte dos provedores.
- A **Vercel** e o **Supabase** recebem automaticamente o endereço IP, horário, caminho da URL e cabeçalhos HTTP (como `User-Agent`) nos registros técnicos de rede/edge/gateway para operar o serviço, depurar falhas e mitigar abuso.
- **Prazos de retenção documentados nas páginas oficiais (consultadas em 30/12/2026):**
  - **Vercel (plano Hobby, atual do projeto):** há dois prazos documentados nas páginas oficiais — adotamos de forma conservadora o **prazo maior: até 12 horas**:
    - [Runtime Logs — Vercel Docs](https://vercel.com/docs/observability/runtime-logs) (redireciona para `https://vercel.com/docs/logs/runtime`, consultado em 30/12/2026): informa **1 hora** de retenção para *Runtime logs* no plano Hobby (1 dia no Pro; 3 dias no Enterprise; 30 dias com Observability Plus).
    - [Observability Limits and Pricing — Vercel Docs](https://vercel.com/docs/observability/limits-and-pricing) (redireciona para `https://vercel.com/docs/observability/observability-plus`, consultado em 30/12/2026): informa **1 hora** para *Runtime logs*, mas **12 horas** para *Data Retention* (Observability) e *Build Diagnostics* no plano Hobby (1 dia no Pro; 3 dias no Enterprise; 30 dias com Observability Plus).
  - **Supabase (plano gratuito/Free, atual do projeto):** retenção de logs de API e banco de **1 dia (24 horas)**, conforme [Logs — Supabase Docs](https://supabase.com/docs/guides/platform/logs) (consultado em 30/12/2026). *(Nos planos pagos: 7 dias no Pro, 28 dias no Team e 90 dias no Enterprise.)*

**[Proposta]**
- **Nunca gravar** IP, `User-Agent`, cookies ou ID de sessão na tabela de envios.
- **Nunca colocar valores na URL** — o envio deve ser exclusivamente via `POST` com corpo JSON.
- **Nunca enviar** dados ou contagens desses valores ao Vercel Web Analytics.
- Para o limite de frequência por IP no servidor, usar apenas um **hash temporário com sal rotativo** em memória ou tabela efêmera com expiração curta (minutos ou horas), **sem qualquer ligação** com o envio salvo.

**[Dúvida / Confirmação técnica]**
- Confirmar nos termos/painéis de Vercel e Supabase se existem registros internos de segurança/rede mantidos fora da janela visível nos painéis de logs.
- Em eventual mudança futura de plano no Supabase ou na Vercel, revisar os prazos de retenção de logs e backups antes de manter os textos da página de Privacidade.

---

## 5. Onde fica guardado, quem acessa, por quanto tempo e como é apagado

### 5.1 Onde fica guardado

**[Fato do projeto]**
- Banco PostgreSQL do Supabase em **São Paulo (`sa-east-1`)**, confirmado em 30/12/2026.

**[Proposta]**
- Em uma **tabela dedicada no PostgreSQL do Supabase** (por exemplo, `payslip_comparison_reports`), totalmente separada de `user_payslips` e `user_profiles`.
- A escrita ocorre apenas por uma função controlada no servidor (Edge Function ou Vercel Function — ver seção 7), sem permissão de inserção direta livre na tabela.
- Leitura, alteração e exclusão ficam bloqueadas por RLS para `anon` e `authenticated`.

### 5.2 Quem acessa

**[Fato do projeto]**
- Hoje existem **2 administradores** em `admin_allowlist`, ambos com autenticação em dois fatores (`aal2`) obrigatória via `is_admin_user()` (conforme o [Plano de segurança](PLANO_SEGURANCA.md), item 04).

**[Proposta]**
- Apenas administradores autorizados com `aal2` acessam os envios individuais, exclusivamente pelo fluxo administrativo para conferência de regras.
- Os provedores de infraestrutura (**Supabase** e **Vercel**) atuam apenas como operadores técnicos para hospedar o site e o banco.
- Nenhum envio é compartilhado, vendido ou publicado de forma individual (nem mesmo em testes do Git).

### 5.3 Por quanto tempo fica guardado

**[Decisão do proprietário — 30/12/2026 (5A)]**
- Prazo máximo de **90 dias após o envio**, ou **30 dias após a conferência e encerramento da análise do órgão**, o que acontecer primeiro.
- Passado esse prazo, ficam apenas **números agregados e irreversíveis** da conferência (por exemplo: "em 12/2026 houve 4 casos de diferença no PSS do MPU, causa confirmada na norma X"), sem os registros individuais.

### 5.4 Como é apagado

**[Proposta]**
- **Exclusão definitiva (`DELETE` físico)** no PostgreSQL, sem lixeira lógica (*soft-delete*), executada por rotina automática periódica.
- **[Fato do projeto]** Conforme a documentação oficial de backups do Supabase ([Database Backups — Supabase Docs](https://supabase.com/docs/guides/platform/backups), consultada em 30/12/2026), o **plano gratuito (Free) não inclui backups diários automáticos** (disponíveis apenas nos planos pagos: Pro, Team e Enterprise). Assim, no plano atual, o `DELETE` físico remove o registro imediatamente do banco de produção, sem cópia em backup automático do provedor.
- **[Transparência]** Caso o projeto migre para um plano pago com backups automáticos ou passe a fazer exportações manuais (`supabase db dump`), o prazo de expiração dessas cópias deverá ser avaliado e informado na página de Privacidade.

### 5.5 Como atender um pedido de exclusão sem nome e sem conta

**[Decisão do proprietário — 30/12/2026 (6A) — desenho único]**
1. Ao receber e gravar o envio, **o servidor gera** um código único de exclusão (por exemplo: `COMP-7K4M-9P2X-3Q8N`).
2. **O servidor guarda apenas o hash SHA-256** desse código (`codigo_exclusao_hash`) no banco — nunca o código em aberto. **O navegador não gera nem envia hash.**
3. O servidor devolve o código em aberto **uma única vez** na resposta do envio para que a tela o exiba à pessoa.
4. Para apagar o envio antes do prazo automático, a pessoa pode:
   - usar um campo simples **"Excluir envio"** na própria tela, informando o código (o servidor calcula o hash, compara e executa o `DELETE` imediato); ou
   - enviar o código para `contato@salariodoservidor.com.br`.
5. **Limitação explicada com clareza:** como não há nome, conta nem e-mail vinculados ao envio, **se a pessoa perder o código, não há como localizar qual registro é dela**. Por isso o prazo curto de exclusão automática é indispensável.

---

## 6. Texto exato da tela de envio

**[Proposta alinhada às decisões de 30/12/2026]** — textos prontos para uso na interface, em linguagem simples. A caixa de autorização começa **sempre desmarcada**.

### 6.1 Antes de enviar (modal ou painel de confirmação)

> **Enviar conferência para melhorar o simulador (opcional)**
>
> Comparar com o contracheque funciona inteiramente no seu navegador e não precisa de envio.  
> Se quiser ajudar a conferir as regras deste órgão — com diferenças ou mesmo se tudo bateu —, você pode enviar **apenas os dados abaixo**, **sem seu nome e sem ligação com sua conta**:
>
> **O que será enviado:**
> - Simulador / ramo: `[ex.: MPU]`
> - Competência: `[ex.: 12/2026]`
> - Tipo de folha: `[Mês comum | Férias | 13º]`
> - Cargo: `[ex.: Analista]`
> - Vínculo: `[ex.: Efetivo]`
> - Regime previdenciário: `[ex.: Limitado ao teto do INSS]`
> - Tem função (FC/CJ): `[Sim | Não]`
> - Padrão: `[ex.: C13 — ou "Não enviado" quando não depender dele, quando o regional for informado ou em JMU, STF, STJ e CNJ]`
> - Nível da função: `[ex.: FC-3 — ou "Não enviado" quando não depender dele, quando o regional for informado ou em JMU, STF, STJ e CNJ]`
> - Tribunal regional *(opcional, só na Justiça do Trabalho e na Eleitoral)*: `[ex.: TRT2 — ou "Não enviado"]`  
>   *(Se você escolher informar o regional, o padrão, o nível da função e os valores exatos deixam de ser enviados — vai apenas a diferença arredondada em reais inteiros.)*
> - Rubricas conferidas que bateram *(apenas códigos, sem valores)*: `[ex.: Vencimento básico, GAMPU, Auxílio-alimentação — ou "Nenhuma"]`
> - Itens com diferença:
>   - *(Regra geral, sem regional)* `[ex.: PSS mensal — Simulado: R$ 1.842,30 · Real: R$ 1.890,15 · Diferença: +R$ 47,85]`
>   - *(Em JMU, STF, STJ e CNJ, ou quando o tribunal regional for informado)* `[ex.: PSS mensal — Diferença arredondada: +R$ 48]`
>   - *(Quando tudo bater)* `Nenhuma diferença.`
> - Causa provável *(opcional, só se houver diferença)*: `[ex.: Base de cálculo diferente — ou "Não informada"]`
> - Versão do simulador: `[ex.: 2026.12.30]`
> - Registro do aceite (sem identificar você): versão deste texto (`2026-12-30-v1`), enviada pelo navegador e conferida pelo servidor, e data/hora do envio, gerada no servidor.
>
> **O que NÃO será enviado:**
> - Seu nome, CPF, matrícula, e-mail, telefone ou dados bancários.
> - Quantidade de dependentes ou pensão alimentícia *(por isso, diferenças no Imposto de Renda podem vir desses itens, que ficam só com você)*.
> - Sua lotação, vara, procuradoria ou seção judiciária.
> - Observações, texto livre, rubricas manuais, arquivos ou fotos do contracheque.
> - Seu usuário ou vínculo com sua conta da Minha Área, mesmo se você estiver logado.
>
> **Atenção sobre identificação indireta:** mesmo sem seu nome e sem ligação com sua conta, a combinação de órgão (ou regional), cargo, função, mês e valores pode ajudar a identificar alguém em alguns casos. Por isso, em JMU, STF, STJ e CNJ — e também quando você escolher informar o tribunal regional — não enviamos padrão, nível da função nem valores exatos, apenas a diferença arredondada em reais inteiros. Os envios são guardados por **até 90 dias** (ou 30 dias após a conferência do órgão, o que vier primeiro) e só administradores autorizados com verificação em duas etapas têm acesso.
>
> `[ ]` Li exatamente o que será enviado acima e **concordo com o envio voluntário** dessas informações para conferência das regras de cálculo do simulador.
>
> **[Botão primário — desabilitado até marcar a caixa]** Enviar conferência  
> **[Botão secundário]** Cancelar e ficar só no navegador

### 6.2 Após o envio (confirmação e código de exclusão)

> **Envio recebido. Obrigado por ajudar a conferir o simulador.**
>
> Como este envio foi feito **sem seu nome e sem ligação com sua conta**, não guardamos seu nome, e-mail nem usuário.  
> Se quiser apagar este envio antes do prazo automático, guarde o código gerado pelo servidor abaixo. **Ele aparece uma única vez:**
>
> `COMP-XXXX-XXXX-XXXX`  **[Botão: Copiar código]**
>
> Você pode excluir o envio a qualquer momento na opção **"Excluir envio"** da tela de comparação ou enviando este código para `contato@salariodoservidor.com.br`.  
> Se perder o código, não será possível localizar o envio; mesmo assim, ele será apagado automaticamente em até **90 dias** (ou 30 dias após a conferência do órgão).

---

## 7. Proteção contra abuso e envios falsos

**[Decisão do proprietário — 30/12/2026 (7A)]** — camadas compatíveis com Vercel, Supabase e a CSP atual de `vercel.json`:

1. **Validação estrita no servidor:**
   - Aceitar apenas JSON no esquema exato esperado; rejeitar campos extras e qualquer texto livre.
   - Limitar o tamanho do envio (ex.: até 4 KB).
   - Validar `org_slug` (somente órgãos ativos ou em beta do PJU/MPU), `competencia`, `tipo_folha` e faixas numéricas coerentes.
   - Exigir **ao menos um item** em `rubricas_conferidas` **ou** em `itens_divergentes` (permitindo `itens_divergentes: []` quando tudo bateu).
   - Para **`jmu`, `stf`, `stj` e `cnj`**, ou **sempre que `tribunal_regional` for informado**: rejeitar `padrao`, `nivel_funcao`, `simulado`, `real` e qualquer diferença com centavos — aceitar apenas `codigo` e `diferenca_arredondada` (inteiro).
   - Para **`tribunal_regional`**: rejeitar fora de `tst`/`tse`.
   - Conferir `versao_termo_envio` (enviada pelo navegador) contra a versão vigente do texto exibido.
   - Rejeitar `codigo_exclusao_hash` ou `consentimento_em` se enviados pelo navegador (ambos são gerados exclusivamente no servidor).
2. **Limites de frequência e teto global:**
   - Limite por hash efêmero de IP (ex.: até **5 envios por hora** e **15 por dia**).
   - Teto global diário (ex.: **300 envios por dia**) para proteger a cota do banco contra enxurradas.
3. **Barreira leve contra robôs:**
   - Campo oculto (*honeypot*) invisível para pessoas e tempo mínimo de preenchimento antes do envio.
   - Manter CAPTCHA (**Cloudflare Turnstile**, já listado como opção no [Plano de segurança](PLANO_SEGURANCA.md), item 08) como segunda camada caso haja abuso real. **[Fato do projeto]** Ativar Turnstile exigiria atualizar a CSP em `vercel.json` para liberar a origem do widget.
4. **Proteção contra "envenenamento" das regras de cálculo:**
   - Nenhum envio altera `org_config`, tabelas ou fórmulas automaticamente.
   - Toda mudança de cálculo continua exigindo conferência no ato normativo oficial em `/admin/normas` (conforme `PROJECT_RULES.md`, seção 6.1) e conferência direta pelo proprietário (seção 9).

**[Dúvida técnica]**
- Hoje **não há** Vercel Function (`api/`) nem Supabase Edge Function (`supabase/functions/`) no repositório. Antes de implementar, será necessário definir qual das duas receberá o `POST` de envio (requisito para gerar o código/hash, registrar data/hora do consentimento, aplicar limite de frequência por IP e validar as regras sem expor chaves privilegiadas no navegador).

---

## 8. Base legal na LGPD

Referência oficial: [Lei nº 13.709/2018 (LGPD) — Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm).

### 8.1 Dispositivos aplicáveis

| Tema | Artigo na LGPD | Como se aplica aqui |
| --- | --- | --- |
| Dado pessoal vs. dado anonimizado | **Art. 5º, I e III** e **Art. 12, caput e § 1º** | **[Proposta]** Pela chance de identificação indireta em alguns casos (seção 4), **não tratamos o envio como anonimizado**: aplicamos as cautelas de **dado pessoal**, mesmo sem nome e sem ligação com a conta. |
| Princípios | **Art. 6º, I, II, III, VI, VII e VIII** | Finalidade específica (conferência de regras), adequação, necessidade (coleta mínima), transparência (pré-visualização completa), segurança e prevenção. |
| Consentimento (base legal principal) | **Art. 7º, I** e **Art. 8º, caput, §§ 4º e 5º** | **[Proposta]** Base legal para o envio voluntário: manifesto livre, informado, inequívoco, caixa desmarcada por padrão e possibilidade de exclusão/revogação. |
| Ônus da prova do consentimento | **Art. 8º, § 2º** | **[Proposta]** O servidor registra **`consentimento_em`** (data/hora do aceite) e **`versao_termo_envio`** (qual texto foi aceito), **sem guardar nenhum dado que identifique a pessoa**. |
| Legítimo interesse (somente segurança) | **Art. 7º, IX** e **Art. 10** | **[Proposta]** Apenas para controles técnicos mínimos contra abuso (como hash efêmero de IP para limite de frequência), **nunca** para reter dados salariais. |
| Término e eliminação | **Art. 15** e **Art. 16** | Exclusão definitiva após o prazo máximo de retenção (seção 5.3). |
| Direitos do titular | **Art. 18, I, II, IV, VI e IX** | Transparência, eliminação e revogação do consentimento — atendidos pelo código único de exclusão gerado pelo servidor (seção 5.5). |
| Transferência internacional | **Art. 33** | Embora o banco de produção fique em **São Paulo (`sa-east-1`)**, a análise continua necessária por causa da Vercel (rede global), dos registros técnicos e do suporte dos provedores. |
| Segurança | **Art. 46** | Medidas técnicas e administrativas: RLS, MFA administrativo (`aal2`), validação no servidor, minimização, regras extras para órgãos pequenos e prazo curto. |
| Possível exceção | **Art. 4º, I** | Não aplicação a tratamento realizado por pessoa natural para fins exclusivamente particulares e não econômicos. |

### 8.2 Pontos que precisam de confirmação jurídica

**[Dúvida / Confirmação jurídica]**
1. **Exceção do Art. 4º, I:** confirmar se o projeto, por estar aberto na internet e aceitar apoio voluntário via Pix, sai da exceção de uso exclusivamente particular e não econômico.
2. **Enquadramento como dado pessoal indireto:** confirmar se o conjunto mínimo enviado deve ser tratado formalmente como dado pessoal (Art. 5º, I) em todos os órgãos ou se algum subconjunto (como envios sem diferença ou de órgãos pequenos apenas com diferença arredondada) poderia receber enquadramento distinto (Art. 12).
3. **Consentimento + comprovação mínima + exclusão por código:** confirmar se guardar apenas `consentimento_em` e `versao_termo_envio` (Art. 8º, § 2º), sem identificador da pessoa, aliado ao código único de exclusão gerado pelo servidor, atende integralmente aos arts. 8º e 18.
4. **Transferência internacional (Art. 33 e Resolução CD/ANPD nº 19/2024):** confirmar os requisitos aplicáveis segundo o Regulamento de Transferência Internacional de Dados e as Cláusulas-Padrão Contratuais da **[Resolução CD/ANPD nº 19/2024](https://www.in.gov.br/en/web/dou/-/resolucao-cd/anpd-n-19-de-23-de-agosto-de-2024-580095396)** (DOU, 23/08/2024). Mesmo com o banco em São Paulo (`sa-east-1`), a análise segue necessária por causa da Vercel, dos registros técnicos e do suporte dos provedores.
5. **Encarregado/DPO:** confirmar se o projeto se enquadra como agente de pequeno porte dispensado de indicar Encarregado/DPO (conforme a Resolução CD/ANPD nº 2/2022).

---

## 9. Critérios para usar os casos na conferência de um órgão e tirá-lo do beta

**[Fato do projeto]**
- No [Plano de foco PJU/MPU](PLANO_FOCO_PJU_MPU_2026-12-28.md) (§ 7.1 e § 7.2), o aceite previsto para o MPU exige *"diferença zero nas rubricas calculadas, ou diferença explicada e avisada na tela"*, cobrindo Analista e Técnico, com e sem função, em mês comum, férias e 13º. Para ramos com regionais (Justiça do Trabalho e Justiça Eleitoral), o plano prevê conferência com pelo menos dois regionais.
- Conforme `PROJECT_RULES.md` (§ 6.1), toda alteração de regra exige consulta e registro do ato oficial em `/admin/normas` e anotação no `CHANGELOG.md`.

**[Decisão do proprietário — 30/12/2026 (8A com ajuste)]**
- **Regra obrigatória:** **envios sozinhos nunca tiram um órgão do beta.** Para promover `org_config.status` de `beta` para `active`, são exigidos **ao menos 5 casos** recebidos **mais ao menos 1 contracheque conferido diretamente pelo proprietário**.

**[Proposta — critérios verificáveis pelos campos coletados]**
1. **Amostra e diversidade verificáveis** (usando exatamente os campos da seção 2):
   - **`cargo`:** cobrir Técnico e Analista;
   - **`tem_funcao`:** cobrir `true` (com função) e `false` (sem função), sem exigir o nível;
   - **`regime_previdenciario`:** cobrir os dois regimes (sem limite e limitado ao teto do INSS);
   - **`tipo_folha`:** incluir `mes_comum` e, sempre que possível, `ferias` e `decimo_terceiro`;
   - **`tribunal_regional`:** em ramos com regionais (`tst` e `tse`), reunir ao menos **2 regionais distintos** entre os envios opcionais ou na conferência direta do proprietário.
2. **Limitação de independência dos envios:** como o envio é feito **sem nome, sem conta e sem identificador persistente**, **não há como provar que os envios vieram de pessoas diferentes**. Essa é uma razão adicional pela qual envios sozinhos nunca bastam e pela qual a conferência direta de ao menos 1 contracheque pelo proprietário é obrigatória.
3. **Conferência normativa e cautela com IRRF:** nenhum envio isolado altera fórmula ou configuração. Toda divergência confirmada precisa ser checada no ato normativo oficial e registrada em `/admin/normas`. Diferenças isoladas no **IRRF** devem ser analisadas sabendo que dependentes e pensão alimentícia não são enviados.
4. **Critério de precisão:** diferença zero nas rubricas padronizadas calculadas (inclusive nos casos em que `itens_divergentes` vem vazio e apenas `rubricas_conferidas` é preenchido, admitindo diferença de arredondamento de até R$ 0,01 a R$ 0,02 quando justificada), ou diferença decorrente de regra local/individual claramente explicada e avisada na tela.
5. **Higiene ao sair do beta:** criar testes automatizados de regressão **apenas com dados fictícios** (nunca copiar valores reais recebidos para o Git), atualizar `/admin/normas` e `CHANGELOG.md` e só então promover `org_config.status` para `active`.

---

## 10. Mudanças futuras na página de Privacidade

**Nenhuma alteração será feita agora** em [src/pages/Privacy.tsx](../pages/Privacy.tsx). As mudanças abaixo ficam reservadas para o PR de implementação da Entrega 7, **antes** de liberar o botão de envio ao público:

1. Atualizar o selo **"Última atualização"**.
2. Em **`#privacidade`**: incluir uma subseção ou cartão **"Comparar com o contracheque (opcional)"** explicando:
   - que a comparação funciona só no navegador, sem cadastro e sem envio;
   - que o envio é opcional, **sem seu nome e sem ligação com sua conta** (inclusive se estiver logado), e permite confirmar rubricas que bateram mesmo sem diferença;
   - que em órgãos pequenos (`JMU`, `STF`, `STJ` e `CNJ`) — e também quando a pessoa escolher informar o tribunal regional (`TRT`/`TRE`) — vão apenas o código da rubrica e a diferença arredondada em reais inteiros, sem valores exatos, sem padrão e sem nível da função;
   - o aviso de risco de identificação indireta e a limitação sobre dependentes/pensão no IRRF;
   - o registro mínimo do aceite (data/hora e versão do texto, sem identificar a pessoa), quem acessa (administradores autorizados com MFA), o prazo de guarda (90 dias ou 30 dias pós-conferência), a base legal (consentimento) e o código único gerado pelo servidor para exclusão.
3. Em **`#armazenamento`**:
   - informar que os valores reais digitados e o resultado da comparação ficam **apenas na memória da tela** (fora do `localStorage` e fora do rascunho em `sessionStorage`);
   - informar que o banco fica em São Paulo (`sa-east-1`), citar Vercel e Supabase como operadores de infraestrutura, os prazos de retenção dos registros técnicos conforme o plano e a possível transferência internacional (Vercel, registros e suporte).
4. Em **`#contato`**: acrescentar que a pessoa pode pedir a exclusão de um envio da comparação informando o código único recebido após o envio.

---

## 11. Síntese: fatos do projeto, decisões/propostas e dúvidas

| Categoria | Principais pontos |
| --- | --- |
| **[Fato do projeto]** | Vercel Hobby (logs: **1 h** em Runtime Logs e **12 h** em Data Retention/Build Diagnostics — adotamos o prazo maior, **até 12 h**; Analytics sem cookies, sem valores) · Supabase **plano gratuito (Free)** em **São Paulo (`sa-east-1`)**, confirmados em 30/12/2026 (logs de **1 dia / 24 h**; **sem backup diário automático**) · Admin com UUID e `aal2` (2 contas) · Sem Edge/Vercel Functions hoje · CSP fechada em `vercel.json` · Rascunho só em `sessionStorage` sem `DRAFT_PRIVATE_FIELDS` · Aceite normativo via `/admin/normas` e `CHANGELOG.md`. |
| **[Decisões — 30/12/2026] + [Proposta]** | Só na memória da tela (1A) · Envio opcional, sem nome e sem ligação com a conta (4A), aceitando envio sem diferença via `rubricas_conferidas` · Valores exatos na regra geral; em `jmu`, `stf`, `stj`, `cnj` **e quando `tribunal_regional` for informado**, só código e diferença arredondada em reais inteiros, sem valores exatos (2A ajustada) · `padrao` e `nivel_funcao` só quando a rubrica depender deles, e nunca em `jmu`/`stf`/`stj`/`cnj` nem quando `tribunal_regional` for informado (3A ajustada) · Campos `tem_funcao`, `tipo_folha` e `tribunal_regional` opcional em `tst`/`tse` · Dependentes e pensão nunca coletados (limitação de IRRF documentada) · `versao_termo_envio` enviada pelo navegador e conferida pelo servidor; **apenas `consentimento_em` e `codigo_exclusao_hash` são gerados no servidor** (Art. 8º, § 2º) · Código único gerado pelo servidor, exibido 1x e guardado só em hash SHA-256 (6A) · Guarda de 90 dias ou 30 dias pós-conferência com `DELETE` físico (5A) · Validação estrita + hash efêmero de IP + honeypot + teto diário (7A) · 5 casos + 1 contracheque conferido diretamente pelo proprietário + norma oficial; envios sozinhos nunca tiram órgão do beta (8A ajustada). |
| **[Dúvida / Confirmação jurídica]** | Eventuais logs internos fora do painel em Vercel/Supabase · Escolha entre Supabase Edge Function e Vercel Function · Exceção do Art. 4º, I da LGPD · Enquadramento como dado pessoal indireto vs. anonimizado · Suficiência da comprovação mínima do consentimento (Art. 8º, § 2º) e exclusão por código (Art. 18) · Transferência internacional (Art. 33 e **Resolução CD/ANPD nº 19/2024**) · Dispensa de Encarregado/DPO (Res. CD/ANPD nº 2/2022). |

---

## 12. Decisões do proprietário (registradas em 30/12/2026)

Todas as 8 decisões abaixo foram respondidas pelo proprietário em **30/12/2026**:

1. **Onde ficam os valores reais digitados antes de enviar?**
   - **A)** Só na memória da tela (somem ao recarregar ou fechar). *(Recomendada)*
   - **B)** Em uma chave própria no `sessionStorage`, separada do rascunho da calculadora e limpa nas mesmas situações do item 09 do Plano de segurança.
   - **Decisão (30/12/2026):** **1A** — conforme recomendado.

2. **Quais números enviar em cada rubrica divergente?**
   - **A)** `codigo`, `valor_simulado`, `valor_real` e `diferenca` apenas das rubricas padronizadas que divergem (fora itens pessoais e manuais). *(Recomendada inicialmente)*
   - **B)** Apenas `codigo` e a diferença arredondada em reais inteiros.
   - **C)** Deixar a pessoa escolher na tela entre enviar valores exatos ou diferença arredondada.
   - **Decisão (30/12/2026):** **2A com ajuste** — valores exatos na regra geral; em órgãos pequenos (**JMU, STF, STJ e CNJ**) **e sempre que `tribunal_regional` for informado** (`tst` ou `tse`), **apenas o código da rubrica e a diferença arredondada em reais inteiros** (sem valores exatos nem centavos).

3. **Como tratar `padrao` salarial e `nivel_funcao` (FC/CJ), sobretudo em órgãos pequenos?**
   - **A)** Enviar apenas quando alguma rubrica divergente depender deles. *(Recomendada inicialmente)*
   - **B)** Sempre enviar.
   - **C)** Nunca enviar.
   - **Decisão (30/12/2026):** **3A com ajuste** — `padrao` e `nivel_funcao` somente quando a rubrica divergente depender deles, e **nunca** em órgãos pequenos (**JMU, STF, STJ e CNJ**) **nem quando `tribunal_regional` for informado** (`tst` ou `tse`).

4. **Quem pode enviar diferenças e como tratar quem está logado na Minha Área?**
   - **A)** Qualquer pessoa, sempre sem nome e sem ligação com a conta mesmo se estiver logada. *(Recomendada)*
   - **B)** Apenas quem tem conta ativa na Minha Área.
   - **C)** Qualquer pessoa, vinculando à conta quando estiver logada.
   - **Decisão (30/12/2026):** **4A** — conforme recomendado.

5. **Prazo máximo de guarda dos envios individuais no banco:**
   - **A)** Até 90 dias após o envio, ou 30 dias após a conferência do órgão (o que vier primeiro). *(Recomendada)*
   - **B)** 180 dias fixos.
   - **C)** 30 dias fixos.
   - **Decisão (30/12/2026):** **5A** — conforme recomendado.

6. **Como atender pedido de exclusão em envio sem nome e sem conta:**
   - **A)** Código único gerado pelo servidor e exibido uma vez + hash SHA-256 guardado no banco + exclusão imediata por formulário ou por e-mail. *(Recomendada)*
   - **B)** Sem código; confiar apenas na exclusão automática por prazo curto.
   - **C)** Pedir e-mail opcional exclusivamente para exclusão (aumenta o risco de identificação).
   - **Decisão (30/12/2026):** **6A** — conforme recomendado (desenho único: o servidor gera o código, mostra uma vez e guarda só o hash; o navegador não gera nem envia hash).

7. **Proteção contra robôs e envios falsos na primeira versão:**
   - **A)** Validação estrita + limite por hash efêmero de IP no servidor + honeypot + teto diário, deixando CAPTCHA (Turnstile) como segunda camada se houver abuso. *(Recomendada)*
   - **B)** Exigir Cloudflare Turnstile já no lançamento (requer ajuste na CSP de `vercel.json`).
   - **Decisão (30/12/2026):** **7A** — conforme recomendado.

8. **Critério mínimo de casos para tirar um órgão do beta:**
   - **A)** Ao menos 5 casos cobrindo Técnico e Analista, com e sem função, nos dois regimes (e ao menos 2 regionais em ramos com regionais), sempre com conferência normativa em `/admin/normas`. *(Recomendada inicialmente)*
   - **B)** Ao menos 3 casos com conferência normativa em `/admin/normas`.
   - **C)** Ao menos 10 casos com conferência normativa em `/admin/normas`.
   - **Decisão (30/12/2026):** **8A com ajuste** — ao menos **5 casos**, **mais ao menos 1 contracheque conferido diretamente pelo proprietário**, além da conferência normativa em `/admin/normas`. **Envios sozinhos nunca tiram um órgão do beta.**
