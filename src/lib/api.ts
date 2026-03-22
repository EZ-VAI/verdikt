import { supabase } from "@/integrations/supabase/client";

const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1`;

export async function createCase(sideAName: string, mode: 'quick' | 'real_talk' = 'real_talk', topic?: string, userId?: string) {
  const insertData: any = { side_a_name: sideAName, status: 'waiting', mode, topic };
  if (userId) insertData.user_id = userId;
  const { data, error } = await supabase
    .from('cases')
    .insert(insertData)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function getCaseByToken(token: string) {
  const { data, error } = await supabase
    .from('cases')
    .select('*')
    .eq('share_token', token)
    .single();
  if (error) throw error;
  return data;
}

export async function getCaseById(id: string) {
  const { data, error } = await supabase
    .from('cases')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function submitStory(caseId: string, side: 'a' | 'b', story: string, name?: string) {
  const updateData: Record<string, string> = side === 'a'
    ? { side_a_story: story, ...(name ? { side_a_name: name } : {}) }
    : { side_b_story: story, ...(name ? { side_b_name: name } : {}) };

  const { data: currentCase } = await supabase
    .from('cases')
    .select('side_a_story, side_b_story')
    .eq('id', caseId)
    .single();

  const otherSideHasStory = side === 'a' ? currentCase?.side_b_story : currentCase?.side_a_story;
  if (otherSideHasStory) {
    (updateData as any).status = 'ready';
  }

  const { data, error } = await supabase
    .from('cases')
    .update(updateData)
    .eq('id', caseId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateCaseTopic(caseId: string, topic: string) {
  const { error } = await supabase
    .from('cases')
    .update({ topic } as any)
    .eq('id', caseId);
  if (error) throw error;
}

export async function updateCaseTrueIntent(caseId: string, trueIntent: string) {
  const { error } = await supabase
    .from('cases')
    .update({ true_intent: trueIntent } as any)
    .eq('id', caseId);
  if (error) throw error;
}

export async function requestJudgment(caseId: string, judgeId?: string, language?: string) {
  const updateData: any = { status: 'judging' };
  if (judgeId) updateData.judge_id = judgeId;
  await supabase.from('cases').update(updateData).eq('id', caseId);

  const resp = await fetch(`${FUNCTIONS_URL}/judge`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ caseId, language: language || 'en' }),
  });
  if (!resp.ok) throw new Error('Failed to get judgment');
  return resp.json();
}

export async function getWritingSuggestion(story: string) {
  const resp = await fetch(`${FUNCTIONS_URL}/suggest-writing`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ story }),
  });
  if (!resp.ok) throw new Error('Failed to get suggestions');
  return resp.json();
}

export async function reviewStory(story: string, userName?: string) {
  const resp = await fetch(`${FUNCTIONS_URL}/review-story`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ story, userName, mode: 'review' }),
  });
  if (!resp.ok) throw new Error('Failed to get review');
  return resp.json();
}

export async function reviewStoryWithSummary(story: string, userName?: string, topic?: string, trueIntent?: string) {
  const resp = await fetch(`${FUNCTIONS_URL}/review-story`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ story, userName, topic, trueIntent, mode: 'review_with_summary' }),
  });
  if (!resp.ok) throw new Error('Failed to get review');
  return resp.json();
}

export async function getPartnerPerspectiveGuess(story: string, userName?: string, trueIntent?: string) {
  const resp = await fetch(`${FUNCTIONS_URL}/review-story`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ story, userName, mode: 'partner_perspective', trueIntent }),
  });
  if (!resp.ok) throw new Error('Failed to get perspective');
  return resp.json();
}

export async function generateInviteSummary(story: string, topic?: string, trueIntent?: string) {
  const resp = await fetch(`${FUNCTIONS_URL}/review-story`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ story, topic, trueIntent, mode: 'invite_summary' }),
  });
  if (!resp.ok) throw new Error('Failed to get invite summary');
  return resp.json();
}

export async function submitFeedback(caseId: string, rating: number, suggestion?: string) {
  const { error } = await supabase
    .from('feedback')
    .insert({ case_id: caseId, rating, suggestion });
  if (error) throw error;
}

export async function getAllCases(userId?: string) {
  const { data, error } = await supabase
    .from('cases')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  if (userId) {
    return (data || []).filter((c: any) => c.user_id === userId);
  }
  return data || [];
}

export async function updateCaseAvatar(caseId: string, side: 'a' | 'b', avatarId: number) {
  const field = side === 'a' ? 'side_a_avatar' : 'side_b_avatar';
  const { error } = await supabase
    .from('cases')
    .update({ [field]: avatarId } as any)
    .eq('id', caseId);
  if (error) throw error;
}

export async function updateCaseInviteSummary(caseId: string, inviteSummary: string) {
  const { error } = await supabase
    .from('cases')
    .update({ invite_summary: inviteSummary } as any)
    .eq('id', caseId);
  if (error) throw error;
}

export async function updateCaseClarification(caseId: string, question: string, answer: string) {
  const { error } = await supabase
    .from('cases')
    .update({ clarification_question: question, clarification_answer: answer } as any)
    .eq('id', caseId);
  if (error) throw error;
}

export async function detectClarification(storyA: string, storyB: string, nameA?: string, nameB?: string, topic?: string) {
  const resp = await fetch(`${FUNCTIONS_URL}/review-story`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify({ storyA, storyB, nameA, nameB, topic, mode: 'detect_clarification' }),
  });
  if (!resp.ok) return { clarification_question: null };
  return resp.json();
}

export function subscribeToCaseChanges(caseId: string, callback: (payload: any) => void) {
  return supabase
    .channel(`case-${caseId}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'cases',
      filter: `id=eq.${caseId}`,
    }, callback)
    .subscribe();
}
