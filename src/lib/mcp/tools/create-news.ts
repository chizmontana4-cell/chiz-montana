import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, supabaseForUser, textResult, unauthenticated } from "../supabase";

export default defineTool({
  name: "create_news",
  title: "Create news post",
  description: "Publish or draft a Chiz Montana news / announcement post.",
  inputSchema: {
    title: z.string().describe("Headline."),
    body: z.string().optional().describe("Post body text."),
    is_published: z.boolean().optional().describe("Publish on the public site (default false)."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("news")
      .insert({
        title: input.title,
        body: input.body ?? null,
        is_published: input.is_published ?? false,
      })
      .select()
      .maybeSingle();
    return error ? errorResult(error.message) : textResult(data);
  },
});