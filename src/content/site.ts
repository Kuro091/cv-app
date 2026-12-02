import { siteSchema } from "./schema";

const labels = {
  start: "Start",
  emailMe: "Email me",
  downloadResume: "Download résumé",
  informationDesk: "Information desk",
  nowBoarding: "Now boarding",
  departures: "Departures",
  sideProjects: "Side projects",
  credentials: "Credentials",
  contact: "Contact",
  endOfTheLine: "End of the line",
  askPlaceholder: "Ask about my work",
  deskBusy: "The information desk is busy. Please try again in a minute.",
  deskClosed: "The information desk is closed right now.",
  deskDeclined: "The information desk cannot help with that question. Please email Minh instead.",
  deskUnavailable: "The information desk was cut off. Please try again in a moment.",
  deskSend: "Send",
  deskClose: "Close",
  sectionMenu: "Sections",
  now: "Now",
  live: "Live",
  archived: "Archived",
  present: "present",
  email: "Email",
  linkedin: "LinkedIn",
  github: "GitHub",
  resume: "Résumé",
  experience: "Experience",
  selectedSystems: "Selected systems",
  certifications: "Certifications",
  education: "Education",
  languages: "Languages",
  whatItDoes: "What it does",
  architecture: "Architecture",
  architectureDrawing: "Architecture drawing",
  architectureScene: "Architecture model",
  decisions: "Decisions",
  share: "My part",
  stack: "Stack",
  backToDepartures: "Back to departures",
  previousDeparture: "Previous departure",
  nextDeparture: "Next departure",
  stationBar: "Station",
  callsAt: "Calls at",
  routeHint: "Hover a decision to see the route it takes",
  routeLit: "Lit on the architecture",
  edgeRequest: "Request",
  edgeMessage: "Message",
  edgeStream: "Stream",
  notFound: "No train leaves from this platform",
  platform: "Platform",
  recreatedNote: "Recreated illustration with sample data",
  corgiName: "Station-master corgi menu",
  corgiHint: "Opens a ticket of places to go and a trick to ask for.",
  corgiTrick: "Do a trick",
  corgiBark: "Woof!",
  corgiSit: "Sits up",
  corgiSpin: "Spins around",
  skipToContent: "Skip to content",
};

export type LabelKey = keyof typeof labels;

// Parsed to check every entry; the labels keep their own keys.
export const site = {
  ...siteSchema.parse({
    url: "https://minhlc.me",
    email: "lcminhhp@gmail.com",
    linkedin: "https://www.linkedin.com/in/lcminhhp",
    github: "https://github.com/Kuro091",
    deskSuggestions: [
      "What is Minh working on now?",
      "How does Minh structure a codebase?",
      "What has Minh automated with AI?",
    ],
    labels,
  }),
  labels,
};

export const emailLink = `mailto:${site.email}`;

export const resumePdf = "/resume.pdf";

export const shareImage = {
  path: "/og.png",
  width: 1200,
  height: 630,
  alt: "The departures board that opens the site, with Minh's statement in split-flap letters",
};
