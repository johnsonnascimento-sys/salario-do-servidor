# Catálogo Declarativo de Órgãos (`supabase/catalogs/`)

Este diretório armazena as fichas curtas versionadas dos órgãos públicos exibidos na Home (`public_org_catalog`) e configurados em `public.org_config`.

## Estrutura de Diretórios

Cada órgão fica em uma ficha JSON única organizada por ramo/poder:

```text
supabase/catalogs/
  README.md
  pju/
    jmu.json
    cjf.json
    stf.json
    ...
  mpu/
    mpf.json
    ...
  legislativo/
    camara.json
    senado.json
    tcu.json
  executivo/
    agu.json
    rfb.json
    ...
  estadual/          # órgãos com sphere = "estadual"
    pmesp.json
    tjsp.json
```

O caminho `<branch>/<org_slug>.json` deve corresponder exatamente aos campos `branch` e `org_slug` da ficha.

## Contrato da Ficha Curta

Campos obrigatórios na raiz do JSON:

| Campo | Tipo | Regra |
| --- | --- | --- |
| `org_slug` | `string` | Identificador em `kebab-case` minúsculo; igual ao nome do arquivo sem `.json` |
| `org_name` | `string` | Nome completo oficial do órgão |
| `short_name` | `string` | Sigla ou rótulo curto exibido nos cards da Home |
| `power_name` | `string` | Nome da carreira/poder em `power_config` (`PJU`, `MPU`, `LEGISLATIVO`, `EXECUTIVO`, `MILITAR_SP`, `JUDICIARIO_SP`) |
| `sphere` | `string` | `'federal' \| 'estadual' \| 'distrital' \| 'municipal'` |
| `branch` | `string` | Igual à pasta pai (`pju`, `mpu`, `legislativo`, `executivo`, `estadual`, `distrital`, `municipal`) |
| `status` | `string` | `'active' \| 'beta' \| 'coming_soon' \| 'archived'` |
| `description` | `string \| null` | Descrição curta para o catálogo público |
| `display_order` | `number` | Inteiro `>= 0` para ordenação dentro de cada status |
| `configuration` | `object` | Overrides locais mínimos e `org_capabilities` |

### Governança de `configuration`

Conforme `PROJECT_RULES.md` (Seção 3), `org_config.configuration` deve conter **somente** exceções locais e `org_capabilities`. É proibido duplicar chaves pertencentes a `global_config` ou `power_config`, como:

- `ir_tables`, `pss_tables`, `tax_tables`, `deducao_dependente`
- `federal_max_basic_salary_reference`, `constitutional_ceiling_reference`, `penosidade_pay`
- `salary_tables`, `funcoes_tables`, `benefits`, `adjustment_schedule`, `career_catalog`

## Fluxo Híbrido (Git ↔ Painel Admin)

### 1. Validar fichas localmente

```bash
npm run catalog:validate
```

Valida schema, unicidade de `org_slug`, aderência pasta ↔ `branch` ↔ `power_name`, valores permitidos de `sphere`/`status`, ausência de chaves proibidas e formato de `configuration.org_capabilities`.

### 2. Enviar fichas para o Supabase (`catalog:push`)

Requer `SUPABASE_URL` (ou `VITE_SUPABASE_URL`) e `SUPABASE_SERVICE_ROLE_KEY`:

```bash
# Simulação segura sem alterar o banco
npm run catalog:push -- --dry-run

# Filtrar por ramo ou órgão específico
npm run catalog:push -- --branch=pju --dry-run
npm run catalog:push -- --slug=stf --dry-run

# Aplicar alterações no Supabase
npm run catalog:push
```

**Proteção contra sobrescrita destrutiva:** por padrão, órgãos já cadastrados no banco com `status = 'active'` (como `jmu` e `cjf`) **não** têm `configuration` nem `status` sobrescritos pelo `catalog:push` — apenas metadados divergentes são atualizados (`update_metadata_only`). Para sobrescrever integralmente um órgão `active`, passe `--force-active` explicitamente.

### 3. Exportar alterações do Painel Admin de volta para o Git (`catalog:pull`)

Quando metadados ou overrides de um órgão forem ajustados pelo Painel Admin (`/admin/org`), exporte o estado do banco para atualizar as fichas no Git:

```bash
# Exportar todo o catálogo
npm run catalog:pull

# Exportar um único órgão ou ramo
npm run catalog:pull -- --slug=jmu
npm run catalog:pull -- --branch=mpu
```

Depois revise o `git diff` em `supabase/catalogs/` e execute `npm run catalog:validate`.
