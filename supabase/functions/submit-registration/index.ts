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
const extensionByMime: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf",
};
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const REGISTRATION_FEE_PER_PERSON = 400;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

async function hasValidFileSignature(file: File): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === "application/pdf") return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
  if (file.type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (file.type === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (file.type === "image/webp") {
    return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF"
      && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  return false;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json({ error: "Server configuration error" }, 500);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  let createdId: string | null = null;
  const uploadedPaths: string[] = [];

  try {
    const form = await req.formData();
    const payloadRaw = form.get("payload");
    const idempotencyKey = String(form.get("idempotencyKey") || "").trim();
    if (!UUID_PATTERN.test(idempotencyKey)) return json({ error: "A valid submission key is required. Please retry registration." }, 400);
    if (typeof payloadRaw !== "string") return json({ error: "Registration details are missing" }, 400);

    let payload: Record<string, unknown>;
    try { payload = JSON.parse(payloadRaw); }
    catch { return json({ error: "Registration details are invalid" }, 400); }

    const { data: existing, error: existingError } = await admin
      .from("registrations").select("team_code, team_name")
      .eq("idempotency_key", idempotencyKey).maybeSingle();
    if (existingError) throw existingError;
    if (existing) return json({ success: true, duplicate: true, teamCode: existing.team_code, teamName: existing.team_name });

    for (const key of ["teamName", "college", "leaderName", "leaderEmail", "leaderPhone", "transactionId"]) {
      if (typeof payload[key] !== "string" || !String(payload[key]).trim()) {
        return json({ error: "A required registration field is missing or invalid." }, 400);
      }
    }
    if (!EMAIL_PATTERN.test(String(payload.leaderEmail).trim())) {
      return json({ error: "Please enter a valid team leader email address." }, 400);
    }
    if (!Array.isArray(payload.members) || payload.members.length < 3 || payload.members.length > 4) {
      return json({ error: "A team must contain 4 or 5 participants including the leader" }, 400);
    }

    const expectedPayment = (payload.members.length + 1) * REGISTRATION_FEE_PER_PERSON;
    if (Number(payload.paymentAmount) !== expectedPayment) {
      return json({ error: "The submitted registration fee does not match the team size." }, 400);
    }

    const allPeople = [
      { name: payload.leaderName, email: payload.leaderEmail, phone: payload.leaderPhone },
      ...(payload.members as Record<string, unknown>[]),
    ];
    if (allPeople.some((person) =>
      typeof person.name !== "string" || !person.name.trim()
      || typeof person.email !== "string" || !EMAIL_PATTERN.test(person.email.trim())
      || typeof person.phone !== "string" || !person.phone.trim()
    )) {
      return json({ error: "Every participant must provide a valid name, email and phone number." }, 400);
    }

    const normalizedEmails = allPeople.map((person) => String(person.email).trim().toLowerCase());
    if (new Set(normalizedEmails).size !== normalizedEmails.length) {
      return json({ error: "Each participant must use a different email address." }, 409);
    }
    if (allPeople.some((person) => !/^[6-9]\d{9}$/.test(String(person.phone).replace(/\D/g, "")))) {
      return json({ error: "Every participant must provide a valid 10-digit Indian mobile number." }, 400);
    }

    const files = [
      { key: "leaderId", folder: "leader-id" },
      ...payload.members.map((_: unknown, i: number) => ({ key: \`memberId\${i}\`, folder: \`member-\${i + 2}-id\` })),
      { key: "paymentScreenshot", folder: "payment" },
    ];
    for (const item of files) {
      const file = form.get(item.key);
      if (!(file instanceof File) || file.size <= 0 || file.size > MAX_FILE_SIZE || !allowedMime.has(file.type)) {
        return json({ error: "One or more required files are missing or exceed the 5 MB limit." }, 400);
      }
      if (!await hasValidFileSignature(file)) {
        return json({ error: "An uploaded file does not match its declared file type." }, 400);
      }
    }

    const id = crypto.randomUUID();
    createdId = id;
    const upload = async (key: string, folder: string) => {
      const file = form.get(key) as File;
      const path = \`\${id}/\${folder}/\${crypto.randomUUID()}.\${extensionByMime[file.type]}\`;
      const { error } = await admin.storage.from("registration-documents").upload(path, file, {
        contentType: file.type, cacheControl: "3600", upsert: false,
      });
      if (error) throw error;
      uploadedPaths.push(path);
      return path;
    };

    const leaderIdPath = await upload("leaderId", "leader-id");
    const memberPaths: string[] = [];
    for (let i = 0; i < payload.members.length; i++) {
      memberPaths.push(await upload(\`memberId\${i}\`, \`member-\${i + 2}-id\`));
    }
    const paymentPath = await upload("paymentScreenshot", "payment");

    const members = [
      {
        name: String(payload.leaderName).trim(),
        email: String(payload.leaderEmail).trim().toLowerCase(),
        phone: String(payload.leaderPhone).trim(),
        role: "leader",
        id_card_path: leaderIdPath,
      },
      ...(payload.members as Record<string, unknown>[]).map((member, index) => ({
        name: String(member.name).trim(),
        email: String(member.email).trim().toLowerCase(),
        phone: String(member.phone).trim(),
        role: "member",
        id_card_path: memberPaths[index],
      })),
    ];

    const { data, error } = await admin.rpc("create_synapse_registration", {
      p_id: id,
      p_team_name: String(payload.teamName).trim(),
      p_college_name: String(payload.college).trim(),
      p_leader_name: String(payload.leaderName).trim(),
      p_leader_email: String(payload.leaderEmail).trim().toLowerCase(),
      p_leader_phone: String(payload.leaderPhone).trim(),
      p_members: members,
      p_payment_transaction_id: String(payload.transactionId).trim(),
      p_payment_screenshot_path: paymentPath,
      p_idempotency_key: idempotencyKey,
    });
    if (error) throw error;

    if (data.id !== id) {
      if (uploadedPaths.length) await admin.storage.from("registration-documents").remove(uploadedPaths);
      uploadedPaths.length = 0;
    }
    return json({
      success: true, duplicate: data.id !== id,
      teamCode: data.team_code, teamName: data.team_name, participants: members.length,
    });
  } catch (error) {
    if (createdId) await admin.from("registrations").delete().eq("id", createdId);
    if (uploadedPaths.length) await admin.storage.from("registration-documents").remove(uploadedPaths);
    console.error("submit-registration failed:", error);
    const message = error instanceof Error ? error.message : "Registration failed";
    if (/already registered with another team|duplicate key/i.test(message)) {
      return json({ error: "One or more email addresses are already registered with another team. Each participant can register with only one team." }, 409);
    }
    return json({ error: "Registration could not be completed. Please verify the details and try again." }, 400);
  }
});
