CREATE FUNCTION public.video_search_tags(public.uploaded_videos_public) RETURNS text LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$ SELECT array_to_string($1.tags, ' ') $$;
CREATE FUNCTION public.video_search_tags(public.music_videos) RETURNS text LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$ SELECT array_to_string($1.tags, ' ') $$;
GRANT EXECUTE ON FUNCTION public.video_search_tags(public.uploaded_videos_public), public.video_search_tags(public.music_videos) TO anon, authenticated, service_role;
NOTIFY pgrst, 'reload schema';