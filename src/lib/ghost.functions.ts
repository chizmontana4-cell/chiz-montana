import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { publicServerClient } from "@/lib/ghost.server";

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

const INITIAL_ADMIN_EMAIL = "chiz.montana.artist@gmail.com";

export const initGhost = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ email: z.string().trim().email().max(255) }).parse(data),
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
    if (data.email.toLowerCase() !== INITIAL_ADMIN_EMAIL) {
      throw new Error("Initial administrator email is not authorized");
    }

    // Never accept a password from an unauthenticated first-time setup request.
    // Send an invitation to the pre-approved mailbox; only its owner can accept it
    // and choose the password through the recovery page.
    const invited = await supabaseAdmin.auth.admin.inviteUserByEmail(INITIAL_ADMIN_EMAIL, {
      redirectTo: "https://chiz-montana.chiz-montana.workers.dev/recover",
    });
    if (invited.error || !invited.data.user) {
      throw new Error(invited.error?.message ?? "Could not send administrator invitation");
    }

    const { error: roleError } = await supabaseAdmin
      .from("user_roles")
      .upsert({ user_id: invited.data.user.id, role: "admin" } as never, { onConflict: "user_id,role" });
    if (roleError) throw new Error("Could not assign administrator role");

    const { error: settingsError } = await supabaseAdmin
      .from("admin_security")
      .update({
        admin_email: INITIAL_ADMIN_EMAIL,
        code_hash: null,
        failed_attempts: 0,
        locked_until: null,
      } as never)
      .eq("id", row.id as string)
      .is("admin_email", null);
    if (settingsError) throw new Error("Could not finish administrator setup");

    return { ok: true as const };
  });

export const getSecurityState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    } as never);
    if (roleError || !isAdmin) throw new Error("Administrator access required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("admin_security")
      .select("ghost_icon, inactivity_minutes, locked_until, failed_attempts, long_press_ms, icon_position")
      .limit(1)
      .maybeSingle();
    if (error) throw new Error("Could not load security settings");
    const { data: history, error: historyError } = await supabaseAdmin
      .from("admin_login_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20);
    if (historyError) throw new Error("Could not load access history");
    const s = data as Record<string, string | number | null> | null;
    return {
      icon: (s?.ghost_icon as string) ?? "vinyl",
      inactivityMinutes: (s?.inactivity_minutes as number) ?? 20,
      longPressMs: (s?.long_press_ms as number) ?? 3000,
      iconPosition: (s?.icon_position as string) ?? "hero",
      adminEmail: typeof context.claims.email === "string" ? context.claims.email : "",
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
    }).refine((value) => Boolean(value.email || value.password), "Provide an email or password").parse(data),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    } as never);
    if (roleError || !isAdmin) throw new Error("Administrator access required");

    // Use the signed-in user's session so Supabase enforces its normal
    // email-change confirmation flow instead of silently confirming addresses.
    const updates: { email?: string; password?: string } = {};
    if (data.email) updates.email = data.email;
    if (data.password) updates.password = data.password;
    const { error } = await context.supabase.auth.updateUser(updates);
    if (error) throw new Error(error.message);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("admin_login_events").insert({
      kind: "credentials_update",
      success: true,
    } as never);
    return { ok: true as const, emailConfirmationRequired: Boolean(data.email) };
  });

export const updateSecurity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({
      icon: z.enum(["vinyl", "crown", "note", "headphones", "microphone"]).optional(),
      iconPosition: z.enum(["hero", "footer", "nav"]).optional(),
      longPressMs: z.number().int().min(1000).max(10000).optional(),
      inactivityMinutes: z.number().int().min(1).max(240).optional(),
    }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    } as never);
    if (!isAdmin) throw new Error("Administrator access required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("admin_security").select("id").limit(1).maybeSingle();
    const id = (row as Record<string, unknown> | null)?.id as string | undefined;
    if (!id) throw new Error("Security record missing");
    const patch: Record<string, unknown> = {};
    if (data.icon) patch.ghost_icon = data.icon;
    if (data.iconPosition) patch.icon_position = data.iconPosition;
    if (data.longPressMs) patch.long_press_ms = data.longPressMs;
    if (data.inactivityMinutes) patch.inactivity_minutes = data.inactivityMinutes;
    if (Object.keys(patch).length) {
      await supabaseAdmin.from("admin_security").update(patch as never).eq("id", id);
    }
    await supabaseAdmin.from("admin_login_events").insert({ kind: "security_update", success: true } as never);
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
    const { data: roleRow, error: roleError } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin")
      .limit(1)
      .maybeSingle();
    if (roleError) throw new Error("Could not look up administrator");
    const adminUserId = (roleRow as { user_id?: string } | null)?.user_id;
    const { data: adminRecord } = adminUserId
      ? await supabaseAdmin.auth.admin.getUserById(adminUserId)
      : { data: { user: null } };
    const adminEmail = adminRecord.user?.email ?? "";
    await supabaseAdmin.from("admin_login_events").insert({
      kind: "recovery_request",
      success: false,
    } as never);
    if (adminEmail && adminEmail.toLowerCase() === data.email.toLowerCase()) {
      const { error } = await publicServerClient().auth.resetPasswordForEmail(adminEmail, {
        redirectTo: "https://chiz-montana.chiz-montana.workers.dev/recover",
      });
      if (error) {
        console.error("[recovery] email send failed:", error.status, error.code);
        if (error.status === 429) return { ok: false as const, reason: "wait" as const };
        return { ok: false as const, reason: "send" as const };
      }
    }
    return { ok: true as const };
  });

