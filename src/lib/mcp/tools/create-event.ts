import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { errorResult, supabaseForUser, textResult, unauthenticated } from "../supabase";

export default defineTool({
  name: "create_event",
  title: "Create event",
  description: "Add a new show or performance to the Chiz Montana events list.",
  inputSchema: {
    title: z.string().describe("Event name."),
    starts_at: z.string().describe("Start time as an ISO 8601 timestamp."),
    venue: z.string().optional(),
    city: z.string().optional(),
    country: z.string().optional(),
    description: z.string().optional(),
    ticket_url: z.string().optional().describe("Ticket link (https URL)."),
    is_published: z.boolean().optional().describe("Publish on the public site (default false)."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  handler: async (input, ctx) => {
    if (!ctx.isAuthenticated()) return unauthenticated();
    if (Number.isNaN(Date.parse(input.starts_at))) return errorResult("starts_at must be a valid ISO 8601 timestamp.");
    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase
      .from("events")
      .insert({
        title: input.title,
        starts_at: new Date(input.starts_at).toISOString(),
        venue: input.venue ?? null,
        city: input.city ?? null,
        country: input.country ?? null,
        description: input.description ?? null,
        ticket_url: input.ticket_url ?? null,
        is_published: input.is_published ?? false,
      })
      .select()
      .maybeSingle();
    return error ? errorResult(error.message) : textResult(data);
  },
});