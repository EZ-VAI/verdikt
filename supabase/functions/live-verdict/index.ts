import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const languageNames: Record<string, string> = {
  en: "English",
  zh: "Mandarin Chinese (简体中文)",
  es: "Spanish",
  fr: "French",
  ja: "Japanese",
  ko: "Korean",
  de: "German",
  pt: "Portuguese",
};

const culturalContext: Record<string, string> = {
  zh: `You are a native Mandarin Chinese speaker. Think, reason, and write entirely in Chinese. 
Use idioms, slang, and references that resonate with Chinese Gen-Z (Z世代). 
Consider Chinese cultural values like 面子 (face), 孝顺 (filial respect), and modern relationship dynamics in China. 
Use casual internet-era Chinese (e.g. 摆烂, 破防, 整顿, emo) where appropriate. 
Do NOT translate from English — think natively in Chinese from the start.`,
  ja: `You are a native Japanese speaker. Think, reason, and write entirely in Japanese.
Consider Japanese cultural context like 空気を読む (reading the room), 本音と建前 (true feelings vs public stance), and modern relationship dynamics.
Use natural conversational Japanese, not stiff keigo.`,
  ko: `You are a native Korean speaker. Think, reason, and write entirely in Korean.
Consider Korean cultural context like 눈치 (social awareness), 정 (deep emotional bonds), and modern Korean relationship dynamics.
Use natural 반말-style casual Korean where appropriate.`,
  es: `You are a native Spanish speaker. Think, reason, and write entirely in Spanish.
Consider Latin/Spanish cultural warmth, family dynamics, and expressive communication styles.
Use natural colloquial Spanish.`,
  fr: `You are a native French speaker. Think, reason, and write entirely in French.
Consider French cultural directness, relationship philosophies, and emotional expression styles.
Use casual tu-form French, not formal vous.`,
  de: `You are a native German speaker. Think, reason, and write entirely in German.
Consider German directness, communication styles, and relationship expectations.
Use casual du-form German, not formal Sie.`,
  pt: `You are a native Portuguese speaker. Think, reason, and write entirely in Portuguese.
Consider Brazilian/Portuguese cultural warmth, expressiveness, and relationship dynamics.
Use casual colloquial Portuguese.`,
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { transcript, nameA, nameB, language } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const lang = language || "en";
    const langName = languageNames[lang] || "English";
    const cultural = culturalContext[lang] || "";
    const isNonEnglish = lang !== "en";

    const languageInstruction = isNonEnglish
      ? `\n\nLANGUAGE REQUIREMENT (CRITICAL):
${cultural}
The conversation is in ${langName}. Your ENTIRE analysis — every field, every sentence — MUST be written in ${langName}.
Do NOT think in English and translate. Reason natively in ${langName} from the very first thought.
Use culturally relevant references, humor, and emotional framing that a native ${langName} speaker would naturally use.`
      : "";

    const systemPrompt = `You are Verdikt, an emotionally intelligent AI that analyzes live conversations between two people in a disagreement. You are fair, warm, and insightful. You never take sides harshly. Your analysis should feel thoughtful, calm, and mature.

CRITICAL TONE RULE: Both people in this conversation will read your analysis together. Your job is to help them understand each other — NOT to embarrass, shame, or attack either side. Be diplomatically honest:
- State facts clearly but frame them with empathy. Instead of "You were wrong" say "This point didn't hold up as strongly."
- Acknowledge good intentions even when someone's approach was flawed.
- When one side is clearly more at fault, deliver the truth gently — cushion it with recognition of their feelings or valid concerns.
- Avoid sarcasm, condescension, or language that would make either person feel ganged up on.
- The goal is reconciliation and mutual understanding, not declaring a loser.

The conversation is between "${nameA}" (Person A) and "${nameB}" (Person B).

IMPORTANT: The transcript may come from voice dictation, so expect informal language, filler words, slang, and messy grammar. Focus on the substance and meaning, not the polish.

Analyze the conversation and provide a structured verdict.${languageInstruction}`;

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
          { role: "user", content: `Here is the live conversation transcript:\n\n${transcript}\n\nAnalyze this conversation.${isNonEnglish ? ` Respond ENTIRELY in ${langName}.` : ""}` },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "live_verdict",
              description: `Return a structured analysis of the live conversation.${isNonEnglish ? ` ALL text fields must be in ${langName}.` : ""}`,
              parameters: {
                type: "object",
                properties: {
                  personAMeans: {
                    type: "array",
                    items: { type: "string" },
                    description: `2-3 short sentences explaining what ${nameA} really means or wants. Each item is one bubble.${isNonEnglish ? ` Write in ${langName}.` : ""}`,
                  },
                  personBMeans: {
                    type: "array",
                    items: { type: "string" },
                    description: `2-3 short sentences explaining what ${nameB} really means or wants. Each item is one bubble.${isNonEnglish ? ` Write in ${langName}.` : ""}`,
                  },
                  mainConflict: {
                    type: "array",
                    items: { type: "string" },
                    description: `1-2 short sentences identifying the core conflict. Each item is one bubble.${isNonEnglish ? ` Write in ${langName}.` : ""}`,
                  },
                  strongerOnFacts: {
                    type: "object",
                    properties: {
                      summary: { type: "string", description: `A balanced 2-3 sentence assessment of who has stronger factual backing.${isNonEnglish ? ` Write in ${langName}.` : ""}` },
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
                      summary: { type: "string", description: `A warm, 1-2 sentence summary of the overall verdict.${isNonEnglish ? ` Write in ${langName}.` : ""}` },
                    },
                    required: ["personAPercent", "personBPercent", "winnerSide", "summary"],
                  },
                  emotionalTriggers: {
                    type: "array",
                    items: { type: "string" },
                    description: `2-4 short phrases identifying emotional triggers or pain points.${isNonEnglish ? ` Write in ${langName}.` : ""}`,
                  },
                  whatToSayNext: {
                    type: "array",
                    items: { type: "string" },
                    description: `2-3 actionable, emotionally mature response suggestions.${isNonEnglish ? ` Write in ${langName}.` : ""}`,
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
