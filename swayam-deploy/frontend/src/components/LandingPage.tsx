import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AppUser } from '../services/authService';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { 
  Microscope, 
  ShieldAlert, 
  Activity, 
  History, 
  FileText, 
  Brain,
  ArrowRight,
  CheckCircle2,
  Zap,
  ChevronRight,
  Sun,
  Moon
} from 'lucide-react';
import { cn } from '../lib/utils';
import SwayamLogo from './SwayamLogo';
import { useTheme } from '../context/ThemeContext';

interface LandingPageProps {
  user: AppUser | null;
}

const BacteriaBackground = ({ shapes, mouseX, mouseY }: { shapes: any[], mouseX: any, mouseY: any }) => {
  const springX = useSpring(mouseX, { damping: 50, stiffness: 200 });
  const springY = useSpring(mouseY, { damping: 50, stiffness: 200 });

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {shapes.map((shape) => (
        <motion.div
          key={shape.id}
          style={{
            position: 'absolute',
            top: shape.top,
            left: shape.left,
            x: springX,
            y: springY,
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ 
              opacity: [shape.opacity * 0.6, shape.opacity, shape.opacity * 0.6],
              x: shape.pathX,
              y: shape.pathY,
              rotate: [0, 180, 360],
              scale: [1, 1.1, 1]
            }}
            transition={{
              duration: shape.duration,
              repeat: Infinity,
              ease: "easeInOut",
              delay: shape.delay
            }}
            style={{
              width: shape.type === 'rod' ? shape.size * 3 : shape.size,
              height: shape.size,
              borderRadius: shape.type === 'rod' ? '999px' : '50%',
              backgroundColor: 'currentColor',
              filter: 'blur(1px)',
            }}
            className="text-emerald-400/50 dark:text-[#00ff9d]/30"
          />
        </motion.div>
      ))}
    </div>
  );
};

export default function LandingPage({ user }: LandingPageProps) {
  const { theme, toggleTheme } = useTheme();

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const { clientX, clientY } = e;
      const moveX = (clientX - window.innerWidth / 2) / 30;
      const moveY = (clientY - window.innerHeight / 2) / 30;
      mouseX.set(moveX);
      mouseY.set(moveY);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  const bacteriaShapes = [
    // Rods
    ...Array(40).fill(null).map((_, i) => ({
      id: `rod-${i}`,
      type: 'rod',
      size: Math.random() * 20 + 10,
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      duration: Math.random() * 10 + 10,
      delay: Math.random() * -20,
      opacity: Math.random() * 0.4 + 0.2,
      pathX: [0, Math.random() * 200 - 100, Math.random() * 200 - 100, 0],
      pathY: [0, Math.random() * 200 - 100, Math.random() * 200 - 100, 0],
    })),
    // Cocci
    ...Array(50).fill(null).map((_, i) => ({
      id: `cocci-${i}`,
      type: 'cocci',
      size: Math.random() * 12 + 8,
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      duration: Math.random() * 8 + 8,
      delay: Math.random() * -15,
      opacity: Math.random() * 0.4 + 0.2,
      pathX: [0, Math.random() * 150 - 75, Math.random() * 150 - 75, 0],
      pathY: [0, Math.random() * 150 - 75, Math.random() * 150 - 75, 0],
    }))
  ];

  const features = [
    {
      title: "Instant AI Detection",
      description: "Upload any microscopy image and receive species identification in under 3 seconds with confidence scoring.",
      icon: Microscope,
      color: "text-blue-400",
      bg: "bg-blue-400/10"
    },
    {
      title: "Risk Assessment",
      description: "Automatic pathogenicity scoring and risk classification (Low / Medium / High) based on detected species.",
      icon: ShieldAlert,
      color: "text-amber-400",
      bg: "bg-amber-400/10"
    },
    {
      title: "Scientific description",
      description: "Comprehensive dataset describing specimen characteristics and experimental conditions.",
      icon: Zap,
      color: "text-pink-400",
      bg: "bg-pink-400/10"
    },
    {
      title: "Analysis History",
      description: "All your scans are stored securely. Search, filter, and compare analyses across sessions.",
      icon: History,
      color: "text-purple-400",
      bg: "bg-purple-400/10"
    },
    {
      title: "Export Reports",
      description: "Download PDF reports or Excel data exports for lab records, research, or clinical documentation.",
      icon: FileText,
      color: "text-indigo-400",
      bg: "bg-indigo-400/10"
    },
    {
      title: "Data Insights",
      description: "Advanced analytics and statistical breakdowns of your scan history for deeper research understanding.",
      icon: Activity,
      color: "text-rose-400",
      bg: "bg-rose-400/10"
    }
  ];

  const steps = [
    {
      number: "01",
      title: "Upload Image",
      description: "Drag & drop your microscopy image (Gram-stained, brightfield, or phase-contrast) or capture directly from your camera.",
      icon: Microscope
    },
    {
      number: "02",
      title: "AI Analyzes",
      description: "The SWAYAM engine processes your image using deep learning models trained on thousands of verified bacterial samples.",
      icon: Zap
    },
    {
      number: "03",
      title: "Get Results",
      description: "Receive species identification, confidence score, colony count, risk level, and treatment recommendations instantly.",
      icon: CheckCircle2
    }
  ];

  const insights = [
    {
      category: "CLINICAL MICROBIOLOGY",
      title: "Automated Gram Classification",
      color: "text-emerald-700 dark:text-[#00ff9d]"
    },
    {
      category: "MACHINE LEARNING",
      title: "Deep Learning for Bacterial Morphology",
      color: "text-blue-400"
    },
    {
      category: "DATASET",
      title: "SWAYAM Training Dataset v2",
      color: "text-purple-400"
    }
  ];

  const galleryImages = [
    "https://picsum.photos/seed/swayam1/800/600",
    "https://picsum.photos/seed/swayam2/800/600",
    "https://picsum.photos/seed/swayam3/800/600",
    "https://picsum.photos/seed/swayam4/800/600",
    "https://picsum.photos/seed/swayam5/800/600",
    "https://picsum.photos/seed/swayam6/800/600"
  ];

  return (
    <div className="min-h-screen bg-emerald-100/80 dark:bg-[#0a0f1a] text-gray-900 dark:text-white selection:bg-[#00ff9d]/30 overflow-x-hidden transition-colors duration-300 relative">
      <BacteriaBackground shapes={bacteriaShapes} mouseX={mouseX} mouseY={mouseY} />
      
      {/* Navigation */}
      <nav className="fixed top-6 left-1/2 -translate-x-1/2 w-[90%] max-w-7xl h-16 glass-cell z-50 px-6 lg:px-10 flex items-center justify-between transition-all duration-300">
        <div className="flex items-center gap-3">
          <SwayamLogo size="sm" />
        </div>

        <div className="hidden md:flex items-center gap-8 text-xs font-mono uppercase tracking-widest text-gray-600 dark:text-gray-400">
          <a href="#features" className="hover:text-emerald-600 dark:hover:text-[#00ff9d] transition-colors">Features</a>
          <a href="#how-it-works" className="hover:text-emerald-600 dark:hover:text-[#00ff9d] transition-colors">How it Works</a>
          <a href="#data-insights" className="hover:text-emerald-600 dark:hover:text-[#00ff9d] transition-colors">Data Insights</a>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={toggleTheme}
            className="p-2 glass-cell border-none rounded-lg hover:scale-110 transition-all duration-300"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-600" />}
          </button>

          {user ? (
            <Link 
              to="/dashboard" 
              className="px-5 py-2 bg-emerald-500 dark:bg-[#00ff9d] text-white dark:text-black font-bold rounded-lg text-xs uppercase tracking-widest hover:shadow-[0_0_20px_rgba(0,255,157,0.4)] transition-all duration-300"
            >
              Dashboard
            </Link>
          ) : (
            <Link 
              to="/auth" 
              className="px-5 py-2 bg-emerald-500 dark:bg-[#00ff9d] text-white dark:text-black font-bold rounded-lg text-xs uppercase tracking-widest hover:shadow-[0_0_20px_rgba(0,255,157,0.4)] transition-all duration-300"
            >
              Get Started
            </Link>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-48 pb-20 px-6 lg:px-20">
        <div className="max-w-5xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 glass-cell border-emerald-200/50 dark:border-[#00ff9d]/20 rounded-full mb-8"
          >
            <div className="w-2 h-2 bg-emerald-500 dark:bg-[#00ff9d] rounded-full animate-pulse"></div>
            <span className="text-[10px] font-mono text-emerald-700 dark:text-[#00ff9d] uppercase tracking-widest">स्वयम् Engine • v2.4</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-5xl lg:text-8xl font-black tracking-tighter mb-8 leading-[0.9] text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-cyan-600 dark:from-[#00ff9d] dark:to-[#00d1ff] uppercase"
          >
            BACTOSCAN
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg lg:text-2xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto mb-12 leading-relaxed font-medium"
          >
            Empowering Institutions with Intelligent Microbial Analysis
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link 
              to="/auth" 
              className="w-full sm:w-auto px-10 py-4 bg-emerald-500 dark:bg-[#00ff9d] text-white dark:text-black font-black rounded-2xl flex items-center justify-center gap-2 hover:shadow-[0_0_30px_rgba(0,255,157,0.5)] transition-all duration-300 group"
            >
              Start Analyzing <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <a 
              href="#how-it-works" 
              className="w-full sm:w-auto px-10 py-4 glass-cell text-gray-900 dark:text-white font-bold rounded-2xl transition-all duration-300"
            >
              See How It Works
            </a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
            className="mt-20 grid grid-cols-2 md:grid-cols-3 gap-8 max-w-3xl mx-auto"
          >
            {[
              { label: "Accuracy Rate", value: "98.4%" },
              { label: "Species Detected", value: "10+" },
              { label: "Analysis Time", value: "<3s" }
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <div className="text-3xl font-black text-emerald-700 dark:text-[#00ff9d] mb-1">{stat.value}</div>
                <div className="text-xs text-gray-500 font-mono uppercase tracking-widest">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 px-6 lg:px-20 bg-gray-100/50 dark:bg-[#0d1424]/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl lg:text-6xl font-black tracking-tighter mb-4">Complete bacterial analysis</h2>
            <p className="text-gray-600 dark:text-gray-400 max-w-xl mx-auto">Our platform provides everything you need for rapid, accurate bacterial identification and reporting.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -5 }}
                className="p-8 bg-white dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/5 rounded-3xl group hover:border-[#00ff9d]/30 transition-all duration-300"
              >
                <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-transform group-hover:scale-110", feature.bg)}>
                  <feature.icon className={cn("w-7 h-7", feature.color)} />
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="how-it-works" className="py-20 px-6 lg:px-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs font-mono text-emerald-700 dark:text-[#00ff9d] uppercase tracking-widest mb-4 block">Process</span>
            <h2 className="text-4xl lg:text-6xl font-black tracking-tighter">Three steps to identification</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-12 relative">
            {/* Connecting Line */}
            <div className="absolute top-1/2 left-0 w-full h-px bg-gradient-to-r from-transparent via-gray-200 dark:via-white/10 to-transparent -translate-y-1/2 hidden md:block"></div>

            {steps.map((step, i) => (
              <div key={i} className="relative z-10 text-center group">
                <div className="w-20 h-20 bg-white dark:bg-[#0d1424] border border-gray-200 dark:border-white/10 rounded-3xl flex items-center justify-center mx-auto mb-8 group-hover:border-emerald-500/50 dark:group-hover:border-[#00ff9d]/50 transition-all duration-300">
                  <step.icon className="w-8 h-8 text-emerald-700 dark:text-[#00ff9d]" />
                  <div className="absolute -top-3 -right-3 w-10 h-10 bg-white dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl flex items-center justify-center text-xs font-mono text-gray-500 group-hover:text-emerald-700 dark:group-hover:text-[#00ff9d] transition-colors">
                    {step.number}
                  </div>
                </div>
                <h3 className="text-2xl font-bold mb-4">{step.title}</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Data Insights Section (Replacing Research) */}
      <section id="data-insights" className="py-20 px-6 lg:px-20 bg-gray-100/50 dark:bg-[#0d1424]/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <span className="text-xs font-mono text-emerald-700 dark:text-[#00ff9d] uppercase tracking-widest mb-4 block">DATA INSIGHTS</span>
            <h2 className="text-4xl lg:text-6xl font-black tracking-tighter">Backed by science</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {insights.map((item, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -5 }}
                className="p-8 bg-white dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/5 rounded-3xl group hover:border-[#00ff9d]/30 transition-all duration-300"
              >
                <div className="text-[10px] font-mono text-gray-500 uppercase tracking-[0.2em] mb-4">{item.category}</div>
                <h3 className="text-xl font-bold mb-3">{item.title}</h3>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 px-6 lg:px-20 border-t border-gray-200 dark:border-white/5 bg-white dark:bg-[#0a0f1a] transition-colors duration-300">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-10">
          <div className="flex items-center gap-3">
            <SwayamLogo size="md" />
          </div>
          
          <div className="text-gray-500 text-sm font-mono">
            © 2026 Swayam AI. All rights reserved.
          </div>

          <div className="flex gap-6">
            <a href="#" className="text-gray-400 hover:text-white dark:hover:text-white light:hover:text-gray-900 transition-colors">Privacy</a>
            <a href="#" className="text-gray-400 hover:text-white dark:hover:text-white light:hover:text-gray-900 transition-colors">Terms</a>
            <a href="#" className="text-gray-400 hover:text-white dark:hover:text-white light:hover:text-gray-900 transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
