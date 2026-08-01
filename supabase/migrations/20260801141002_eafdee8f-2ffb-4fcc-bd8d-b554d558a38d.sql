ALTER TABLE public.admin_security
  ADD COLUMN IF NOT EXISTS admin_email text,
  ADD COLUMN IF NOT EXISTS gesture_hash text,
  ADD COLUMN IF NOT EXISTS ghost_icon text NOT NULL DEFAULT 'vinyl',
  ADD COLUMN IF NOT EXISTS inactivity_minutes integer NOT NULL DEFAULT 20;

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS profile_image_url text;

CREATE TABLE IF NOT EXISTS public.admin_login_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  success boolean NOT NULL DEFAULT false,
  detail text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.admin_login_events TO authenticated;
GRANT ALL ON public.admin_login_events TO service_role;

ALTER TABLE public.admin_login_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can view login history" ON public.admin_login_events;
CREATE POLICY "Admins can view login history"
  ON public.admin_login_events FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.site_settings (is_singleton) VALUES (true) ON CONFLICT DO NOTHING;
INSERT INTO public.admin_security (is_singleton) VALUES (true) ON CONFLICT DO NOTHING;