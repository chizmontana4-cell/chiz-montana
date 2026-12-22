-- Evaluate auth.uid() once per statement in RLS policies instead of once per row.
ALTER POLICY "Admins can view login history" ON public.admin_login_events
  USING (has_role((select auth.uid()), 'admin'::app_role));

ALTER POLICY "Admins manage albums" ON public.albums
  USING (has_role((select auth.uid()), 'admin'::app_role))
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins manage events" ON public.events
  USING (has_role((select auth.uid()), 'admin'::app_role))
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins delete messages" ON public.messages
  USING (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins read messages" ON public.messages
  USING (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins update messages" ON public.messages
  USING (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins manage news" ON public.news
  USING (has_role((select auth.uid()), 'admin'::app_role))
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins manage photos" ON public.photos
  USING (has_role((select auth.uid()), 'admin'::app_role))
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins manage settings" ON public.site_settings
  USING (has_role((select auth.uid()), 'admin'::app_role))
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins can delete tracks" ON public.tracks
  USING (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins can insert tracks" ON public.tracks
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins can update tracks" ON public.tracks
  USING (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Users can view their own roles" ON public.user_roles
  USING ((select auth.uid()) = user_id);
ALTER POLICY "Admins can delete videos" ON public.videos
  USING (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins can insert videos" ON public.videos
  WITH CHECK (has_role((select auth.uid()), 'admin'::app_role));
ALTER POLICY "Admins can update videos" ON public.videos
  USING (has_role((select auth.uid()), 'admin'::app_role));
