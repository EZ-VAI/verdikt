
-- Add avatar columns for both sides
ALTER TABLE public.cases ADD COLUMN side_a_avatar integer DEFAULT 0;
ALTER TABLE public.cases ADD COLUMN side_b_avatar integer DEFAULT 0;
