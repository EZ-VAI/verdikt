import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { story, userName, mode, trueIntent, topic, storyA, storyB, nameA, nameB } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    // Invite summary mode - concise but more specific
    if (mode === "invite_summary") {
      if (!story || story.length < 5) {
        return new Response(JSON.stringify({ invite_summary: "a disagreement" }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const contextParts = [
        topic ? `Topic: ${topic}` : null,
        trueIntent ? `What they really want: ${trueIntent}` : null,
        `Story: ${story}`,
      ].filter(Boolean).join("\n\n");

      const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: `Write one short invite summary for the other partner.
Summarize what the conflict is actually about in a way that feels specific and complete, based only on the provided context.
Mention the concrete issue, and if helpful, the emotional stake or what they want to resolve.
Keep it to 9 words or fewer.
No quotes. No punctuation. No emojis. No names. No vague fillers like "relationship issue" or "a disagreement" unless there is truly no detail.
Return ONLY the summary text.`
            },
            { role: "user", content: contextParts }
          ],
        }),
      });

      if (!resp.ok) throw new Error("AI gateway error");
      const data = await resp.json();
      const summary = data.choices[0].message.content.trim().replace(/^[["']|["']]$/g, '');

      return new Response(JSON.stringify({ invite_summary: summary }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Detect clarification mode — analyzes BOTH stories for vague references
    if (mode === "detect_clarification") {
      if (!storyA || !storyB) {
        return new Response(JSON.stringify({ clarification_question: null }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const contextParts = [
        topic ? `Topic: ${topic}` : null,
        `${nameA || "Person A"}'s side: ${storyA}`,
        `${nameB || "Person B"}'s side: ${storyB}`,
      ].filter(Boolean).join("\n\n");

      const resp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "system",
              content: `You are analyzing both sides of a couple's argument. Your ONLY job is to detect if BOTH sides reference the same specific thing (an event, a joke, a comment, an action) without either side explaining what it actually is — and knowing what it is would significantly change how a fair judgment is made.

Examples of vague references worth asking about:
- Both mention "the joke" but neither says what the joke was
- Both reference "what happened last weekend" without details
- Both talk about "the comment" without quoting it

Do NOT ask if:
- At least one side already explains the thing clearly enough
- The missing detail wouldn't change the verdict
- The stories are generally clear about what happened

If you detect a vague reference worth clarifying, return a SHORT, casual question. The tone should be like a curious friend — warm, not interrogating. One sentence max. Be specific about what's missing.

If both stories are clear enough, return null.

Return ONLY a JSON object: {"clarification_question": "your question here" } or {"clarification_question": null}`
            },
            { role: "user", content: contextParts }
          ],
        }),
      });

      if (!resp.ok) throw new Error("AI gateway error");
      const data = await resp.json();
      let content = data.choices[0].message.content.trim();
      // Strip markdown code fences if present
      content = content.replace(/^```json\s*/, '').replace(/\s*```$/, '');
      try {
        const parsed = JSON.parse(content);
        return new Response(JSON.stringify({ clarification_question: parsed.clarification_question || null }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } catch {
        return new Response(JSON.stringify({ clarification_question: null }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    if (!story || story.length < 20) {
      return new Response(JSON.stringify({ error: "Story too short" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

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

    if (mode === "partner_perspective") {
      const intentContext = trueIntent
        ? `\n\nIMPORTANT CONTEXT: The person writing this privately shared what they truly want: "${trueIntent}". Factor this into your analysis — lean toward understanding this underlying need when describing what the partner might be thinking, feeling, and needing. Reflect this intent gently in your response.`
        : '';

      const result = await aiCall(
        [
          {
            role: "system",
            content: `You are a direct, calm relationship counselor. Based on ONE person's side of a quarrel, infer what their partner might be thinking and feeling. Be honest, non-judgmental, and concise. No dramatic language, no emojis, no forced slang. Structure your response in markdown with these exact sections:

**What they might be thinking**
- 2-3 bullet points, each one sentence max

**Where they might feel hurt**
- 2-3 bullet points, each one sentence max

**What they might need from you**
- 2-3 bullet points, each one sentence max

Keep each bullet to ONE clear sentence. No paragraphs. Address the user in second person ("Your partner might...").${intentContext}`
          },
          { role: "user", content: `${userName || "This person"}'s side of the story:\n\n${story}` }
        ],
        [{
          type: "function",
          function: {
            name: "partner_perspective",
            description: "Generate what the partner might be thinking and feeling",
            parameters: {
              type: "object",
              properties: {
                perspective: { type: "string", description: "Markdown text about what the partner might be thinking/feeling and where they might feel wronged" },
              },
              required: ["perspective"],
              additionalProperties: false,
            }
          }
        }],
        "partner_perspective"
      );

      return new Response(JSON.stringify(result), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Default mode: review summary
    const result = await aiCall(
      [
        {
          role: "system",
          content: `You are a structured relationship analyst. Given someone's side of a quarrel, produce a systematic review that:
1. Organizes their input into a clear, logical narrative
2. Identifies specific pain points (concrete issues causing friction)
3. Highlights areas of emotional dissatisfaction (feelings of being unheard, disrespected, etc.)
4. Detects if the story references something specific but never explains what it actually is (e.g., "the joke was too mean" without saying what the joke was, or "what they did last week" without explaining what happened). If knowing this detail would significantly help judge the situation fairly, generate a short, casual clarification question. If the story is clear enough, leave clarification_question as null.

IMPORTANT: The input may come from voice dictation — it can be messy, rambling, repetitive, full of filler words ("like", "you know", "basically"), slang, or stream-of-consciousness. Your job is to cut through the noise and extract the real issues. Treat informal speech the same as polished writing — the substance matters, not the grammar.

Be neutral, empathetic, and precise. Use markdown formatting. Structure the output as:
- **Summary**: 2-3 sentence overview of the situation
- **Key Pain Points**: Bullet list of specific issues
- **Emotional Undertones**: What emotions are driving this conflict

The clarification question (if any) should be:
- Casual and warm, like a curious friend — NOT like an interrogation
- One sentence max
- Specific about what's missing (e.g., "Just curious — what was the joke about?" not "Can you provide more details?")
- Only ask if the missing detail would genuinely change how a fair judgment is made
Keep the entire review concise — no more than 200 words.`
        },
        { role: "user", content: `${userName || "This person"}'s story:\n\n${story}` }
      ],
      [{
        type: "function",
        function: {
          name: "review_story",
          description: "Generate a structured review of the story",
          parameters: {
            type: "object",
            properties: {
              summary: { type: "string", description: "2-3 sentence overview" },
              pain_points: {
                type: "array",
                items: { type: "string" },
                description: "List of specific pain points"
              },
              emotional_undertones: {
                type: "array",
                items: { type: "string" },
                description: "List of emotional themes driving the conflict"
              },
              clarification_question: {
                type: "string",
                description: "A casual, short question asking about a vague reference that would help judge fairly. Null if story is clear enough.",
              },
            },
            required: ["summary", "pain_points", "emotional_undertones"],
            additionalProperties: false,
          }
        }
      }],
      "review_story"
    );

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("review-story error:", e);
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
