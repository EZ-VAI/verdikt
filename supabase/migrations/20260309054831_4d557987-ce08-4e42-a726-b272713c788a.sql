
ALTER TABLE public.cases
ADD COLUMN IF NOT EXISTS taunt_type text DEFAULT NULL,
ADD COLUMN IF NOT EXISTS taunt_seen boolean DEFAULT false;
