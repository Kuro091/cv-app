import { z } from "zod";
import { sideProjectSchema } from "./schema";

export const sideProjects = z.array(sideProjectSchema).parse([
  {
    name: "CVA Preview",
    summary:
      "A published VS Code extension that renders every variant of a class-variance-authority definition next to the code, styled with the project's own Tailwind theme.",
    url: "https://marketplace.visualstudio.com/items?itemName=Minhh.cva-preview",
    stack: ["TypeScript", "VS Code API", "Tailwind CSS"],
    icon: { src: "/images/projects/cva-preview-icon.svg", width: 128, height: 128 },
    visual: {
      kind: "screenshot",
      src: "/images/projects/cva-preview-screenshot.webp",
      width: 760,
      height: 500,
      alt: "The CVA Preview panel: a button's variants as rows and its rest, hover, focus and disabled states as columns, each drawn with the project's own theme.",
    },
  },
  {
    name: "Claude Sounds",
    summary:
      "A menu-bar app and command-line tool that plays voice lines when Claude Code hooks fire.",
    stack: ["Tauri", "Rust", "React"],
    icon: { src: "/images/projects/claude-sounds-icon.svg", width: 1024, height: 1024 },
    visual: { kind: "recreated", drawing: "claudeSounds" },
  },
  {
    name: "GPS video web component",
    summary:
      "A drop-in web component that plays a vehicle's GPS camera video live, as a replay or from history, in any page or framework.",
    stack: ["Web Components", "TypeScript"],
    visual: { kind: "recreated", drawing: "videoPlayer" },
  },
]);
