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
    .select("ghost_icon, admin_email, inactivity_minutes, long_press_ms, icon_position")
    .limit(1)
    .maybeSingle();
  const row = data as Record<string, unknown> | null;
  return {
    icon: (row?.ghost_icon as string) ?? "vinyl",
    initialized: Boolean(row?.admin_email),
    inactivityMinutes: (row?.inactivity_minutes as number) ?? 20,
    longPressMs: (row?.long_press_ms as number) ?? 3000,
    iconPosition: (row?.icon_position as string) ?? "hero",
  };
});

export const initGhost = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        email: z.string().trim().email().max(255),
        password: z.string().min(8).max(128),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("admin_security")
      .select("id, admin_email")
      .limit(1)
      .maybeSingle();
    const row = existing as Record<string, unknown> | null;
    if (!row) throw new Error("Security record missing");
    if (row.admin_email) return { ok: false as const, reason: "already" as const };

    const created = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
    });
    let userId = created.data.user?.id;
    if (created.error && !userId) {
      const { data: list } = await supabaseAdmin.auth.admin.listUsers();
      userId = list?.users.find((u) => u.email?.toLowerCase() === data.email.toLowerCase())?.id;
      if (!userId) throw new Error(created.error.message);
    }
    await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: userId!, role: "admin" } as never, { onConflict: "user_id,role" });

    await supabaseAdmin
      .from("admin_security")
      .update({
        admin_email: data.email,
        code_hash: null,
        failed_attempts: 0,
        locked_until: null,
      } as never)
      .eq("id", row.id as string);

    return { ok: true as const };
  });

export const ghostUnlock = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ code: z.string().min(1).max(200) }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("admin_security")
      .select("id, admin_email, code_hash, failed_attempts, locked_until")
      .limit(1)
      .maybeSingle();
    const rec = row as Record<string, unknown> | null;
    if (!rec) return { ok: false as const, reason: "invalid" as const };

    if (rec.locked_until && new Date(rec.locked_until as string).getTime() > Date.now()) {
      return { ok: false as const, reason: "locked" as const };
    }

    if (!verifySecret(data.code, rec.code_hash as string | null)) {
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
      .select(
        "ghost_icon, inactivity_minutes, admin_email, locked_until, failed_attempts, long_press_ms, icon_position",
      )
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
      longPressMs: (s?.long_press_ms as number) ?? 3000,
      iconPosition: (s?.icon_position as string) ?? "hero",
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


export const updateAdminCredentials = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({
      email: z.string().trim().email().max(255).optional(),
      password: z.string().min(8).max(128).optional(),
    }).refine((value) => Boolean(value.email || value.password), "Provide an email or password"),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    } as never);
    if (!isAdmin) throw new Error("Administrator access required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const updates: { email?: string; password?: string; email_confirm?: boolean } = {};
    if (data.email) {
      updates.email = data.email;
      updates.email_confirm = true;
    }
    if (data.password) updates.password = data.password;
    const { error } = await supabaseAdmin.auth.admin.updateUserById(context.userId, updates);
    if (error) throw new Error(error.message);
    if (data.email) {
      const { data: row } = await supabaseAdmin.from("admin_security").select("id").limit(1).maybeSingle();
      const id = (row as Record<string, unknown> | null)?.id as string | undefined;
      if (id) await supabaseAdmin.from("admin_security").update({ admin_email: data.email } as never).eq("id", id);
    }
    await supabaseAdmin.from("admin_login_events").insert({ kind: "credentials_update", success: true } as never);
    return { ok: true as const };
  });

export const updateSecurity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        currentCode: z.string().min(1).max(200),
        newCode: z.string().min(8).max(128).optional(),
        icon: z.enum(["vinyl", "crown", "note", "headphones", "microphone"]).optional(),
        iconPosition: z.enum(["hero", "footer", "nav"]).optional(),
        longPressMs: z.number().int().min(1000).max(10000).optional(),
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
    if (data.icon) patch.ghost_icon = data.icon;
    if (data.iconPosition) patch.icon_position = data.iconPosition;
    if (data.longPressMs) patch.long_press_ms = data.longPressMs;
    if (data.inactivityMinutes) patch.inactivity_minutes = data.inactivityMinutes;
    if (Object.keys(patch).length) {
      await supabaseAdmin.from("admin_security").update(patch as never).eq("id", rec.id as string);
    }
    await supabaseAdmin
      .from("admin_login_events")
      .insert({ kind: "security_update", success: true } as never);
    return { ok: true as const };
  });

/**
 * Recovery step 1: email a one-time sign-in link to the registered admin email.
 * Always returns ok so the response never reveals whether an email matches.
 */
export const requestGhostRecovery = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ email: z.string().trim().email().max(255) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("admin_security")
      .select("admin_email")
      .limit(1)
      .maybeSingle();
    const adminEmail = ((row as Record<string, unknown> | null)?.admin_email as string | undefined) ?? "";
    await supabaseAdmin
      .from("admin_login_events")
      .insert({ kind: "recovery_request", success: false } as never);
    if (adminEmail && adminEmail.toLowerCase() === data.email.toLowerCase()) {
      const { error } = await publicServerClient().auth.signInWithOtp({
        email: adminEmail,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: "https://chiz-montana.lovable.app/recover",
        },
      });
      if (error) {
        console.error("[recovery] email send failed:", error.status, error.code);
        if (error.status === 429) return { ok: false as const, reason: "wait" as const };
        return { ok: false as const, reason: "send" as const };
      }
    }
    return { ok: true as const };
  });

/** Recovery step 2: signed-in admin (via emailed link) sets a new access code. */
export const resetAccessCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ newCode: z.string().min(8).max(128) }).parse(data))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    } as never);
    if (!isAdmin) return { ok: false as const };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("admin_security").select("id").limit(1).maybeSingle();
    const id = (row as Record<string, unknown> | null)?.id as string | undefined;
    if (!id) return { ok: false as const };
    await supabaseAdmin
      .from("admin_security")
      .update({ code_hash: hashSecret(data.newCode), failed_attempts: 0, locked_until: null } as never)
      .eq("id", id);
    await supabaseAdmin
      .from("admin_login_events")
      .insert({ kind: "recovery_reset", success: true } as never);
    return { ok: true as const };
  });
