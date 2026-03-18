ALTER TABLE public.cases ADD COLUMN side_a_ready boolean NOT NULL DEFAULT false;
ALTER TABLE public.cases ADD COLUMN side_b_ready boolean NOT NULL DEFAULT false;