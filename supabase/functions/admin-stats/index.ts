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
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Verify user identity with anon client
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check admin role using service client
    const adminClient = createClient(supabaseUrl, serviceKey);
    const { data: roleData } = await adminClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(JSON.stringify({ error: "Forbidden" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const url = new URL(req.url);
    const action = url.searchParams.get("action") || "overview";

    if (action === "overview") {
      // Total users
      const { count: totalUsers } = await adminClient
        .from("profiles")
        .select("*", { count: "exact", head: true });

      // Total cases
      const { count: totalCases } = await adminClient
        .from("cases")
        .select("*", { count: "exact", head: true });

      // Judged cases
      const { count: totalVerdicts } = await adminClient
        .from("cases")
        .select("*", { count: "exact", head: true })
        .not("side_a_percentage", "is", null);

      // Live sessions
      const { count: totalLiveSessions } = await adminClient
        .from("live_sessions")
        .select("*", { count: "exact", head: true });

      // Today's cases
      const today = new Date().toISOString().split("T")[0];
      const { count: todayCases } = await adminClient
        .from("cases")
        .select("*", { count: "exact", head: true })
        .gte("created_at", today);

      // Today's users (from usage_tracking)
      const { count: todayActiveUsers } = await adminClient
        .from("usage_tracking")
        .select("*", { count: "exact", head: true })
        .gte("created_at", today);

      // API call stats
      const { data: apiStats } = await adminClient
        .from("api_call_logs")
        .select("function_name")
        .order("created_at", { ascending: false })
        .limit(1000);

      const apiCallsByFunction: Record<string, number> = {};
      (apiStats || []).forEach((row: any) => {
        apiCallsByFunction[row.function_name] =
          (apiCallsByFunction[row.function_name] || 0) + 1;
      });

      // Recent feedback
      const { data: recentFeedback } = await adminClient
        .from("feedback")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10);

      return new Response(
        JSON.stringify({
          totalUsers: totalUsers || 0,
          totalCases: totalCases || 0,
          totalVerdicts: totalVerdicts || 0,
          totalLiveSessions: totalLiveSessions || 0,
          todayCases: todayCases || 0,
          todayActiveUsers: todayActiveUsers || 0,
          apiCallsByFunction,
          recentFeedback: recentFeedback || [],
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "users") {
      const search = url.searchParams.get("search") || "";
      const page = parseInt(url.searchParams.get("page") || "0");
      const limit = 20;

      let query = adminClient
        .from("profiles")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(page * limit, (page + 1) * limit - 1);

      if (search) {
        query = query.or(
          `display_name.ilike.%${search}%,email.ilike.%${search}%,id.eq.${search.length === 36 ? search : "00000000-0000-0000-0000-000000000000"}`
        );
      }

      const { data: users, count } = await query;

      // Get case counts per user
      const userIds = (users || []).map((u: any) => u.id);
      const enriched = await Promise.all(
        (users || []).map(async (u: any) => {
          const { count: caseCount } = await adminClient
            .from("cases")
            .select("*", { count: "exact", head: true })
            .eq("user_id", u.id);
          
          const { data: roles } = await adminClient
            .from("user_roles")
            .select("role")
            .eq("user_id", u.id);

          const { data: notes } = await adminClient
            .from("admin_notes")
            .select("*")
            .eq("target_user_id", u.id)
            .order("created_at", { ascending: false })
            .limit(5);

          return {
            ...u,
            case_count: caseCount || 0,
            roles: (roles || []).map((r: any) => r.role),
            admin_notes: notes || [],
          };
        })
      );

      return new Response(
        JSON.stringify({ users: enriched, total: count || 0, page, limit }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "cases") {
      const page = parseInt(url.searchParams.get("page") || "0");
      const limit = 20;
      const status = url.searchParams.get("status");
      const userId = url.searchParams.get("user_id");

      let query = adminClient
        .from("cases")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(page * limit, (page + 1) * limit - 1);

      if (status) query = query.eq("status", status);
      if (userId) query = query.eq("user_id", userId);

      const { data: cases, count } = await query;

      // Get flags for these cases
      const caseIds = (cases || []).map((c: any) => c.id);
      const { data: flags } = await adminClient
        .from("content_flags")
        .select("*")
        .in("case_id", caseIds.length ? caseIds : ["none"]);

      const flagMap: Record<string, any[]> = {};
      (flags || []).forEach((f: any) => {
        if (!flagMap[f.case_id]) flagMap[f.case_id] = [];
        flagMap[f.case_id].push(f);
      });

      const enriched = (cases || []).map((c: any) => ({
        ...c,
        flags: flagMap[c.id] || [],
      }));

      return new Response(
        JSON.stringify({ cases: enriched, total: count || 0, page, limit }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "feedback") {
      const page = parseInt(url.searchParams.get("page") || "0");
      const limit = 20;

      const { data: feedback, count } = await adminClient
        .from("feedback")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(page * limit, (page + 1) * limit - 1);

      return new Response(
        JSON.stringify({ feedback: feedback || [], total: count || 0, page, limit }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "add_note") {
      const body = await req.json();
      const { target_user_id, note } = body;

      const { error } = await adminClient
        .from("admin_notes")
        .insert({ target_user_id, author_id: user.id, note });

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "flag_case") {
      const body = await req.json();
      const { case_id, reason } = body;

      const { error } = await adminClient
        .from("content_flags")
        .insert({ case_id, flagged_by: user.id, reason: reason || "review" });

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "resolve_flag") {
      const body = await req.json();
      const { flag_id } = body;

      const { error } = await adminClient
        .from("content_flags")
        .update({ status: "resolved", resolved_at: new Date().toISOString(), resolved_by: user.id })
        .eq("id", flag_id);

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "add_role") {
      const body = await req.json();
      const { target_user_id, role } = body;

      const { error } = await adminClient
        .from("user_roles")
        .insert({ user_id: target_user_id, role });

      if (error) {
        return new Response(JSON.stringify({ error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "api_usage") {
      const days = parseInt(url.searchParams.get("days") || "7");
      const since = new Date();
      since.setDate(since.getDate() - days);

      const { data: logs } = await adminClient
        .from("api_call_logs")
        .select("function_name, model, mode, created_at")
        .gte("created_at", since.toISOString())
        .order("created_at", { ascending: false })
        .limit(1000);

      return new Response(
        JSON.stringify({ logs: logs || [], days }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
