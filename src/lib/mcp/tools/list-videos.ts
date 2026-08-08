import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, supabaseForUser, textResult, unauthenticated } from "../supabase";

export default defineTool({
  name: "list_videos",
  title: "List videos",
  description: "List videos in the Chiz Montana video library, newest first.",
  inputSchema: {
    category: z.string().optional().describe("Filter by category, e.g. music-video, live."),
    limit: z.number().int().optional().describe("Max rows to return (default 25)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ category, limit }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("videos")
      .select("id, title, category, external_url, is_featured, view_count, created_at")
      .order("created_at", { ascending: false })
      .limit(Math.min(Math.max(limit ?? 25, 1), 100));
    if (category) query = query.eq("category", category);
    const { data, error } = await query;
    return error ? errorResult(error.message) : textResult(data ?? []);
  },
});