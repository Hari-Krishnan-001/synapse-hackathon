import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Server configuration error" }, 500);

  const authorization = req.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "").trim();
  if (!token) return json({ error: "Sign in is required." }, 401);

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return json({ error: "Your session is invalid or expired. Please sign in again." }, 401);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: staff, error: staffError } = await admin
      .from("staff_roles").select("role")
      .eq("user_id", authData.user.id).maybeSingle();
    if (staffError) throw staffError;
    if (!staff || !["admin", "coordinator"].includes(staff.role)) {
      return json({ error: "You are not authorized to verify teams." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const teamCode = typeof body.teamCode === "string" ? body.teamCode.trim().toUpperCase() : "";
    if (!/^[A-Z0-9-]{5,32}$/.test(teamCode)) return json({ error: "Enter a valid team code." }, 400);

    const { data: team, error: teamError } = await admin
      .from("registrations")
      .select("id, team_code, team_name, college_name, leader_name, leader_email, leader_phone, members, payment_transaction_id, payment_screenshot_path, status, submitted_at, updated_at")
      .eq("team_code", teamCode).maybeSingle();
    if (teamError) throw teamError;
    if (!team) return json({ error: \`No team found with Team Code "\${teamCode}".\` }, 404);

    const participants = Array.isArray(team.members) ? team.members : [];
    const leader = participants.find((person: Record<string, string>) => person.role === "leader");
    const members = participants.filter((person: Record<string, string>) => person.role !== "leader");

    const signPath = async (path: string | null | undefined) => {
      if (!path) return null;
      const { data, error } = await admin.storage
        .from("registration-documents").createSignedUrl(path, 10 * 60);
      if (error) throw error;
      return data?.signedUrl || null;
    };

    const [leaderIdCardUrl, paymentScreenshotUrl, memberRows] = await Promise.all([
      signPath(leader?.id_card_path),
      signPath(team.payment_screenshot_path),
      Promise.all(members.map(async (member: Record<string, string>) => ({
        name: member.name, email: member.email, phone: member.phone,
        role: member.role, idCardUrl: await signPath(member.id_card_path),
      }))),
    ]);

    const { members: _storedMembers, ...publicTeam } = team;
    return json({
      success: true,
      team: { ...publicTeam, leaderIdCardUrl, paymentScreenshotUrl },
      members: memberRows,
      signedUrlExpiresInSeconds: 600,
    });
  } catch (error) {
    console.error("get-team-verification failed:", error);
    return json({ error: "Unable to retrieve this team's verification details." }, 500);
  }
});
