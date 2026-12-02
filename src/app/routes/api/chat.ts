import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { features } from "@/content/features";
import { respond } from "@/features/information-desk/server/answer";

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: ({ request }) => respond(request, { open: features.informationDesk, env }),
    },
  },
});
