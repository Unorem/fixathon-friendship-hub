ALTER TABLE public.hydro_rating_jobs ADD COLUMN is_public boolean NOT NULL DEFAULT false;
UPDATE public.hydro_rating_jobs SET is_public = true WHERE version = 'survey-v1-d2321b6393fa-astra';
ALTER POLICY "Read public rating progress" ON public.hydro_rating_jobs TO anon, authenticated USING (is_public = true);
COMMENT ON COLUMN public.hydro_rating_jobs.is_public IS 'Public progress must be explicitly published by the authenticated bulk-run start handler; future jobs are private by default.';