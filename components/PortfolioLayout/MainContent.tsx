import React from "react";
import { motion } from "framer-motion";
import { Section } from "./sections";

interface MainContentProps {
  section: Section;
}

const MainContent = ({ section }: MainContentProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.5 }}
      className="h-full"
    >
      {section.component}
    </motion.div>
  );
};

export default MainContent;
