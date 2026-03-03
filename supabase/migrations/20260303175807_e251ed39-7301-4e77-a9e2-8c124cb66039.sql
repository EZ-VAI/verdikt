ALTER TABLE public.cases ADD COLUMN mode text NOT NULL DEFAULT 'real_talk';
ALTER TABLE public.cases ADD COLUMN topic text;