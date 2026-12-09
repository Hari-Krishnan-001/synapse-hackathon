import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { validateRegistrationRules } from "../_shared/registrationValidation.js";

// Keep synchronized with src/lib/registrationConfig.js (MIN_TEAM_SIZE, MAX_TEAM_SIZE,
// REGISTRATION_FEE_PER_PERSON, registrationFee) and supabase/manual/01-role-and-registration.sql.
const MIN_TEAM_SIZE = 4;
const MAX_TEAM_SIZE = 5;
const REGISTRATION_FEE_PER_PERSON = 400;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const isEmail = (value: unknown) => typeof value === "string" &&
  value === value.trim() && value === value.toLowerCase() &&
  /^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(value) &&
  !value.split("@")[1].startsWith(".") && !value.split("@")[1].endsWith(".") &&
  !value.split("@")[1].includes("..");
const isIndianPhone = (value: unknown) => typeof value === "string" && /^[6-9]\d{9}$/.test(value.trim());

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > 32 * 1024 * 1024) return json({ error: "The uploaded request is too large." }, 413);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json({ error: "Server configuration error" }, 500);

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  let createdId: string | null = null;
  const uploadedPaths: string[] = [];

  try {
    const form = await req.formData();
    const payloadRaw = form.get("payload");
    if (typeof payloadRaw !== "string") return json({ error: "Registration details are missing." }, 400);

    let payload: Record<string, unknown>;
    try { payload = JSON.parse(payloadRaw); }
    catch { return json({ error: "Registration details are not valid JSON." }, 400); }

    for (const key of ["teamName", "college", "leaderName", "leaderEmail", "leaderPhone", "transactionId"]) {
      const value = payload[key];
      if (typeof value !== "string" || !value.trim()) return json({ error: `Invalid or missing field: ${key}` }, 400);
      if (value.trim().length > 200) return json({ error: `${key} is too long.` }, 400);
    }

    if (typeof payload.leaderEmail === "string") payload.leaderEmail = payload.leaderEmail.trim().toLowerCase();
    if (Array.isArray(payload.members)) {
      payload.members = payload.members.map((m) =>
        m && typeof m.email === "string" ? { ...m, email: m.email.trim().toLowerCase() } : m
      );
    }

    if (!Array.isArray(payload.members) || payload.members.length + 1 < MIN_TEAM_SIZE || payload.members.length + 1 > MAX_TEAM_SIZE) {
      return json({ error: `A team must contain ${MIN_TEAM_SIZE} or ${MAX_TEAM_SIZE} participants including the leader.` }, 400);
    }

    const people = [{ name: payload.leaderName, email: payload.leaderEmail, phone: payload.leaderPhone }, ...payload.members as Array<Record<string, unknown>>];
    if (people.some((person) =>
      typeof person.name !== "string" || !person.name.trim() || person.name.trim().length > 100 ||
      !isEmail(person.email) || !isIndianPhone(person.phone)
    )) {
      return json({ error: "Invalid email format or participant details. Use lowercase email addresses in the format name@example.com and valid 10-digit Indian mobile numbers." }, 400);
    }

    const participantCount = people.length;
    const validationError = validateRegistrationRules({
      participantCount,
      paymentAmount: payload.paymentAmount,
      emails: people.map((person) => String(person.email)),
      minTeamSize: MIN_TEAM_SIZE,
      maxTeamSize: MAX_TEAM_SIZE,
      feePerPerson: REGISTRATION_FEE_PER_PERSON,
    });
    if (validationError) return json({ error: validationError }, 400);
    const expectedPayment = REGISTRATION_FEE_PER_PERSON * participantCount;

    const files = [
      { key: "leaderId", folder: "leader-id" },
      ...payload.members.map((_, index) => ({ key: `memberId${index}`, folder: `member-${index + 2}-id` })),
      { key: "paymentScreenshot", folder: "payment" },
    ];
    for (const item of files) {
      const file = form.get(item.key);
      if (!(file instanceof File) || file.size <= 0 || file.size > MAX_FILE_SIZE || !ALLOWED_MIME_TYPES.has(file.type)) {
        return json({ error: `Invalid or missing file: ${item.key}. Upload JPG, PNG, WEBP or PDF up to 5 MB.` }, 400);
      }
    }

    const id = crypto.randomUUID();
    createdId = id;
    const upload = async (key: string, folder: string) => {
      const file = form.get(key) as File;
      const extension = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase().replace(/[^a-z0-9]/g, "") : "bin";
      const path = `${id}/${folder}/${crypto.randomUUID()}.${extension}`;
      const { error } = await admin.storage.from("registration-documents").upload(path, file, { contentType: file.type, cacheControl: "3600", upsert: false });
      if (error) throw error;
      uploadedPaths.push(path);
      return path;
    };

    const leaderIdPath = await upload("leaderId", "leader-id");
    const memberPaths: string[] = [];
    for (let index = 0; index < payload.members.length; index++) {
      memberPaths.push(await upload(`memberId${index}`, `member-${index + 2}-id`));
    }
    const paymentPath = await upload("paymentScreenshot", "payment");

    const members = [
      { name: String(payload.leaderName).trim(), email: String(payload.leaderEmail).trim(), phone: String(payload.leaderPhone).trim(), role: "leader", id_card_path: leaderIdPath },
      ...payload.members.map((member, index) => ({
        name: String(member.name).trim(), email: String(member.email).trim(),
        phone: String(member.phone).trim(), role: "member", id_card_path: memberPaths[index],
      })),
    ];

    const { data, error } = await admin.rpc("create_synapse_registration", {
      p_id: id, p_team_name: String(payload.teamName).trim(), p_college_name: String(payload.college).trim(),
      p_leader_name: String(payload.leaderName).trim(), p_leader_email: String(payload.leaderEmail).trim(),
      p_leader_phone: String(payload.leaderPhone).trim(), p_members: members,
      p_payment_transaction_id: String(payload.transactionId).trim(), p_payment_screenshot_path: paymentPath,
    });
    if (error) throw error;
    return json({ success: true, teamCode: data.team_code, teamName: data.team_name, participants: people.length, amount: expectedPayment });
  } catch (error) {
    if (createdId) await admin.from("registrations").delete().eq("id", createdId);
    if (uploadedPaths.length) await admin.storage.from("registration-documents").remove(uploadedPaths);
    console.error("submit-registration failed:", error);
    return json({ error: error instanceof Error ? error.message : "Registration failed." }, 400);
  }
});
