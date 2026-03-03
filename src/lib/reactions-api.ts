import { supabase } from "@/integrations/supabase/client";

export interface ReactionImage {
  id: string;
  slot_index: number;
  label: string;
  image_url: string;
  created_at: string;
}

export async function getReactionImages(): Promise<ReactionImage[]> {
  const { data, error } = await supabase
    .from('reaction_images')
    .select('*')
    .order('slot_index');
  if (error) throw error;
  return (data || []) as ReactionImage[];
}

export async function upsertReactionImage(slotIndex: number, label: string, imageUrl: string) {
  const { data, error } = await supabase
    .from('reaction_images')
    .upsert({ slot_index: slotIndex, label, image_url: imageUrl }, { onConflict: 'slot_index' })
    .select()
    .single();
  if (error) throw error;
  return data as ReactionImage;
}

export async function deleteReactionImage(slotIndex: number) {
  const { error } = await supabase
    .from('reaction_images')
    .delete()
    .eq('slot_index', slotIndex);
  if (error) throw error;
}

export async function uploadReactionFile(file: File, slotIndex: number): Promise<string> {
  const ext = file.name.split('.').pop();
  const path = `slot-${slotIndex}.${ext}`;

  // Remove old file first (ignore errors)
  await supabase.storage.from('reaction-images').remove([path]);

  const { error } = await supabase.storage
    .from('reaction-images')
    .upload(path, file, { upsert: true, contentType: file.type });
  if (error) throw error;

  const { data } = supabase.storage.from('reaction-images').getPublicUrl(path);
  // Bust cache with timestamp
  return `${data.publicUrl}?t=${Date.now()}`;
}

export async function getReactionCounts(caseId: string): Promise<Record<number, number>> {
  const { data, error } = await supabase
    .from('verdict_reactions')
    .select('slot_index')
    .eq('case_id', caseId);
  if (error) throw error;
  const counts: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0 };
  (data || []).forEach((r: any) => {
    counts[r.slot_index] = (counts[r.slot_index] || 0) + 1;
  });
  return counts;
}

export async function addReaction(caseId: string, slotIndex: number) {
  const { error } = await supabase
    .from('verdict_reactions')
    .insert({ case_id: caseId, slot_index: slotIndex });
  if (error) throw error;
}
