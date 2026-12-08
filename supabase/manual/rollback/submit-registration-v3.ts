// Rollback copy of the previously deployed submit-registration v3 source.
// To restore: copy this file to supabase/functions/submit-registration/index.ts
// and deploy it using the documented Supabase CLI command.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json" },
});
const allowedMime = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const REGISTRATION_FEE_PER_PERSON = 250;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json({ error: "Server configuration error" }, 500);
  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  let createdId: string | null = null;
  const uploadedPaths: string[] = [];
  try {
    const form = await req.formData();
    const payloadRaw = form.get("payload");
    if (typeof payloadRaw !== "string") return json({ error: "Registration details are missing" }, 400);
    const payload = JSON.parse(payloadRaw);
    for (const key of ["teamName", "college", "leaderName", "leaderEmail", "leaderPhone", "transactionId"]) {
      if (typeof payload[key] !== "string" || !payload[key].trim()) return json({ error: `Invalid or missing field: ${key}` }, 400);
    }
    if (!Array.isArray(payload.members) || payload.members.length < 2 || payload.members.length > 3) {
      return json({ error: "A team must contain 3 or 4 participants including the leader" }, 400);
    }
    const expectedPayment = (payload.members.length + 1) * REGISTRATION_FEE_PER_PERSON;
    if (Number(payload.paymentAmount) !== expectedPayment) return json({ error: `The registration fee must be ₹${expectedPayment} for this team.` }, 400);
    const allPeople = [{ name: payload.leaderName, email: payload.leaderEmail, phone: payload.leaderPhone }, ...payload.members];
    const normalizedEmails = allPeople.map((person: Record<string, string>) => String(person.email || "").trim().toLowerCase());
    if (allPeople.some((person: Record<string, string>) => !String(person.name || "").trim() || !String(person.email || "").trim() || !String(person.phone || "").trim())) {
      return json({ error: "Every participant must have a name, email and phone number" }, 400);
    }
    if (new Set(normalizedEmails).size !== normalizedEmails.length) return json({ error: "Each participant must use a different email address" }, 400);
    const files = [
      { key: "leaderId", folder: "leader-id" },
      ...payload.members.map((_: unknown, i: number) => ({ key: `memberId${i}`, folder: `member-${i + 2}-id` })),
      { key: "paymentScreenshot", folder: "payment" },
    ];
    for (const item of files) {
      const file = form.get(item.key);
      if (!(file instanceof File) || file.size <= 0 || file.size > MAX_FILE_SIZE || !allowedMime.has(file.type)) {
        return json({ error: `Invalid or missing file: ${item.key}. Upload JPG, PNG, WEBP or PDF up to 5 MB.` }, 400);
      }
    }
    const id = crypto.randomUUID(); createdId = id;
    const upload = async (key: string, folder: string) => {
      const file = form.get(key) as File;
      const extension = file.name.includes(".") ? file.name.split(".").pop()!.toLowerCase().replace(/[^a-z0-9]/g, "") : "bin";
      const path = `${id}/${folder}/${crypto.randomUUID()}.${extension}`;
      const { error } = await admin.storage.from("registration-documents").upload(path, file, { contentType: file.type, cacheControl: "3600", upsert: false });
      if (error) throw error;
      uploadedPaths.push(path); return path;
    };
    const leaderIdPath = await upload("leaderId", "leader-id");
    const memberPaths: string[] = [];
    for (let i = 0; i < payload.members.length; i++) memberPaths.push(await upload(`memberId${i}`, `member-${i + 2}-id`));
    const paymentPath = await upload("paymentScreenshot", "payment");
    const members = [
      { name: payload.leaderName.trim(), email: payload.leaderEmail.trim().toLowerCase(), phone: payload.leaderPhone.trim(), role: "leader", id_card_path: leaderIdPath },
      ...payload.members.map((member: Record<string, string>, index: number) => ({
        name: String(member.name || "").trim(), email: String(member.email || "").trim().toLowerCase(),
        phone: String(member.phone || "").trim(), role: "member", id_card_path: memberPaths[index],
      })),
    ];
    const { data, error } = await admin.rpc("create_synapse_registration", {
      p_id: id, p_team_name: payload.teamName.trim(), p_college_name: payload.college.trim(),
      p_leader_name: payload.leaderName.trim(), p_leader_email: payload.leaderEmail.trim().toLowerCase(),
      p_leader_phone: payload.leaderPhone.trim(), p_members: members,
      p_payment_transaction_id: payload.transactionId.trim(), p_payment_screenshot_path: paymentPath,
    });
    if (error) throw error;
    return json({ success: true, teamCode: data.team_code, teamName: data.team_name, participants: members.length });
  } catch (error) {
    if (createdId) await admin.from("registrations").delete().eq("id", createdId);
    if (uploadedPaths.length) await admin.storage.from("registration-documents").remove(uploadedPaths);
    console.error("submit-registration failed:", error);
    return json({ error: error instanceof Error ? error.message : "Registration failed" }, 400);
  }
});
