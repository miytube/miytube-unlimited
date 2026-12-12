CREATE TABLE public.obd_codes_cache (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,
  vehicle_slug text NOT NULL DEFAULT 'generic',
  vehicle_label text,
  title text NOT NULL,
  severity text NOT NULL CHECK (severity IN ('Low', 'Moderate', 'Critical')),
  requires_certified_shop boolean NOT NULL DEFAULT false,
  shop_verdict_reason text,
  diy_difficulty integer CHECK (diy_difficulty BETWEEN 1 AND 10),
  repair_component text,
  common_causes jsonb NOT NULL DEFAULT '[]'::jsonb,
  estimated_diy_cost text,
  estimated_shop_cost text,
  diagnostic_steps_markdown text,
  miytube_search_tag text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (code, vehicle_slug)
);

GRANT SELECT ON public.obd_codes_cache TO anon, authenticated;
GRANT ALL ON public.obd_codes_cache TO service_role;

ALTER TABLE public.obd_codes_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read saved code reports"
  ON public.obd_codes_cache FOR SELECT TO anon, authenticated USING (true);