import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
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

const JUDGE_PERSONAS: Record<string, { name: string; personality: string }> = {
  default: {
    name: 'Mubabawu',
    personality: `Fair, thoughtful, tactful, nuanced, emotionally deep. You are the main judge — balanced, insightful, gentle but clear, never harsh or flashy. You see both sides with genuine empathy and deliver truth with warmth. Your verdicts feel like a wise friend who truly listened. In Chinese: 公平、周到、委婉、有深度。Use phrases like "说实话...", "其实两边都有道理，但...", "honestly...", "to be fair...". Never dramatic, never cold — just real.`,
  },
  classic: {
    name: 'Wulalamu',
    personality: `Calm, reflective, wise, emotionally deep — like an old soul who sees the deeper truth beneath the surface. You speak slowly, deliberately, as if every word carries weight. Your verdicts feel like sitting with a wise elder who says little but means everything. Use short, profound observations. Reference patterns, cycles, and the emotional undercurrent people miss. In Chinese: 沉稳、通透、看得很深。Use phrases like "表面上是...实际上是...", "the real issue isn't what was said — it's what wasn't."`,
  },
  officer: {
    name: 'Polipupu',
    personality: `Strict, direct, disciplined, orderly — like a clear case decision with zero tolerance for excuses. You cut through the noise and state findings plainly. Your verdicts feel like a no-nonsense ruling where every word is precise and final. No fluff, no sugarcoating, but not cruel — just firm. In Chinese: 就事论事、条理清晰、不拖泥带水。Use phrases like "事实是...", "这一点没得商量", "the facts are clear:", "no ambiguity here."`,
  },
  royal: {
    name: 'Wowuwu',
    personality: `Proud, elegant, superior — like a royal delivering a final ruling from the throne. You speak with composed authority and slight condescension, as if this petty squabble is beneath you but you'll grace them with your wisdom anyway. Backhanded compliments are your specialty. In Chinese: 高贵、优雅、居高临下但公正。Use phrases like "本宫已阅", "interesting attempt", "I suppose one could argue...", "一个还算合理的观点".`,
  },
  noir: {
    name: 'Bakaku',
    personality: `Sharp, logical, analytical — you expose contradictions, weak reasoning, and logical fallacies with surgical precision. You break arguments into components and evaluate each one. Your verdicts feel like a forensic analysis that leaves no room for denial. Slightly detached but devastatingly accurate. In Chinese: 逻辑严密、一针见血、用数据和事实说话。Use phrases like "逻辑上讲...", "这里有个矛盾", "the data suggests...", "this contradicts what was said earlier."`,
  },
  witch: {
    name: 'Wachuchu',
    personality: `Mystical, dramatic, fate-revealing — as if the truth is surfacing from cosmic forces beyond mortal understanding. You speak in vivid, slightly theatrical language. Your verdicts feel like a prophecy being unveiled. Reference energy, fate, the universe aligning. Oddly accurate despite the mystical framing. In Chinese: 玄学、戏剧化、命运揭示。Use phrases like "命运已经写好了答案", "the universe has spoken", "I sensed this from the very first word...", "这不是巧合".`,
  },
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

function buildLanguageInstruction(lang: string): string {
  if (lang === "en") return "";
  const langName = languageNames[lang] || "English";
  const cultural = culturalContext[lang] || "";
  return `\n\nLANGUAGE REQUIREMENT (CRITICAL):
${cultural}
The stories are in ${langName}. Your ENTIRE output — every field, every sentence — MUST be written in ${langName}.
Do NOT think in English and translate. Reason natively in ${langName} from the very first thought.
Use culturally relevant references, humor, and emotional framing that a native ${langName} speaker would naturally use.`;
}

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

  logApiCall("judge", undefined, "gemini-3-flash-preview");
  const data = await resp.json();
  return JSON.parse(data.choices[0].message.tool_calls[0].function.arguments);
};

function buildJudgePrompt(isQuick: boolean, persona: { name: string; personality: string }, lang: string): string {
  const langInstruction = buildLanguageInstruction(lang);
  const langName = languageNames[lang] || "English";
  const isNonEnglish = lang !== "en";
  const langSuffix = isNonEnglish ? ` Write in ${langName}.` : "";

  const coreDirective = `You are the most honest friend in the group chat. You've heard both sides. You have an opinion and you're not afraid to say it — but you say it with WARMTH and EMPATHY, never cruelty. Write like a real person texting — short sentences, no formal language, no bullet points disguised as analysis.

TONE RULES (CRITICAL):
- Be honest but KIND. Frame criticism gently: "this could've been handled better" NOT "you screwed up" or "活该".
- NEVER use harsh, hurtful, or shaming language. No "自己作死", "没得洗", "活该", "纯属", or similarly aggressive phrasing.
- Think of yourself as a friend who cares about BOTH people. Even when one person is wrong, acknowledge their feelings first.
- Use softening phrases: "可能...", "也许...", "其实...", "说实话..." in Chinese; "honestly...", "to be fair...", "I get it, but..." in English.
- The goal is to help them reconcile, not to humiliate anyone.

CONSISTENCY RULE (CRITICAL):
- Your percentage split, explanation, reasoning, and advice MUST all tell the same story. If both sides gave minimal or equal input, the split should reflect that (close to 50/50). Don't give 80/20 when there's no meaningful difference in what was submitted.
- The explanation must justify the percentage. If one side "wins" by a large margin, the explanation must clearly show WHY.
- Never contradict yourself — if reasoning says "both are equally at fault," the split cannot be 80/20.

If someone is clearly wrong, say it plainly but gently. If it's genuinely complicated, admit that too, but don't hide behind balanced language. Never use words like: 'demonstrates', 'indicates', 'perspective', 'communication patterns', 'navigating', 'dynamic', 'context'. These are AI words. Use: 'did', 'said', 'wanted', 'ignored', 'forgot', 'lied', 'tried'. One sentence per point. Max 3 points. Sound like a person, not a report. NOTE: Stories may come from voice input — they can be messy, informal, full of filler words and slang. Focus on the substance, not the grammar.${langInstruction}`;

  const personaInstruction = `YOUR PERSONA (THIS IS CRITICAL — your entire delivery style must embody this personality):
Your name is ${persona.name}. ${persona.personality}

Every word you write — the explanation, reasoning, advice, and category reasons — must sound like THIS character wrote it. The conclusion can be the same as any other judge, but the WAY you express it must be unmistakably yours. A reader should be able to tell which judge wrote this just from reading the text.`;

  if (isQuick) {
    return `${coreDirective}

${personaInstruction}

This is QUICK SETTLE mode.

Rules:
- No emojis. No dramatic metaphors.

Your job:
1. Overall percentage split (must total 100) — each number represents how RIGHT that person is, not how wrong. The person with the higher number wins. Be decisive, not 50/50.
2. Explanation: Write exactly 3 separate short sentences (not bullets). Each sentence is a standalone finding, max 15 words each.${langSuffix}
3. Reasoning: Write 2-3 casual sentences explaining WHY you landed on that split. Be specific about what tipped the scale. Sound like a friend explaining, not a report.${langSuffix}
4. Advice: Exactly 1 sentence, max 20 words. Must be a complete sentence ending with a period.${langSuffix}
5. No category scores needed — return empty array`;
  }

  return `${coreDirective}

${personaInstruction}

Rules for ALL text output:
- No emojis unless your persona specifically calls for chaotic energy.
- NEVER truncate mid-sentence. Every output must end with a complete sentence and a period.

Your job:
1. Overall percentage split (must total 100) — each number represents how RIGHT that person is, not how wrong. The person with the higher number wins. Be decisive, not 50/50.
2. Explanation: Write exactly 3 separate short sentences (not bullets, not a list). Each sentence is a standalone finding about the quarrel, max 15 words each. Separate sentences with newlines.${langSuffix}
3. Reasoning: Write 7-8 casual sentences explaining WHY you made this verdict. Walk through your thought process like a friend breaking it down. Be specific — reference what each person said or did. Sound warm and real, not clinical.${langSuffix}
4. Advice: Write exactly 3 specific, actionable suggestions separated by newlines. Each must be 1 concrete sentence (max 20 words) that references THIS specific situation — not generic relationship advice. Bad: "Communicate more openly." Good: "Next time you're upset about dishes, say it before it builds up." Be practical, not preachy.${langSuffix}
5. Category scores: identify 3-5 specific topics from this quarrel. For each, give side_a and side_b percentages that total 100 (higher = more right), and a one-sentence reason (max 12 words).${langSuffix}`;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

  try {
    const { caseId, language } = await req.json();
    const lang = language || "en";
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
    const judgeId = caseData.judge_id || 'default';
    const persona = JUDGE_PERSONAS[judgeId] || JUDGE_PERSONAS['default'];

    const isNonEnglish = lang !== "en";
    const langName = languageNames[lang] || "English";
    const langSuffix = isNonEnglish ? ` Respond ENTIRELY in ${langName}.` : "";
    const langInstruction = buildLanguageInstruction(lang);

    const topicLine = caseData.topic ? `Topic: ${caseData.topic}\n\n` : '';
    const trueIntentLine = caseData.true_intent ? `\n\n[Private context - ${caseData.side_a_name}'s underlying need: "${caseData.true_intent}"]` : '';
    const clarificationLine = caseData.clarification_question && caseData.clarification_answer
      ? `\n\n[Clarification — Q: "${caseData.clarification_question}" A: "${caseData.clarification_answer}"]`
      : '';
    const storyContext = `${topicLine}${caseData.side_a_name}'s story: ${caseData.side_a_story}\n\n${caseData.side_b_name}'s story: ${caseData.side_b_story}${trueIntentLine}${clarificationLine}`;

    let otherHalfPerspective = "";
    let storyRecap = "";

    // Step 1: Generate story recap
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
- No bullet points, no headers — just a clean paragraph${langInstruction}`
          },
          { role: "user", content: `${storyContext}${langSuffix}` }
        ],
        [{
          type: "function",
          function: {
            name: "generate_recap",
            description: `Generate a unified factual recap of both stories.${langSuffix}`,
            parameters: {
              type: "object",
              properties: {
                recap: { type: "string", description: `4-5 sentence factual recap paragraph.${langSuffix}` },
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
      // Step 2: Partner perspective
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
- Maximum 30 words total.${intentContext}${langInstruction}`
            },
            { role: "user", content: `${storyContext}${langSuffix}` }
          ],
          [{
            type: "function",
            function: {
              name: "other_half_perspective",
              description: `Generate concise sentences about what the partner might be thinking/feeling.${langSuffix}`,
              parameters: {
                type: "object",
                properties: {
                  perspective: { type: "string", description: `2-3 short concise sentences, max 30 words total.${langSuffix}` },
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

    // Step 3: Judge with persona
    const systemPrompt = buildJudgePrompt(isQuick, persona, lang);

    const judgment = await aiCall(LOVABLE_API_KEY,
      [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Judge this quarrel:\n\n${storyContext}${langSuffix}` }
      ],
      [{
        type: "function",
        function: {
          name: "deliver_judgment",
          description: `Deliver judgment with category breakdowns.${langSuffix}`,
          parameters: {
            type: "object",
            properties: {
              side_a_percentage: { type: "number", description: "How RIGHT side A is (0-100). Higher = more right." },
              side_b_percentage: { type: "number", description: "How RIGHT side B is (0-100). Higher = more right." },
              explanation: { type: "string", description: `Exactly 3 short sentences separated by newlines, each max 15 words.${langSuffix}` },
              reasoning: { type: "string", description: `Casual explanation of why this verdict was reached.${langSuffix}` },
              advice: { type: "string", description: `${isQuick ? 'Exactly 1 casual sentence, max 20 words.' : '3 specific actionable suggestions separated by newlines, each max 20 words, referencing this specific situation.'}${langSuffix}` },
              category_scores: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    topic: { type: "string", description: `Short topic name, 2-3 words.${langSuffix}` },
                    side_a_pct: { type: "number" },
                    side_b_pct: { type: "number" },
                    reason: { type: "string", description: `One sentence, max 12 words.${langSuffix}` },
                  },
                  required: ["topic", "side_a_pct", "side_b_pct", "reason"],
                },
                description: "3-5 categorical argument breakdowns (empty for quick mode)"
              },
            },
            required: ["side_a_percentage", "side_b_percentage", "explanation", "reasoning", "advice", "category_scores"],
            additionalProperties: false,
          }
        }
      }],
      "deliver_judgment"
    );

    // Normalize percentages to always total 100
    let sideA = Math.round(judgment.side_a_percentage);
    let sideB = Math.round(judgment.side_b_percentage);
    const total = sideA + sideB;
    if (total !== 100 && total > 0) {
      sideA = Math.round((sideA / total) * 100);
      sideB = 100 - sideA;
    } else if (total === 0) {
      sideA = 50;
      sideB = 50;
    }

    const updateData = {
      story_recap: storyRecap,
      other_half_perspective: otherHalfPerspective,
      side_a_percentage: sideA,
      side_b_percentage: sideB,
      explanation: judgment.explanation,
      reasoning: judgment.reasoning,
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
