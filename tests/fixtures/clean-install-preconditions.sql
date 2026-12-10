-- TEST-ONLY data that production received outside supabase/migrations (manual seeds).
-- Minimal rows needed by guard clauses of later migrations; values are synthetic.
INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
VALUES ('PJU', 'adjustment_schedule', '{
  "0":{"date":"2025-02-01","percentage":0},
  "1":{"date":"2026-01-01","percentage":0},
  "2":{"date":"2026-07-01","percentage":0.08},
  "3":{"date":"2027-07-01","percentage":0.08},
  "4":{"date":"2028-07-01","percentage":0.08}
}'::jsonb, DATE '2025-01-01', NULL)
ON CONFLICT DO NOTHING;
INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
VALUES ('PJU', 'dailies_rules', '{}'::jsonb, DATE '2025-01-01', NULL),
       ('PJU', 'payroll_rules', '{}'::jsonb, DATE '2025-01-01', NULL)
ON CONFLICT DO NOTHING;
