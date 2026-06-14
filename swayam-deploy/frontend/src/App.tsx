import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { motion, useSpring, useMotionValue } from 'motion/react';
import { getCurrentUser, AppUser } from './services/authService';
import { userService, historyService } from './services/historyService';
import { UserProfile } from './types';
import { useTheme } from './context/ThemeContext';

// Components
import Layout from './components/Layout';
import LandingPage from './components/LandingPage';
import Dashboard from './components/Dashboard';
import History from './components/History';
import Profile from './components/Profile';
import Auth from './components/Auth';
import AdminPanel from './components/AdminPanel';

const MouseGlow = () => {
  const { theme } = useTheme();
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const springConfig = { damping: 25, stiffness: 150 };
  const x = useSpring(mouseX, springConfig);
  const y = useSpring(mouseY, springConfig);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX - 150);
      mouseY.set(e.clientY - 150);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [mouseX, mouseY]);

  const glowOpacity = theme === 'dark' ? '0.15' : '0.25';
  const glowSize = theme === 'dark' ? 300 : 400;

  return (
    <motion.div
      style={{
        x,
        y,
        width: glowSize,
        height: glowSize,
        borderRadius: '50%',
        background: `radial-gradient(circle, rgba(0, 255, 157, ${glowOpacity}) 0%, rgba(0, 255, 157, 0) 70%)`,
        position: 'fixed',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 9999,
        filter: 'blur(40px)',
      }}
      className="hidden lg:block"
    />
  );
};

export default function App() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // Called by Auth component after login/register
  const handleAuthChange = useCallback(async (appUser: AppUser | null) => {
    setUser(appUser);
    if (appUser) {
      const userProfile = await userService.getUserProfile(appUser.uid);
      if (userProfile) {
        setProfile(userProfile);
      } else {
        const newProfile: UserProfile = {
          uid: appUser.uid,
          email: appUser.email || '',
          displayName: appUser.displayName || 'Researcher',
          institution: appUser.institution || '',
          totalScans: 0,
          speciesFound: 0,
          highRiskCases: 0,
          memberSince: new Date().toISOString()
        };
        await userService.saveUserProfile(newProfile);
        setProfile(newProfile);
      }
    } else {
      setProfile(null);
    }
  }, []);

  // On mount — restore session from localStorage token
  useEffect(() => {
    getCurrentUser()
      .then(appUser => handleAuthChange(appUser))
      .finally(() => setLoading(false));
  }, [handleAuthChange]);

  // Sync scan stats into profile
  useEffect(() => {
    if (!user || !profile) return;
    const unsubscribe = historyService.subscribeToHistory(user.uid, (scans) => {
      const totalScans = scans.length;
      const speciesFound = new Set(scans.map(s => s.bacteriaType)).size;
      const highRiskCases = scans.filter(s => s.riskLevel === 'High').length;
      if (
        profile.totalScans !== totalScans ||
        profile.speciesFound !== speciesFound ||
        profile.highRiskCases !== highRiskCases
      ) {
        const updatedProfile = { ...profile, totalScans, speciesFound, highRiskCases };
        setProfile(updatedProfile);
        userService.saveUserProfile(updatedProfile);
      }
    });
    return () => unsubscribe();
  }, [user?.uid, profile?.uid]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#0a0f1a] flex items-center justify-center transition-colors duration-300">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-[#00ff9d] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-[#00ff9d] font-mono">Calibrating SWAYAM...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <MouseGlow />
      <Routes>
        <Route path="/" element={<LandingPage user={user} />} />
        <Route path="/auth" element={!user ? <Auth onAuthChange={handleAuthChange} /> : <Navigate to="/dashboard" />} />

        <Route element={<Layout user={user} profile={profile} onLogout={() => handleAuthChange(null)} />}>
          <Route path="/dashboard" element={user ? <Dashboard user={user} profile={profile} /> : <Navigate to="/auth" />} />
          <Route path="/history" element={user ? <History user={user} /> : <Navigate to="/auth" />} />
          <Route path="/profile" element={user ? <Profile user={user} profile={profile} onUpdate={setProfile} /> : <Navigate to="/auth" />} />
          <Route path="/admin" element={profile?.role === 'admin' ? <AdminPanel /> : <Navigate to="/dashboard" />} />
        </Route>
      </Routes>
    </Router>
  );
}
