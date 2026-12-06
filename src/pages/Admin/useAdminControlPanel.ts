import { useEffect, useMemo, useState } from 'react';
import { AdminService } from '../../services/admin/AdminService';
import { configService } from '../../services/config';
import { GlobalConfig, JsonObject, OrgConfigSummary, PowerConfig } from '../../types/admin';

export type Scope = 'global' | 'power' | 'org';
export type Mode = 'edit' | 'create' | 'version';

export type EditorState = {
  scope: Scope;
  mode: Mode;
  id?: string;
  config_key: string;
  valid_from: string;
  valid_to: string | null;
  config_value: JsonObject;
  power_name: string;
  org_slug: string;
  org_name: string;
  configuration: JsonObject;
};

export const today = () => new Date().toISOString().slice(0, 10);

export const COMMON_POWER_KEYS = [
  'benefits',
  'adjustment_schedule',
  'salary_bases',
  'aq_rules',
  'gratification_percentages',
  'dailies_rules',
  'payroll_rules',
  'career_catalog',
  'cj1_integral_base',
];

export const useAdminControlPanel = () => {
  const [scope, setScope] = useState<Scope>('power');
  const [globals, setGlobals] = useState<GlobalConfig[]>([]);
  const [powers, setPowers] = useState<PowerConfig[]>([]);
  const [orgs, setOrgs] = useState<OrgConfigSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOrgId, setLoadingOrgId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [powerFilter, setPowerFilter] = useState('PJU');
  const [keyFilter, setKeyFilter] = useState('');
  const [orgFilter, setOrgFilter] = useState('');

  const [editorOpen, setEditorOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editor, setEditor] = useState<EditorState>({
    scope: 'power',
    mode: 'create',
    config_key: '',
    valid_from: today(),
    valid_to: null,
    config_value: {},
    power_name: 'PJU',
    org_slug: '',
    org_name: '',
    configuration: {},
  });

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [g, p, o] = await Promise.all([
        AdminService.listGlobalConfigs(),
        AdminService.listPowerConfigs(),
        AdminService.listOrgConfigSummaries(),
      ]);
      setGlobals(g);
      setPowers(p);
      setOrgs(o);
    } catch (err) {
      setError((err as Error).message || 'Erro ao carregar dados do admin.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const powerNames = useMemo(
    () => Array.from(new Set(powers.map((p) => p.power_name))).sort(),
    [powers]
  );

  const filteredRows = useMemo(() => {
    if (scope === 'global') {
      return globals
        .filter((row) => row.config_key.toLowerCase().includes(keyFilter.toLowerCase()))
        .sort((a, b) => (a.config_key === b.config_key ? b.valid_from.localeCompare(a.valid_from) : a.config_key.localeCompare(b.config_key)));
    }

    if (scope === 'power') {
      return powers
        .filter((row) => (powerFilter ? row.power_name === powerFilter : true))
        .filter((row) => row.config_key.toLowerCase().includes(keyFilter.toLowerCase()))
        .sort((a, b) => {
          const k = `${a.power_name}/${a.config_key}`.localeCompare(`${b.power_name}/${b.config_key}`);
          return k === 0 ? b.valid_from.localeCompare(a.valid_from) : k;
        });
    }

    return orgs
      .filter((row) => `${row.org_slug} ${row.org_name}`.toLowerCase().includes(orgFilter.toLowerCase()))
      .sort((a, b) => a.org_slug.localeCompare(b.org_slug));
  }, [scope, globals, powers, orgs, keyFilter, powerFilter, orgFilter]);

  const openCreate = () => {
    setEditor({
      scope,
      mode: 'create',
      config_key: '',
      valid_from: today(),
      valid_to: null,
      config_value: {},
      power_name: powerFilter || powerNames[0] || 'PJU',
      org_slug: '',
      org_name: '',
      configuration: {},
    });
    setEditorOpen(true);
  };

  const openEdit = async (row: GlobalConfig | PowerConfig | OrgConfigSummary) => {
    if (scope === 'org') {
      const orgSummary = row as OrgConfigSummary;
      setLoadingOrgId(orgSummary.id);
      setError(null);
      try {
        const org = await AdminService.getOrgConfigById(orgSummary.id);
        if (!org) {
          setError('Órgão não encontrado.');
          return;
        }
        setEditor({
          scope: 'org',
          mode: 'edit',
          id: org.id,
          config_key: '',
          valid_from: today(),
          valid_to: null,
          config_value: {},
          power_name: org.power_name,
          org_slug: org.org_slug,
          org_name: org.org_name,
          configuration: org.configuration || {},
        });
        setEditorOpen(true);
      } catch (err) {
        setError((err as Error).message || 'Erro ao carregar configuração do órgão.');
      } finally {
        setLoadingOrgId(null);
      }
      return;
    }

    if (scope === 'global') {
      const g = row as GlobalConfig;
      setEditor({
        scope: 'global',
        mode: 'edit',
        id: g.id,
        config_key: g.config_key,
        valid_from: g.valid_from,
        valid_to: g.valid_to,
        config_value: g.config_value || {},
        power_name: '',
        org_slug: '',
        org_name: '',
        configuration: {},
      });
      setEditorOpen(true);
      return;
    }

    const p = row as PowerConfig;
    setEditor({
      scope: 'power',
      mode: 'edit',
      id: p.id,
      config_key: p.config_key,
      valid_from: p.valid_from,
      valid_to: p.valid_to,
      config_value: p.config_value || {},
      power_name: p.power_name,
      org_slug: '',
      org_name: '',
      configuration: {},
    });
    setEditorOpen(true);
  };

  const openVersionFromActive = (row: GlobalConfig | PowerConfig) => {
    const sameConfig = scope === 'global'
      ? globals.find((item) => item.config_key === row.config_key && item.valid_to === null)
      : powers.find((item) => item.power_name === (row as PowerConfig).power_name && item.config_key === row.config_key && item.valid_to === null);

    const src = sameConfig || row;
    if (scope === 'global') {
      const g = src as GlobalConfig;
      setEditor({
        scope: 'global',
        mode: 'version',
        config_key: g.config_key,
        valid_from: today(),
        valid_to: null,
        config_value: g.config_value || {},
        power_name: '',
        org_slug: '',
        org_name: '',
        configuration: {},
      });
    } else {
      const p = src as PowerConfig;
      setEditor({
        scope: 'power',
        mode: 'version',
        config_key: p.config_key,
        valid_from: today(),
        valid_to: null,
        config_value: p.config_value || {},
        power_name: p.power_name,
        org_slug: '',
        org_name: '',
        configuration: {},
      });
    }
    setEditorOpen(true);
  };

  const save = async () => {
    const confirmed = window.confirm('Essa alteracao impacta os calculos imediatamente. Deseja continuar?');
    if (!confirmed) return;

    setSaving(true);
    try {
      if (editor.scope === 'org') {
        await AdminService.upsertOrgConfig({
          id: editor.mode === 'edit' ? editor.id : undefined,
          org_slug: editor.org_slug,
          org_name: editor.org_name,
          power_name: editor.power_name,
          configuration: editor.configuration,
        });
      } else if (editor.scope === 'global') {
        if (editor.mode === 'version') {
          const current = globals.find((g) => g.config_key === editor.config_key && g.valid_to === null);
          if (current) {
            await AdminService.versionGlobalConfig({
              previous_id: current.id,
              config_key: editor.config_key,
              config_value: editor.config_value,
              valid_from: editor.valid_from,
              valid_to: editor.valid_to,
            });
          } else {
            await AdminService.upsertGlobalConfig({
              config_key: editor.config_key,
              config_value: editor.config_value,
              valid_from: editor.valid_from,
              valid_to: editor.valid_to,
            });
          }
        } else {
          await AdminService.upsertGlobalConfig({
            id: editor.mode === 'edit' ? editor.id : undefined,
            config_key: editor.config_key,
            config_value: editor.config_value,
            valid_from: editor.valid_from,
            valid_to: editor.valid_to,
          });
        }
      } else {
        if (editor.mode === 'version') {
          const current = powers.find(
            (p) =>
              p.power_name === editor.power_name &&
              p.config_key === editor.config_key &&
              p.valid_to === null
          );
          if (current) {
            await AdminService.versionPowerConfig({
              previous_id: current.id,
              power_name: editor.power_name,
              config_key: editor.config_key,
              config_value: editor.config_value,
              valid_from: editor.valid_from,
              valid_to: editor.valid_to,
            });
          } else {
            await AdminService.upsertPowerConfig({
              power_name: editor.power_name,
              config_key: editor.config_key,
              config_value: editor.config_value,
              valid_from: editor.valid_from,
              valid_to: editor.valid_to,
            });
          }
        } else {
          await AdminService.upsertPowerConfig({
            id: editor.mode === 'edit' ? editor.id : undefined,
            power_name: editor.power_name,
            config_key: editor.config_key,
            config_value: editor.config_value,
            valid_from: editor.valid_from,
            valid_to: editor.valid_to,
          });
        }
      }

      configService.clearCache();
      await loadAll();
      setEditorOpen(false);
    } catch (err) {
      alert((err as Error).message || 'Erro ao salvar.');
    } finally {
      setSaving(false);
    }
  };

  return {
    scope,
    setScope,
    loading,
    loadingOrgId,
    error,
    powerFilter,
    setPowerFilter,
    keyFilter,
    setKeyFilter,
    orgFilter,
    setOrgFilter,
    powerNames,
    filteredRows,
    editorOpen,
    setEditorOpen,
    editor,
    setEditor,
    saving,
    openCreate,
    openEdit,
    openVersionFromActive,
    save,
  };
};
