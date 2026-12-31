-- Rename legacy "Holerite" titles in public.user_payslips to "Contracheque"
-- while preserving updated_at ordering (temporarily disables trg_user_payslips_updated_at).
DO $$
DECLARE
  has_trigger boolean;
BEGIN
  IF to_regclass('public.user_payslips') IS NULL THEN
    RETURN;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM pg_trigger
    WHERE tgrelid = 'public.user_payslips'::regclass
      AND tgname = 'trg_user_payslips_updated_at'
      AND NOT tgisinternal
  ) INTO has_trigger;

  IF has_trigger THEN
    ALTER TABLE public.user_payslips DISABLE TRIGGER trg_user_payslips_updated_at;
  END IF;

  BEGIN
    UPDATE public.user_payslips
    SET title = regexp_replace(
      regexp_replace(
        regexp_replace(
          regexp_replace(
            regexp_replace(
              regexp_replace(title, '\mHOLERITES\M', 'CONTRACHEQUES', 'g'),
              '\mHOLERITE\M', 'CONTRACHEQUE', 'g'
            ),
            '\mHolerites\M', 'Contracheques', 'g'
          ),
          '\mHolerite\M', 'Contracheque', 'g'
        ),
        '\mholerites\M', 'contracheques', 'g'
      ),
      '\mholerite\M', 'contracheque', 'g'
    )
    WHERE title ~* '\mholerites?\M';
  EXCEPTION
    WHEN OTHERS THEN
      IF has_trigger THEN
        ALTER TABLE public.user_payslips ENABLE TRIGGER trg_user_payslips_updated_at;
      END IF;
      RAISE;
  END;

  IF has_trigger THEN
    ALTER TABLE public.user_payslips ENABLE TRIGGER trg_user_payslips_updated_at;
  END IF;
END $$;
