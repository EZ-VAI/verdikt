CREATE POLICY "Anyone can update transcript turns"
ON public.transcript_turns FOR UPDATE
USING (true)
WITH CHECK (true);