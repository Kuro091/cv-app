import { createFileRoute } from "@tanstack/react-router";
import { profile } from "@/content/profile";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  return (
    <main>
      <h1>{profile.name}</h1>
    </main>
  );
}
