import { supabase } from "@/integrations/supabase/client";

const FREE_QUICK_SETTLE_PER_DAY = 2;
const FREE_REAL_TALK_PER_MONTH = 3;
const PREMIUM_TEST_OVERRIDE_KEY = 'paw-premium-test-override';

export function getPremiumTestOverride(): boolean | null {
  const raw = localStorage.getItem(PREMIUM_TEST_OVERRIDE_KEY);
  if (raw === null) return null;
  return raw === 'true';
}

export function setPremiumTestOverride(enabled: boolean) {
  localStorage.setItem(PREMIUM_TEST_OVERRIDE_KEY, String(enabled));
}

export async function checkPremiumStatus(userId: string): Promise<boolean> {
  const override = getPremiumTestOverride();
  if (override !== null) return override;

  const { data } = await supabase
    .from('profiles')
    .select('is_premium, premium_until')
    .eq('id', userId)
    .single();
  if (!data) return false;
  if (!(data as any).is_premium) return false;
  if ((data as any).premium_until && new Date((data as any).premium_until) < new Date()) return false;
  return true;
}

export async function getUsageToday(userId: string) {
  const today = new Date().toISOString().split('T')[0];
  const { data } = await supabase
    .from('usage_tracking')
    .select('*')
    .eq('user_id', userId)
    .eq('usage_date', today)
    .single();
  return data as any;
}

export async function getUsageThisMonth(userId: string) {
  const now = new Date();
  const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  const { data } = await supabase
    .from('usage_tracking')
    .select('*')
    .eq('user_id', userId)
    .gte('usage_date', firstOfMonth);
  
  const totalRealTalk = (data || []).reduce((sum: number, d: any) => sum + (d.real_talk_count || 0), 0);
  const todayData = (data || []).find((d: any) => d.usage_date === new Date().toISOString().split('T')[0]);
  return {
    quickSettleToday: todayData?.quick_settle_count || 0,
    realTalkThisMonth: totalRealTalk,
  };
}

export async function incrementUsage(userId: string, mode: 'quick' | 'real_talk') {
  const today = new Date().toISOString().split('T')[0];
  const { data: existing } = await supabase
    .from('usage_tracking')
    .select('*')
    .eq('user_id', userId)
    .eq('usage_date', today)
    .single();

  if (existing) {
    const field = mode === 'quick' ? 'quick_settle_count' : 'real_talk_count';
    await supabase
      .from('usage_tracking')
      .update({ [field]: ((existing as any)[field] || 0) + 1 } as any)
      .eq('id', (existing as any).id);
  } else {
    await supabase
      .from('usage_tracking')
      .insert({
        user_id: userId,
        usage_date: today,
        quick_settle_count: mode === 'quick' ? 1 : 0,
        real_talk_count: mode === 'real_talk' ? 1 : 0,
      } as any);
  }
}

export async function canUseMode(userId: string, mode: 'quick' | 'real_talk'): Promise<{ allowed: boolean; reason?: string }> {
  const isPremium = await checkPremiumStatus(userId);
  if (isPremium) return { allowed: true };

  const usage = await getUsageThisMonth(userId);
  if (mode === 'quick' && usage.quickSettleToday >= FREE_QUICK_SETTLE_PER_DAY) {
    return { allowed: false, reason: 'quick_limit' };
  }
  if (mode === 'real_talk' && usage.realTalkThisMonth >= FREE_REAL_TALK_PER_MONTH) {
    return { allowed: false, reason: 'real_talk_limit' };
  }
  return { allowed: true };
}

export { FREE_QUICK_SETTLE_PER_DAY, FREE_REAL_TALK_PER_MONTH };
