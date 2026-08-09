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
    // Portable provider selection.
    // Preferred (your own account): set AI_API_KEY, and optionally AI_BASE_URL
    // (default https://api.openai.com/v1) and AI_MODEL.
    // Fallback: Lovable AI Gateway while you build inside Lovable.
    const ownKey = process.env["AI_API_KEY"];
    const lovableKey = process.env["LOVABLE_API_KEY"];
    const useOwn = Boolean(ownKey);
    const key = ownKey ?? lovableKey;
    if (!key) throw new Error("AI is not configured");

    const baseUrl = useOwn
      ? (process.env["AI_BASE_URL"] ?? "https://api.openai.com/v1")
      : "https://ai.gateway.lovable.dev/v1";
    const model = process.env["AI_MODEL"] ?? (useOwn ? "gpt-4o-mini" : "openai/gpt-5.6-sol");

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(useOwn ? { Authorization: `Bearer ${key}` } : { "Lovable-API-Key": key }),
      },
      body: JSON.stringify({
        model,
        ...(useOwn ? {} : { reasoning_effort: "none" }),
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