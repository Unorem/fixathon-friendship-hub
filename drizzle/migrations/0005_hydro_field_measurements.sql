CREATE TABLE public.hydro_field_measurements (
 user_id uuid NOT NULL,
 plant_id text NOT NULL CHECK (length(plant_id) BETWEEN 1 AND 120),
 measured_on date NOT NULL,
 reference text NOT NULL CHECK (length(reference) BETWEEN 1 AND 1000),
 depth_m double precision NOT NULL CHECK (depth_m >= 0 AND depth_m <= 1000),
 velocity_ms double precision NOT NULL CHECK (velocity_ms >= 0 AND velocity_ms <= 100),
 velocity_share_pct double precision NOT NULL CHECK (velocity_share_pct >= 0 AND velocity_share_pct <= 100),
 zone_width_m double precision NOT NULL CHECK (zone_width_m > 0 AND zone_width_m <= 100000),
 zone_length_m double precision NOT NULL CHECK (zone_length_m > 0 AND zone_length_m <= 100000),
 low_water_confirmed boolean NOT NULL,
 duration_confirmed boolean NOT NULL,
 updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(user_id, plant_id)
);
GRANT SELECT, INSERT, UPDATE ON public.hydro_field_measurements TO authenticated;
GRANT ALL ON public.hydro_field_measurements TO service_role;
ALTER TABLE public.hydro_field_measurements ENABLE ROW LEVEL SECURITY;
CREATE POLICY field_read_own ON public.hydro_field_measurements FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY field_insert_own ON public.hydro_field_measurements FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY field_update_own ON public.hydro_field_measurements FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));