import { z } from "zod";

export const MESSAGE_LIMIT = 800;
export const CONVERSATION_LIMIT = 12;

const chatMessage = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(MESSAGE_LIMIT),
});

export const chatRequest = z.object({
  messages: z
    .array(chatMessage)
    .min(1)
    .max(CONVERSATION_LIMIT)
    .refine((messages) => messages.at(-1)?.role === "user", "The last message is the visitor's"),
});

export type ChatMessage = z.infer<typeof chatMessage>;
