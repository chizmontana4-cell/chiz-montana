import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, supabaseForUser, textResult, unauthenticated } from "../supabase";

export default defineTool({
  name: "list_events",
  title: "List events",
  description: "List Chiz Montana shows and performances, soonest first.",
  inputSchema: {
    upcoming_only: z.boolean().optional().describe("Only events starting in the future."),
    limit: z.number().int().optional().describe("Max rows to return (default 25)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ upcoming_only, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("events")
      .select("id, title, venue, city, country, starts_at, ticket_url, is_published")
      .order("starts_at", { ascending: true })
      .limit(Math.min(Math.max(limit ?? 25, 1), 100));
    if (upcoming_only) query = query.gte("starts_at", new Date().toISOString());
    const { data, error } = await query;
    return error ? errorResult(error.message) : textResult(data ?? []);
  },
});