import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/features/board/home-page";

export const Route = createFileRoute("/")({
  component: HomePage,
});
