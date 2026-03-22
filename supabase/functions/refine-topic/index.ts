import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
    const { topic, lang = "en" } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY not configured");
    }

    if (!topic || topic.trim().length === 0) {
      return new Response(JSON.stringify({ refined: topic }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const wordCount = topic.trim().split(/\s+/).length;
    const charCount = topic.trim().length;
    const isShort = wordCount <= 12 || charCount <= 60;

    const systemPrompt = lang === "zh"
      ? `你是一个帮助情侣总结争吵话题的助手。
${isShort
  ? "用户输入很短。用6-10个字重新表述，让它更清晰。严格只使用用户提到的内容，不要添加任何用户没说的细节或推断。不要加引号。"
  : "用户输入很长。生成一个4-5字的标题和1-2句话的摘要。严格基于用户原文，不要添加推断。返回JSON格式：{\"title\": \"...\", \"summary\": \"...\"}"}
保持口语化、活泼的语气。不要使用正式或治疗性的语言。`
      : `You are helping couples summarize their argument topics.
${isShort
  ? "The input is short. Rephrase it in 6-10 words to sound clearer. STRICT RULE: Only use what the user actually said. Do NOT add details, context, or inferences that weren't in the original input. No quotes."
  : "The input is long. Generate a punchy 4-5 word title and a 1-2 sentence summary. STRICT RULE: Only use what the user actually said. Do NOT add inferences. Return JSON: {\"title\": \"...\", \"summary\": \"...\"}"}
Keep it casual and punchy. No therapy-speak.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: topic },
        ],
      }),
    });

    if (!response.ok) {
      console.error("AI gateway error:", response.status);
      return new Response(JSON.stringify({ refined: topic }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim() || topic;

    // Try to parse as JSON for long inputs
    if (!isShort) {
      try {
        // Strip markdown code fences if present
        const cleaned = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
        const parsed = JSON.parse(cleaned);
        return new Response(JSON.stringify({
          title: parsed.title,
          summary: parsed.summary,
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch {
        // If JSON parsing fails, use content as refined text
        return new Response(JSON.stringify({ refined: content }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    return new Response(JSON.stringify({ refined: content }), {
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
