export type ChizAIMessage = { role: "user" | "assistant"; content: string };
export type ChizAIMode = "chat" | "plan" | "create" | "build";

export async function requestChizAI(accessToken: string, messages: ChizAIMessage[], mode: ChizAIMode = "chat"): Promise<{ content: string }> {
  const response = await fetch("https://chiz-ai.chiz-montana.workers.dev/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ messages, mode }),
  });
  const result = await response.json().catch(() => null) as { content?: string; error?: string } | null;
  if (!response.ok) throw new Error(result?.error || `CHIZ AI request failed (${response.status}).`);
  if (!result?.content) throw new Error("CHIZ AI returned an empty reply.");
  return { content: result.content };
}