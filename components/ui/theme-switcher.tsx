"use client";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { IconSun, IconMoon, IconPalette } from "@tabler/icons-react";

const ThemeSwitcher = () => {
  const [theme, setTheme] = useState<"light" | "dark" | "auto">("dark");
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Force dark theme always
    setTheme("dark");
    applyTheme("dark");
    localStorage.setItem("theme", "dark");
  }, []);

  const applyTheme = (newTheme: "light" | "dark" | "auto") => {
    const root = document.documentElement;
    
    if (newTheme === "dark") {
      root.classList.add("dark");
    } else if (newTheme === "light") {
      root.classList.remove("dark");
    } else {
      // Auto mode - follow system preference
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      if (mediaQuery.matches) {
        root.classList.add("dark");
      } else {
        root.classList.remove("dark");
      }
    }
  };

  const handleThemeChange = (newTheme: "light" | "dark" | "auto") => {
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    applyTheme(newTheme);
    setIsOpen(false);
  };

  const themeOptions = [
    { id: "light", icon: IconSun, label: "Light", color: "text-yellow-500" },
    { id: "dark", icon: IconMoon, label: "Dark", color: "text-blue-400" },
    { id: "auto", icon: IconPalette, label: "Auto", color: "text-blue-400" },
  ];

  const currentTheme = themeOptions.find(option => option.id === theme);

  return (
    <motion.div
             className="right-6 bottom-6 z-[60] fixed"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 1, duration: 0.3 }}
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="right-0 bottom-16 absolute bg-white dark:bg-gray-800 shadow-xl p-2 border border-gray-200 dark:border-gray-700 rounded-lg min-w-[120px]"
          >
            {themeOptions.map((option) => {
              const Icon = option.icon;
              return (
                <button
                  key={option.id}
                  onClick={() => handleThemeChange(option.id as "light" | "dark" | "auto")}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-700 ${
                    theme === option.id
                      ? "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                      : "text-gray-700 dark:text-gray-300"
                  }`}
                >
                  <Icon size={16} className={theme === option.id ? option.color : ""} />
                  {option.label}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        className="flex justify-center items-center bg-white dark:bg-gray-800 shadow-lg hover:shadow-xl border border-gray-200 dark:border-gray-700 rounded-full w-14 h-14 text-gray-700 dark:text-gray-300 transition-shadow"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        {currentTheme && (
          <motion.div
            key={theme}
            initial={{ rotate: -180, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            <currentTheme.icon size={20} className={currentTheme.color} />
          </motion.div>
        )}
      </motion.button>
    </motion.div>
  );
};

export default ThemeSwitcher;