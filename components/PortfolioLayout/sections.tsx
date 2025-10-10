import { ReactNode } from "react";
import AboutSection from "./AboutSection";
import PortfolioSection from "./PortfolioSection";
import ResumeSection from "./ResumeSection";
import ContactSection from "./ContactSection";

export interface Section {
  id: string;
  title: string;
  icon: string;
  color: string;
  component: ReactNode;
}

export const sections: Section[] = [
  {
    id: "about",
    title: "About Me",
    icon: "👨‍💻",
    color: "from-blue-500 to-cyan-500",
    component: <AboutSection />
  },
  {
    id: "portfolio",
    title: "My Work",
    icon: "🚀",
    color: "from-purple-500 to-pink-500",
    component: <PortfolioSection />
  },
  {
    id: "resume",
    title: "Resume",
    icon: "📄",
    color: "from-green-500 to-teal-500",
    component: <ResumeSection />
  },
  {
    id: "contact",
    title: "Contact",
    icon: "📧",
    color: "from-orange-500 to-red-500",
    component: <ContactSection />
  }
];
