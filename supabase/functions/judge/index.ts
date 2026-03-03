import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const aiCall = async (LOVABLE_API_KEY: string, messages: any[], tools: any[], toolName: string) => {
  const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-3-flash-preview",
      messages,
      tools,
      tool_choice: { type: "function", function: { name: toolName } },
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    console.error("AI error:", resp.status, errText);
    if (resp.status === 429) throw new Error("RATE_LIMIT");
    if (resp.status === 402) throw new Error("CREDITS_DEPLETED");
    throw new Error("AI gateway error");
  }

  const data = await resp.json();
  return JSON.parse(data.choices[0].message.tool_calls[0].function.arguments);
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { caseId } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: caseData, error } = await supabase
      .from('cases')
      .select('*')
      .eq('id', caseId)
      .single();
    if (error || !caseData) throw new Error("Case not found");

    const isQuick = caseData.mode === 'quick';
    const topicLine = caseData.topic ? `Topic: ${caseData.topic}\n\n` : '';
    const storyContext = `${topicLine}${caseData.side_a_name}'s story: ${caseData.side_a_story}\n\n${caseData.side_b_name}'s story: ${caseData.side_b_story}`;

    let sideASummary = "";
    let sideBSummary = "";
    let otherHalfPerspective = "";

    if (!isQuick) {
      // Step 1: Summarize both stories (Real Talk only)
      try {
        const args = await aiCall(LOVABLE_API_KEY,
          [
            { role: "system", content: "Summarize stories from a couple's quarrel. Return side_a_summary and side_b_summary. Each: exactly 3 bullets. Each bullet is MAX 12 words. Use - for bullets. Be neutral, factual, and direct. No paragraphs. No emojis. No dramatic language." },
            { role: "user", content: storyContext }
          ],
          [{
            type: "function",
            function: {
              name: "summarize_stories",
              description: "Summarize both sides",
              parameters: {
                type: "object",
                properties: {
                  side_a_summary: { type: "string" },
                  side_b_summary: { type: "string" },
                },
                required: ["side_a_summary", "side_b_summary"],
                additionalProperties: false,
              }
            }
          }],
          "summarize_stories"
        );
        sideASummary = args.side_a_summary;
        sideBSummary = args.side_b_summary;
      } catch (e) {
        if ((e as Error).message === "RATE_LIMIT" || (e as Error).message === "CREDITS_DEPLETED") throw e;
      }

      // Step 2: Perspective (Real Talk only)
      try {
        const args = await aiCall(LOVABLE_API_KEY,
          [
            { role: "system", content: `Direct relationship counselor. Given both sides, write perspective using this EXACT format. Each bullet is ONE sentence, MAX 15 words. No paragraphs. No emojis. Be calm and honest, not dramatic.

**What they might be thinking**
- (3 short bullets)

**Where they might feel hurt**
- (3 short bullets)

**What they might need from you**
- (3 short bullets)` },
            { role: "user", content: storyContext }
          ],
          [{
            type: "function",
            function: {
              name: "other_half_perspective",
              description: "Generate perspective",
              parameters: {
                type: "object",
                properties: {
                  perspective: { type: "string" },
                },
                required: ["perspective"],
                additionalProperties: false,
              }
            }
          }],
          "other_half_perspective"
        );
        otherHalfPerspective = args.perspective;
      } catch (e) {
        if ((e as Error).message === "RATE_LIMIT" || (e as Error).message === "CREDITS_DEPLETED") throw e;
      }
    }

    // Step 3: Judge
    const quickSystemPrompt = `You are Verdikt, a calm and direct AI judge for couple's disagreements. This is QUICK SETTLE mode — keep it short and honest.

Rules:
- Be dry, direct, and slightly deadpan. Like a smart friend stating the obvious.
- No dramatic metaphors, no forced slang, no exaggerated expressions.
- No emojis in your text.
- Every bullet is ONE sentence, MAX 10 words.
- Use - for bullets. No paragraphs.

Your job:
1. Overall percentage split (must total 100) — be decisive, not 50/50
2. Explanation: Write 2-3 honest, matter-of-fact bullets about why this person has the stronger case
3. Advice: 1-2 practical suggestions, keep it grounded
4. No category scores needed for quick mode — return empty array

Be confident and understated. No trying to be funny.`;

    const realTalkSystemPrompt = `You are Verdikt, a fair and direct AI judge for couple's quarrels.

Rules for ALL text output:
- Be dry, direct, and understated. Like a calm, smart friend being honest.
- No dramatic metaphors, no forced slang, no exaggerated expressions, no emojis.
- Every bullet is ONE sentence, MAX 15 words.
- Use - for bullets. No paragraphs. No multi-sentence bullets.

Your job:
1. Overall percentage split (must total 100)
2. Explanation using ONLY bullets:
   **Key findings**
   - (3 bullets, each max 15 words)
   **Where each side is right**
   - (2-3 bullets, each max 15 words)
3. Advice: 3 actionable bullets, each max 15 words
4. Category scores: identify 3-5 specific topics from this quarrel. For each, give side_a and side_b percentages that total 100, and a one-sentence reason (max 12 words).

State things plainly. Neither side is fully wrong.`;

    const judgment = await aiCall(LOVABLE_API_KEY,
      [
        { role: "system", content: isQuick ? quickSystemPrompt : realTalkSystemPrompt },
        { role: "user", content: `Judge this quarrel:\n\n${storyContext}` }
      ],
      [{
        type: "function",
        function: {
          name: "deliver_judgment",
          description: "Deliver judgment with category breakdowns",
          parameters: {
            type: "object",
            properties: {
              side_a_percentage: { type: "number" },
              side_b_percentage: { type: "number" },
              explanation: { type: "string" },
              advice: { type: "string" },
              category_scores: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    topic: { type: "string", description: "Short topic name, 2-3 words" },
                    side_a_pct: { type: "number" },
                    side_b_pct: { type: "number" },
                    reason: { type: "string", description: "One sentence, max 12 words, explaining the score" },
                  },
                  required: ["topic", "side_a_pct", "side_b_pct", "reason"],
                },
                description: "3-5 categorical argument breakdowns (empty for quick mode)"
              },
            },
            required: ["side_a_percentage", "side_b_percentage", "explanation", "advice", "category_scores"],
            additionalProperties: false,
          }
        }
      }],
      "deliver_judgment"
    );

    const updateData = {
      side_a_summary: sideASummary,
      side_b_summary: sideBSummary,
      other_half_perspective: otherHalfPerspective,
      side_a_percentage: judgment.side_a_percentage,
      side_b_percentage: judgment.side_b_percentage,
      explanation: judgment.explanation,
      advice: judgment.advice,
      category_scores: judgment.category_scores,
      status: 'judged',
    };

    await supabase.from('cases').update(updateData).eq('id', caseId);

    return new Response(JSON.stringify(updateData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("judge error:", e);
    const msg = (e as Error).message;
    if (msg === "RATE_LIMIT") {
      return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again shortly" }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (msg === "CREDITS_DEPLETED") {
      return new Response(JSON.stringify({ error: "AI credits depleted" }), {
        status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ error: msg || "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
