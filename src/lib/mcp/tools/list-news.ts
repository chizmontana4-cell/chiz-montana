import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, supabaseForUser, textResult, unauthenticated } from "../supabase";

export default defineTool({
  name: "list_news",
  title: "List news posts",
  description: "List Chiz Montana news and announcement posts, newest first.",
  inputSchema: { limit: z.number().int().optional().describe("Max rows to return (default 25).") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("news")
      .select("id, title, body, is_published, published_at")
      .order("published_at", { ascending: false })
      .limit(Math.min(Math.max(limit ?? 25, 1), 100));
    return error ? errorResult(error.message) : textResult(data ?? []);
  },
});