import React, { useRef } from "react";
import { BackgroundGradient } from "../ui/background-gradient";
import { DraggableCardBody, DraggableCardContainer } from "../ui/draggable-card";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import badges from "../../data/badges";

const ModernAbout = () => {
  const constraintsRef = useRef(null);
  
  const techStacks = [
    {
      category: "Frontend",
      technologies: ["ReactJS", "NextJS", "VueJS", "Angular"],
      color: "from-blue-500 to-cyan-500",
      description: "Building beautiful, responsive user interfaces",
      icon: "⚛️"
    },
    {
      category: "Backend", 
      technologies: ["NodeJs", "Express", "NestJS", "Prisma"],
      color: "from-green-500 to-emerald-500", 
      description: "Creating robust and scalable server architectures",
      icon: "🚀"
    },
    {
      category: "Cloud & DevOps",
      technologies: ["Docker", "Kubernetes", "AWS", "GCP", "Firebase"],
      color: "from-purple-500 to-pink-500",
      description: "Deploying and managing applications at scale",
      icon: "☁️"
    }
  ];

  const skills = [
    "Problem Solving", "Team Collaboration", "Code Architecture", 
    "Performance Optimization", "Testing & QA", "Agile Development"
  ];

  return (
    <section id="about" className="z-20 relative px-4 sm:px-6 lg:px-8 py-20">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="mb-16 text-center"
        >
          <h2 className="mb-6 font-bold text-white text-4xl md:text-6xl">
            About Me
          </h2>
          <p className="mx-auto max-w-3xl text-gray-300 text-xl leading-relaxed">
            I provide full-stack services, but mainly focus on{" "}
            <span className="font-bold text-blue-400">web development</span>
          </p>
        </motion.div>

        {/* Draggable Description Cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          viewport={{ once: true }}
          className="mb-16"
        >
          <DraggableCardContainer className="relative w-full min-h-[500px] overflow-hidden">
            <DraggableCardBody className="top-10 left-[10%] absolute bg-black/60 border-blue-400/40 w-80">
              <h3 className="mb-4 font-bold text-white text-2xl">🎯 My Mission</h3>
              <p className="text-gray-300 leading-relaxed">
                I&apos;m passionate about creating amazing web experiences that combine beautiful design 
                with powerful functionality. My goal is to build applications that not only look great 
                but also solve real problems and provide exceptional user experiences.
              </p>
            </DraggableCardBody>

            <DraggableCardBody className="top-20 right-[10%] absolute bg-black/60 border-purple-400/40 w-80">
              <h3 className="mb-4 font-bold text-white text-2xl">💡 My Approach</h3>
              <p className="text-gray-300 leading-relaxed">
                I believe in clean, maintainable code and modern development practices. 
                Whether it&apos;s architecting scalable backend systems or crafting pixel-perfect 
                frontend interfaces, I focus on quality, performance, and user satisfaction.
              </p>
            </DraggableCardBody>
          </DraggableCardContainer>
        </motion.div>

        {/* Tech Stack Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          viewport={{ once: true }}
          className="mb-16"
        >
          <h3 className="mb-8 font-bold text-white text-3xl text-center">
            Technologies I Work With
          </h3>
          <div className="gap-6 grid grid-cols-1 md:grid-cols-3">
            {techStacks.map((stack, index) => (
              <motion.div
                key={stack.category}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 + index * 0.1 }}
                viewport={{ once: true }}
                whileHover={{ y: -5 }}
                className="group"
              >
                <BackgroundGradient className="p-1 rounded-[22px] h-full">
                  <div className="bg-black/40 backdrop-blur-xl p-6 border border-white/10 group-hover:border-white/20 rounded-[20px] h-full transition-all duration-300">
                    <div className="flex items-center mb-4">
                      <span className="mr-3 text-3xl">{stack.icon}</span>
                      <h4 className="font-bold text-white text-xl">{stack.category}</h4>
                    </div>
                    <p className="mb-4 text-gray-400 text-sm">{stack.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {stack.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="bg-white/10 px-3 py-1 border border-white/20 rounded-full text-white text-xs"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </BackgroundGradient>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Skills Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          viewport={{ once: true }}
          className="mb-16"
        >
          <h3 className="mb-6 font-bold text-white text-2xl text-center">
            Core Skills
          </h3>
          <div className="flex flex-wrap justify-center gap-3">
            {skills.map((skill, index) => (
              <motion.span
                key={skill}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.7 + index * 0.1 }}
                viewport={{ once: true }}
                whileHover={{ scale: 1.05 }}
                className="bg-white/10 backdrop-blur-sm px-4 py-2 border border-white/20 hover:border-white/40 rounded-full text-white transition-all duration-300"
              >
                {skill}
              </motion.span>
            ))}
          </div>
        </motion.div>

        {/* Certifications */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.8 }}
          viewport={{ once: true }}
          className="text-center"
        >
          <h3 className="mb-8 font-bold text-white text-2xl">
            Certifications & Achievements
          </h3>
          <div className="flex flex-wrap justify-center gap-6">
            {badges.map((badge, index) => (
              <motion.div
                key={badge.title}
                initial={{ opacity: 0, scale: 0.8 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.9 + index * 0.1 }}
                viewport={{ once: true }}
                whileHover={{ scale: 1.05, y: -5 }}
                className="group"
              >
                <Link href={badge.link} target="_blank" rel="noopener noreferrer">
                  <BackgroundGradient className="p-1 rounded-[22px]">
                    <div className="bg-black/40 backdrop-blur-xl p-4 border border-white/10 group-hover:border-white/20 rounded-[20px] transition-all duration-300">
                      <Image
                        alt={badge.title}
                        src={badge.imgUrl}
                        width={100}
                        height={100}
                        className="mx-auto group-hover:scale-110 transition-transform duration-300"
                      />
                      <p className="mt-2 max-w-[100px] text-gray-300 text-xs text-center">
                        {badge.title}
                      </p>
                    </div>
                  </BackgroundGradient>
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default ModernAbout;