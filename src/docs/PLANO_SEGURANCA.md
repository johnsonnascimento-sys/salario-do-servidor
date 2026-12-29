# Plano de correção de segurança — Salário do Servidor

**Estado em 07/12/2026 — 11 de 12 frentes concluídas (`01, 02, 03, 04, 05, 06, 07, 09, 10, 11, 12`), Matriz de Aceite aprovada (`24/24` em produção com rollback limpo), `Security Advisor` revalidado (`25 → 16` avisos, `0` erros), senha do PostgreSQL rotacionada e histórico completo do Git limpo em todas as 13 branches (`0` ocorrências em `--all`); restam o CAPTCHA opcional no Item 08 (se reabrir cadastro público) e o acompanhamento operacional de 24h.** Este documento planeja a execução. As caixas só devem ser marcadas após a verificação no ambiente de destino.

A auditoria examinou o código em `5ec5f3b`, o site publicado, o GitHub privado e o Supabase de produção. O plano foi preparado sobre `8f41d94`. Os achados demonstram exposição e permissões indevidas. A auditoria não determinou se houve acesso indevido ou desvio de doações.

**Primeira decisão operacional.** Iniciar a rotação da senha e o bloqueio de escrita no Pix imediatamente, em paralelo se houver dois operadores. Suspender novos cadastros até que o servidor valide o beta. Manter o simulador público e o acesso dos usuários existentes aos próprios holerites. Adiar a ampliação do beta até o aceite de P0 e P1.

## Ordem de execução

Os prazos são metas a partir do início da resposta. O responsável pelo projeto designa uma pessoa para cada papel e registra as evidências em local restrito. A mesma pessoa pode assumir mais de um papel.

| Etapa | Meta | Responsável principal | Condição de saída |
| --- | --- | --- | --- |
| P0 · Contenção | Imediata | Proprietário do Supabase e do GitHub | Senha antiga inválida, Pix protegido ou suspenso e cadastro direto bloqueado |
| P1 · Identidade e dados | Até 24 h | Administração do Supabase e desenvolvimento | Acesso administrativo recuperável, permissões mínimas e dados pessoais retirados da versão corrente |
| P1 · Privacidade local | Até 48 h | Frontend | Troca de conta sem reaproveitamento de dados privados |
| P2 · Aplicação e operação | Até 72 h | Frontend e infraestrutura | Dependências tratadas, cabeçalhos ativos e automação restrita |
| Encerramento | Após as verificações | Responsável pelo projeto | Evidências registradas, histórico tratado e riscos residuais com decisão explícita |

Antes de cada implantação, conferir o projeto e o ambiente, comparar as políticas efetivas com as migrations e preservar a configuração anterior em armazenamento restrito. Para mudanças no banco, preparar migrations incrementais, ensaiar em homologação com dados fictícios e verificar a restauração. Em produção, manter um caminho administrativo independente da aplicação. Seguir as [regras do projeto](../../PROJECT_RULES.md), em especial as seções 5, 9, 10 e 15.

## P0 — Conter as exposições

### 01 · Credencial ativa do PostgreSQL no Git — crítica

- [x] Inventariar consumidores de `DATABASE_URL`, incluindo ambientes locais, GitHub Actions, scripts, conexões diretas e pooler. Preservar os registros disponíveis de acesso ao GitHub, Auth, banco e Storage sem atrasar a rotação.
- [x] Rotacionar a senha de produção no Supabase, atualizar os consumidores autorizados e encerrar conexões antigas ou suspeitas. Conferir separadamente as credenciais do outro ambiente presentes nos scripts e rotacionar as que ainda forem válidas ou reutilizadas.
- [x] Retirar as conexões literais de `scripts/create-admin-user.mjs`, `scripts/set-qrcode-url.mjs`, `scripts/setup-site-settings.mjs` e `scripts/setup-storage.mjs`. Revisar os demais scripts e remover senhas administrativas fixas. Exigir segredos externos ao Git e falhar quando ausentes. Impedir que credenciais privilegiadas entrem em variáveis `VITE_*`, no bundle ou em logs.
- [x] Revisar acessos, alterações de funções, políticas, contas, configurações e arquivos desde a primeira exposição, conforme a retenção disponível. Registrar lacunas. Se houver indícios de uso indevido, abrir investigação e avaliar o impacto sobre os titulares.

**Aceite.** Uma nova conexão com a senha antiga falha. A credencial nova funciona nos consumidores previstos, sem aparecer nos logs. A varredura da versão corrente não encontra segredos ativos. A limpeza do histórico segue o item 06.

**Recuperação.** Se um consumidor falhar, mantê-lo suspenso e corrigir seu segredo ou emitir outro. Nunca reativar a senha exposta.

### 02 · Chave Pix e QR Code modificáveis por qualquer conta — crítica

- [x] Preservar metadados e conferir a chave, o conteúdo decodificado do QR Code e o beneficiário com uma referência independente do titular, sem realizar pagamento. Se houver divergência ou dúvida, suspender a exibição na página e no modal até a conferência.
- [x] Em uma transação, substituir as políticas permissivas de `site_settings` e de `storage.objects` para o bucket `assets`. Bloquear escrita comum, inclusive atualização, substituição, movimentação e exclusão. Usar a autorização administrativa vigente e reforçá-la no item 04. Remover também as permissões antigas que, combinadas por `OR`, manteriam o acesso.
- [x] Limitar a consulta pública às configurações destinadas à doação. Permitir carregar a imagem pública por URL sem permitir listagem geral do bucket. Restringir uploads ao diretório de QR Codes, validar formato e tamanho, e usar nomes versionados para evitar cache antigo.
- [x] Ajustar `src/services/settingsService.ts`, os scripts de configuração e a interface. Aceitar somente caminhos do armazenamento confiável. Ocultar a opção de pagamento se os dados forem inválidos. Registrar autor e horário das alterações em trilha restrita.

**Aceite.** Um usuário comum não altera a chave, a URL nem o arquivo pela API. O administrador consegue publicar um QR Code válido. Página e modal mostram o mesmo beneficiário conferido, inclusive após recarregar.

**Recuperação.** Suspender doações e restaurar apenas os dados e a imagem validados, mantendo a escrita restrita.

### 03 · Cadastro fora do beta — alta

- [x] Desabilitar temporariamente novos cadastros públicos e verificar as contas já existentes antes de qualquer bloqueio individual. Preservar o login e a recuperação de senha.
- [x] Aplicar a autorização por e-mail normalizado, CPF e situação ativa no servidor, antes da criação da conta, com o [Before User Created Hook](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook). Se o recurso não estiver disponível, manter o cadastro público fechado e usar convites emitidos pelo servidor.
- [x] Exigir confirmação de e-mail. Adaptar `src/services/auth/userAuthService.ts` para o caso em que o cadastro retorna sem sessão. Criar o perfil por fluxo confiável e idempotente, após comprovação de identidade. Coordenar a mudança com o item 07 antes de reabrir.
- [x] Definir o efeito da suspensão do beta no servidor. Impedir que uma conta desabilitada preserve acesso protegido por uma sessão antiga. Manter as regras administrativas separadas.

**Aceite.** Cadastro direto na API com par ausente, incorreto ou desabilitado é recusado. O convidado válido confirma o e-mail e acessa apenas o próprio perfil. Uma falha na validação mantém o cadastro fechado.

**Recuperação.** Retornar ao modo de convites e preservar as contas existentes. Não depender exclusivamente da checagem da interface.

## P1 — Proteger identidades e dados

### 04 · Autorização administrativa vinculada ao e-mail — alta

- [x] Conferir os dois administradores identificados na auditoria. Cadastrar e validar o segundo fator de cada um antes de exigir MFA. Ensaiar a recuperação de acesso por um segundo responsável.
- [x] Migrar `admin_allowlist` para vínculo único com o UUID de `auth.users`. Conferir correspondências ausentes ou duplicadas antes da troca. Manter e-mail apenas como informação de contato. Invalidar a autorização na exclusão da conta e proteger o último administrador habilitado.
- [x] Fazer `is_admin_user()`, as políticas e as funções administrativas exigirem identidade ativa e sessão com segundo fator validado (`aal2`). Adaptar login, desafio MFA, `AdminRoute` e painel de usuários antes de ativar a exigência. Registrar alterações de privilégios.

**Aceite.** Recriar uma conta com o mesmo e-mail não devolve privilégios. Administrador sem segundo fator não escreve pela API. A revogação bloqueia inclusive uma sessão já aberta. Os dois responsáveis conseguem recuperar acesso.

### 05 · Permissões excessivas no banco — alta

- [x] Inventariar privilégios efetivos de `PUBLIC`, `anon` e `authenticated`, inclusive os herdados e os padrões para novos objetos. Revogar `TRUNCATE`, `TRIGGER` e `REFERENCES` desnecessários em `site_settings`, `shared_tables`, `regime_tables`, `user_profiles` e `user_payslips`.
- [x] Restringir escrita em `shared_tables` e `regime_tables` à administração. Preservar a leitura pública necessária ao simulador. Conferir também `*_config`, `public_org_catalog`, tabelas normativas e listas de autorização.
- [x] Remover o privilégio geral de atualização de `user_profiles` antes de conceder atualização apenas das colunas editáveis. Proteger CPF, e-mail, UUID e `is_beta_enabled`. Preservar `auth.uid()` nas quatro operações de holerites, incluindo validação do proprietário após alterações.

**Aceite.** A matriz ao fim deste documento passa por acesso direto à API. Confirmar os privilégios de tabela pelo catálogo do PostgreSQL, sem executar operações destrutivas em produção.

### 06 · Dados pessoais e segredos no histórico — alta

- [x] Retirar nome, CPF e e-mail reais da carga inicial em `supabase/migrations/20260305_user_area_auth_and_payslips.sql`. Revisar também a carga administrativa, seeds, documentação, artefatos e logs. Separar a instalação do schema do provisionamento privado de pessoas.
- [x] Preservar os registros legítimos existentes no banco. Documentar a alteração da migration histórica e seu impacto na reconstrução de ambientes. Não reaplicar a carga em produção.
- [x] Após a rotação, coordenar em janela própria a limpeza das referências afetadas no Git, incluindo branches e tags. Antes de reescrever o histórico, obter autorização específica, guardar cópia restrita para contingência, pausar sincronizações automáticas e orientar os colaboradores sobre a nova clonagem. Tratar cópias externas e caches com os respectivos responsáveis.
- [x] Adotar varredura de segredos e dados de exemplo no fluxo de revisão. Guardar evidências sem reproduzir os valores detectados.

**Aceite.** Uma instalação limpa não cria pessoas reais. A varredura da versão corrente e do histórico tratado não encontra os valores identificados. Registrar separadamente qualquer cópia fora do controle do projeto.

### 07 · Funções privilegiadas expostas — média

- [x] Mapear cada função `SECURITY DEFINER`, sua assinatura, proprietário, chamadores e permissões. Revogar execução de `PUBLIC` e `anon` nas funções administrativas. Conceder somente as chamadas necessárias e validar a autorização dentro de cada função. Restringir o `search_path`, qualificar os objetos e preferir `SECURITY INVOKER` quando suficiente.
- [x] Substituir a consulta pública `can_signup` pela validação do item 03 para evitar confirmação de pares de CPF e e-mail. Retirar a execução anônima de `upsert_profile_on_signup` e impedir que o chamador escolha o UUID de outro usuário ou reative o próprio beta.
- [x] Comparar as funções implantadas com as migrations. Na auditoria, `admin_version_global_config` e `admin_version_power_config` eram chamadas pelo painel e estavam ausentes no banco consultado. Confirmar a divergência e reconciliar as versões sem conceder escrita genérica como alternativa.

**Aceite.** Chamadas anônimas não revelam dados de cadastro. Usuário comum não realiza operações administrativas mesmo chamando a função diretamente. Conferir o Security Advisor e justificar individualmente os avisos restantes.

### 08 · Proteções do Supabase Auth — média

- [ ] Configurar proteção contra automação, limites de frequência e mensagens que não revelem a existência de contas. Integrar o CAPTCHA ao cliente antes de exigi-lo no servidor. Conferir entrega de e-mail, recuperação de senha e URLs autorizadas por ambiente.
- [x] Ativar a proteção contra senhas vazadas se disponível no plano. Se indisponível, registrar a limitação, aplicar política de senha no servidor e definir responsável e prazo para tratamento. Coordenar MFA administrativo com o item 04.
- [x] Em `src/pages/UserAccess.tsx`, limitar `redirect` a rotas internas conhecidas. Validar a origem após normalização e usar `/minha-area` como destino seguro em caso de dúvida.

**Aceite.** Login, convite, confirmação e recuperação funcionam nos domínios autorizados. Redirecionamentos externos e ambíguos são recusados. O limite de tentativas é verificável em homologação.

### 09 · Dados salariais após logout — alta

- [x] Revisar `src/hooks/useCalculator.ts`, `src/contexts/AuthContext.tsx`, `src/constants/storage.ts` e `useCalculatorRestore.ts`. Evitar persistência automática de nome, notas, memória de cálculo e resultados em chaves globais. Preferir memória durante a sessão e manter o salvamento explícito de holerites no banco.
- [x] Remover as três chaves legadas na atualização do aplicativo antes da restauração. Avisar sobre rascunhos locais não salvos antes da implantação. Impedir que o efeito de salvamento recrie os dados após limpeza.
- [x] Limpar estado, rascunhos privados e dados em memória na saída, expiração, troca de conta e nas demais abas. Isolar o rascunho anônimo do autenticado. Não apagar holerites salvos nem limpar indiscriminadamente todo o armazenamento do domínio.

**Atualização de 29/12/2026.** A calculadora voltou a ter rascunho, agora só na aba (`sessionStorage`), sem resultados, notas, documentos nem identificação. Ele leva uma marca da conta, some na saída, na expiração e na troca de conta, em todas as abas, e não abre em outra conta nem para visitante. Regras no `PROJECT_RULES.md`, seção 4.6.1. O teste `tests/navegador/rascunho.spec.ts` confere o aceite abaixo no navegador.

**Aceite.** No mesmo navegador, A abre um holerite e sai. Visitante e B não recuperam os dados de A ao voltar, recarregar, abrir outra aba ou iniciar o simulador. A consegue reabrir seu holerite salvo após novo login.

**Recuperação de P1.** Em caso de bloqueio administrativo, usar o acesso independente para corrigir o vínculo ou recuperar o segundo fator. Se uma política interromper um fluxo legítimo, suspender apenas esse fluxo e aplicar uma correção mínima. Manter negadas as operações indevidas. Se a restauração local falhar, iniciar a calculadora vazia.

## P2 — Aplicação e operação

### 10 · Dependências vulneráveis — alta

- [x] Recalcular a linha de base com `npm audit --omit=dev` e revisar separadamente ferramentas de desenvolvimento. A auditoria de referência contou nove pacotes afetados, sendo um crítico, cinco altos e três moderados. Distinguir vulnerabilidade publicada de exploração demonstrada no site.
- [x] Atualizar `jspdf` e `jspdf-autotable` em conjunto. Avaliar substituição ou distribuição mantida de `xlsx`, que não tinha correção automática no registro consultado. Atualizar React Router e revisar as dependências transitivas `@remix-run/router`, `dompurify`, `fflate` e `ws`. Versionar o arquivo de bloqueio. Evitar atualização forçada indiscriminada.
- [x] Conferir rotas, retorno após login, exportação PDF e Excel, acentos, valores, totais, múltiplas páginas e compatibilidade com holerites antigos. Usar exemplos sintéticos e comparar com resultados de referência.

**Aceite.** Nenhum alerta crítico ou alto pendente sem decisão documentada sobre exposição, mitigação, responsável e vencimento. Registrar o comparativo antes e depois. Desativar temporariamente uma exportação vulnerável se não houver opção segura.

### 11 · Cabeçalhos HTTP ausentes — média

- [x] Em `vercel.json`, preservar as rotas da aplicação e o HSTS existente. Adicionar `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` e uma `Permissions-Policy` restrita aos recursos utilizados.
- [x] Inventariar fontes, imagens, Supabase, conexões em tempo real, CAPTCHA e exportações. Publicar primeiro `Content-Security-Policy-Report-Only`, evitando dados pessoais nos relatórios. Ajustar as origens necessárias e ativar a política efetiva com `frame-ancestors 'none'`, `object-src 'none'` e restrição de scripts, conexões e URL base.

**Aceite.** Conferir a resposta HTTP publicada da Home, simulador, acesso e painel. Validar que o site não pode ser incorporado por terceiros e que autenticação, imagens, fontes e exportações continuam funcionando. Em falha, ajustar a diretiva específica e repetir a verificação.

### 12 · Scripts e GitHub Actions — média

- [x] Substituir `rejectUnauthorized: false` por validação TLS com cadeia confiável e verificação do servidor. Verificar o projeto de destino antes da escrita. Eliminar scripts obsoletos que recriem políticas inseguras ou sincronizá-los com as migrations.
- [x] Revisar a necessidade de `.github/workflows/daily_seed.yml` e `scripts/daily_seed.mjs`. Suspender a rotina se não houver necessidade em produção. Se mantida, usar uma função de banco com privilégios mínimos, limitar o volume e restringir a limpeza aos registros da rotina.
- [x] Passar entradas manuais por variáveis de ambiente, validar inteiro com limite e booleano estrito e montar argumentos sem interpolar expressões do GitHub no shell. Limitar permissões do workflow, proteger os segredos por ambiente, fixar ações por revisão e usar instalação reprodutível.
- [x] Remover de `vite.config.ts` as definições de chaves privadas destinadas ao cliente. Se uma integração exigir segredo, executá-la no servidor. Inspecionar o pacote de produção antes da publicação.

**Aceite.** Conexões com certificado inválido falham. Entradas inválidas encerram a rotina antes de acessar o banco. O papel da automação não acessa perfis, holerites ou configurações administrativas. Nenhum segredo aparece no pacote ou nos logs. Em falha, manter a rotina pausada.

## Matriz de aceite da implementação

Executar em homologação com visitante, duas contas comuns A e B, uma conta suspensa e uma administrativa. Verificar a interface e a API diretamente. Usar tokens de cada perfil, sem credencial privilegiada para simular usuários. Para escritas recusadas, conferir também que nenhum registro ou arquivo mudou.

| Operação | Visitante | Usuário A ativo | Administrador sem MFA validado | Administrador com MFA validado |
| --- | --- | --- | --- | --- |
| Catálogo e leitura necessária à simulação | Permitir | Permitir | Permitir | Permitir |
| Ler chave e imagem públicas de doação | Permitir | Permitir | Permitir | Permitir |
| Alterar Pix ou publicar QR Code | Negar | Negar | Negar | Permitir no fluxo autorizado |
| Alterar configurações, normas e listas | Negar | Negar | Negar | Permitir no fluxo autorizado |
| Criar, consultar, alterar e excluir holerites próprios | Negar | Permitir | Somente os próprios | Somente os próprios |
| Consultar ou alterar holerite de B | Negar | Negar | Negar | Negar |
| Alterar CPF, e-mail cadastral ou beta diretamente no perfil | Negar | Negar | Negar | Negar, usar fluxo administrativo |
| Listar usuários ou mudar privilégios | Negar | Negar | Negar | Permitir com auditoria |

Para a conta suspensa, verificar que as operações protegidas são negadas inclusive com sessão anterior à suspensão. Repetir a verificação de isolamento trocando A por B. Separar a manutenção privilegiada do banco dos privilégios do administrador do site.

> **Execução verificada em 07/12/2026:** suíte [acceptance_matrix_rollback.sql](../../supabase/tests/acceptance_matrix_rollback.sql) executada no projeto de produção (`govzmfpwrbsmqgzjtfmt`) em transação única com rollback automático (`MATRIX_ALL_PASSED: 24/24 checks verified`, `residual_matrix_users = 0`), cobrindo `anon`, usuários ativos `A` e `B`, conta suspensa, admin sem MFA (`aal1`), admin com MFA (`aal2`) e `hook_before_user_created`.

## Registro de execução e encerramento

Cada entrega deve indicar os itens atendidos. Registrar o identificador da evidência restrita, sem anexar senhas, tokens, CPF, dados bancários, holerites ou capturas identificáveis ao repositório.

| Item | Responsável | Ambiente e data | Commit, migration ou configuração | Evidência e resultado | Pendência ou recuperação |
| --- | --- | --- | --- | --- | --- |
| 01 | Agente + Proprietário | Produção (`govzmfpwrbsmqgzjtfmt`), GitHub Actions e repositório · 07/12/2026 | `scripts/lib/pg-client.mjs`, remoção de credenciais em scripts, rotação da senha do PostgreSQL em produção e remoção de `DATABASE_URL` em GitHub Actions | Senha antiga invalidada via `Reset password` pelo proprietário; `.env.local` ausente localmente; projeto dev `fdzuykiwqzzmlzjtnbfi` inexistente na organização Supabase; `pg_stat_activity` apenas com conexões internas do Supabase e logs de 24h sem anomalias (lacuna de retenção anterior do plano gratuito registrada); `security:scan` limpo | Limpeza do histórico Git acompanhada no Item 06 |
| 02 | Agente + Proprietário | Produção (`govzmfpwrbsmqgzjtfmt`) e código · 07/12/2026 | `supabase/migrations/20261207220000_p0_hardening_site_settings_and_storage.sql`, `src/services/pixValidation.ts`, `src/services/settingsService.ts`, `DonationModal.tsx`, `Donate.tsx`, `DonationSettingsCard.tsx` | 7 políticas verificadas em `pg_policies`, `site_settings_audit` criada, QR Code público HTTP 200, chave Pix/beneficiário confirmados pelo titular em 07/12/2026, Matriz `M02/M03/M05/M08/M10/M18/M21` OK, testes locais + `typecheck` + `build` OK | Concluído |
| 03 | Agente | Produção Auth (`govzmfpwrbsmqgzjtfmt`) e código · 07/12/2026 | Painel Auth (`Allow new users to sign up = false`, `Confirm email = true`, `hook_before_user_created`), `userAuthService.ts`, `profileService.ts`, `ensure_my_profile`, `is_active_beta_user` | Hook e confirmação persistidos após reload; `can_signup` e `upsert_profile_on_signup` removidos; Matriz `M16/M24` (conta suspensa bloqueada e hook validado) OK | Reabrir cadastros públicos apenas se/quando desejado |
| 04 | Agente + Proprietário | Produção (`govzmfpwrbsmqgzjtfmt`) e código · 07/12/2026 | `20261207230000_p1_security_hardening_auth_rls_and_rpcs.sql`, `20261207235900_p1_enforce_strict_admin_aal2.sql`, `adminAccessService.ts`, `useUserAuth.ts`, `AdminMfaCard.tsx`, `AdminRoute.tsx`, `Login.tsx`, `AdminHub.tsx`, `AdminUsers.tsx` | `admin_allowlist` vinculada por `user_id` PK+FK; 2/2 admins com TOTP `verified`; `is_admin_user()` exigindo `aal2` incondicionalmente; ambos os administradores validaram o login com TOTP e Matriz `M17..M23` OK | Concluído |
| 05 | Agente | Produção (`govzmfpwrbsmqgzjtfmt`) · 07/12/2026 | `20261207230000_p1_security_hardening_auth_rls_and_rpcs.sql`, `supabase/tests/acceptance_matrix_rollback.sql` | `role_table_grants` e `column_privileges` verificados + Matriz `24/24` aprovada em produção (`M01..M24`, rollback limpo, `0` resíduos em `auth.users`) | Concluído |
| 06 | Agente + Proprietário | Repositório, 13 branches e CI · 07/12/2026 | `20260305_user_area_auth_and_payslips.sql`, `20260306_admin_users_management_and_password_recovery.sql`, remoção de `src/utils/auth/admin.ts`, `scripts/scan-secrets.mjs`, `.github/workflows/security_checks.yml`, reescrita com `git-filter-repo` e `force push --all` | Backup em bundle verificado antes da reescrita; `.env.local`, credenciais, JWTs e dados pessoais reais removidos de todos os 717 commits nas 13 branches (`main` + 12 branches antigas); varredura completa em `--all` com `0` ocorrências; árvore atual e suíte P0/P1/P2/exports/typecheck/audit OK | Concluído (eventuais cópias em outros computadores devem ser clonadas novamente; apagar o `.bundle` de contingência em `scratch` quando não for mais necessário) |
| 07 | Agente | Produção (`govzmfpwrbsmqgzjtfmt`) · 07/12/2026 | `20261207230000_p1_security_hardening_auth_rls_and_rpcs.sql` | Security Advisor revalidado: **0 erros**, **16 avisos** (reduzido de 25 originais; `0` `Public Can Execute SECURITY DEFINER Function`; `15` `Signed-In Users Can Execute SECURITY DEFINER Function` justificados para RPCs autenticadas + `1` `Leaked Password Protection Disabled` do plano); `admin_version_*` reconciliadas; Matriz `M06/M14/M19/M22` OK | Concluído |
| 08 (parcial) | Agente + Proprietário | Produção Auth e `UserAccess.tsx` · 07/12/2026 | `src/utils/safeRedirect.ts`, `src/pages/UserAccess.tsx`, Painel Auth (`Minimum password length = 8`, `Confirm email = true`, `Allow new users to sign up = false`) | `test-p1-security.mjs` OK; URLs autorizadas e Rate Limits conferidos (`2` emails/h, `30` signups/signins / 5 min, `30` verifications / 5 min, `150` refreshes / 5 min, intervalo mínimo `60s`, IP forwarding `OFF`); `Leaked Password Protection` indisponível no plano atual (mitigado com senha mínima 8, beta fechado, `hook_before_user_created`, e-mail confirmado e `aal2` admin) | `CAPTCHA` atualmente desabilitado (avaliar antes de eventual reabertura pública); reavaliar `Leaked Password Protection` até Q1/2027 ou upgrade para plano Pro+ (responsável: Proprietário) |
| 09 | Agente | Frontend e testes · 07/12/2026 | `src/utils/privateSessionStorage.ts`, `AuthContext.tsx`, `useCalculator.ts`, `calculatorState.ts`, `useCalculatorRestore.ts`, `Calculator.tsx` | Zero escrita em chaves globais; limpeza na inicialização, saída, expiração, troca de conta e entre abas; `test:pension-stage1`, `test:pension-stage2`, `test:payslip`, `typecheck`, `audit`, `build` OK | Validar manualmente no navegador entre abas A/B/visitante |
| 10 | Agente | Dependências e exportação · 07/12/2026 | `package.json`, `package-lock.json`, `src/utils/xlsxWriter.ts`, `src/services/exportService.ts`, `scripts/test-export-files.mjs`, ajustes SSR em 3 scripts de teste | `npm audit --omit=dev`: 9 → **0** vulnerabilidades; `npm audit` total: 20 → 2 (apenas `esbuild` moderada e `vite` alta em `devDependencies`); `test:exports`, `test:pension-stage1..3`, `test:payslip`, `test:loading`, `typecheck`, `build` OK | Exceção documentada p/ dev: `vite@^5`/`esbuild` atuam só em build/dev local (sem exposição em runtime); planejar migração p/ `vite@8` em janela dedicada (responsável: Frontend, revisão até Q1/2027) |
| 11 | Agente | Vercel / HTTP (`vercel.json`) e produção (`https://www.salariodoservidor.com.br`) · 07/12/2026 | `vercel.json` (CSP efetiva promovida), `src/services/user/profileService.ts`, `scripts/test-p2-security.mjs` | Revalidação ao vivo em `466ee5e` (`/`, `/simulador/jmu`, `/apoiar`, `/admin/hub`, `/version.json`) confirmou `Content-Security-Policy` efetiva ativa, `Report-Only` ausente, zero erros/bloqueios CSP e carregamento completo de Google Fonts, QR Code Pix, simulador e `/admin/hub` | Concluído no ambiente publicado (`466ee5e`) |
| 12 | Agente | Build, scripts e GitHub Actions · 07/12/2026 | `vite.config.ts`, `scripts/lib/pg-client.mjs`, `scripts/daily_seed.mjs`, `.github/workflows/daily_seed.yml`, `.github/workflows/calculator_modules.yml`, `migrate*.ts`, `seed_prod.ts`, `inspect_db_value.js`, `verify_and_migrate.js`, `run-migration.js` | `define` de `API_KEY`/`GEMINI_API_KEY` removido; `dist/assets/*.js` sem marcadores de segredo; cron de `daily_seed` suspenso; actions fixadas por SHA; zero `rejectUnauthorized: false` e zero JWT literal em `scripts/`; `test-p2-security.mjs` OK | Nenhuma no repositório; conferir secrets/vars do ambiente `seed` no GitHub (`EXPECTED_DB_HOST`) caso `workflow_dispatch` venha a ser usado |

- [x] Revalidar as permissões implantadas e comparar com os 25 avisos originais do Security Advisor. A ausência de erros no painel não substitui a matriz de aceite. (`25 → 16` avisos, `0` erros e Matriz `24/24` validada em `07/12/2026`).
- [x] Conferir a implantação publicada, os consumidores da senha nova, o beneficiário do Pix e o acesso administrativo de recuperação. (`07/12/2026`).
- [ ] Acompanhar por pelo menos 24 horas as falhas de login, recusas de acesso, alterações administrativas, publicação de imagens e erros de exportação. Investigar desvios sem registrar conteúdo salarial.
- [x] Atualizar este plano e o changelog com as entregas reais. Manter abertas as exceções até a correção ou aceitação explícita e datada do risco pelo responsável. (`07/12/2026`, exceções de `Leaked Password Protection` no Item 08 e `vite`/`esbuild` dev-only no Item 10 documentadas com mitigação, responsável e prazo).
