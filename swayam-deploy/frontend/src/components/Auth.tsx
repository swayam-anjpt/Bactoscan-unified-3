import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { login, register, googleLogin, AppUser } from '../services/authService';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mail,
  Lock,
  User as UserIcon,
  ArrowRight,
  AlertCircle,
  ChevronLeft,
  Eye,
  EyeOff,
  Building
} from 'lucide-react';
import { cn } from '../lib/utils';
import SwayamLogo from './SwayamLogo';

interface AuthProps {
  onAuthChange: (user: AppUser | null) => void;
}

const BacteriaBackground = ({ shapes }: { shapes: any[] }) => (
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
        }}
        className="text-emerald-400/40 dark:text-[#00ff9d]/20"
      />
    ))}
  </div>
);

export default function Auth({ onAuthChange }: AuthProps) {
  const [isLogin, setIsLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [institution, setInstitution] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const bacteriaShapes = [
    ...Array(15).fill(null).map((_, i) => ({
      id: `rod-${i}`,
      type: 'rod',
      size: Math.random() * 15 + 10,
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      duration: Math.random() * 20 + 20,
      delay: Math.random() * -20,
      opacity: Math.random() * 0.3 + 0.1
    })),
    ...Array(20).fill(null).map((_, i) => ({
      id: `cocci-${i}`,
      type: 'cocci',
      size: Math.random() * 10 + 6,
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      duration: Math.random() * 15 + 15,
      delay: Math.random() * -15,
      opacity: Math.random() * 0.3 + 0.1
    }))
  ];

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLogin && !agreedToTerms) {
      setError("Please agree to the Terms of Service to continue.");
      return;
    }
    setLoading(true);
    setError(null);

    try {
      let user: AppUser;
      if (isLogin) {
        user = await login(email, password);
      } else {
        user = await register(email, password, displayName, institution);
      }
      onAuthChange(user);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || "An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-emerald-100/80 dark:bg-[#0a0f1a] text-gray-900 dark:text-white flex items-center justify-center p-6 relative overflow-hidden transition-colors duration-300">
      <BacteriaBackground shapes={bacteriaShapes} />

      {/* Background Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full"></div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg space-y-8 relative z-10"
      >
        <div className="text-center space-y-4">
          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 px-4 py-2 glass-cell text-xs font-mono uppercase tracking-widest text-gray-600 dark:text-gray-400 hover:text-emerald-600 dark:hover:text-[#00ff9d] transition-all mb-4"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to Home
          </button>

          <div className="flex justify-center mb-6">
            <SwayamLogo size="lg" />
          </div>

          <h2 className="text-4xl font-black tracking-tight text-gray-900 dark:text-white">
            {isLogin ? 'Welcome back' : 'Create your account'}
          </h2>
        </div>

        <div className="p-8 glass-cell border-emerald-200/50 dark:border-white/5 rounded-[40px] space-y-6 shadow-2xl transition-colors duration-300">
          <AnimatePresence mode="wait">
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs text-red-600 dark:text-red-400 leading-relaxed">{error}</p>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleEmailAuth} className="space-y-4">
            {!isLogin && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center gap-2">
                    <UserIcon className="w-3 h-3" />
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Dr. Jane Smith"
                    className="w-full bg-white/50 dark:bg-[#0a0f1a] border border-emerald-200/50 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 dark:focus:border-[#00ff9d] outline-none transition-colors text-gray-900 dark:text-white"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center gap-2">
                    <Building className="w-3 h-3" />
                    Institution <span className="text-[8px] opacity-50">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    placeholder="University / Hospital"
                    className="w-full bg-white/50 dark:bg-[#0a0f1a] border border-emerald-200/50 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 dark:focus:border-[#00ff9d] outline-none transition-colors text-gray-900 dark:text-white"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-[10px] font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center gap-2">
                <Mail className="w-3 h-3" />
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@institution.edu"
                className="w-full bg-white/50 dark:bg-[#0a0f1a] border border-emerald-200/50 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 dark:focus:border-[#00ff9d] outline-none transition-colors text-gray-900 dark:text-white"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center gap-2">
                <Lock className="w-3 h-3" />
                Password <span className="text-[8px] opacity-50">(min. 8 characters)</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isLogin ? "Your password" : "Create a strong password"}
                  className="w-full bg-white/50 dark:bg-[#0a0f1a] border border-emerald-200/50 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 dark:focus:border-[#00ff9d] outline-none transition-colors text-gray-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-emerald-600 dark:hover:text-[#00ff9d] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {!isLogin && (
              <div className="flex items-start gap-3 py-2">
                <input
                  type="checkbox"
                  id="terms"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-emerald-200/50 bg-white/50 dark:bg-[#0a0f1a] text-emerald-500 dark:text-[#00ff9d] focus:ring-emerald-500 dark:focus:ring-[#00ff9d]"
                />
                <label htmlFor="terms" className="text-xs text-gray-600 dark:text-gray-500 leading-relaxed">
                  I agree to the <a href="#" className="text-emerald-600 dark:text-[#00ff9d] hover:underline">Terms of Service</a> and consent to data being used for model improvement
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-emerald-500 dark:bg-[#00ff9d] text-white dark:text-black font-black rounded-2xl flex items-center justify-center gap-2 hover:shadow-[0_0_30px_rgba(0,255,157,0.4)] transition-all duration-300 disabled:opacity-50"
            >
              {loading ? 'Processing...' : isLogin ? 'Log In' : 'Create Account'}
              <ArrowRight className="w-5 h-5" />
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-emerald-200/50 dark:border-white/5"></div>
            </div>
            <div className="relative flex justify-center text-[10px] font-mono uppercase tracking-widest">
              <span className="bg-emerald-50/50 dark:bg-[#0d1424] px-4 text-gray-500 dark:text-gray-600 transition-colors duration-300">Or continue with</span>
            </div>
          </div>

          <div className="flex justify-center">
            {import.meta.env.VITE_GOOGLE_CLIENT_ID ? (
              <GoogleLogin
                onSuccess={async (credentialResponse) => {
                  if (!credentialResponse.credential) return;
                  setLoading(true);
                  setError(null);
                  try {
                    const user = await googleLogin(credentialResponse.credential);
                    onAuthChange(user);
                    navigate('/dashboard');
                  } catch (err: any) {
                    setError(err.message || 'Google sign-in failed.');
                  } finally {
                    setLoading(false);
                  }
                }}
                onError={() => setError('Google sign-in failed. Please try again.')}
                theme="filled_black"
                shape="pill"
                size="large"
                text="continue_with"
                useOneTap={false}
              />
            ) : (
              <p className="text-[10px] text-center text-gray-400 dark:text-gray-600 px-4">
                Google Sign-In needs <code className="text-emerald-600 dark:text-[#00ff9d]">VITE_GOOGLE_CLIENT_ID</code> in <code>.env</code>
              </p>
            )}
          </div>

          <div className="text-center pt-2">
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError(null);
              }}
              className="text-sm font-bold text-gray-600 dark:text-gray-500 hover:text-emerald-600 dark:hover:text-[#00ff9d] transition-colors"
            >
              {isLogin ? (
                <>Don't have an account? <span className="text-emerald-600 dark:text-[#00ff9d]">Create one</span></>
              ) : (
                <>Already have an account? <span className="text-emerald-600 dark:text-[#00ff9d]">Log in</span></>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
