import React from "react";
import { motion } from "framer-motion";
import { CardBody, CardContainer, CardItem } from "../ui/3d-card";
import Image from "next/image";
import Link from "next/link";
import useProjects from "./useProjects";
import { IconExternalLink, IconBrandGithub } from "@tabler/icons-react";

const PortfolioSection = () => {
  const projects = useProjects();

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
          My Work
        </h2>
        <p className="text-gray-300 leading-relaxed">
          Most of my time was working with <strong>private clients</strong>, so I didn&apos;t have the
          time to do side projects. That being said, here are some when I had the time!
        </p>
      </motion.div>

      {/* Projects Grid */}
      <div className="gap-6 grid grid-cols-1">
        {projects.map((project, index) => (
          <motion.div
            key={project.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: index * 0.1 }}
          >
            <CardContainer className="inter-var">
              <CardBody className="group/card relative bg-white/10 dark:hover:shadow-2xl dark:hover:shadow-purple-500/[0.3] backdrop-blur-md p-6 border border-purple-300/[0.3] rounded-xl w-full h-auto">
                <div className="flex md:flex-row flex-col gap-6">
                  {/* Project Image */}
                  <CardItem
                    translateZ="100"
                    rotateX={20}
                    rotateZ={-10}
                    className="w-full md:w-1/3"
                  >
                    <Image
                      src={project.imgUrl}
                      height="300"
                      width="400"
                      className="group-hover/card:shadow-xl rounded-xl w-full h-48 object-cover"
                      alt={project.title}
                    />
                  </CardItem>
                  
                  {/* Project Info */}
                  <div className="flex-1 space-y-4">
                    <CardItem
                      translateZ="50"
                      className="font-bold text-white text-2xl"
                    >
                      {project.title}
                    </CardItem>
                    
                    <CardItem
                      as="p"
                      translateZ="60"
                      className="text-gray-300 text-sm leading-relaxed"
                    >
                      {project.description}
                    </CardItem>
                    
                    {/* Tech Stack */}
                    <CardItem
                      translateZ="80"
                    >
                      <div className="flex flex-wrap gap-2">
                        {project.techStack?.slice(0, 6).map((tech, techIndex) => (
                          <span
                            key={tech}
                            className="bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded-full text-blue-600 dark:text-blue-400 text-xs"
                          >
                            {tech}
                          </span>
                        ))}
                        {project.techStack && project.techStack.length > 6 && (
                          <span className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-full text-gray-600 dark:text-gray-400 text-xs">
                            +{project.techStack.length - 6}
                          </span>
                        )}
                      </div>
                    </CardItem>

                    {/* Action Buttons */}
                    <div className="flex gap-3 pt-4">
                      {project.projectUrl && (
                        <CardItem
                          translateZ={20}
                          as={Link}
                          href={project.projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium text-white text-sm transition-colors"
                        >
                          <IconExternalLink size={16} />
                          Live Demo
                        </CardItem>
                      )}
                      <CardItem
                        translateZ={20}
                        as="button"
                        className="flex items-center gap-2 bg-black dark:bg-white px-4 py-2 rounded-lg font-bold text-white dark:text-black text-sm"
                      >
                        <IconBrandGithub size={16} />
                        View Code
                      </CardItem>
                    </div>
                  </div>
                </div>
              </CardBody>
            </CardContainer>
          </motion.div>
        ))}
      </div>

      {/* Call to action */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        className="text-center"
      >
        <p className="mb-4 text-gray-300">
          Interested in working together?
        </p>
        <Link
          href="mailto:lcminhhp@gmail.com"
          className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 px-6 py-3 rounded-lg font-medium text-white transition-colors duration-200"
        >
          Get in touch
        </Link>
      </motion.div>
    </div>
  );
};

export default PortfolioSection;
