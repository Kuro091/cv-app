import { useState } from "react";
import { CONVERSATION_LIMIT, type ChatMessage, chatRequest } from "./chat-request";

export type DeskStatus = "idle" | "streaming" | "busy" | "closed" | "unavailable";

const refusals = new Map<number, DeskStatus>([
  [429, "busy"],
  [503, "closed"],
]);

// Dropping whole exchanges from the front keeps the conversation opening with a question.
function latest(messages: ChatMessage[]): ChatMessage[] {
  const kept = messages.slice(-CONVERSATION_LIMIT);
  return kept.at(0)?.role === "assistant" ? kept.slice(1) : kept;
}

function withReply(messages: ChatMessage[], text: string): ChatMessage[] {
  const last = messages.at(-1);
  if (last?.role !== "assistant") return [...messages, { role: "assistant", content: text }];
  return [...messages.slice(0, -1), { role: "assistant", content: last.content + text }];
}

export function useDesk() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<DeskStatus>("idle");

  async function converse(conversation: ChatMessage[]) {
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: conversation }),
      });
      if (!response.ok || response.body === null) {
        setStatus(refusals.get(response.status) ?? "unavailable");
        return;
      }
      const reply = response.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let part = await reply.read(); !part.done; part = await reply.read()) {
        const text = part.value;
        setMessages((current) => withReply(current, text));
      }
      setStatus("idle");
    } catch {
      setStatus("unavailable");
    }
  }

  // Answers whether the desk took the question, so the asker can keep one it did not.
  function ask(question: string): boolean {
    const deskTaken = status === "streaming" || status === "closed";
    if (deskTaken) return false;

    const request = chatRequest.safeParse({
      messages: latest([...messages, { role: "user", content: question.trim() }]),
    });
    if (!request.success) {
      setStatus("unavailable");
      return false;
    }

    setMessages(request.data.messages);
    setStatus("streaming");
    void converse(request.data.messages);
    return true;
  }

  return { messages, status, ask };
}
