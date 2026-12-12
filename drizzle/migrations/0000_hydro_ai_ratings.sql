CREATE TABLE public.hydro_rating_jobs (
 version text PRIMARY KEY,
 status text NOT NULL DEFAULT 'ready' CHECK (status IN ('ready','running','paused','complete')),
 pause_reason text,
 lease_token uuid,
 lease_until timestamptz,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.hydro_rating_jobs TO anon, authenticated;
GRANT ALL ON public.hydro_rating_jobs TO service_role;
ALTER TABLE public.hydro_rating_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read public rating progress" ON public.hydro_rating_jobs FOR SELECT TO anon, authenticated USING (true);
CREATE TABLE public.hydro_rating_items (
 version text NOT NULL REFERENCES public.hydro_rating_jobs(version),
 plant_id text NOT NULL,
 position integer NOT NULL,
 state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending','processing','done','failed')),
 ai_score numeric CHECK (ai_score >= 0 AND ai_score <= 100),
 explanation text,
 sources jsonb NOT NULL DEFAULT '[]'::jsonb,
 searches integer NOT NULL DEFAULT 0,
 credits numeric NOT NULL DEFAULT 0,
 completed_at timestamptz,
 PRIMARY KEY (version, plant_id)
);
CREATE INDEX hydro_rating_queue_idx ON public.hydro_rating_items(version, state, position);
GRANT SELECT ON public.hydro_rating_items TO anon, authenticated;
GRANT ALL ON public.hydro_rating_items TO service_role;
ALTER TABLE public.hydro_rating_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read public plant ratings" ON public.hydro_rating_items FOR SELECT TO anon, authenticated USING (true);
CREATE FUNCTION public.claim_hydro_ratings(p_version text, p_token uuid, p_resume boolean)
RETURNS SETOF public.hydro_rating_items LANGUAGE plpgsql SET search_path = public AS $$
DECLARE j public.hydro_rating_jobs;
BEGIN
 SELECT * INTO j FROM public.hydro_rating_jobs WHERE version = p_version FOR UPDATE;
 IF NOT FOUND OR j.status = 'complete' THEN RETURN; END IF;
 IF j.lease_until > now() THEN RETURN; END IF;
 IF EXISTS(SELECT 1 FROM public.hydro_rating_items WHERE version=p_version AND state='processing') THEN
  UPDATE public.hydro_rating_items SET state='failed', explanation='Avbruten körning med okänt utfall. Körs inte om automatiskt.' WHERE version=p_version AND state='processing';
  UPDATE public.hydro_rating_jobs SET status='paused',pause_reason='Okänt utfall efter avbruten körning. Granska innan du fortsätter.',lease_token=NULL,lease_until=NULL WHERE version=p_version;
  RETURN;
 END IF;
 IF j.status='paused' AND NOT p_resume THEN RETURN; END IF;
 IF j.pause_reason LIKE 'Åtkomst nekad%' OR j.pause_reason LIKE 'AI:n avböjde%' THEN RETURN; END IF;
 UPDATE public.hydro_rating_jobs SET status='running',pause_reason=NULL,lease_token=p_token,lease_until=now()+interval '30 minutes' WHERE version=p_version;
 RETURN QUERY WITH chosen AS (
 SELECT plant_id FROM public.hydro_rating_items WHERE version=p_version AND state='pending' ORDER BY position LIMIT 3
 ) UPDATE public.hydro_rating_items i SET state='processing' FROM chosen c WHERE i.version=p_version AND i.plant_id=c.plant_id RETURNING i.*;
END $$;
REVOKE ALL ON FUNCTION public.claim_hydro_ratings(text,uuid,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_hydro_ratings(text,uuid,boolean) TO service_role;
CREATE FUNCTION public.finish_hydro_rating(p_version text,p_token uuid,p_id text,p_score numeric,p_explanation text,p_sources jsonb,p_searches integer,p_credits numeric)
RETURNS boolean LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 PERFORM 1 FROM public.hydro_rating_jobs WHERE version=p_version AND lease_token=p_token AND status='running' FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 UPDATE public.hydro_rating_items SET state='done',ai_score=p_score,explanation=p_explanation,sources=p_sources,searches=p_searches,credits=p_credits,completed_at=now() WHERE version=p_version AND plant_id=p_id AND state='processing';
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.finish_hydro_rating(text,uuid,text,numeric,text,jsonb,integer,numeric) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.finish_hydro_rating(text,uuid,text,numeric,text,jsonb,integer,numeric) TO service_role;
CREATE FUNCTION public.hydro_rating_snapshot(p_version text) RETURNS jsonb LANGUAGE sql STABLE SET search_path=public AS $$
 SELECT jsonb_build_object(
 'status',coalesce((SELECT status FROM public.hydro_rating_jobs WHERE version=p_version),'idle'),
 'reason',(SELECT pause_reason FROM public.hydro_rating_jobs WHERE version=p_version),
 'total',count(*),'done',count(*) FILTER (WHERE state='done'),'failed',count(*) FILTER (WHERE state='failed'),
 'credits',coalesce(sum(credits),0),
 'scores',coalesce(jsonb_object_agg(plant_id,ai_score) FILTER (WHERE state='done' AND ai_score IS NOT NULL),'{}'::jsonb)
 ) FROM public.hydro_rating_items WHERE version=p_version;
$$;
REVOKE ALL ON FUNCTION public.hydro_rating_snapshot(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hydro_rating_snapshot(text) TO anon,authenticated,service_role;