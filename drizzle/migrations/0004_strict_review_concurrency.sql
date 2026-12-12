CREATE OR REPLACE FUNCTION public.claim_hydro_review(batch uuid, operation text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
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
IF (SELECT count(*) FROM public.hydro_review_operations WHERE state = 'running') >= 3 THEN RETURN jsonb_build_object('state','paused','reason','Tre granskningar pågår redan. Försök igen när de är klara.'); END IF;
INSERT INTO public.hydro_review_operations(key,batch_id,state) VALUES(operation,batch,'running');
RETURN jsonb_build_object('state','claimed'); END; $$;