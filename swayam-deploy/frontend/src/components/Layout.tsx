import { useState, useEffect, useRef } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AppUser } from '../services/authService';
import { logout } from '../services/authService';
import { motion, AnimatePresence, useMotionValue, useSpring } from 'motion/react';
import { 
  LayoutDashboard, 
  History as HistoryIcon, 
  User as UserIcon, 
  LogOut, 
  Bell,
  Zap,
  Sun,
  Moon,
  Home as HomeIcon,
  Shield
} from 'lucide-react';
import { cn } from '../lib/utils';
import { UserProfile } from '../types';
import SwayamLogo from './SwayamLogo';
import { useTheme } from '../context/ThemeContext';

interface LayoutProps {
  user: AppUser | null;
  profile: UserProfile | null;
  onLogout?: () => void;
}

const BacteriaBackground = ({ shapes, mouseX, mouseY }: { shapes: any[], mouseX: any, mouseY: any }) => (
  <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
    {shapes.map((shape) => (
      <motion.div
        key={shape.id}
        initial={{ opacity: 0 }}
        animate={{ 
          opacity: shape.opacity,
          x: [0, Math.random() * 100 - 50, 0],
          y: [0, Math.random() * 100 - 50, 0],
          rotate: [0, 360]
        }}
        transition={{
          duration: shape.duration,
          repeat: Infinity,
          ease: "linear",
          delay: shape.delay
        }}
        style={{
          position: 'absolute',
          top: shape.top,
          left: shape.left,
          width: shape.type === 'rod' ? shape.size * 2.5 : shape.size,
          height: shape.size,
          borderRadius: shape.type === 'rod' ? '999px' : '50%',
          backgroundColor: 'currentColor',
          filter: 'blur(1px)',
          x: mouseX ? useSpring(mouseX, { damping: 50, stiffness: 200 }) : 0,
          y: mouseY ? useSpring(mouseY, { damping: 50, stiffness: 200 }) : 0,
        }}
        className="text-emerald-400/40 dark:text-[#00ff9d]/20"
      />
    ))}
  </div>
);

export default function Layout({ user, profile, onLogout }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const { clientX, clientY } = e;
      const moveX = (clientX - window.innerWidth / 2) / 50;
      const moveY = (clientY - window.innerHeight / 2) / 50;
      mouseX.set(moveX);
      mouseY.set(moveY);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const bacteriaShapes = [
    // Rods
    ...Array(25).fill(null).map((_, i) => ({
      id: `rod-${i}`,
      type: 'rod',
      size: Math.random() * 15 + 10,
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      duration: Math.random() * 15 + 15,
      delay: Math.random() * -15,
      opacity: Math.random() * 0.3 + 0.2
    })),
    // Cocci
    ...Array(30).fill(null).map((_, i) => ({
      id: `cocci-${i}`,
      type: 'cocci',
      size: Math.random() * 10 + 6,
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      duration: Math.random() * 10 + 10,
      delay: Math.random() * -10,
      opacity: Math.random() * 0.3 + 0.2
    }))
  ];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    onLogout?.();
    navigate('/');
  };

  const navItems = [
    { label: 'Home', path: '/', icon: HomeIcon },
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'History', path: '/history', icon: HistoryIcon },
  ];

  return (
    <div className="min-h-screen bg-emerald-100/80 dark:bg-[#0a0f1a] text-gray-900 dark:text-white font-sans selection:bg-[#00ff9d]/30 transition-colors duration-300 relative">
      <BacteriaBackground shapes={bacteriaShapes} mouseX={mouseX} mouseY={mouseY} />
      
      {/* Main Content */}
      <main className="min-h-screen flex flex-col relative z-10">
        {/* Top Header */}
        <header className="h-20 border-b border-emerald-200/50 dark:border-white/5 bg-white/60 dark:bg-[#0a0f1a]/60 backdrop-blur-xl sticky top-0 z-40 px-6 lg:px-10 flex items-center justify-between transition-colors duration-300">
          <div className="flex items-center gap-8">
            <SwayamLogo size="sm" />
            
            {/* Navigation Toggles */}
            <nav className="hidden md:flex items-center gap-1 p-1 bg-gray-100 dark:bg-white/5 rounded-2xl border border-gray-200 dark:border-white/10">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-xl transition-all duration-200",
                    location.pathname === item.path
                      ? "bg-[#00ff9d] text-black font-bold shadow-[0_0_15px_rgba(0,255,157,0.3)]"
                      : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-white/5"
                  )}
                >
                  <item.icon className={cn("w-4 h-4", location.pathname === item.path ? "text-black" : "")} />
                  <span className="text-sm">{item.label}</span>
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-emerald-50 dark:bg-[#00ff9d]/5 border border-emerald-200 dark:border-[#00ff9d]/10 rounded-full">
              <div className="w-2 h-2 bg-emerald-500 dark:bg-[#00ff9d] rounded-full animate-pulse"></div>
              <span className="text-[10px] font-mono text-emerald-700 dark:text-[#00ff9d] uppercase tracking-wider">स्वयम् Engine Active</span>
            </div>

            <motion.button 
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              onClick={toggleTheme}
              className="p-2.5 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl hover:bg-gray-200 dark:hover:bg-white/10 transition-all duration-300"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={theme}
                  initial={{ y: -10, opacity: 0, rotate: -45 }}
                  animate={{ y: 0, opacity: 1, rotate: 0 }}
                  exit={{ y: 10, opacity: 0, rotate: 45 }}
                  transition={{ duration: 0.2 }}
                >
                  {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-600" />}
                </motion.div>
              </AnimatePresence>
            </motion.button>
            
            {/* Profile Toggle (T Toggle) */}
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center gap-3 pl-4 border-l border-gray-200 dark:border-white/10 hover:opacity-80 transition-opacity"
              >
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{profile?.displayName || user?.displayName}</p>
                  <p className="text-[10px] text-gray-600 dark:text-gray-500 font-mono uppercase tracking-widest">{profile?.institution || 'Researcher'}</p>
                </div>
                <div className="w-10 h-10 bg-gradient-to-br from-[#00ff9d] to-[#00d1ff] rounded-xl flex items-center justify-center text-black font-bold border-2 border-white/10 shadow-[0_0_15px_rgba(0,255,157,0.2)]">
                  {profile?.displayName?.[0] || user?.displayName?.[0] || 'U'}
                </div>
              </button>

              {/* Profile Dropdown */}
              <AnimatePresence>
                {isProfileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute right-0 mt-4 w-64 bg-white dark:bg-[#0d1424] border border-gray-200 dark:border-white/10 rounded-[32px] shadow-2xl overflow-hidden z-50 p-2"
                  >
                    <div className="p-4 border-b border-gray-100 dark:border-white/5">
                      <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{profile?.displayName || user?.displayName}</p>
                      <p className="text-xs text-gray-600 dark:text-gray-500 truncate">{user?.email}</p>
                    </div>
                    <div className="p-2 space-y-1">
                      <Link
                        to="/profile"
                        onClick={() => setIsProfileOpen(false)}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/5 transition-all"
                      >
                        <UserIcon className="w-4 h-4" />
                        <span className="text-sm font-medium">My Profile</span>
                      </Link>
                      <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-red-400 hover:bg-red-400/10 transition-all"
                      >
                        <LogOut className="w-4 h-4" />
                        <span className="text-sm font-medium">Log Out</span>
                      </button>
                      {profile?.role === 'admin' && (
                        <Link
                          to="/admin"
                          onClick={() => setIsProfileOpen(false)}
                          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-emerald-500 hover:bg-emerald-500/10 transition-all border-t border-gray-100 dark:border-white/5 mt-1 pt-2"
                        >
                          <Shield className="w-4 h-4" />
                          <span className="text-sm font-medium">Admin Panel</span>
                        </Link>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <div className="flex-1 p-6 lg:p-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
