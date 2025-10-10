import React from "react";
import { motion } from "framer-motion";
import { BackgroundGradient } from "../ui/background-gradient";
import Link from "next/link";

const ContactSection = () => {
  const contactMethods = [
    {
      title: "Email",
      description: "Get in touch for projects or opportunities",
      value: "lcminhhp@gmail.com",
      link: "mailto:lcminhhp@gmail.com",
      icon: "📧",
      color: "from-blue-500 to-cyan-500"
    },
    {
      title: "LinkedIn",
      description: "Connect with me professionally",
      value: "linkedin.com/in/lcminhhp",
      link: "https://linkedin.com/in/lcminhhp/",
      icon: "💼",
      color: "from-blue-600 to-blue-800"
    },
    {
      title: "GitHub",
      description: "Check out my code and projects",
      value: "github.com/Kuro091",
      link: "https://github.com/Kuro091/",
      icon: "🐙",
      color: "from-gray-600 to-gray-800"
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="text-center"
      >
        <h2 className="mb-4 font-bold text-white text-3xl">
          Let&apos;s Connect
        </h2>
        <p className="text-gray-300 leading-relaxed">
          I&apos;m always interested in new opportunities and exciting projects. 
          Feel free to reach out if you&apos;d like to collaborate!
        </p>
      </motion.div>

      {/* Contact Methods */}
      <div className="gap-6 grid grid-cols-1 md:grid-cols-3">
        {contactMethods.map((method, index) => (
          <motion.div
            key={method.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 + index * 0.1 }}
            whileHover={{ y: -5 }}
          >
            <BackgroundGradient className="p-1 rounded-[22px] h-full">
              <Link
                href={method.link}
                target={method.link.startsWith('mailto:') ? '_self' : '_blank'}
                rel="noopener noreferrer"
                className="group block bg-black/40 backdrop-blur-xl p-6 border border-white/10 hover:border-white/20 rounded-[20px] h-full transition-all duration-300"
              >
                <div className="space-y-4 text-center">
                  <div className="text-4xl">{method.icon}</div>
                  <h3 className="font-bold text-white text-xl">{method.title}</h3>
                  <p className="text-gray-400 text-sm">{method.description}</p>
                  <p className="font-medium text-blue-400 group-hover:text-blue-300 text-sm transition-colors">
                    {method.value}
                  </p>
                </div>
              </Link>
            </BackgroundGradient>
          </motion.div>
        ))}
      </div>

      {/* Call to Action */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="text-center"
      >
        <div className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 backdrop-blur-sm p-6 border border-white/20 rounded-2xl">
          <h3 className="mb-2 font-bold text-white text-xl">
            Ready to work together?
          </h3>
          <p className="mb-4 text-gray-300">
            Let&apos;s discuss your next project and bring your ideas to life!
          </p>
          <Link
            href="mailto:lcminhhp@gmail.com"
            className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-600 hover:from-blue-700 to-purple-600 hover:to-purple-700 shadow-lg px-6 py-3 rounded-lg font-medium text-white transition-all duration-200"
          >
            Start a Conversation
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default ContactSection;
