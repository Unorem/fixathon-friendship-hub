REVOKE SELECT ON public.hydro_rating_jobs FROM anon, authenticated;
GRANT SELECT(version,status,pause_reason,created_at) ON public.hydro_rating_jobs TO anon,authenticated;
CREATE FUNCTION public.release_hydro_rating_batch(p_version text,p_token uuid,p_error text DEFAULT NULL,p_id text DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 PERFORM 1 FROM public.hydro_rating_jobs WHERE version=p_version AND lease_token=p_token FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF p_error IS NOT NULL THEN
  UPDATE public.hydro_rating_items SET state='failed',explanation=p_error WHERE version=p_version AND plant_id=p_id AND state='processing';
  UPDATE public.hydro_rating_items SET state='pending' WHERE version=p_version AND state='processing';
  UPDATE public.hydro_rating_jobs SET status='paused',pause_reason=p_error,lease_token=NULL,lease_until=NULL WHERE version=p_version;
 ELSE
  UPDATE public.hydro_rating_jobs SET status=CASE WHEN EXISTS(SELECT 1 FROM public.hydro_rating_items WHERE version=p_version AND state='pending') THEN 'ready' ELSE 'complete' END,lease_token=NULL,lease_until=NULL WHERE version=p_version;
 END IF;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.release_hydro_rating_batch(text,uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.release_hydro_rating_batch(text,uuid,text,text) TO service_role;