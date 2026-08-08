import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, supabaseForUser, textResult, unauthenticated } from "../supabase";

export default defineTool({
  name: "list_fan_messages",
  title: "List fan and booking messages",
  description: "Read messages submitted through the Chiz Montana contact and booking form.",
  inputSchema: {
    unread_only: z.boolean().optional().describe("Only messages that have not been marked read."),
    limit: z.number().int().optional().describe("Max rows to return (default 25)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ unread_only, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("messages")
      .select("id, name, email, kind, subject, body, is_read, created_at")
      .order("created_at", { ascending: false })
      .limit(Math.min(Math.max(limit ?? 25, 1), 100));
    if (unread_only) query = query.eq("is_read", false);
    const { data, error } = await query;
    return error ? errorResult(error.message) : textResult(data ?? []);
  },
});