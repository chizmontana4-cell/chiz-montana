DROP POLICY IF EXISTS "Admins manage albums" ON public.albums;
CREATE POLICY "Admins insert albums" ON public.albums
  FOR INSERT TO authenticated
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins update albums" ON public.albums
  FOR UPDATE TO authenticated
  USING (has_role((select auth.uid()), 'admin'::app_role))
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins delete albums" ON public.albums
  FOR DELETE TO authenticated
  USING (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Anyone can view published albums" ON public.albums
  USING (is_published OR has_role((select auth.uid()), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins manage events" ON public.events;
CREATE POLICY "Admins insert events" ON public.events
  FOR INSERT TO authenticated
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins update events" ON public.events
  FOR UPDATE TO authenticated
  USING (has_role((select auth.uid()), 'admin'::app_role))
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins delete events" ON public.events
  FOR DELETE TO authenticated
  USING (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Anyone can view published events" ON public.events
  USING (is_published OR has_role((select auth.uid()), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins manage news" ON public.news;
CREATE POLICY "Admins insert news" ON public.news
  FOR INSERT TO authenticated
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins update news" ON public.news
  FOR UPDATE TO authenticated
  USING (has_role((select auth.uid()), 'admin'::app_role))
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins delete news" ON public.news
  FOR DELETE TO authenticated
  USING (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Anyone can view published news" ON public.news
  USING (is_published OR has_role((select auth.uid()), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins manage photos" ON public.photos;
CREATE POLICY "Admins insert photos" ON public.photos
  FOR INSERT TO authenticated
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins update photos" ON public.photos
  FOR UPDATE TO authenticated
  USING (has_role((select auth.uid()), 'admin'::app_role))
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins delete photos" ON public.photos
  FOR DELETE TO authenticated
  USING (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Anyone can view published photos" ON public.photos
  USING (is_published OR has_role((select auth.uid()), 'admin'::app_role));

DROP POLICY IF EXISTS "Admins manage site_settings" ON public.site_settings;
CREATE POLICY "Admins insert site_settings" ON public.site_settings
  FOR INSERT TO authenticated
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins update site_settings" ON public.site_settings
  FOR UPDATE TO authenticated
  USING (has_role((select auth.uid()), 'admin'::app_role))
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
CREATE POLICY "Admins delete site_settings" ON public.site_settings
  FOR DELETE TO authenticated
  USING (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Anyone can view active settings" ON public.site_settings
  USING (is_singleton OR has_role((select auth.uid()), 'admin'::app_role));
