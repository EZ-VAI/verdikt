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
    const trueIntentLine = caseData.true_intent ? `\n\n[Private context - ${caseData.side_a_name}'s underlying need: "${caseData.true_intent}"]` : '';
    const storyContext = `${topicLine}${caseData.side_a_name}'s story: ${caseData.side_a_story}\n\n${caseData.side_b_name}'s story: ${caseData.side_b_story}${trueIntentLine}`;

    let otherHalfPerspective = "";
    let storyRecap = "";

    // Step 1: Generate story recap (unified factual timeline)
    try {
      const args = await aiCall(LOVABLE_API_KEY,
        [
          {
            role: "system",
            content: `You are a neutral narrator. Given both sides of a couple's quarrel, create a unified factual recap that:
- Presents ONLY the facts from both stories
- Organizes events into a clear chronological storyline
- Is objective — no judgment, no emotional language
- Keeps only the most important details
- Maximum 4-5 sentences total
- Write in third person using their names
- Must be complete sentences ending with periods
- No bullet points, no headers — just a clean paragraph`
          },
          { role: "user", content: storyContext }
        ],
        [{
          type: "function",
          function: {
            name: "generate_recap",
            description: "Generate a unified factual recap of both stories",
            parameters: {
              type: "object",
              properties: {
                recap: { type: "string", description: "4-5 sentence factual recap paragraph" },
              },
              required: ["recap"],
              additionalProperties: false,
            }
          }
        }],
        "generate_recap"
      );
      storyRecap = args.recap;
    } catch (e) {
      if ((e as Error).message === "RATE_LIMIT" || (e as Error).message === "CREDITS_DEPLETED") throw e;
    }

    if (!isQuick) {
      // Step 2: Partner perspective with true intent influence
      try {
        const intentContext = caseData.true_intent
          ? `\n\nIMPORTANT: Side A privately shared their true underlying need: "${caseData.true_intent}". Let this influence your understanding of what both partners might be feeling. Lean toward acknowledging this need.`
          : '';

        const args = await aiCall(LOVABLE_API_KEY,
          [
            {
              role: "system",
              content: `You are a calm relationship counselor. Write what each partner might truly be thinking and feeling, in short concise sentences.

STRICT RULES:
- Output 2-3 short sentences about what Partner A's other half might be thinking/feeling
- Be calm, honest, empathetic. No emojis. No bullet points. No headers.
- Write as plain sentences, concise and simple.
- Maximum 30 words total.${intentContext}`
            },
            { role: "user", content: storyContext }
          ],
          [{
            type: "function",
            function: {
              name: "other_half_perspective",
              description: "Generate concise sentences about what the partner might be thinking/feeling",
              parameters: {
                type: "object",
                properties: {
                  perspective: { type: "string", description: "2-3 short concise sentences, max 30 words total" },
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

    const realTalkSystemPrompt = `You are Verdikt, a fair and direct AI judge for couple's quarrels. This is a post-event retrospection tool — help couples reflect on what happened, not fight about it.

Rules for ALL text output:
- Be dry, direct, and understated. Like a calm, smart friend being honest.
- No emojis. No dramatic metaphors. No forced slang.
- NEVER truncate mid-sentence. Every output must end with a complete sentence and a period.
- Frame everything as reflection, not accusation. Help them see each other's point.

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
      story_recap: storyRecap,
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
