import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type OAuthApi = {
  getAuthorizationDetails: (id: string) => Promise<{ data: any; error: any }>;
  approveAuthorization: (id: string) => Promise<{ data: any; error: any }>;
  denyAuthorization: (id: string) => Promise<{ data: any; error: any }>;
};

function oauthApi(): OAuthApi {
  return (supabase.auth as unknown as { oauth: OAuthApi }).oauth;
}

export const Route = createFileRoute("/.lovable/oauth/consent")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({
    authorization_id: typeof s.authorization_id === "string" ? s.authorization_id : "",
  }),
  component: Consent,
});

function Consent() {
  const { authorization_id } = Route.useSearch();

  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [details, setDetails] = useState<any>(null);
  const [email, setEmail] = useState("chiz.montana.artist@gmail.com");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadDetails() {
    const { data, error } = await oauthApi().getAuthorizationDetails(authorization_id);
    if (error) {
      setError(error.message ?? "Could not load this authorization request.");
      return;
    }
    const immediate = data?.redirect_url ?? data?.redirect_to;
    if (immediate && !data?.client) {
      window.location.href = immediate;
      return;
    }
    setDetails(data);
  }

  useEffect(() => {
    (async () => {
      if (!authorization_id) {
        setError("Missing authorization request.");
        setReady(true);
        return;
      }
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        const { data: adminRole, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", data.session.user.id)
          .eq("role", "admin")
          .maybeSingle();
        if (roleError || !adminRole) {
          await supabase.auth.signOut();
          setError("Only the administrator can approve this connection.");
        } else {
          setSignedIn(true);
          await loadDetails();
        }
      }
      setReady(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorization_id]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError || !data.user) throw new Error("Sign-in failed");
      const { data: adminRole, error: roleError } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id)
        .eq("role", "admin")
        .maybeSingle();
      if (roleError || !adminRole) {
        await supabase.auth.signOut();
        throw new Error("Administrator access required");
      }
      setSignedIn(true);
      setPassword("");
      await loadDetails();
    } catch {
      setError("Email or password is incorrect, or this account is not an administrator.");
    } finally {
      setBusy(false);
    }
  }

  async function decide(approve: boolean) {
    setBusy(true);
    setError(null);
    const api = oauthApi();
    const { data, error } = approve
      ? await api.approveAuthorization(authorization_id)
      : await api.denyAuthorization(authorization_id);
    if (error) {
      setBusy(false);
      setError(error.message ?? "Could not complete this request.");
      return;
    }
    const target = data?.redirect_url ?? data?.redirect_to;
    if (!target) {
      setBusy(false);
      setError("No redirect returned by the authorization server.");
      return;
    }
    window.location.href = target;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="w-full max-w-sm rounded-2xl border border-border/60 bg-card/70 p-8 text-center shadow-2xl backdrop-blur-2xl">
        <p className="text-[11px] uppercase tracking-[0.4em] text-primary">Private Access</p>

        {!ready && <p className="mt-6 text-sm text-muted-foreground">Loading…</p>}

        {ready && !signedIn && (
          <form onSubmit={signIn}>
            <h1 className="display mt-3 text-2xl">Admin Sign In</h1>
            <input
              autoFocus
              type="email"
              required
              autoComplete="username"
              placeholder="Admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-6 w-full rounded-xl border border-border/70 bg-background/60 px-4 py-3 text-center outline-none focus:border-primary"
            />
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-3 w-full rounded-xl border border-border/70 bg-background/60 px-4 py-3 text-center outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={busy || !email || !password}
              className="mt-5 w-full rounded-full bg-primary px-6 py-3 text-xs font-bold uppercase tracking-[0.25em] text-primary-foreground disabled:opacity-50"
            >
              {busy ? "Signing in" : "Continue"}
            </button>
          </form>
        )}

        {ready && signedIn && (
          <>
            <h1 className="display mt-3 text-2xl">
              Connect {details?.client?.name ?? "this app"}
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              It will be able to use the Chiz Montana Hub tools as you.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => decide(false)}
                className="flex-1 rounded-full border border-border/70 px-6 py-3 text-xs font-bold uppercase tracking-[0.25em] disabled:opacity-50"
              >
                Deny
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => decide(true)}
                className="flex-1 rounded-full bg-primary px-6 py-3 text-xs font-bold uppercase tracking-[0.25em] text-primary-foreground disabled:opacity-50"
              >
                Approve
              </button>
            </div>
          </>
        )}

        {error && <p className="mt-4 text-xs text-destructive">{error}</p>}
      </div>
    </main>
  );
}