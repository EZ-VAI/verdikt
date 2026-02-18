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

    // First, summarize both stories
    const summaryResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: "You summarize stories from a couple's quarrel. Return a JSON object with side_a_summary and side_b_summary. Each summary should be 1-2 sentences capturing the core argument. Be concise and neutral."
          },
          {
            role: "user",
            content: `${caseData.side_a_name}'s story: ${caseData.side_a_story}\n\n${caseData.side_b_name}'s story: ${caseData.side_b_story}`
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "summarize_stories",
            description: "Summarize both sides of the quarrel",
            parameters: {
              type: "object",
              properties: {
                side_a_summary: { type: "string", description: "1-2 sentence summary of side A's story" },
                side_b_summary: { type: "string", description: "1-2 sentence summary of side B's story" },
              },
              required: ["side_a_summary", "side_b_summary"],
              additionalProperties: false,
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "summarize_stories" } },
      }),
    });

    let sideASummary = "";
    let sideBSummary = "";
    if (summaryResp.ok) {
      const summaryData = await summaryResp.json();
      try {
        const args = JSON.parse(summaryData.choices[0].message.tool_calls[0].function.arguments);
        sideASummary = args.side_a_summary;
        sideBSummary = args.side_b_summary;
      } catch { /* fallback */ }
    }

    // Now judge the quarrel
    const judgeResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are Judge Whiskers, a wise and adorable cat judge who settles couple's quarrels. You're fair, empathetic, and sprinkle in cat puns. 

Your job:
1. Analyze both sides fairly
2. Give a percentage split (must total 100) of who has a stronger case
3. Provide a detailed, balanced explanation using markdown
4. Give tailored relationship advice based on the specific issues

Be empathetic. Neither side is "wrong" - focus on understanding and communication.
If the explanation highlights communication breakdown, advise on active listening.
If it shows differing values, advise on respecting differences.
Be specific to the quarrel, not generic.`
          },
          {
            role: "user",
            content: `Judge this quarrel:\n\n${caseData.side_a_name}'s side: ${caseData.side_a_story}\n\n${caseData.side_b_name}'s side: ${caseData.side_b_story}`
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "deliver_judgment",
            description: "Deliver the judgment for the quarrel",
            parameters: {
              type: "object",
              properties: {
                side_a_percentage: { type: "number", description: "Percentage for side A (0-100)" },
                side_b_percentage: { type: "number", description: "Percentage for side B (0-100)" },
                explanation: { type: "string", description: "Detailed explanation in markdown with cat puns" },
                advice: { type: "string", description: "Tailored relationship advice in markdown, specific to the issues raised" },
              },
              required: ["side_a_percentage", "side_b_percentage", "explanation", "advice"],
              additionalProperties: false,
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "deliver_judgment" } },
      }),
    });

    if (!judgeResp.ok) {
      const errText = await judgeResp.text();
      console.error("AI error:", judgeResp.status, errText);
      
      if (judgeResp.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again shortly" }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (judgeResp.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits depleted" }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error("AI gateway error");
    }

    const judgeData = await judgeResp.json();
    const args = JSON.parse(judgeData.choices[0].message.tool_calls[0].function.arguments);

    const updateData = {
      side_a_summary: sideASummary,
      side_b_summary: sideBSummary,
      side_a_percentage: args.side_a_percentage,
      side_b_percentage: args.side_b_percentage,
      explanation: args.explanation,
      advice: args.advice,
      status: 'judged',
    };

    await supabase.from('cases').update(updateData).eq('id', caseId);

    return new Response(JSON.stringify(updateData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("judge error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
