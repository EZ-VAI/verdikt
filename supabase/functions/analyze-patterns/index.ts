import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userId, lang = "en", forceRefresh = false } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!LOVABLE_API_KEY || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error("Missing required environment variables");
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Fetch user's judged cases
    const { data: cases, error: casesError } = await supabase
      .from("cases")
      .select("topic, side_a_summary, side_b_summary, side_a_percentage, side_b_percentage, explanation, created_at")
      .eq("user_id", userId)
      .eq("status", "judged")
      .order("created_at", { ascending: true });

    if (casesError) throw casesError;

    const verdictCount = cases?.length || 0;

    if (verdictCount < 5) {
      return new Response(JSON.stringify({
        patterns: null,
        verdictCount,
        needsMore: 5 - verdictCount,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if we have cached patterns and if they're still valid
    if (!forceRefresh) {
      const { data: existing } = await supabase
        .from("couple_patterns")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (existing) {
        const lastAnalyzedCount = existing.verdict_count;
        // Only reanalyze every 5 verdicts
        if (verdictCount < lastAnalyzedCount + 5) {
          return new Response(JSON.stringify({
            patterns: existing.patterns,
            verdictCount,
            needsMore: 0,
          }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }
    }

    // Build analysis data (without raw stories for privacy)
    const analysisData = cases!.map(c => ({
      topic: c.topic,
      sideASummary: c.side_a_summary,
      sideBSummary: c.side_b_summary,
      percentageA: c.side_a_percentage,
      percentageB: c.side_b_percentage,
      ruling: c.explanation,
    }));

    const systemPrompt = lang === "zh"
      ? `你正在分析一对情侣的争吵历史。基于他们过去的争执，识别：

1. 模式（最多3个）：重复出现的冲突习惯。例如："你们中有一个人在情绪激动时总是沉默"，"你们一直在为家务吵架，但真正的问题是感觉不被重视"，"有一个人总是翻旧账来赢得新的争论"。写得像一个聪明的朋友，不是治疗师。

2. 导火索地图（最多2个）：真正引发争吵的是什么vs你们认为是什么引发的。例如："你们以为是为了洗碗吵架。实际上是因为觉得对方不在乎。"

3. 成长（最多1个）：随着时间推移有什么改善的地方。如果没有，跳过这部分。

规则：每点一句话。不要使用心理治疗术语。不要使用"动态"、"沟通模式"、"应对"这类词。语气像群聊里最聪明的那个人。即使有点刺也要诚实。

返回JSON格式：
{
  "patterns": ["...", "..."],
  "triggers": ["...", "..."],
  "growth": "..." 或 null
}`
      : `You are analyzing a couple's argument history. Based on their past disputes, identify:

1. PATTERNS (max 3): Recurring conflict habits. Examples: "One of you always shuts down when it gets emotional", "You keep fighting about chores but the real issue is feeling unappreciated", "One person brings up old arguments to win new ones". Write like a sharp friend, not a therapist.

2. TRIGGER MAP (max 2): What actually starts fights vs what you think starts them. Example: "You think you fight about dishes. You actually fight about feeling like the other person doesn't care."

3. GROWTH (max 1): One thing that's gotten better over time, if anything. If nothing, skip this.

Rules: One sentence per point. No therapy jargon. No words like "dynamic", "communication patterns", "navigating". Sound like the smartest person in the group chat. Be honest even if it stings.

Return JSON:
{
  "patterns": ["...", "..."],
  "triggers": ["...", "..."],
  "growth": "..." or null
}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: JSON.stringify(analysisData) },
        ],
      }),
    });

    if (!response.ok) {
      console.error("AI gateway error:", response.status);
      throw new Error("AI analysis failed");
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim();

    // Parse the JSON response
    let patterns;
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        patterns = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found");
      }
    } catch {
      console.error("Failed to parse patterns:", content);
      patterns = { patterns: [], triggers: [], growth: null };
    }

    // Upsert the patterns
    const { error: upsertError } = await supabase
      .from("couple_patterns")
      .upsert({
        user_id: userId,
        patterns,
        verdict_count: verdictCount,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: "user_id",
      });

    if (upsertError) console.error("Upsert error:", upsertError);

    return new Response(JSON.stringify({
      patterns,
      verdictCount,
      needsMore: 0,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
