ALTER TABLE public.tracks
  ADD COLUMN IF NOT EXISTS preview_start numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS preview_end numeric,
  ADD COLUMN IF NOT EXISTS video_url text,
  ADD COLUMN IF NOT EXISTS artist_name text;

ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS preview_start numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS preview_end numeric;

ALTER TABLE public.admin_security
  ADD COLUMN IF NOT EXISTS long_press_ms integer NOT NULL DEFAULT 3000,
  ADD COLUMN IF NOT EXISTS icon_position text NOT NULL DEFAULT 'hero';

UPDATE public.admin_security
SET code_hash = '05406a248fe53f75c497d5455c9ba03d:b77232127e6cb321b17c532809b6fbe13b62d2b4684ecebfd7f6d3b62368749ef7208eee2630b30471fce9297ee7814925334f1ae1309769cd17bea79fda47de',
    failed_attempts = 0,
    locked_until = NULL;