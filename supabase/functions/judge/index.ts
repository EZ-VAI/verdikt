import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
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

    const aiCall = async (messages: any[], tools: any[], toolName: string) => {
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

    // Step 1: Summarize both stories
    let sideASummary = "";
    let sideBSummary = "";
    try {
      const args = await aiCall(
        [
          { role: "system", content: "Summarize stories from a couple's quarrel. Return side_a_summary and side_b_summary. Each should be 2-3 concise bullet points in markdown (use - for bullets). Each bullet is one short sentence capturing a key point. Be neutral and factual." },
          { role: "user", content: `${caseData.side_a_name}'s story: ${caseData.side_a_story}\n\n${caseData.side_b_name}'s story: ${caseData.side_b_story}` }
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

    // Step 2: "What might the other half think?" perspective
    let otherHalfPerspective = "";
    try {
      const args = await aiCall(
        [
          { role: "system", content: `You are an empathetic relationship counselor. Given both sides of a couple's argument, write a structured "what your partner might be feeling" section using this exact markdown format:

**🧠 What they might be thinking**
- (2-3 single-sentence bullet points)

**💔 Where they might feel hurt**
- (2-3 single-sentence bullet points)

**🤝 What they might need from you**
- (2-3 single-sentence bullet points)

Be warm, non-judgmental. Each bullet is ONE short sentence. No paragraphs.` },
          { role: "user", content: `${caseData.side_a_name}'s side: ${caseData.side_a_story}\n\n${caseData.side_b_name}'s side: ${caseData.side_b_story}` }
        ],
        [{
          type: "function",
          function: {
            name: "other_half_perspective",
            description: "Generate what the other half might be thinking/feeling",
            parameters: {
              type: "object",
              properties: {
                perspective: { type: "string", description: "Markdown text about what each partner might be feeling" },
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

    // Step 3: Judge the quarrel
    const judgment = await aiCall(
      [
        { role: "system", content: `You are Verdikt, a fair and empathetic AI judge who settles couple's quarrels.

Your job:
1. Analyze both sides fairly
2. Give a percentage split (must total 100) of who has a stronger case
3. Provide an explanation using markdown bullet points — NOT paragraphs. Use this format:
   **⚖️ Key findings**
   - (3-4 bullet points, each one sentence)
   **✅ Where each side is right**
   - (2-3 bullets)
4. Give advice as 3-4 actionable bullet points (use - for bullets), each one sentence. Be specific to this quarrel, not generic.

Be empathetic. Neither side is fully "wrong" — focus on understanding and communication.` },
        { role: "user", content: `Judge this quarrel:\n\n${caseData.side_a_name}'s side: ${caseData.side_a_story}\n\n${caseData.side_b_name}'s side: ${caseData.side_b_story}` }
      ],
      [{
        type: "function",
        function: {
          name: "deliver_judgment",
          description: "Deliver the judgment",
          parameters: {
            type: "object",
            properties: {
              side_a_percentage: { type: "number" },
              side_b_percentage: { type: "number" },
              explanation: { type: "string" },
              advice: { type: "string" },
            },
            required: ["side_a_percentage", "side_b_percentage", "explanation", "advice"],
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
