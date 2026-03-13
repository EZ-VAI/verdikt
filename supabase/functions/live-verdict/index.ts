import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { transcript, nameA, nameB } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const systemPrompt = `You are Verdikt, an emotionally intelligent AI that analyzes live conversations between two people in a disagreement. You are fair, warm, and insightful. You never take sides harshly. Your analysis should feel thoughtful, calm, and mature.

The conversation is between "${nameA}" (Person A) and "${nameB}" (Person B).

IMPORTANT: The transcript may come from voice dictation, so expect informal language, filler words, slang, and messy grammar. Focus on the substance and meaning, not the polish.

Analyze the conversation and provide a structured verdict.`;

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
          { role: "user", content: `Here is the live conversation transcript:\n\n${transcript}\n\nAnalyze this conversation.` },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "live_verdict",
              description: "Return a structured analysis of the live conversation.",
              parameters: {
                type: "object",
                properties: {
                  personAMeans: {
                    type: "array",
                    items: { type: "string" },
                    description: `2-3 short sentences explaining what ${nameA} really means or wants. Each item is one bubble.`,
                  },
                  personBMeans: {
                    type: "array",
                    items: { type: "string" },
                    description: `2-3 short sentences explaining what ${nameB} really means or wants. Each item is one bubble.`,
                  },
                  mainConflict: {
                    type: "array",
                    items: { type: "string" },
                    description: "1-2 short sentences identifying the core conflict. Each item is one bubble.",
                  },
                  strongerOnFacts: {
                    type: "object",
                    properties: {
                      summary: { type: "string", description: "A balanced 2-3 sentence assessment of who has stronger factual backing. Be fair and calm." },
                      leader: { type: "string", description: "Either 'a', 'b', or 'balanced'" },
                    },
                    required: ["summary", "leader"],
                  },
                  winner: {
                    type: "object",
                    properties: {
                      personAPercent: { type: "number", description: "Percentage (0-100) of how right Person A is overall." },
                      personBPercent: { type: "number", description: "Percentage (0-100) of how right Person B is overall. Must sum to 100 with personAPercent." },
                      winnerSide: { type: "string", description: "Either 'a', 'b', or 'tie'" },
                      summary: { type: "string", description: "A warm, 1-2 sentence summary of the overall verdict, e.g. 'Both of you have valid points, but...' Be encouraging." },
                    },
                    required: ["personAPercent", "personBPercent", "winnerSide", "summary"],
                  },
                  emotionalTriggers: {
                    type: "array",
                    items: { type: "string" },
                    description: "2-4 short phrases identifying emotional triggers or pain points in the conversation.",
                  },
                  whatToSayNext: {
                    type: "array",
                    items: { type: "string" },
                    description: "2-3 actionable, emotionally mature response suggestions. Make them feel human and kind.",
                  },
                  tagsPersonA: {
                    type: "array",
                    items: { type: "string", enum: ["Fact-based", "Assumption", "Escalation point", "Repair opportunity"] },
                    description: "Tags that apply to Person A's statements.",
                  },
                  tagsPersonB: {
                    type: "array",
                    items: { type: "string", enum: ["Fact-based", "Assumption", "Escalation point", "Repair opportunity"] },
                    description: "Tags that apply to Person B's statements.",
                  },
                },
                required: ["personAMeans", "personBMeans", "mainConflict", "strongerOnFacts", "winner", "emotionalTriggers", "whatToSayNext", "tagsPersonA", "tagsPersonB"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "live_verdict" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited" }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required" }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("No tool call in response");

    const parsed = JSON.parse(toolCall.function.arguments);

    // Reshape for frontend
    const result = {
      personAMeans: parsed.personAMeans || [],
      personBMeans: parsed.personBMeans || [],
      mainConflict: parsed.mainConflict || [],
      strongerOnFacts: parsed.strongerOnFacts || { summary: "", leader: "balanced" },
      winner: parsed.winner || { personAPercent: 50, personBPercent: 50, winnerSide: "tie", summary: "" },
      emotionalTriggers: parsed.emotionalTriggers || [],
      whatToSayNext: parsed.whatToSayNext || [],
      tags: {
        personA: parsed.tagsPersonA || [],
        personB: parsed.tagsPersonB || [],
      },
    };

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("live-verdict error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
