import { profileSchema } from "./schema";

export const profile = profileSchema.parse({
  name: "Luu Cong Minh",
  headline: "Senior full-stack engineer who ships production AI automation",
  role: "Senior full-stack engineer, AI automation",
  statement: ["I build systems", "that stay easy", "to change."],
  portrait: "/images/portrait.webp",
  location: "Hanoi, Viet Nam",
  availability: "Open to remote full-time roles and contract work",
  summary:
    "I design and build production systems, from AI automation to real-time apps, and care how the code is structured, not only that it works. I work across TypeScript, NestJS, React, real-time systems and Kubernetes on AWS.",
  languages: ["English (fluent)", "Vietnamese (native)"],
});
