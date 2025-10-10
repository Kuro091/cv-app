import React from "react";
import { motion } from "framer-motion";
import { BackgroundGradient } from "../ui/background-gradient";
import Image from "next/image";
import contacts from "../../data/contacts";

const ProfileCard = () => {
  const personalInfo = [
    { label: "Email", value: "lcminhhp@gmail.com" },
    { label: "Birthday", value: "August 31, 1999" },
    { label: "Location", value: "Vietnam" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      className="w-full"
    >
      <BackgroundGradient className="p-1 rounded-[24px]">
        <div className="bg-black/50 backdrop-blur-xl p-8 border border-white/20 rounded-[22px]">
          <div className="flex lg:flex-row flex-col items-center lg:items-start lg:space-x-8 space-y-6 lg:space-y-0">
            {/* Left Side - Profile Image */}
            <div className="flex-shrink-0">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 opacity-75 blur-lg rounded-full animate-pulse"></div>
                <div className="z-10 relative bg-gradient-to-r from-blue-500 to-purple-500 p-1 rounded-full">
                  <Image
                    src="/images/cat3.png"
                    width={120}
                    height={120}
                    alt="Profile"
                    className="bg-black shadow-2xl rounded-full object-cover"
                  />
                </div>
              </div>
            </div>
            
            {/* Center - Name and Title */}
            <div className="flex-1 lg:text-left text-center">
              <h2 className="drop-shadow-lg mb-2 font-bold text-white text-3xl lg:text-4xl tracking-wide">
                MINHLC
              </h2>
              <div className="flex justify-center lg:justify-start items-center space-x-2 mb-4">
                <div className="bg-gradient-to-r from-blue-400 to-purple-400 rounded-full w-8 h-0.5"></div>
                <p className="font-medium text-blue-300 text-lg">
                  Full-stack Developer
                </p>
                <div className="bg-gradient-to-r from-purple-400 to-blue-400 rounded-full w-8 h-0.5"></div>
              </div>
              
              {/* Personal Info Cards */}
              <div className="gap-3 grid grid-cols-1 md:grid-cols-3 mb-4">
                {personalInfo.map((info, index) => (
                  <motion.div
                    key={info.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.3 + index * 0.1 }}
                    whileHover={{ scale: 1.02 }}
                    className="flex justify-between items-center bg-white/10 backdrop-blur-sm p-3 border border-white/20 hover:border-blue-400/50 rounded-xl transition-all duration-300"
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
            </div>

            {/* Right Side - Social Links */}
            <div className="flex-shrink-0">
              <div className="flex space-x-3">
                {contacts.map((contact, index) => (
                  <motion.a
                    key={contact.name}
                    href={contact.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, delay: 0.8 + index * 0.1 }}
                    whileHover={{ 
                      scale: 1.15, 
                      y: -3,
                    }}
                    whileTap={{ scale: 0.95 }}
                    className="flex justify-center items-center bg-white/10 hover:shadow-blue-500/25 hover:shadow-lg backdrop-blur-sm border border-white/30 rounded-xl w-14 h-14 transition-all duration-300"
                  >
                    <div className="text-white text-xl">
                      {contact.icon}
                    </div>
                  </motion.a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </BackgroundGradient>
    </motion.div>
  );
};

export default ProfileCard;
