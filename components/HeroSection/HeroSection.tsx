import React from "react";
import { Spotlight } from "../ui/spotlight";
import { TypewriterEffect } from "../ui/typewriter-effect";
import { TextGenerateEffect } from "../ui/text-generate-effect";
import { BackgroundGradient } from "../ui/background-gradient";
import { FloatingDock } from "../ui/floating-dock";
import Image from "next/image";
import contacts from "../../data/contacts";
import { motion } from "framer-motion";

const HeroSection = () => {
  const words = [
    {
      text: "Hello,",
    },
    {
      text: "I'm",
    },
    {
      text: "MINHLC",
      className: "text-blue-500 dark:text-blue-500",
    },
  ];

  const description = "Full-stack Developer passionate about creating amazing web experiences with modern technologies like React, Next.js, Node.js, and cloud platforms.";

  const dockItems = contacts.map(contact => ({
    title: contact.name,
    icon: contact.icon,
    href: contact.link,
  }));

  const personalInfo = [
    { label: "Email", value: "lcminhhp@gmail.com" },
    { label: "Birthday", value: "August 31, 1999" },
    { label: "Location", value: "Vietnam" },
  ];

  return (
    <div className="relative flex justify-center items-center w-full min-h-screen">      
      {/* Spotlight effect */}
      <Spotlight className="-top-40 md:-top-20 left-0 md:left-60" fill="rgba(59, 130, 246, 0.4)" />
      
             <div className="z-30 relative mx-auto px-4 sm:px-6 lg:px-8 w-full max-w-7xl">
        <div className="items-center gap-12 grid grid-cols-1 lg:grid-cols-2 py-20 min-h-screen">
          {/* Left side - Profile card */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="flex justify-center lg:justify-start"
          >
            <div className="relative">
              {/* Animated background glow */}
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600 opacity-60 blur-xl rounded-[24px] animate-pulse"></div>
              
              <BackgroundGradient className="z-10 relative p-1 rounded-[24px]">
                <div className="bg-black/50 backdrop-blur-xl p-8 border border-white/20 rounded-[22px] w-full max-w-md">
                  <div className="flex flex-col items-center space-y-6 text-center">
                    {/* Profile Image with Enhanced Glow */}
                    <div className="relative">
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 opacity-75 blur-lg rounded-full animate-pulse"></div>
                      <div className="z-10 relative bg-gradient-to-r from-blue-500 to-purple-500 p-1 rounded-full">
                        <Image
                          src="/images/cat3.png"
                          width={180}
                          height={180}
                          alt="Profile"
                          className="bg-black shadow-2xl rounded-full object-cover"
                        />
                      </div>
                    </div>
                    
                    {/* Name and Title with Better Styling */}
                    <div className="space-y-2">
                      <h2 className="drop-shadow-lg font-bold text-white text-3xl tracking-wide">
                        MINHLC
                      </h2>
                      <div className="flex justify-center items-center space-x-2">
                        <div className="bg-gradient-to-r from-blue-400 to-purple-400 rounded-full w-8 h-0.5"></div>
                        <p className="font-medium text-blue-300 text-lg">
                          Full-stack Developer
                        </p>
                        <div className="bg-gradient-to-r from-purple-400 to-blue-400 rounded-full w-8 h-0.5"></div>
                      </div>
                    </div>

                    {/* Enhanced Info Cards */}
                    <div className="space-y-3 w-full">
                      {personalInfo.map((info, index) => (
                        <motion.div
                          key={info.label}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.6, delay: 0.3 + index * 0.1 }}
                          whileHover={{ scale: 1.02, backgroundColor: "rgba(255, 255, 255, 0.2)" }}
                          className="flex justify-between items-center bg-white/10 backdrop-blur-sm p-4 border border-white/20 hover:border-blue-400/50 rounded-xl transition-all duration-300 cursor-default"
                        >
                          <span className="font-medium text-blue-200 text-sm">
                            {info.label}
                          </span>
                          <span className="font-semibold text-white text-sm">
                            {info.value}
                          </span>
                        </motion.div>
                      ))}
                    </div>

                    {/* Custom Social Links with Better Design */}
                    <div className="pt-4 w-full">
                      <div className="flex justify-center space-x-4">
                        {dockItems.map((item, index) => (
                          <motion.a
                            key={item.title}
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.4, delay: 0.8 + index * 0.1 }}
                            whileHover={{ 
                              scale: 1.15, 
                              y: -3,
                              backgroundColor: "rgba(59, 130, 246, 0.2)",
                              borderColor: "rgba(59, 130, 246, 0.8)"
                            }}
                            whileTap={{ scale: 0.95 }}
                            className="flex justify-center items-center bg-white/10 hover:shadow-blue-500/25 hover:shadow-lg backdrop-blur-sm border border-white/30 rounded-xl w-14 h-14 transition-all duration-300"
                          >
                            <div className="text-white text-xl">
                              {item.icon}
                            </div>
                          </motion.a>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </BackgroundGradient>
            </div>
          </motion.div>

          {/* Right side - Animated text and description */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="space-y-8"
          >
            <TypewriterEffect words={words} />
            
                         <div className="max-w-lg">
               <TextGenerateEffect
                 className="text-white text-lg leading-relaxed"
                 words={description}
               />
             </div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 1.5 }}
              className="space-y-4"
            >
                             <h3 className="font-semibold text-white text-xl">
                 Technologies I work with:
               </h3>
              <div className="flex flex-wrap gap-3">
                {["React", "Next.js", "Node.js", "TypeScript", "AWS", "Docker"].map((tech, index) => (
                  <motion.span
                    key={tech}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, delay: 1.7 + index * 0.1 }}
                    className="bg-blue-50 dark:bg-blue-900/20 px-4 py-2 rounded-full font-medium text-blue-600 dark:text-blue-400 text-sm"
                  >
                    {tech}
                  </motion.span>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 2.2 }}
              className="flex gap-4"
            >
              <a
                href="/resume.pdf"
                target="_blank"
                className="bg-blue-600 hover:bg-blue-700 px-8 py-3 rounded-lg font-medium text-white transition-colors duration-200"
              >
                View Resume
              </a>
              <a
                href="#portfolio"
                className="hover:bg-neutral-50 dark:hover:bg-neutral-800 px-8 py-3 border border-neutral-300 dark:border-neutral-700 rounded-lg font-medium text-neutral-700 dark:text-neutral-300 transition-colors duration-200"
              >
                View Work
              </a>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default HeroSection;