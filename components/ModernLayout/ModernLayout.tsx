import React from "react";
import { HeroSection } from "../HeroSection";
import { ModernAbout } from "../ModernAbout";
import { ModernPortfolio } from "../ModernPortfolio";
import { ModernResume } from "../ModernResume";
import { AuroraBackground } from "../ui/aurora-background";
import { ModernAnimatedMenu } from "../ModernAnimatedMenu";
import ThemeSwitcher from "../ui/theme-switcher";
import { motion } from "framer-motion";

const ModernLayout = () => {
  return (
    <AuroraBackground>
      {/* Animated Menu */}
      <ModernAnimatedMenu />
      
      {/* Theme Switcher */}
      <ThemeSwitcher />
      
      <main className="relative w-full">
        {/* Hero Section */}
        <section id="home">
          <HeroSection />
        </section>

        {/* About Section */}
        <section id="about">
          <ModernAbout />
        </section>

        {/* Portfolio Section */}
        <section id="portfolio">
          <ModernPortfolio />
        </section>

        {/* Resume Section */}
        <section id="resume">
          <ModernResume />
        </section>
      </main>

      {/* Footer */}
      <motion.footer
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.6 }}
        viewport={{ once: true }}
        className="bg-neutral-100 dark:bg-neutral-900 px-4 sm:px-6 lg:px-8 py-12"
      >
        <div className="mx-auto max-w-7xl">
          <div className="space-y-4 text-center">
                         <h3 className="font-bold text-white text-2xl">
               Let&apos;s work together
             </h3>
             <p className="mx-auto max-w-2xl text-gray-300">
               I&apos;m always interested in new opportunities and exciting projects. 
               Feel free to reach out if you&apos;d like to collaborate!
             </p>
            <div className="flex justify-center space-x-6 pt-4">
              <a
                href="mailto:lcminhhp@gmail.com"
                className="text-gray-300 hover:text-blue-400 transition-colors duration-200"
              >
                Email
              </a>
              <a
                href="https://linkedin.com/in/lcminhhp/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-300 hover:text-blue-400 transition-colors duration-200"
              >
                LinkedIn
              </a>
              <a
                href="https://github.com/Kuro091/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-300 hover:text-blue-400 transition-colors duration-200"
              >
                GitHub
              </a>
            </div>
            <div className="pt-8 border-neutral-200 dark:border-neutral-700 border-t">
              <p className="text-gray-400 text-sm">
                © {new Date().getFullYear()} MinhLC. 
              </p>
            </div>
          </div>
        </div>
             </motion.footer>
     </AuroraBackground>
   );
 };

export default ModernLayout;