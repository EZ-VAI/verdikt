import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");
    if (!token) {
      return new Response("Missing token", { status: 400 });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { data: caseData } = await supabase
      .from("cases")
      .select("*")
      .eq("share_token", token)
      .single();

    if (!caseData) {
      return new Response("Case not found", { status: 404 });
    }

    const isJudged = caseData.status === "judged";
    const isTie =
      caseData.side_a_percentage === caseData.side_b_percentage;
    const sideAWins =
      (caseData.side_a_percentage || 0) >= (caseData.side_b_percentage || 0);
    const winnerName = isTie
      ? null
      : sideAWins
      ? caseData.side_a_name
      : caseData.side_b_name;

    // Build dynamic metadata
    let title = "You've been summoned.";
    let description =
      "Someone started a case on Verdikt. The verdict awaits.";

    if (isJudged) {
      if (isTie) {
        title = "It's a tie. Neither side won.";
        description = caseData.explanation
          ? caseData.explanation.replace(/[*#_]/g, "").slice(0, 150)
          : "Both sides had valid points. See the full breakdown.";
      } else {
        title = `${winnerName} wins — ${Math.max(
          caseData.side_a_percentage || 0,
          caseData.side_b_percentage || 0
        )}% verdict.`;
        description = caseData.explanation
          ? caseData.explanation.replace(/[*#_]/g, "").slice(0, 150)
          : "The AI judge has spoken. See the full verdict.";
      }
    }

    if (caseData.topic) {
      description = `Re: ${caseData.topic} — ${description}`;
    }

    const appUrl = "https://verdikt.lovable.app";
    const resultUrl = `${appUrl}/case/${token}/result`;
    const imageUrl = `${appUrl}/social-preview.png`;

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeHtml(title)} — Verdikt</title>
<meta name="description" content="${escapeHtml(description)}"/>
<meta property="og:type" content="website"/>
<meta property="og:title" content="${escapeHtml(title)}"/>
<meta property="og:description" content="${escapeHtml(description)}"/>
<meta property="og:image" content="${imageUrl}"/>
<meta property="og:url" content="${resultUrl}"/>
<meta property="og:site_name" content="Verdikt"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${escapeHtml(title)}"/>
<meta name="twitter:description" content="${escapeHtml(description)}"/>
<meta name="twitter:image" content="${imageUrl}"/>
<meta http-equiv="refresh" content="0;url=${resultUrl}"/>
<style>
body{font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#FFFBF5;color:#2C1810;text-align:center;padding:24px}
h1{font-size:24px;margin-bottom:8px}
p{color:#666;margin-bottom:24px;max-width:400px}
a{display:inline-block;padding:14px 32px;background:linear-gradient(135deg,#FF416C,#FF6B35);color:white;text-decoration:none;border-radius:16px;font-weight:700;font-size:16px}
</style>
</head>
<body>
<div>
<h1>${escapeHtml(title)}</h1>
<p>${escapeHtml(description)}</p>
<a href="${resultUrl}">See the Full Verdict</a>
</div>
</body>
</html>`;

    return new Response(html, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (err) {
    console.error("share-og error:", err);
    return new Response("Internal error", { status: 500 });
  }
});

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
