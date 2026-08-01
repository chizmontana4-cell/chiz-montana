import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  hashSecret,
  verifySecret,
  publicServerClient,
  MAX_ATTEMPTS,
  LOCK_MINUTES,
} from "@/lib/ghost.server";

export const getGhostConfig = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("admin_security")
    .select("ghost_icon, code_hash, gesture_hash, inactivity_minutes")
    .limit(1)
    .maybeSingle();
  const row = data as Record<string, unknown> | null;
  return {
    icon: (row?.ghost_icon as string) ?? "vinyl",
    initialized: Boolean(row?.code_hash && row?.gesture_hash),
    inactivityMinutes: (row?.inactivity_minutes as number) ?? 20,
  };
});

export const initGhost = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        email: z.string().trim().email().max(255),
        code: z.string().min(8).max(128),
        gesture: z.array(z.number().int().min(0).max(3)).min(4).max(8),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("admin_security")
      .select("id, code_hash, gesture_hash")
      .limit(1)
      .maybeSingle();
    const row = existing as Record<string, unknown> | null;
    if (!row) throw new Error("Security record missing");
    if (row.code_hash && row.gesture_hash) return { ok: false as const, reason: "already" as const };

    const created = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: `${data.code}:${crypto.randomUUID()}`,
      email_confirm: true,
    });
    let userId = created.data.user?.id;
    if (created.error && !userId) {
      const { data: list } = await supabaseAdmin.auth.admin.listUsers();
      userId = list?.users.find((u) => u.email?.toLowerCase() === data.email.toLowerCase())?.id;
      if (!userId) throw new Error(created.error.message);
    }
    await supabaseAdmin.from("user_roles").upsert(
      { user_id: userId!, role: "admin" } as never,
      { onConflict: "user_id,role" },
    );

    await supabaseAdmin
      .from("admin_security")
      .update({
        admin_email: data.email,
        code_hash: hashSecret(data.code),
        gesture_hash: hashSecret(data.gesture.join("-")),
        failed_attempts: 0,
        locked_until: null,
      } as never)
      .eq("id", row.id as string);

    return { ok: true as const };
  });

export const verifyGesture = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ gesture: z.array(z.number().int().min(0).max(3)).min(1).max(12) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("admin_security")
      .select("id, gesture_hash, locked_until")
      .limit(1)
      .maybeSingle();
    const rec = row as Record<string, unknown> | null;
    if (!rec) return { ok: false as const };
    if (rec.locked_until && new Date(rec.locked_until as string).getTime() > Date.now()) {
      return { ok: false as const };
    }
    const ok = verifySecret(data.gesture.join("-"), rec.gesture_hash as string | null);
    await supabaseAdmin
      .from("admin_login_events")
      .insert({ kind: "gesture", success: ok } as never);
    return { ok };
  });

export const ghostUnlock = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        code: z.string().min(1).max(200),
        gesture: z.array(z.number().int().min(0).max(3)).min(1).max(12),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("admin_security")
      .select("id, admin_email, code_hash, gesture_hash, failed_attempts, locked_until")
      .limit(1)
      .maybeSingle();
    const rec = row as Record<string, unknown> | null;
    if (!rec) return { ok: false as const, reason: "invalid" as const };

    if (rec.locked_until && new Date(rec.locked_until as string).getTime() > Date.now()) {
      return { ok: false as const, reason: "locked" as const };
    }

    const gestureOk = verifySecret(data.gesture.join("-"), rec.gesture_hash as string | null);
    const codeOk = verifySecret(data.code, rec.code_hash as string | null);

    if (!gestureOk || !codeOk) {
      const attempts = ((rec.failed_attempts as number) ?? 0) + 1;
      await supabaseAdmin
        .from("admin_security")
        .update({
          failed_attempts: attempts,
          locked_until:
            attempts >= MAX_ATTEMPTS
              ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString()
              : null,
        } as never)
        .eq("id", rec.id as string);
      await supabaseAdmin
        .from("admin_login_events")
        .insert({ kind: "access_code", success: false } as never);
      return { ok: false as const, reason: "invalid" as const };
    }

    const email = rec.admin_email as string;
    const link = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email });
    const tokenHash = link.data.properties?.hashed_token;
    if (!tokenHash) throw new Error("Could not create session");

    const verified = await publicServerClient().auth.verifyOtp({
      token_hash: tokenHash,
      type: "email",
    });
    if (verified.error || !verified.data.session) throw new Error("Could not create session");

    await supabaseAdmin
      .from("admin_security")
      .update({ failed_attempts: 0, locked_until: null } as never)
      .eq("id", rec.id as string);
    await supabaseAdmin
      .from("admin_login_events")
      .insert({ kind: "access_code", success: true } as never);

    return {
      ok: true as const,
      access_token: verified.data.session.access_token,
      refresh_token: verified.data.session.refresh_token,
    };
  });

export const getSecurityState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("admin_security")
      .select("ghost_icon, inactivity_minutes, admin_email, locked_until, failed_attempts")
      .limit(1)
      .maybeSingle();
    const { data: history } = await supabaseAdmin
      .from("admin_login_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);
    const s = data as Record<string, string | number | null> | null;
    return {
      icon: (s?.ghost_icon as string) ?? "vinyl",
      inactivityMinutes: (s?.inactivity_minutes as number) ?? 20,
      adminEmail: (s?.admin_email as string) ?? "",
      lockedUntil: (s?.locked_until as string) ?? null,
      failedAttempts: (s?.failed_attempts as number) ?? 0,
      history: (history ?? []) as {
        id: string;
        kind: string;
        success: boolean;
        created_at: string;
      }[],
    };
  });

export const updateSecurity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        currentCode: z.string().min(1).max(200),
        newCode: z.string().min(8).max(128).optional(),
        gesture: z.array(z.number().int().min(0).max(3)).min(4).max(8).optional(),
        icon: z.enum(["vinyl", "crown", "note", "headphones", "microphone"]).optional(),
        inactivityMinutes: z.number().int().min(1).max(240).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("admin_security")
      .select("id, code_hash")
      .limit(1)
      .maybeSingle();
    const rec = row as Record<string, unknown> | null;
    if (!rec) throw new Error("Security record missing");
    if (!verifySecret(data.currentCode, rec.code_hash as string | null)) {
      await supabaseAdmin
        .from("admin_login_events")
        .insert({ kind: "security_update", success: false } as never);
      return { ok: false as const };
    }
    const patch: Record<string, unknown> = {};
    if (data.newCode) patch.code_hash = hashSecret(data.newCode);
    if (data.gesture) patch.gesture_hash = hashSecret(data.gesture.join("-"));
    if (data.icon) patch.ghost_icon = data.icon;
    if (data.inactivityMinutes) patch.inactivity_minutes = data.inactivityMinutes;
    if (Object.keys(patch).length) {
      await supabaseAdmin.from("admin_security").update(patch as never).eq("id", rec.id as string);
    }
    await supabaseAdmin
      .from("admin_login_events")
      .insert({ kind: "security_update", success: true } as never);
    return { ok: true as const };
  });