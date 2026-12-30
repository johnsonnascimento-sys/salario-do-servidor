# Especificação de Privacidade — Entrega 7: Comparar com o contracheque

**Data:** 30/12/2026  
**Status:** Especificação em revisão — **Entrega 7 não iniciada** no plano.  
**Escopo deste documento:** apenas especificação de privacidade e governança antes de qualquer código, migration ou alteração na página de Privacidade.  
**Documentos relacionados:** [Regras do projeto](../../PROJECT_RULES.md) · [Plano de evolução da usabilidade PJU/MPU](PLANO_EVOLUCAO_USABILIDADE_PJU_MPU.md) · [Plano de segurança](PLANO_SEGURANCA.md) · [Plano de foco PJU/MPU](PLANO_FOCO_PJU_MPU_2026-12-28.md) · [Página de Privacidade atual](../pages/Privacy.tsx)

> **Como ler as marcações deste documento**
>
> - **[Fato do projeto]**: o que já existe hoje no código, no banco, nos serviços ou nos documentos do repositório.
> - **[Proposta]**: o desenho recomendado para a Entrega 7, sujeito à aprovação do proprietário.
> - **[Dúvida / Confirmação jurídica]**: pontos em aberto que dependem de verificação técnica no painel dos provedores ou de validação jurídica antes do lançamento.

---

## 0. Resumo da funcionalidade e contexto do projeto

Na função **"Comparar com o contracheque"**, a pessoa digita os valores do contracheque real ao lado dos valores simulados, vê as diferenças item por item e as causas prováveis no próprio navegador e, **se quiser**, envia apenas as diferenças para ajudar a conferir as regras de cada órgão.

**[Fato do projeto]**
- O site é hospedado na **Vercel** (plano Hobby), com publicação apenas a partir da branch `main` e medição de acessos pelo **Vercel Web Analytics** (sem cookies, contando apenas caminhos de página, sem valores simulados).
- O banco de dados e a autenticação ficam no **Supabase** (PostgreSQL, projeto `govzmfpwrbsmqgzjtfmt`).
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

**[Proposta]**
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
  - nunca na URL (parâmetros ou hash);
  - nunca no rascunho atual em `sessionStorage` (porque alguns navegadores podem reabrir abas fechadas com o conteúdo do `sessionStorage`);
  - nunca nos holerites salvos da Minha Área (`user_payslips`);
  - nunca no Vercel Web Analytics.

**[Dúvida]**
- Se a pessoa perder a digitação ao recarregar a página por engano for um problema real no uso, uma alternativa é criar uma chave própria em `sessionStorage` separada do rascunho da calculadora, seguindo a mesma limpeza em todas as abas do [Plano de segurança](PLANO_SEGURANCA.md) (item 09). Isso está submetido na **Decisão 1** ao final deste documento.

---

## 2. O que é enviado, campo por campo (coleta mínima)

**Nada é enviado automaticamente.** O envio só acontece se a pessoa clicar em enviar, conferir todos os campos na pré-visualização, marcar a autorização e confirmar.

**[Proposta]** — esquema mínimo do pacote enviado:

| Campo | Exemplo | Motivo | Obrigatório? |
| --- | --- | --- | --- |
| `org_slug` | `"mpu"` | Saber qual simulador ou ramo está sendo conferido. | Sim |
| `competencia` | `"2026-12"` | Saber qual vigência das tabelas (salário, PSS, IR, auxílios) foi aplicada. | Sim |
| `cargo` | `"analista"` | Definir tabela salarial e incidências da carreira. | Sim |
| `vinculo` | `"efetivo"` | Distinguir servidor efetivo, comissionado puro ou cedido. | Sim |
| `regime_previdenciario` | `"teto_inss"` | Explicar diferenças de PSS, Funpresp e IRRF. | Sim |
| `padrao` | `"C13"` | Conferir vencimento, GAJ/GAMPU e faixas progressivas. **Enviar apenas** quando alguma rubrica divergente depender do padrão. | Condicional |
| `nivel_funcao` | `"FC-3"` | Conferir base de IR, PSS ou substituição. **Enviar apenas** se houver função e alguma divergência ligada a ela. | Condicional |
| `itens_divergentes` | `[{ "codigo": "pss_mensal", "simulado": 1842.30, "real": 1890.15, "diferenca": 47.85 }]` | Apontar exatamente em qual rubrica padronizada do motor houve diferença e de quanto. | Sim (ao menos 1 item) |
| `causa_provavel` | `"base_calculo_diferente"` | Ajudar a triagem usando uma **lista fechada** de códigos (sem texto livre). | Não |
| `versao_app` | `"2026.12.30"` | Saber qual versão do motor gerou a simulação. | Sim (automático) |
| `codigo_exclusao_hash` | `"9f86d0..."` (hash SHA-256) | Permitir atender pedido de exclusão sem guardar nome, conta ou e-mail. | Sim (automático) |

**Observações importantes:**
- **[Proposta]** Transparência matemática: `valor_simulado + diferenca = valor_real`. Informar na tela os três números é equivalente em informação, mas facilita a leitura para quem revisa o envio antes de confirmar.
- **[Proposta]** Rubricas manuais criadas pela pessoa e descontos estritamente pessoais (pensão alimentícia, consignado, sindicato, plano de saúde por faixa etária) **ficam fora** da lista `itens_divergentes` enviada.

---

## 3. O que nunca é enviado

**[Proposta]** — lista explícita de bloqueio (a interface **não coleta**, o navegador **não envia** e o servidor **rejeita** se receber):

- Nome, apelido, CPF, matrícula/SIAPE, e-mail, telefone ou dados bancários.
- Lotação, vara, procuradoria, seção judiciária ou tribunal regional específico (envia-se apenas o simulador/ramo, como `tst`, `tse`, `mpu`).
- Observações, notas, justificativas, fundamentos ou números de processo/documento (campos de `DRAFT_PRIVATE_FIELDS` em `src/utils/calculatorDraft.ts`).
- Qualquer campo de **texto livre** (nem descrição aberta do erro, nem nomes de rubricas manuais digitadas pela pessoa).
- Arquivo, PDF, Excel, foto ou captura de tela do contracheque.
- Identificador da conta (`user_id` / `auth.uid()`) ou vínculo com holerites salvos da Minha Área.

---

## 4. Risco de identificação indireta e como reduzir

### 4.1 Por que um envio sem nome ainda pode identificar alguém

**[Proposta — análise de risco]** Mesmo sem nome, CPF ou matrícula, juntar vários dados comuns — os chamados *quase-identificadores* — pode apontar para uma única pessoa:

`órgão + cargo + padrão + função (FC/CJ) + mês + valores exatos em centavos`

Esse risco é **ainda maior** por dois motivos reais do setor público:
1. **Órgãos pequenos ou cargos/funções raros:** em órgãos menores (como STF, CNJ, CNMP, MPM, STM/Auditorias) ou em funções específicas (como um CJ alto ou combinação rara de cargo + padrão + função), poucas pessoas têm o mesmo perfil.
2. **Cruzamento com portais de transparência:** contracheques do PJU e do MPU são publicados mensalmente com nome, órgão e valores. Valores exatos em centavos somados a órgão e mês podem permitir cruzar o envio com a folha pública.

### 4.2 Como reduzir o risco

**[Proposta]** — camadas de proteção:
1. **Sem regional ou unidade:** enviar apenas o simulador/ramo (`org_slug`), nunca a vara, procuradoria ou TRT/TRE específico.
2. **Só rubricas divergentes padronizadas:** não enviar o contracheque inteiro nem itens pessoais/variáveis que criem uma "impressão digital" do salário.
3. **Condicionar `padrao` e `nivel_funcao`:** omitir esses campos sempre que não forem necessários para explicar a rubrica divergente (e avaliar permitir que a pessoa envie apenas a diferença arredondada em órgãos pequenos).
4. **Retenção curta:** apagar os envios individuais assim que a conferência for consolidada em resumo agregado, reduzindo a janela de exposição.

### 4.3 Conta do usuário (quem está logado na Minha Área)

**[Proposta]**
- Mesmo que a pessoa esteja logada na Minha Área, o envio deve ser **totalmente desvinculado da conta**: o cliente não envia o token de sessão (`Authorization`) do usuário no pedido de envio, e o servidor **não grava** `auth.uid()` nem qualquer relação com `user_profiles` ou `user_payslips`.
- Motivo: se houvesse vínculo, seria possível ligar o contracheque ao CPF e ao e-mail cadastrados na conta.

### 4.4 Endereço IP e registros técnicos dos serviços usados

**[Fato do projeto]**
- A **Vercel** e o **Supabase** recebem automaticamente o endereço IP, horário, caminho da URL e cabeçalhos HTTP (como `User-Agent`) nos registros técnicos de rede/edge/gateway para operar o serviço, depurar falhas e mitigar abuso.

**[Proposta]**
- **Nunca gravar** IP, `User-Agent`, cookies ou ID de sessão na tabela de envios.
- **Nunca colocar valores na URL** — o envio deve ser exclusivamente via `POST` com corpo JSON.
- **Nunca enviar** dados ou contagens desses valores ao Vercel Web Analytics.
- Se houver limite de frequência por IP no servidor, usar apenas um **hash temporário com sal rotativo** em memória ou tabela efêmera com expiração curta (minutos ou horas), **sem qualquer ligação** com o envio salvo.

**[Dúvida / Confirmação técnica]**
- Confirmar diretamente nos painéis da **Vercel** (plano Hobby) e do **Supabase** (plano atual):
  1. Qual é o prazo exato de retenção dos logs HTTP/Edge e de API.
  2. Em qual região geográfica fica o banco de dados de produção (`govzmfpwrbsmqgzjtfmt`).

---

## 5. Onde fica guardado, quem acessa, por quanto tempo e como é apagado

### 5.1 Onde fica guardado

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

**[Proposta]**
- Prazo máximo de **90 dias após o envio**, ou **30 dias após a conferência e encerramento da análise do órgão**, o que acontecer primeiro.
- Passado esse prazo, ficam apenas **números agregados e irreversíveis** da conferência (por exemplo: "em 12/2026 houve 4 casos de diferença no PSS do MPU, causa confirmada na norma X"), sem os registros individuais.

### 5.4 Como é apagado

**[Proposta]**
- **Exclusão definitiva (`DELETE` físico)** no PostgreSQL, sem lixeira lógica (*soft-delete*), executada por rotina automática periódica.
- **[Fato do projeto / Transparência]** Cópias de segurança automáticas (*backups*) gerenciadas pelo Supabase não são editadas registro a registro e expiram conforme o ciclo de retenção do plano contratado.

### 5.5 Como atender um pedido de exclusão em envio anônimo

**[Proposta]**
1. Ao concluir o envio, o servidor gera (ou valida) um **código único de exclusão**, exibido **uma única vez** na tela — por exemplo: `COMP-7K4M-9P2X-3Q8N`.
2. No banco fica salvo **apenas o hash SHA-256** desse código (`codigo_exclusao_hash`), nunca o código em aberto.
3. Para apagar o envio antes do prazo automático, a pessoa pode:
   - usar um campo simples **"Excluir envio"** na própria tela, informando o código (o servidor compara o hash e executa o `DELETE` imediato); ou
   - enviar o código para `contato@salariodoservidor.com.br`.
4. **Limitação explicada com clareza:** como não há nome, conta nem e-mail vinculados ao envio, **se a pessoa perder o código, não há como localizar qual registro é dela**. Por isso o prazo curto de exclusão automática é indispensável.

---

## 6. Texto exato da tela de envio

**[Proposta]** — textos prontos para uso na interface, em linguagem simples. A caixa de autorização começa **sempre desmarcada**.

### 6.1 Antes de enviar (modal ou painel de confirmação)

> **Enviar diferenças para conferência (opcional)**
>
> Comparar com o contracheque funciona inteiramente no seu navegador e não precisa de envio.  
> Se quiser ajudar a conferir as regras deste órgão, você pode enviar **apenas os dados abaixo**:
>
> **O que será enviado:**
> - Simulador / ramo: `[ex.: MPU]`
> - Competência: `[ex.: 12/2026]`
> - Cargo: `[ex.: Analista]`
> - Vínculo: `[ex.: Efetivo]`
> - Regime previdenciário: `[ex.: Limitado ao teto do INSS]`
> - Padrão: `[ex.: C13 — ou "Não enviado"]`
> - Função (FC/CJ): `[ex.: FC-3 — ou "Não enviada"]`
> - Itens com diferença:
>   - `[ex.: PSS mensal — Simulado: R$ 1.842,30 · Real: R$ 1.890,15 · Diferença: +R$ 47,85]`
> - Causa provável (opcional): `[ex.: Base de cálculo diferente — ou "Não informada"]`
> - Versão do simulador: `[ex.: 2026.12.30]`
>
> **O que NÃO será enviado:**
> - Seu nome, CPF, matrícula, e-mail, telefone ou dados bancários.
> - Sua lotação, vara, procuradoria ou tribunal regional específico.
> - Observações, texto livre, rubricas manuais, arquivos ou fotos do contracheque.
> - Seu usuário ou vínculo com sua conta da Minha Área, mesmo se você estiver logado.
>
> **Atenção:** mesmo sem nome ou CPF, em órgãos pequenos a combinação de cargo, padrão, função, mês e valores pode ajudar a identificar alguém. Por isso guardamos os envios por **até 90 dias** (ou 30 dias após a conferência do órgão, o que vier primeiro) e só administradores autorizados com verificação em duas etapas têm acesso.
>
> `[ ]` Li exatamente o que será enviado acima e **concordo com o envio voluntário** dessas informações para conferência das regras de cálculo do simulador.
>
> **[Botão primário — desabilitado até marcar a caixa]** Enviar diferenças  
> **[Botão secundário]** Cancelar e ficar só no navegador

### 6.2 Após o envio (confirmação e código de exclusão)

> **Envio recebido. Obrigado por ajudar a conferir o simulador.**
>
> Como este envio é anônimo, não guardamos seu nome, e-mail nem conta.  
> Se quiser apagar este envio antes do prazo automático, guarde o código abaixo. **Ele aparece uma única vez:**
>
> `COMP-XXXX-XXXX-XXXX`  **[Botão: Copiar código]**
>
> Você pode excluir o envio a qualquer momento na opção **"Excluir envio"** da tela de comparação ou enviando este código para `contato@salariodoservidor.com.br`.  
> Se perder o código, não será possível localizar o envio; mesmo assim, ele será apagado automaticamente em até **90 dias** (ou 30 dias após a conferência do órgão).

---

## 7. Proteção contra abuso e envios falsos

**[Proposta]** — camadas compatíveis com Vercel, Supabase e a CSP atual de `vercel.json`:

1. **Validação estrita no servidor:**
   - Aceitar apenas JSON no esquema exato esperado; rejeitar campos extras e qualquer texto livre.
   - Limitar o tamanho do envio (ex.: até 4 KB).
   - Validar `org_slug` (somente órgãos ativos ou em beta do PJU/MPU), `competencia` válida e faixas numéricas coerentes (sem valores negativos ou absurdos).
2. **Limites de frequência e teto global:**
   - Limite por hash efêmero de IP (ex.: até **5 envios por hora** e **15 por dia**).
   - Teto global diário (ex.: **300 envios por dia**) para proteger a cota do banco contra enxurradas.
3. **Barreira leve contra robôs:**
   - Campo oculto (*honeypot*) invisível para pessoas e tempo mínimo de preenchimento antes do envio.
   - Manter CAPTCHA (como **Cloudflare Turnstile**, já listado como opção no [Plano de segurança](PLANO_SEGURANCA.md), item 08) como segunda camada se houver abuso real. **[Fato do projeto]** Ativar Turnstile exigiria atualizar a CSP em `vercel.json` para liberar a origem do widget.
4. **Proteção contra "envenenamento" das regras de cálculo:**
   - Nenhum envio altera `org_config`, tabelas ou fórmulas automaticamente.
   - Toda mudança de cálculo continua exigindo conferência no ato normativo oficial em `/admin/normas` (conforme `PROJECT_RULES.md`, seção 6.1) e confirmação em múltiplos casos independentes.

**[Dúvida técnica]**
- Hoje **não há** Vercel Function (`api/`) nem Supabase Edge Function (`supabase/functions/`) no repositório. Antes de implementar, será necessário decidir qual das duas receberá o `POST` de envio (requisito para aplicar limite de frequência por IP e validação no servidor sem expor chaves privilegiadas no navegador).

---

## 8. Base legal na LGPD

Referência oficial: [Lei nº 13.709/2018 (LGPD) — Planalto](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm).

### 8.1 Dispositivos aplicáveis

| Tema | Artigo na LGPD | Como se aplica aqui |
| --- | --- | --- |
| Dado pessoal vs. anonimizado | **Art. 5º, I e III** e **Art. 12, caput e § 1º** | **[Proposta]** Pela chance de reidentificação indireta em órgãos pequenos (seção 4), tratar os envios com as **cautelas de dado pessoal**, mesmo sem nome ou CPF. |
| Princípios | **Art. 6º, I, II, III, VI, VII e VIII** | Finalidade específica (conferência de regras), adequação, necessidade (coleta mínima), transparência (pré-visualização completa), segurança e prevenção. |
| Consentimento (base legal principal) | **Art. 7º, I** e **Art. 8º, caput, §§ 4º e 5º** | **[Proposta]** Base legal para o envio voluntário das diferenças: manifesto livre, informado, inequívoco, caixa desmarcada por padrão e possibilidade de exclusão/revogação. |
| Legítimo interesse (somente segurança) | **Art. 7º, IX** e **Art. 10** | **[Proposta]** Apenas para controles técnicos mínimos contra abuso (como hash efêmero de IP para limite de frequência), **nunca** para reter dados salariais. |
| Término e eliminação | **Art. 15** e **Art. 16** | Exclusão definitiva após o prazo máximo de retenção (seção 5.3). |
| Direitos do titular | **Art. 18, I, II, IV, VI e IX** | Transparência, eliminação e revogação do consentimento — atendidos pelo código único de exclusão (seção 5.5). |
| Transferência internacional | **Art. 33** | Servidores da Vercel e do Supabase podem operar fora do Brasil. |
| Segurança | **Art. 46** | Medidas técnicas e administrativas: RLS, MFA administrativo (`aal2`), validação no servidor, minimização e prazo curto. |
| Possível exceção | **Art. 4º, I** | Não aplicação a tratamento realizado por pessoa natural para fins exclusivamente particulares e não econômicos. |

### 8.2 Pontos que precisam de confirmação jurídica

**[Dúvida / Confirmação jurídica]**
1. **Exceção do Art. 4º, I:** confirmar se o projeto, por estar aberto na internet e aceitar apoio voluntário via Pix, sai da exceção de uso exclusivamente particular e não econômico.
2. **Enquadramento como dado pessoal indireto:** confirmar se o conjunto mínimo enviado (órgão + cargo + competência + rubricas divergentes) deve ser tratado formalmente como dado pessoal (Art. 5º, I) ou se pode ser considerado dado anonimizado (Art. 12) em órgãos grandes.
3. **Consentimento + exclusão anônima:** confirmar se o consentimento (Art. 7º, I e Art. 8º) aliado ao código único de exclusão atende integralmente ao Art. 18, e se é necessário guardar comprovante do consentimento (data/hora e versão do texto exibido).
4. **Transferência internacional e Encarregado/DPO:** confirmar quais cláusulas ou avisos formais são exigidos para a transferência internacional (Art. 33) com Supabase e Vercel, e se o projeto se enquadra como agente de pequeno porte dispensado de indicar Encarregado/DPO (conforme a Resolução CD/ANPD nº 2/2022).

---

## 9. Critérios para usar os casos na conferência de um órgão e tirá-lo do beta

**[Fato do projeto]**
- No [Plano de foco PJU/MPU](PLANO_FOCO_PJU_MPU_2026-12-28.md) (§ 7.1 e § 7.2), o aceite previsto para o MPU exige *"diferença zero nas rubricas calculadas, ou diferença explicada e avisada na tela"*, cobrindo Analista e Técnico, com e sem função, em mês comum, férias e 13º. Para ramos com regionais (Justiça do Trabalho e Justiça Eleitoral), o plano prevê conferência com pelo menos dois regionais.
- Conforme `PROJECT_RULES.md` (§ 6.1), toda alteração de regra exige consulta e registro do ato oficial em `/admin/normas` e anotação no `CHANGELOG.md`.

**[Proposta]** — critérios para usar os casos enviados e tirar um órgão do beta (`status: 'beta' → 'active'`):
1. **Amostra mínima e diversidade:** reunir ao menos **5 casos independentes** (de preferência em competências ou perfis distintos), cobrindo:
   - Técnico e Analista;
   - com e sem função (FC/CJ);
   - os dois regimes previdenciários (sem limite e limitado ao teto do INSS);
   - em ramos com regionais (TRT/TRE), ao menos **2 regionais distintos**;
   - sempre que possível, conferência também de férias e 13º.
2. **Conferência normativa obrigatória:** nenhum envio isolado altera fórmula ou configuração. Toda divergência confirmada precisa ser checada no ato normativo oficial e registrada em `/admin/normas`.
3. **Critério de precisão:** diferença zero nas rubricas padronizadas calculadas (admitindo diferença de arredondamento de até R$ 0,01 a R$ 0,02 quando justificada), ou diferença decorrente de regra local/individual claramente explicada e avisada na tela.
4. **Descarte de ruído:** envios inconsistentes, incompatíveis com a norma ou isolados sem base documental não alteram o motor.
5. **Higiene ao sair do beta:** criar testes automatizados de regressão **apenas com dados fictícios** (nunca copiar valores reais recebidos para o Git), atualizar `/admin/normas` e `CHANGELOG.md` e só então promover `org_config.status` para `active`.

---

## 10. Mudanças futuras na página de Privacidade

**Nenhuma alteração será feita agora** em [src/pages/Privacy.tsx](../pages/Privacy.tsx). As mudanças abaixo ficam reservadas para o PR de implementação da Entrega 7, **antes** de liberar o botão de envio ao público:

1. Atualizar o selo **"Última atualização"**.
2. Em **`#privacidade`**: incluir uma subseção ou cartão **"Comparar com o contracheque (opcional)"** explicando:
   - que a comparação funciona só no navegador, sem cadastro e sem envio;
   - o que só é enviado se a pessoa marcar e confirmar;
   - por que é enviado (conferência das regras de cálculo);
   - quem acessa (administradores autorizados com MFA);
   - por quanto tempo fica guardado e como é apagado;
   - a base legal (consentimento) e o código único para exclusão.
3. Em **`#armazenamento`**:
   - informar que os valores reais digitados ficam apenas na memória da tela (fora do rascunho em `sessionStorage`) — ou, caso a Decisão 1 opte por chave separada em `sessionStorage`, documentá-la com as mesmas regras de limpeza;
   - mencionar Supabase e Vercel como operadores de infraestrutura, os registros técnicos temporários e a possibilidade de transferência internacional.
4. Em **`#contato`**: acrescentar que a pessoa pode pedir a exclusão de um envio da comparação informando o código único recebido após o envio.

---

## 11. Síntese: fatos do projeto, propostas e dúvidas

| Categoria | Principais pontos |
| --- | --- |
| **[Fato do projeto]** | Vercel Hobby (Analytics sem cookies, sem valores) + Supabase PostgreSQL (`govzmfpwrbsmqgzjtfmt`) · Admin com UUID e `aal2` (2 contas) · Sem Edge/Vercel Functions hoje · CSP fechada em `vercel.json` · Rascunho só em `sessionStorage` sem `DRAFT_PRIVATE_FIELDS` · Aceite normativo via `/admin/normas` e `CHANGELOG.md`. |
| **[Proposta]** | Comparação só em memória · Envio opcional, anônimo e sem vínculo com conta · Coleta mínima sem texto livre nem arquivos · Exclusão por código único (hash SHA-256) · Retenção de até 90 dias (ou 30 dias pós-conferência) com `DELETE` físico · Caixa de consentimento desmarcada e pré-visualização completa · Limite por hash efêmero de IP + honeypot + teto diário · 5 casos independentes + norma oficial para sair do beta. |
| **[Dúvida / Confirmação jurídica]** | Retenção real dos logs e região do banco nos painéis Vercel/Supabase · Escolha entre Supabase Edge Function e Vercel Function · Exceção do Art. 4º, I da LGPD · Enquadramento como dado pessoal indireto vs. anonimizado · Comprovante de consentimento · Transferência internacional (Art. 33) e dispensa de Encarregado/DPO (Res. CD/ANPD nº 2/2022). |

---

## 12. Decisões do proprietário

Para aprovar esta especificação e liberar o planejamento do código da Entrega 7, responda às 8 decisões abaixo:

1. **Onde ficam os valores reais digitados antes de enviar?**
   - **A)** Só na memória da tela (somem ao recarregar ou fechar). *(Recomendada)*
   - **B)** Em uma chave própria no `sessionStorage`, separada do rascunho da calculadora e limpa nas mesmas situações do item 09 do Plano de segurança.

2. **Quais números enviar em cada rubrica divergente?**
   - **A)** `codigo`, `valor_simulado`, `valor_real` e `diferenca` apenas das rubricas padronizadas que divergem (fora itens pessoais e manuais). *(Recomendada)*
   - **B)** Apenas `codigo` e a diferença arredondada em reais inteiros.
   - **C)** Deixar a pessoa escolher na tela entre enviar valores exatos ou diferença arredondada.

3. **Como tratar `padrao` salarial e `nivel_funcao` (FC/CJ), sobretudo em órgãos pequenos?**
   - **A)** Enviar apenas quando alguma rubrica divergente depender deles. *(Recomendada)*
   - **B)** Sempre enviar.
   - **C)** Nunca enviar.

4. **Quem pode enviar diferenças e como tratar quem está logado na Minha Área?**
   - **A)** Qualquer pessoa, sempre de forma anônima e sem vincular à conta mesmo se estiver logada. *(Recomendada)*
   - **B)** Apenas quem tem conta ativa na Minha Área.
   - **C)** Qualquer pessoa, vinculando à conta quando estiver logada.

5. **Prazo máximo de guarda dos envios individuais no banco:**
   - **A)** Até 90 dias após o envio, ou 30 dias após a conferência do órgão (o que vier primeiro). *(Recomendada)*
   - **B)** 180 dias fixos.
   - **C)** 30 dias fixos.

6. **Como atender pedido de exclusão em envio anônimo:**
   - **A)** Código único exibido uma vez + hash SHA-256 no banco + exclusão imediata por formulário ou por e-mail. *(Recomendada)*
   - **B)** Sem código; confiar apenas na exclusão automática por prazo curto.
   - **C)** Pedir e-mail opcional exclusivamente para exclusão (reduz o anonimato).

7. **Proteção contra robôs e envios falsos na primeira versão:**
   - **A)** Validação estrita + limite por hash efêmero de IP no servidor + honeypot + teto diário, deixando CAPTCHA (Turnstile) como segunda camada se houver abuso. *(Recomendada)*
   - **B)** Exigir Cloudflare Turnstile já no lançamento (requer ajuste na CSP de `vercel.json`).

8. **Critério mínimo de casos para tirar um órgão do beta:**
   - **A)** Ao menos 5 casos independentes cobrindo Técnico e Analista, com e sem função, nos dois regimes (e ao menos 2 regionais em ramos com regionais), sempre com conferência normativa em `/admin/normas`. *(Recomendada)*
   - **B)** Ao menos 3 casos independentes com conferência normativa em `/admin/normas`.
   - **C)** Ao menos 10 casos independentes com conferência normativa em `/admin/normas`.
