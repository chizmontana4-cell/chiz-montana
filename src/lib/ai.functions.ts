import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const askAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z
      .object({
        messages: z
          .array(
            z.object({
              role: z.enum(["user", "assistant"]),
              content: z.string().min(1).max(4000),
            }),
          )
          .min(1)
          .max(30),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const key = process.env["LOVABLE_API_KEY"];
    if (!key) throw new Error("AI is not configured");

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Lovable-API-Key": key },
      body: JSON.stringify({
        model: "openai/gpt-5.6-sol",
        reasoning_effort: "none",
        messages: [
          {
            role: "system",
            content:
              "You are the private AI manager for Chiz Montana, an Amapiano, Hip-Hop and Drill artist. You help with captions, hashtags, titles, best posting times, announcements, release planning, fan replies and website copy. Be concise, punchy and on-brand.",
          },
          ...data.messages,
        ],
      }),
    });

    if (res.status === 429) return { error: "Rate limit reached. Try again shortly." };
    if (res.status === 402) return { error: "AI credits exhausted. Add credits to continue." };
    if (!res.ok) return { error: `AI request failed (${res.status})` };

    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return { content: json.choices?.[0]?.message?.content ?? "" };
  });