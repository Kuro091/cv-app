import React from "react";
import { motion } from "framer-motion";
import { BackgroundGradient } from "../ui/background-gradient";
import { IconDownload, IconEye } from "@tabler/icons-react";
import { useGTMDispatch } from '@elgorditosalsero/react-gtm-hook';
import Link from "next/link";

const downloadFile = (callback: () => void) => {
  const link = document.createElement('a');
  link.href = '/resume.pdf';
  link.setAttribute('download', 'resume.pdf');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  callback();
};

const ModernResume = () => {
  const sendDataToGTM = useGTMDispatch();

  const handleDownloadFile = () => {
    downloadFile(() => {
      sendDataToGTM({
        event: 'file_download',
        file_name: 'resume.pdf',
      });
    });
  };

  return (
    <section id="resume" className="px-4 sm:px-6 lg:px-8 py-20">
      <div className="mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="mb-16 text-center"
        >
          <h2 className="mb-4 font-bold text-white text-4xl md:text-6xl">
            Resume
          </h2>
          <p className="mx-auto max-w-2xl text-gray-300 text-xl leading-relaxed">
            Download or view my resume to learn more about my experience, skills, and achievements.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          viewport={{ once: true }}
          className="flex justify-center"
        >
          <BackgroundGradient className="p-1 rounded-[22px] w-full max-w-md">
            <div className="bg-black/60 backdrop-blur-xl p-8 border border-white/20 rounded-[20px]">
              <div className="space-y-6 text-center">
                <div className="flex justify-center items-center bg-gradient-to-r from-blue-500 to-purple-600 mx-auto rounded-full w-20 h-20">
                  <svg 
                    className="w-10 h-10 text-white" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" 
                    />
                  </svg>
                </div>

                <div>
                  <h3 className="mb-2 font-bold text-white text-2xl">
                    MinhLC Resume
                  </h3>
                  <p className="text-gray-300">
                    Full-stack Developer with expertise in modern web technologies
                  </p>
                </div>

                <div className="space-y-4">
                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Link
                      href="/resume.pdf"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex justify-center items-center gap-3 bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl px-6 py-3 rounded-lg w-full font-medium text-white transition-all duration-200"
                    >
                      <IconEye size={20} />
                      View Resume
                    </Link>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <button
                      onClick={handleDownloadFile}
                      className="flex justify-center items-center gap-3 hover:bg-white/10 px-6 py-3 border border-white/30 hover:border-white/50 rounded-lg w-full font-medium text-white transition-all duration-200"
                    >
                      <IconDownload size={20} />
                      Download Resume
                    </button>
                  </motion.div>
                </div>

                <div className="pt-4 border-white/20 border-t">
                  <p className="text-gray-400 text-sm">
                    Last updated: September 2024
                  </p>
                </div>
              </div>
            </div>
          </BackgroundGradient>
        </motion.div>

        {/* Additional info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          viewport={{ once: true }}
          className="mt-16 text-center"
        >
          <div className="gap-8 grid grid-cols-1 md:grid-cols-3 mx-auto max-w-3xl">
            <div className="text-center">
              <div className="mb-2 font-bold text-blue-400 text-3xl">
                5+
              </div>
              <p className="text-gray-300">
                Years Experience
              </p>
            </div>
            <div className="text-center">
              <div className="mb-2 font-bold text-green-400 text-3xl">
                20+
              </div>
              <p className="text-gray-300">
                Projects Completed
              </p>
            </div>
            <div className="text-center">
              <div className="mb-2 font-bold text-blue-400 text-3xl">
                4
              </div>
              <p className="text-gray-300">
                Certifications
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default ModernResume;