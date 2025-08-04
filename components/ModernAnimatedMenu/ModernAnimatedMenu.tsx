import { useRef } from 'react';
import { useCycle, motion } from 'framer-motion';
import { useClientStore } from '../hooks/useClientStore';
import { IconX } from '@tabler/icons-react';

interface ModernAnimatedMenuProps {
  className?: string;
}

const ModernAnimatedMenu = ({ className }: ModernAnimatedMenuProps) => {
  const [isOpen, toggleOpen] = useCycle(false, true);
  const { setIsMenuOpen } = useClientStore();
  const containerRef = useRef<HTMLDivElement>(null);

  const sidebar = {
    open: {
      clipPath: `inset(0)`,
      transition: {
        type: 'spring',
        duration: 0.4,
        bounce: 0.1,
      },
    },
    closed: {
      clipPath: `inset(0px 0px 0px 100%)`,
      transition: {
        type: 'spring',
        duration: 0.6,
        bounce: 0.2,
      },
    },
  };

  const menuItems = [
    { 
      label: "Home", 
      href: "#home",
      description: "Welcome to my world",
      icon: "🏠",
      gradient: "from-blue-500 to-cyan-500"
    },
    { 
      label: "About", 
      href: "#about",
      description: "My story & skills",
      icon: "👨‍💻",
      gradient: "from-purple-500 to-pink-500"
    },
    { 
      label: "Portfolio", 
      href: "#portfolio",
      description: "Projects & creations",
      icon: "🚀",
      gradient: "from-green-500 to-teal-500"
    },
    { 
      label: "Resume", 
      href: "#resume",
      description: "Experience & achievements",
      icon: "📄",
      gradient: "from-orange-500 to-red-500"
    },
  ];

  const scrollToSection = (href: string) => {
    if (href.startsWith("#")) {
      const element = document.querySelector(href);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    }
    toggleOpen();
    setIsMenuOpen(!isOpen);
  };

  const itemVariants = {
    closed: {
      opacity: 0,
      y: 50,
      transition: {
        duration: 0.2
      }
    },
    open: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: {
        delay: i * 0.1 + 0.2,
        duration: 0.4,
        ease: "easeOut"
      }
    })
  };

  return (
    <>
      <motion.nav
        className='top-0 left-0 z-[100] fixed w-full h-full'
        animate={isOpen ? 'open' : 'closed'}
        ref={containerRef}
        style={{ pointerEvents: isOpen ? 'auto' : 'none' }}
      >
        <motion.div
          className='top-0 left-0 z-[101] fixed w-full h-full'
          style={{
            background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95) 0%, rgba(30, 41, 59, 0.95) 50%, rgba(15, 23, 42, 0.95) 100%)',
            backdropFilter: 'blur(20px)',
          }}
          variants={sidebar}
          initial={false}
        >
          {/* Background pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: `radial-gradient(circle at 2px 2px, rgba(59, 130, 246, 0.5) 1px, transparent 0)`,
              backgroundSize: '40px 40px'
            }} />
          </div>

          {/* Menu content */}
          <div className="z-10 relative flex flex-col justify-center items-center px-8 h-full">
            <motion.div
              className="w-full max-w-6xl"
              variants={{
                closed: { opacity: 0 },
                open: { opacity: 1, transition: { delay: 0.3 } }
              }}
            >
              {/* Header Section */}
              <motion.div 
                className="mb-16 text-center"
                variants={itemVariants}
                custom={0}
              >
                <motion.h2 
                  className="bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 mb-4 font-bold text-transparent text-white text-5xl md:text-7xl"
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5, duration: 0.8 }}
                >
                  Welcome
                </motion.h2>
                <motion.p 
                  className="text-gray-300 text-xl md:text-2xl"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7, duration: 0.8 }}
                >
                  Where would you like to explore?
                </motion.p>
              </motion.div>
              
              {/* Navigation Grid */}
              <motion.nav 
                className="gap-6 grid grid-cols-1 md:grid-cols-2 mb-16"
                variants={{
                  closed: { opacity: 0 },
                  open: { 
                    opacity: 1,
                    transition: {
                      delay: 0.5,
                      staggerChildren: 0.1
                    }
                  }
                }}
              >
                {menuItems.map((item, i) => (
                  <motion.button
                    key={item.label}
                    onClick={() => scrollToSection(item.href)}
                    className="group relative bg-white/5 hover:bg-white/10 backdrop-blur-sm p-8 border border-white/10 hover:border-white/20 rounded-2xl overflow-hidden text-left transition-all duration-500"
                    variants={itemVariants}
                    custom={i + 1}
                    whileHover={{ 
                      scale: 1.02, 
                      y: -5,
                      transition: { duration: 0.2 }
                    }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {/* Gradient Background Effect */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${item.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-500`} />
                    
                    {/* Icon */}
                    <motion.div 
                      className="mb-4 text-4xl group-hover:scale-110 transition-transform duration-300"
                      whileHover={{ rotate: 360 }}
                      transition={{ duration: 0.5 }}
                    >
                      {item.icon}
                    </motion.div>
                    
                    {/* Content */}
                    <div className="z-10 relative">
                      <h3 className="group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-blue-400 mb-2 font-bold text-white group-hover:text-transparent text-2xl md:text-3xl transition-all duration-300">
                        {item.label}
                      </h3>
                      <p className="text-gray-400 group-hover:text-gray-300 transition-colors duration-300">
                        {item.description}
                      </p>
                    </div>
                    
                    {/* Hover Arrow */}
                    <motion.div 
                      className="top-1/2 right-6 absolute opacity-0 group-hover:opacity-100 transition-opacity -translate-y-1/2 duration-300"
                      initial={{ x: -10 }}
                      whileHover={{ x: 0 }}
                    >
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </motion.div>
                  </motion.button>
                ))}
              </motion.nav>

              {/* Bottom Info */}
              <motion.div 
                className="space-y-6 text-center"
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2, duration: 0.8 }}
              >
                <div className="flex justify-center space-x-8 text-gray-400">
                  <div className="text-center">
                    <div className="font-bold text-white text-2xl">5+</div>
                    <div className="text-sm">Years Experience</div>
                  </div>
                  <div className="text-center">
                    <div className="font-bold text-white text-2xl">20+</div>
                    <div className="text-sm">Projects Completed</div>
                  </div>
                  <div className="text-center">
                    <div className="font-bold text-white text-2xl">100%</div>
                    <div className="text-sm">Client Satisfaction</div>
                  </div>
                </div>

                {/* Contact Links */}
                <div className="space-y-4">
                  <p className="text-gray-300 text-lg">Let&apos;s connect</p>
                  <div className="flex justify-center space-x-8">
                    <motion.a
                      href="mailto:lcminhhp@gmail.com"
                      className="text-blue-400 hover:text-blue-300 text-lg transition-colors"
                      whileHover={{ scale: 1.1, y: -2 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      📧 Email
                    </motion.a>
                    <motion.a
                      href="https://linkedin.com/in/lcminhhp/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 text-lg transition-colors"
                      whileHover={{ scale: 1.1, y: -2 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      💼 LinkedIn
                    </motion.a>
                    <motion.a
                      href="https://github.com/Kuro091/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-400 hover:text-blue-300 text-lg transition-colors"
                      whileHover={{ scale: 1.1, y: -2 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      🐙 GitHub
                    </motion.a>
                  </div>
                </div>
                
                <motion.div 
                  className="text-gray-500 text-sm"
                  animate={{ opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  Made with ❤️
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        </motion.div>

        {/* Close button */}
        <motion.button
          onClick={() => {
            toggleOpen();
            setIsMenuOpen(!isOpen);
          }}
          className='top-8 right-8 z-[102] fixed flex justify-center items-center bg-white/10 hover:bg-white/20 backdrop-blur-md rounded-full w-12 h-12 text-white transition-colors cursor-pointer'
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          animate={isOpen ? { opacity: 1 } : { opacity: 0 }}
        >
          <IconX size={24} />
        </motion.button>
      </motion.nav>

      {/* Menu trigger button */}
      <motion.button
        onClick={() => {
          toggleOpen();
          setIsMenuOpen(!isOpen);
        }}
        className='top-6 right-6 z-[102] fixed flex justify-center items-center bg-white/10 hover:bg-white/20 dark:bg-white/10 backdrop-blur-md border border-white/20 rounded-full w-14 h-14 transition-colors cursor-pointer'
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        initial={{ opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.5 }}
        style={{ 
          position: 'fixed',
          top: '1.5rem',
          right: '1.5rem'
        }}
      >
        <svg width='24' height='24' viewBox='0 0 23 23'>
          <motion.path
            fill='transparent'
            strokeWidth='2'
            stroke='currentColor'
            strokeLinecap='round'
            d='M 2 2.5 L 20 2.5'
            variants={{
              closed: { d: 'M 2 2.5 L 20 2.5' },
              open: { d: 'M 3 16.5 L 17 2.5' },
            }}
            animate={isOpen ? 'open' : 'closed'}
            className="text-white"
          />
          <motion.path
            fill='transparent'
            strokeWidth='2'
            stroke='currentColor'
            strokeLinecap='round'
            d='M 2 9.423 L 20 9.423'
            variants={{
              closed: { opacity: 1 },
              open: { opacity: 0 },
            }}
            animate={isOpen ? 'open' : 'closed'}
            transition={{ duration: 0.1 }}
            className="text-white"
          />
          <motion.path
            fill='transparent'
            strokeWidth='2'
            stroke='currentColor'
            strokeLinecap='round'
            d='M 2 16.346 L 20 16.346'
            variants={{
              closed: { d: 'M 2 16.346 L 20 16.346' },
              open: { d: 'M 3 2.5 L 17 16.346' },
            }}
            animate={isOpen ? 'open' : 'closed'}
            className="text-white"
          />
        </svg>
      </motion.button>
    </>
  );
};

export default ModernAnimatedMenu;