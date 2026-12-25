BEGIN;

LOCK TABLE public.editions IN SHARE ROW EXCLUSIVE MODE;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.editions WHERE slug = 'n26') THEN
    RAISE EXCEPTION 'N26 must be installed before setting the default edition';
  END IF;
END
$$;

-- Clear the old default before setting the new one, per the unique partial index.
UPDATE public.editions SET is_current = false WHERE is_current AND slug <> 'n26';
UPDATE public.editions SET is_current = true WHERE slug = 'n26' AND NOT is_current;

COMMIT;
