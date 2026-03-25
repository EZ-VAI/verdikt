import { supabase } from '@/integrations/supabase/client';

const PROJECT_ID = import.meta.env.VITE_SUPABASE_PROJECT_ID;

async function adminFetch(action: string, params: Record<string, string> = {}, body?: any) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const url = new URL(`https://${PROJECT_ID}.supabase.co/functions/v1/admin-stats`);
  url.searchParams.set('action', action);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const res = await fetch(url.toString(), {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
      apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }

  return res.json();
}

export const adminApi = {
  getOverview: () => adminFetch('overview'),
  getUsers: (page = 0, search = '') => adminFetch('users', { page: String(page), search }),
  getCases: (page = 0, status = '', userId = '') =>
    adminFetch('cases', { page: String(page), ...(status && { status }), ...(userId && { user_id: userId }) }),
  getFeedback: (page = 0) => adminFetch('feedback', { page: String(page) }),
  getApiUsage: (days = 7) => adminFetch('api_usage', { days: String(days) }),
  addNote: (targetUserId: string, note: string) =>
    adminFetch('add_note', {}, { target_user_id: targetUserId, note }),
  flagCase: (caseId: string, reason: string) =>
    adminFetch('flag_case', {}, { case_id: caseId, reason }),
  resolveFlag: (flagId: string) => adminFetch('resolve_flag', {}, { flag_id: flagId }),
  addRole: (targetUserId: string, role: string) =>
    adminFetch('add_role', {}, { target_user_id: targetUserId, role }),
};
