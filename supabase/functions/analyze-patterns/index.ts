import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function logApiCall(functionName: string, mode?: string, model?: string) {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return;
  fetch(`${url}/rest/v1/api_call_logs`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify({ function_name: functionName, mode: mode || null, model: model || null }),
  }).catch(() => {});
}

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

1. 模式（最多3个）：重复出现的冲突习惯。语气温和但真诚，像一个关心你们的好朋友在提醒你们。不要指责任何一方，用"你们"而不是"Partner A/B"。例如："你们有时候在情绪上头的时候容易沉默，其实对方可能只是需要一个回应"，"家务的争吵背后，可能更多是想被对方看到付出"。

2. 导火索地图（最多2个）：真正引发争吵的是什么vs你们以为是什么。语气温柔地指出。例如："表面上是在争谁回复慢了，其实可能是想确认对方还在乎。"

3. 成长（最多1个）：随着时间推移有什么改善的地方。如果没有明显改善，可以鼓励一下。

规则：每点一到两句话。不要用心理治疗术语。语气像关心你们的好朋友，温和但真诚。不要用"Partner A"或"Partner B"，用"你们"或"其中一方"。

返回JSON格式：
{
  "patterns": ["...", "..."],
  "triggers": ["...", "..."],
  "growth": "..." 或 null
}`
      : `You are analyzing a couple's argument history. Based on their past disputes, identify:

1. PATTERNS (max 3): Recurring conflict habits. Be warm but honest, like a caring friend gently pointing things out. Don't blame either side — use "you both" or "one of you" instead of "Partner A/B". Examples: "When things get heated, one of you tends to go quiet — the other might just need to hear something, anything", "The chores argument keeps coming back, but it's probably more about wanting to feel appreciated."

2. TRIGGER MAP (max 2): What actually starts fights vs what you think starts them. Be gentle about it. Example: "On the surface it's about who texted back late. Underneath, it might be about wanting to know the other person still cares."

3. GROWTH (max 1): One thing that's gotten better over time. If nothing obvious, offer a small encouragement.

Rules: One to two sentences per point. No therapy jargon. No words like "dynamic", "communication patterns", "navigating". Sound like a caring, thoughtful friend — warm but real. Never use "Partner A" or "Partner B" — say "you both" or "one of you".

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

    logApiCall("analyze-patterns", null, "gemini-3-flash-preview");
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
