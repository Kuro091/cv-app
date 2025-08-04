"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { cn } from "../../utils/cn";

export const TextGenerateEffect = ({
  words,
  className,
  filter = true,
  duration = 0.5,
}: {
  words: string;
  className?: string;
  filter?: boolean;
  duration?: number;
}) => {
  const [displayedWords, setDisplayedWords] = useState<string[]>([]);
  let wordsArray = words.split(" ");
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setDisplayedWords(wordsArray);
    }, 100);
    return () => clearTimeout(timer);
  }, [words]);

  const renderWords = () => {
    return (
      <motion.div>
        {wordsArray.map((word, idx) => {
          return (
            <motion.span
              key={word + idx}
              initial={{ opacity: 0, filter: filter ? "blur(10px)" : "none" }}
              animate={{ 
                opacity: displayedWords.length > idx ? 1 : 0,
                filter: displayedWords.length > idx && filter ? "blur(0px)" : filter ? "blur(10px)" : "none"
              }}
              transition={{ 
                duration: duration,
                delay: idx * 0.2 
              }}
              className="text-white"
            >
              {word}{" "}
            </motion.span>
          );
        })}
      </motion.div>
    );
  };

  return (
    <div className={cn("font-bold", className)}>
      <div className="mt-4">
        <div className="text-white text-2xl leading-snug tracking-wide">
          {renderWords()}
        </div>
      </div>
    </div>
  );
};