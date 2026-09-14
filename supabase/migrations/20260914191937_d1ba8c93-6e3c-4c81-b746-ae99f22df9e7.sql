
ALTER TABLE public.albums ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;
ALTER TABLE public.photos ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;

DROP POLICY IF EXISTS "Anyone can view albums" ON public.albums;
CREATE POLICY "Anyone can view published albums"
ON public.albums FOR SELECT TO anon, authenticated
USING (is_published);

DROP POLICY IF EXISTS "Anyone can view photos" ON public.photos;
CREATE POLICY "Anyone can view published photos"
ON public.photos FOR SELECT TO anon, authenticated
USING (is_published);

DROP POLICY IF EXISTS "Anyone can view tracks" ON public.tracks;
CREATE POLICY "Anyone can view published tracks"
ON public.tracks FOR SELECT TO anon, authenticated
USING (is_published AND preview_end IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can view videos" ON public.videos;
CREATE POLICY "Anyone can view preview videos"
ON public.videos FOR SELECT TO anon, authenticated
USING (preview_end IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can view settings" ON public.site_settings;
CREATE POLICY "Anyone can view active settings"
ON public.site_settings FOR SELECT TO anon, authenticated
USING (is_singleton);

DROP POLICY IF EXISTS "Anyone can send a message" ON public.messages;
CREATE POLICY "Anyone can send a valid message"
ON public.messages FOR INSERT TO anon, authenticated
WITH CHECK (
  is_read = false
  AND kind IN ('booking', 'general', 'press', 'fan')
  AND char_length(btrim(name)) BETWEEN 1 AND 120
  AND char_length(email) BETWEEN 3 AND 254
  AND email ~* '^[^@\s]+@[^@\s.]+\.[^@\s]+$'
  AND (subject IS NULL OR char_length(subject) <= 200)
  AND char_length(btrim(body)) BETWEEN 1 AND 5000
);

DROP POLICY IF EXISTS "Public can read media" ON storage.objects;
CREATE POLICY "Public can read public media folders"
ON storage.objects FOR SELECT TO anon, authenticated
USING (
  bucket_id = 'media'
  AND (storage.foldername(name))[1] IN ('audio','videos','covers','thumbnails','photos','posters','news','brand')
);
