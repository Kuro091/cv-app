import React, { useState } from "react";
import { motion } from "framer-motion";
import { Section } from "./sections";

interface NavigationTabsProps {
  sections: Section[];
  activeSection: number;
  onSectionChange: (index: number) => void;
  onSpin: () => void;
  isSpinning: boolean;
  isMobile?: boolean;
}

const NavigationTabs = ({
  sections,
  activeSection,
  onSectionChange,
  onSpin,
  isSpinning,
  isMobile = false
}: NavigationTabsProps) => {
  const handleTabClick = (index: number) => {
    if (isSpinning) return;
    onSectionChange(index);
  };

  const handleSpin = () => {
    if (isSpinning) return;
    
    // Generate random section
    const randomSection = Math.floor(Math.random() * sections.length);
    
    // Simulate spinning time
    setTimeout(() => {
      onSectionChange(randomSection);
    }, 1000);
    
    onSpin();
  };

  return (
    <div className={`w-full ${isMobile ? 'h-auto' : 'h-full'}`}>
      {/* Navigation Tabs */}
      <div className={`bg-black/40 backdrop-blur-xl p-2 border border-white/20 rounded-lg ${
        isMobile 
          ? 'flex space-x-2 overflow-x-auto' 
          : 'space-y-2 h-full'
      }`}>
        {sections.map((section, index) => {
          const isActive = index === activeSection;
          
          return (
            <motion.button
              key={section.id}
              onClick={() => handleTabClick(index)}
              disabled={isSpinning}
              className={`flex items-center transition-all duration-300 ${
                isMobile 
                  ? `flex-shrink-0 px-3 py-2 rounded-lg ${
                      isActive 
                        ? 'bg-blue-600 text-white shadow-lg' 
                        : 'text-gray-300 hover:bg-white/10 hover:text-white'
                    }`
                  : `w-full space-x-3 px-4 py-3 rounded-lg ${
                      isActive 
                        ? 'bg-blue-600 text-white shadow-lg' 
                        : 'text-gray-300 hover:bg-white/10 hover:text-white'
                    }`
              }`}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <div className="text-xl">{section.icon}</div>
              <div className={`font-medium text-sm ${isMobile ? 'ml-2' : ''}`}>
                {section.title}
              </div>
              
              {/* Active indicator */}
              {isActive && (
                <motion.div
                  className={`bg-white rounded-full w-2 h-2 ${
                    isMobile ? 'ml-2' : 'ml-auto'
                  }`}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.3 }}
                />
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};

export default NavigationTabs;
