import { siteSchema } from "./schema";

export const site = siteSchema.parse({
  url: "https://minhlc.me",
  email: "lcminhhp@gmail.com",
  linkedin: "https://www.linkedin.com/in/lcminhhp",
  github: "https://github.com/Kuro091",
  bookingUrl: "mailto:lcminhhp@gmail.com?subject=Call",
  labels: {
    bookCall: "Book a call",
    downloadResume: "Download résumé",
    informationDesk: "Information desk",
    nowBoarding: "Now boarding",
    departures: "Departures",
    earlierBoards: "Earlier boards",
    sideProjects: "Side projects",
    credentials: "Credentials",
    contact: "Contact",
    askPlaceholder: "Ask about my work",
    deskClosed: "The information desk is closed right now. Please email me instead.",
  },
});
