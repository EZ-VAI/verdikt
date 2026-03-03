
-- Storage bucket for reaction images
INSERT INTO storage.buckets (id, name, public) VALUES ('reaction-images', 'reaction-images', true);

-- Allow anyone to view reaction images
CREATE POLICY "Reaction images are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'reaction-images');

-- Allow anyone to upload reaction images (no auth in this app)
CREATE POLICY "Anyone can upload reaction images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'reaction-images');

-- Allow anyone to update reaction images
CREATE POLICY "Anyone can update reaction images"
ON storage.objects FOR UPDATE
USING (bucket_id = 'reaction-images');

-- Allow anyone to delete reaction images
CREATE POLICY "Anyone can delete reaction images"
ON storage.objects FOR DELETE
USING (bucket_id = 'reaction-images');

-- Custom reaction images config table
CREATE TABLE public.reaction_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slot_index INTEGER NOT NULL CHECK (slot_index >= 0 AND slot_index <= 3),
  label TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (slot_index)
);

ALTER TABLE public.reaction_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view reaction images config"
ON public.reaction_images FOR SELECT USING (true);

CREATE POLICY "Anyone can insert reaction images config"
ON public.reaction_images FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update reaction images config"
ON public.reaction_images FOR UPDATE USING (true);

CREATE POLICY "Anyone can delete reaction images config"
ON public.reaction_images FOR DELETE USING (true);

-- Reactions table (replaces star feedback for verdict reactions)
CREATE TABLE public.verdict_reactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  case_id UUID NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  slot_index INTEGER NOT NULL CHECK (slot_index >= 0 AND slot_index <= 3),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.verdict_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view reactions"
ON public.verdict_reactions FOR SELECT USING (true);

CREATE POLICY "Anyone can add reactions"
ON public.verdict_reactions FOR INSERT WITH CHECK (true);

-- Enable realtime for reactions count
ALTER PUBLICATION supabase_realtime ADD TABLE public.verdict_reactions;
