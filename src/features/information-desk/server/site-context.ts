import { caseStudies } from "@/content/case-studies";
import { certifications, education } from "@/content/credentials";
import { roles } from "@/content/experience";
import { profile } from "@/content/profile";
import { sideProjects } from "@/content/side-projects";
import { site } from "@/content/site";

function span(start: string, end: string | null): string {
  return `${start} to ${end ?? site.labels.present}`;
}

function profileSection(): string[] {
  return [
    "# Profile",
    `Name: ${profile.name}`,
    `Role: ${profile.role}`,
    `Headline: ${profile.headline}`,
    `Location: ${profile.location}`,
    `Availability: ${profile.availability}`,
    `Summary: ${profile.summary}`,
    `Languages: ${profile.languages.join(", ")}`,
  ];
}

function contactSection(): string[] {
  return [
    "# Contact",
    `Email: ${site.email}`,
    `LinkedIn: ${site.linkedin}`,
    `GitHub: ${site.github}`,
    `Website: ${site.url}`,
  ];
}

function experienceSection(): string[] {
  return [
    "# Experience",
    ...roles.flatMap((role) => [
      "",
      `## ${role.title} at ${role.employer}, ${role.location}, ${span(role.start, role.end)}`,
      role.summary,
      `Stack: ${role.stack.join(", ")}`,
    ]),
  ];
}

// Case studies stand apart from the roles: their clients are never named, so no line here may pair one with an employer.
function caseStudySection(): string[] {
  return [
    "# Case studies",
    ...caseStudies.flatMap((study) => [
      "",
      `## ${study.title}`,
      `Domain: ${study.domain}`,
      `Period: ${span(study.period.start, study.period.end)}`,
      study.summary,
      `Minh's part: ${study.share}`,
      `Stack: ${study.stack.join(", ")}`,
      `Parts of the system: ${study.architecture.nodes.map((node) => node.label).join(", ")}`,
      "Decisions:",
      ...study.decisions.map((decision) => `- ${decision.title}. ${decision.why}`),
    ]),
  ];
}

function sideProjectSection(): string[] {
  return [
    "# Side projects",
    ...sideProjects.flatMap((project) => [
      "",
      `## ${project.name}`,
      project.summary,
      ...(project.url ? [`Link: ${project.url}`] : []),
      `Stack: ${project.stack.join(", ")}`,
    ]),
  ];
}

function credentialSection(): string[] {
  return [
    "# Certifications",
    ...certifications.map((cert) => `- ${cert.name}, ${cert.issuer}, ${cert.year}`),
    "",
    "# Education",
    ...education.map(
      (entry) => `- ${entry.degree}, ${entry.school}, ${entry.start} to ${entry.end}`,
    ),
  ];
}

export function siteContext(): string {
  return [
    profileSection(),
    contactSection(),
    experienceSection(),
    caseStudySection(),
    sideProjectSection(),
    credentialSection(),
  ]
    .map((section) => section.join("\n"))
    .join("\n\n");
}
