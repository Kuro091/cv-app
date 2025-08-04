import React from "react";
import { CardBody, CardContainer, CardItem } from "../ui/3d-card";
import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import useProjects from "../Portfolio/hooks/useProjects";
import { IconExternalLink, IconBrandGithub } from "@tabler/icons-react";

const ModernPortfolio = () => {
  const projects = useProjects();

  return (
    <section id="portfolio" className="bg-neutral-50 dark:bg-neutral-900/50 px-4 sm:px-6 lg:px-8 py-20">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="mb-16 text-center"
        >
          <h2 className="mb-4 font-bold text-white text-4xl md:text-6xl">
            My Work
          </h2>
          <p className="mx-auto mb-4 max-w-3xl text-gray-300 text-xl leading-relaxed">
            Most of my time was working with <strong>private clients</strong>, so I didn&apos;t have the
            time to do side projects.
          </p>
          <p className="text-gray-300 text-lg">
            That being said, here are some when I had the time! Check out more on{" "}
            <Link 
              className="font-bold text-blue-400 hover:text-blue-300 hover:underline" 
              href="https://github.com/Kuro091/"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </Link>
          </p>
        </motion.div>

        <div className="gap-8 grid grid-cols-1 md:grid-cols-2">
          {projects.map((project, index) => (
            <motion.div
              key={project.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              viewport={{ once: true }}
            >
              <CardContainer className="inter-var">
                <CardBody className="group/card relative bg-white/10 dark:hover:shadow-2xl dark:hover:shadow-purple-500/[0.3] backdrop-blur-md p-6 border border-purple-300/[0.3] rounded-xl w-auto sm:w-[30rem] h-auto">
                  <CardItem
                    translateZ="50"
                    className="font-bold text-white text-xl"
                  >
                    {project.title}
                  </CardItem>
                  <CardItem
                    as="p"
                    translateZ="60"
                    className="mt-2 max-w-sm text-gray-300 text-sm"
                  >
                    {project.description}
                  </CardItem>
                  <CardItem
                    translateZ="100"
                    rotateX={20}
                    rotateZ={-10}
                    className="mt-4 w-full"
                  >
                    <Image
                      src={project.imgUrl}
                      height="1000"
                      width="1000"
                      className="group-hover/card:shadow-xl rounded-xl w-full h-60 object-cover"
                      alt={project.title}
                    />
                  </CardItem>
                  
                  {/* Tech Stack */}
                  <CardItem
                    translateZ="80"
                    className="mt-4"
                  >
                    <div className="flex flex-wrap gap-2">
                      {project.techStack?.slice(0, 4).map((tech, techIndex) => (
                        <span
                          key={tech}
                          className="bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded-full text-blue-600 dark:text-blue-400 text-xs"
                        >
                          {tech}
                        </span>
                      ))}
                      {project.techStack && project.techStack.length > 4 && (
                        <span className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded-full text-gray-600 dark:text-gray-400 text-xs">
                          +{project.techStack.length - 4}
                        </span>
                      )}
                    </div>
                  </CardItem>

                  <div className="flex justify-between items-center mt-20">
                    {project.projectUrl && (
                      <CardItem
                        translateZ={20}
                        as={Link}
                        href={project.projectUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-xl font-normal dark:text-white text-xs"
                      >
                        Live Demo →
                      </CardItem>
                    )}
                    <CardItem
                      translateZ={20}
                      as="button"
                      className="bg-black dark:bg-white px-4 py-2 rounded-xl font-bold text-white dark:text-black text-xs"
                    >
                      View Code
                    </CardItem>
                  </div>
                </CardBody>
              </CardContainer>
            </motion.div>
          ))}
        </div>

        {/* Call to action */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          viewport={{ once: true }}
          className="mt-16 text-center"
        >
          <p className="mb-6 text-gray-300 text-lg">
            Interested in working together?
          </p>
          <Link
            href="mailto:lcminhhp@gmail.com"
            className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 px-8 py-3 rounded-lg font-medium text-white transition-colors duration-200"
          >
            Get in touch
          </Link>
        </motion.div>
      </div>
    </section>
  );
};

export default ModernPortfolio;