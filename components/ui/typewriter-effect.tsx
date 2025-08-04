"use client";
import { cn } from "../../utils/cn";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";

export const TypewriterEffect = ({
  words,
  className,
  cursorClassName,
}: {
  words: {
    text: string;
    className?: string;
  }[];
  className?: string;
  cursorClassName?: string;
}) => {
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");

  // Combine all words into one string
  const fullText = words.map(word => word.text).join(" ");

  useEffect(() => {
    if (currentCharIndex < fullText.length) {
      const timer = setTimeout(() => {
        setDisplayedText(fullText.slice(0, currentCharIndex + 1));
        setCurrentCharIndex(currentCharIndex + 1);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [currentCharIndex, fullText]);

  const renderWords = () => {
    return (
      <div className="inline">
        {words.map((word, wordIdx) => {
          const wordStart = words.slice(0, wordIdx).reduce((acc, w) => acc + w.text.length + 1, 0);
          const wordEnd = wordStart + word.text.length;
          const isWordVisible = currentCharIndex >= wordStart;
          const visibleChars = Math.max(0, Math.min(word.text.length, currentCharIndex - wordStart));
          
          return (
            <span key={`word-${wordIdx}`} className="inline-block">
              {word.text.split("").map((char, charIdx) => (
                <motion.span
                  key={`char-${wordIdx}-${charIdx}`}
                  initial={{ opacity: 0 }}
                  animate={{ 
                    opacity: charIdx < visibleChars ? 1 : 0,
                    display: charIdx < visibleChars ? "inline-block" : "none"
                  }}
                  transition={{ duration: 0.05 }}
                  className={cn(
                    "text-white",
                    word.className
                  )}
                >
                  {char}
                </motion.span>
              ))}
              {wordIdx < words.length - 1 && <span>&nbsp;</span>}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <div
      className={cn(
        "text-base sm:text-xl md:text-3xl lg:text-5xl font-bold text-center",
        className
      )}
    >
      {renderWords()}
      <motion.span
        initial={{
          opacity: 0,
        }}
        animate={{
          opacity: 1,
        }}
        transition={{
          duration: 0.8,
          repeat: Infinity,
          repeatType: "reverse",
        }}
        className={cn(
          "inline-block rounded-sm w-[4px] h-4 md:h-6 lg:h-10 bg-blue-400",
          cursorClassName
        )}
      ></motion.span>
    </div>
  );
};