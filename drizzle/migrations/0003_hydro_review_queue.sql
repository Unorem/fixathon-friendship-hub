CREATE TABLE public.hydro_review_batches (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), operations jsonb NOT NULL, paused boolean NOT NULL DEFAULT false, reason text, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.hydro_review_operations (key text PRIMARY KEY, batch_id uuid NOT NULL REFERENCES public.hydro_review_batches(id), state text NOT NULL CHECK(state IN ('running','completed','paused')), run jsonb, reason text, started_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX hydro_review_operations_batch_idx ON public.hydro_review_operations(batch_id);
GRANT ALL ON public.hydro_review_batches, public.hydro_review_operations TO service_role;
ALTER TABLE public.hydro_review_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hydro_review_operations ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.claim_hydro_review(batch uuid, operation text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE b public.hydro_review_batches; o public.hydro_review_operations;
BEGIN
PERFORM pg_advisory_xact_lock(918346);
SELECT * INTO b FROM public.hydro_review_batches WHERE id = batch;
IF NOT FOUND OR NOT (b.operations ? operation) THEN RETURN jsonb_build_object('state','denied'); END IF;
IF b.paused THEN RETURN jsonb_build_object('state','paused','reason',b.reason); END IF;
SELECT * INTO o FROM public.hydro_review_operations WHERE key = operation;
IF FOUND THEN
IF o.state = 'completed' THEN RETURN jsonb_build_object('state','completed','run',o.run); END IF;
RETURN jsonb_build_object('state','paused','reason',COALESCE(o.reason,'En tidigare granskning har okänt utfall. Ingen automatisk omkörning.'));
END IF;
IF (SELECT count(*) FROM public.hydro_review_operations WHERE state = 'running' AND started_at > now() - interval '30 minutes') >= 3 THEN RETURN jsonb_build_object('state','paused','reason','Tre granskningar pågår redan. Försök igen när de är klara.'); END IF;
INSERT INTO public.hydro_review_operations(key,batch_id,state) VALUES(operation,batch,'running');
RETURN jsonb_build_object('state','claimed'); END; $$;
REVOKE ALL ON FUNCTION public.claim_hydro_review(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_hydro_review(uuid,text) TO service_role;
CREATE FUNCTION public.finish_hydro_review(batch uuid, operation text, result jsonb, failure text DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN
UPDATE public.hydro_review_operations SET state = CASE WHEN result IS NULL THEN 'paused' ELSE 'completed' END, run=result, reason=failure WHERE key=operation AND batch_id=batch AND state='running';
IF result IS NULL THEN UPDATE public.hydro_review_batches SET paused=true, reason=COALESCE(failure,'Granskningen kunde inte slutföras.') WHERE id=batch; END IF; END; $$;
REVOKE ALL ON FUNCTION public.finish_hydro_review(uuid,text,jsonb,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.finish_hydro_review(uuid,text,jsonb,text) TO service_role;