export type ChizAIMessage = { role: "user" | "assistant"; content: string };
export type ChizAIMode = "chat" | "plan" | "create" | "build";

const MODE_GUIDANCE: Record<ChizAIMode, string> = {
  chat: "You are in Chat mode. Have a natural conversation and answer questions. Do not turn everything into a task.",
  plan: "You are in Plan mode. Help the user think clearly, compare options and make practical step-by-step plans.",
  create: "You are in Create mode. Help produce original lyrics, captions, bios, concepts, prompts and polished creative drafts.",
  build: "You are in Build mode. Focus on the website and digital projects. Be clear about what can be done with the connected website tools. Never claim to have changed code or settings unless an authorized action actually succeeded.",
};

export async function requestChizAI(accessToken: string, messages: ChizAIMessage[], mode: ChizAIMode = "chat"): Promise<{ content: string }> {
  const prepared = messages.map((message, index) => index === messages.length - 1 && message.role === "user"
    ? { ...message, content: MODE_GUIDANCE[mode] + "\n\n" + message.content }
    : message);
  const response = await fetch("https://chiz-ai.chiz-montana.workers.dev/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ messages: prepared }),
  });
  const result = await response.json().catch(() => null) as { content?: string; error?: string } | null;
  if (!response.ok) throw new Error(result?.error || `CHIZ AI request failed (${response.status}).`);
  if (!result?.content) throw new Error("CHIZ AI returned an empty reply.");
  return { content: result.content };
}