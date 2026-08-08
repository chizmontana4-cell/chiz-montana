import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, supabaseForUser, textResult, unauthenticated } from "../supabase";

export default defineTool({
  name: "list_music",
  title: "List music releases",
  description: "List Chiz Montana tracks with release date, genre, featured flag and streaming links.",
  inputSchema: { limit: z.number().int().optional().describe("Max rows to return (default 25).") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ limit }, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("tracks")
      .select("id, title, genre, release_date, is_featured, is_published, streaming_links, play_count")
      .order("created_at", { ascending: false })
      .limit(Math.min(Math.max(limit ?? 25, 1), 100));
    return error ? errorResult(error.message) : textResult(data ?? []);
  },
});