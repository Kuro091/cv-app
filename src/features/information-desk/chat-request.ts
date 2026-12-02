import { z } from "zod";

export const MESSAGE_LIMIT = 800;
export const CONVERSATION_LIMIT = 12;
export const REPLY_TOKEN_LIMIT = 1024;
// Prose runs well under eight characters a token; the margin also holds the desk line a cut-off reply ends with.
export const REPLY_LIMIT = REPLY_TOKEN_LIMIT * 8;

const chatMessage = z.discriminatedUnion("role", [
  z.object({ role: z.literal("user"), content: z.string().min(1).max(MESSAGE_LIMIT) }),
  z.object({ role: z.literal("assistant"), content: z.string().min(1).max(REPLY_LIMIT) }),
]);

export const chatRequest = z.object({
  messages: z
    .array(chatMessage)
    .min(1)
    .max(CONVERSATION_LIMIT)
    .refine((messages) => messages.at(-1)?.role === "user", "The last message is the visitor's"),
});

export type ChatMessage = z.infer<typeof chatMessage>;
