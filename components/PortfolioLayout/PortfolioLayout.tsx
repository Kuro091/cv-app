import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AuroraBackground } from "../ui/aurora-background";
import ProfileCard from "./ProfileCard";
import NavigationTabs from "./NavigationTabs";
import MainContent from "./MainContent";
import { sections } from "./sections";

const PortfolioLayout = () => {
  const [activeSection, setActiveSection] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);

  const handleSectionChange = (index: number) => {
    if (isSpinning) return;
    setActiveSection(index);
  };

  const handleSpin = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    
    // Random spin with multiple rotations
    const randomIndex = Math.floor(Math.random() * sections.length);
    
    // Simulate spinning time
    setTimeout(() => {
      setActiveSection(randomIndex);
      setIsSpinning(false);
    }, 1000);
  };

  return (
    <AuroraBackground>
      <div className="flex flex-col h-screen overflow-hidden">
        {/* Top - Profile Card (Full Width) */}
        <div className="flex-shrink-0 p-4 lg:p-6 w-full">
          <ProfileCard />
        </div>

        {/* Bottom - Responsive Layout */}
        <div className="flex lg:flex-row flex-col flex-1 min-h-0">
          {/* Mobile - Horizontal Navigation */}
          <div className="lg:hidden p-4">
            <NavigationTabs
              sections={sections}
              activeSection={activeSection}
              onSectionChange={handleSectionChange}
              onSpin={handleSpin}
              isSpinning={isSpinning}
              isMobile={true}
            />
          </div>

          {/* Desktop - Left Side Navigation */}
          <div className="hidden lg:flex flex-shrink-0 p-6 w-80">
            <div className="top-6 sticky w-full">
              <NavigationTabs
                sections={sections}
                activeSection={activeSection}
                onSectionChange={handleSectionChange}
                onSpin={handleSpin}
                isSpinning={isSpinning}
                isMobile={false}
              />
            </div>
          </div>

          {/* Content Card - Full width on mobile, flex-1 on desktop */}
          <div className="flex-1 p-4 lg:p-6 min-h-0">
            <div className="bg-black/40 backdrop-blur-xl border border-white/20 rounded-2xl h-full overflow-y-auto">
              <div className="p-4 lg:p-8">
                <AnimatePresence mode="wait">
                  <MainContent
                    key={activeSection}
                    section={sections[activeSection]}
                  />
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AuroraBackground>
  );
};

export default PortfolioLayout;
