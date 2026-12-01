import { z } from "zod";
import { sideProjectSchema } from "./schema";

export const sideProjects = z.array(sideProjectSchema).parse([
  {
    name: "CVA Preview",
    summary:
      "A published VS Code extension that renders every variant of a class-variance-authority definition next to the code, styled with the project's own Tailwind theme.",
    url: "https://marketplace.visualstudio.com/items?itemName=Minhh.cva-preview",
    stack: ["TypeScript", "VS Code API", "Tailwind CSS"],
  },
  {
    name: "Claude Sounds",
    summary:
      "A menu-bar app and command-line tool that plays voice lines when Claude Code hooks fire.",
    stack: ["Tauri", "Rust", "React"],
  },
  {
    name: "GPS video web component",
    summary:
      "A drop-in web component that plays a vehicle's GPS camera video live, as a replay or from history, in any page or framework.",
    stack: ["Web Components", "TypeScript"],
  },
]);
