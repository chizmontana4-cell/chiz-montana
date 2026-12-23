import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type ChatMessage = { role: "user" | "assistant"; content: string };

const SYSTEM_PROMPT =
  "You are the private AI manager for Chiz Montana, a South African Amapiano, Hip-Hop and Drill artist. Help with captions, hashtags, song titles, posting ideas, announcements, release planning, fan replies and website copy. Be practical, concise and natural. When useful, use South African English and light isiXhosa, but do not invent facts about the artist.";

async function askGemini(messages: ChatMessage[], apiKey: string) {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: messages.map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.content }],
        })),
        generationConfig: { temperature: 0.8, maxOutputTokens: 1200 },
      }),
    },
  );

  const payload = (await response.json().catch(() => null)) as
    | {
        error?: { message?: string };
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      }
    | null;

  if (!response.ok) {
    if (response.status === 429) return { error: "Gemini free quota or rate limit reached. Please try again later." };
    if (response.status === 403) return { error: "Google rejected this Gemini API project. Check that your AI Studio project has Gemini API access on its free tier." };
    if (response.status === 503) return { error: "Gemini is busy right now. Please try again in a moment." };
    return { error: payload?.error?.message || `Gemini request failed (${response.status}).` };
  }

  const content = payload?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();
  return content ? { content } : { error: "Gemini returned an empty reply. Please try again." };
}

async function askCompatibleGateway(messages: ChatMessage[], key: string, useOwn: boolean) {
  const baseUrl = useOwn
    ? process.env.AI_BASE_URL ?? "https://api.openai.com/v1"
    : "https://ai.gateway.lovable.dev/v1";
  const model = process.env.AI_MODEL ?? (useOwn ? "gpt-4o-mini" : "openai/gpt-5.6-sol");
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(useOwn ? { Authorization: `Bearer ${key}` } : { "Lovable-API-Key": key }),
    },
    body: JSON.stringify({
      model,
      ...(useOwn ? {} : { reasoning_effort: "none" }),
      messages: [{ role: "system", content: SYSTEM_PROMPT }, ...messages],
    }),
  });

  if (response.status === 429) return { error: "AI rate limit reached. Try again shortly." };
  if (response.status === 402) return { error: "AI credits exhausted. Add credits to continue." };
  if (!response.ok) return { error: `AI request failed (${response.status}).` };
  const json = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const content = json.choices?.[0]?.message?.content?.trim();
  return content ? { content } : { error: "AI returned an empty reply. Please try again." };
}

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
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" } as never);
    if (roleError || !isAdmin) throw new Error("Administrator access required");
    const request = getRequest();
    const authorization = request?.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) throw new Error("Please sign in again to use CHIZ AI.");
    const response = await fetch("https://chiz-ai.chiz-montana.workers.dev/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: authorization },
      body: JSON.stringify({ messages: data.messages }),
    });
    const result = await response.json().catch(() => null) as { content?: string; error?: string } | null;
    if (!response.ok) throw new Error(result?.error ?? `CHIZ AI request failed (${response.status}).`);
    return { content: result?.content ?? "CHIZ AI returned an empty response." };
  });
