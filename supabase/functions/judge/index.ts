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
            { role: "system", content: `Summarize each person's side in a couple's quarrel.

STRICT RULES:
- side_a_summary: max 2 sentences, max 25 words total. Must end with a period.
- side_b_summary: max 2 sentences, max 25 words total. Must end with a period.
- Be neutral, factual, direct. No emojis. No dramatic language.
- NEVER truncate mid-sentence. If you can't fit it, write fewer words.` },
            { role: "user", content: storyContext }
          ],
          [{
            type: "function",
            function: {
              name: "summarize_stories",
              description: "Summarize both sides concisely",
              parameters: {
                type: "object",
                properties: {
                  side_a_summary: { type: "string", description: "Max 2 sentences, max 25 words total" },
                  side_b_summary: { type: "string", description: "Max 2 sentences, max 25 words total" },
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

      // Step 2: Partner perspective (Real Talk only)
      try {
        const args = await aiCall(LOVABLE_API_KEY,
          [
            { role: "system", content: `You are a calm relationship counselor. Write what the other partner might be thinking.

STRICT RULES:
- Output EXACTLY 1 sentence, maximum 20 words.
- The sentence must be complete — never truncate mid-word or mid-sentence.
- Be calm, honest, empathetic. No emojis. No bullet points. No headers.
- Write as a single plain sentence, not a list.` },
            { role: "user", content: storyContext }
          ],
          [{
            type: "function",
            function: {
              name: "other_half_perspective",
              description: "Generate 1 sentence about what the partner might be thinking",
              parameters: {
                type: "object",
                properties: {
                  perspective: { type: "string", description: "Exactly 1 complete sentence, max 20 words" },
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
    const quickSystemPrompt = `You are Verdikt, a calm and direct AI judge for couple's disagreements. This is QUICK SETTLE mode.

Rules:
- Be dry, direct, and slightly deadpan. Like a smart friend stating the obvious.
- No emojis. No dramatic metaphors.

Your job:
1. Overall percentage split (must total 100) — be decisive, not 50/50
2. Explanation: Write exactly 3 separate short sentences (not bullets). Each sentence is a standalone finding, max 15 words each.
3. Advice: Exactly 1 sentence, max 20 words. Write like a friend talking — casual, direct, no formal language. Must be a complete sentence ending with a period.
4. No category scores needed — return empty array

Be confident and understated.`;

    const realTalkSystemPrompt = `You are Verdikt, a fair and direct AI judge for couple's quarrels.

Rules for ALL text output:
- Be dry, direct, and understated. Like a calm, smart friend being honest.
- No emojis. No dramatic metaphors. No forced slang.
- NEVER truncate mid-sentence. Every output must end with a complete sentence and a period.

Your job:
1. Overall percentage split (must total 100)
2. Explanation: Write exactly 3 separate short sentences (not bullets, not a list). Each sentence is a standalone finding about the quarrel, max 15 words each. Separate sentences with newlines.
3. Advice: Exactly 1 sentence, max 20 words. Written like a friend talking — casual, direct, no formal language. Must end with a period.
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
              explanation: { type: "string", description: "Exactly 3 short sentences separated by newlines, each max 15 words" },
              advice: { type: "string", description: "Exactly 1 casual sentence, max 20 words, like a friend talking" },
              category_scores: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    topic: { type: "string", description: "Short topic name, 2-3 words" },
                    side_a_pct: { type: "number" },
                    side_b_pct: { type: "number" },
                    reason: { type: "string", description: "One sentence, max 12 words" },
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
