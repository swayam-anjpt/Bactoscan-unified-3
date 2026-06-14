import React, { useState } from 'react';
import { AppUser, getToken } from '../services/authService';
import { 
  User as UserIcon, 
  Mail, 
  Building2, 
  ShieldCheck, 
  Microscope, 
  Save,
  CheckCircle2,
  Zap,
  ShieldAlert,
  Key,
  Lock,
  Eye,
  EyeOff,
  AlertCircle
} from 'lucide-react';

import { userService } from '../services/historyService';
import { UserProfile } from '../types';
import { cn } from '../lib/utils';

interface ProfileProps {
  user: AppUser;
  profile: UserProfile | null;
  onUpdate: (profile: UserProfile) => void;
}

export default function Profile({ user, profile, onUpdate }: ProfileProps) {
  const [formData, setFormData] = useState({
    displayName: profile?.displayName || '',
    institution: profile?.institution || '',
    customModelId: profile?.customModelId || ''
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [passwordChanging, setPasswordChanging] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    setSaved(false);

    try {
      const updatedProfile = {
        ...profile,
        displayName: formData.displayName,
        institution: formData.institution,
        customModelId: formData.customModelId
      };
      await userService.saveUserProfile(updatedProfile);
      onUpdate(updatedProfile);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error("Error saving profile:", error);
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }
    if (passwordData.newPassword.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      return;
    }

    setPasswordChanging(true);
    setPasswordError(null);
    setPasswordSuccess(false);

    try {
      // Change password via backend
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to change password.');
      setPasswordSuccess(true);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setPasswordSuccess(false), 5000);
    } catch (error: any) {
      console.error("Error changing password:", error);
      let message = error.message || "Failed to change password. Please check your current password.";
      setPasswordError(message);
    } finally {
      setPasswordChanging(false);

    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Profile Card */}
        <div className="md:col-span-1 space-y-6">
          <div className="p-8 glass-cell border-emerald-200/50 dark:border-white/5 rounded-[40px] text-center space-y-6 transition-colors duration-300 shadow-sm">
            <div className="relative inline-block">
              <div className="w-32 h-32 bg-gradient-to-br from-[#00ff9d] to-[#00d1ff] rounded-[40px] flex items-center justify-center text-4xl font-black text-black border-4 border-white/10 shadow-2xl">
                {profile?.displayName?.[0] || 'U'}
              </div>
              <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-[#00ff9d] rounded-2xl flex items-center justify-center text-black border-4 border-white dark:border-[#0d1424]">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{profile?.displayName}</h2>
              <p className="text-sm text-gray-600 dark:text-gray-500 font-mono uppercase tracking-widest">{profile?.email}</p>
            </div>

            <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-emerald-500/5 border border-emerald-500/20 rounded-full">
              <Microscope className="w-4 h-4 text-emerald-700 dark:text-[#00ff9d]" />
              <span className="text-[10px] font-mono text-emerald-700 dark:text-[#00ff9d] uppercase tracking-widest">Researcher</span>
            </div>

            <div className="pt-6 border-t border-gray-200 dark:border-white/5 grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="text-xl font-bold text-gray-900 dark:text-white">{profile?.totalScans}</div>
                <div className="text-[10px] text-gray-600 dark:text-gray-500 font-mono uppercase tracking-widest">Total Analyses</div>
              </div>
              <div className="text-center">
                <div className="text-xl font-bold text-gray-900 dark:text-white">{profile?.speciesFound}</div>
                <div className="text-[10px] text-gray-600 dark:text-gray-500 font-mono uppercase tracking-widest">Species Found</div>
              </div>
            </div>

            <div className="text-[10px] text-gray-500 dark:text-gray-600 font-mono uppercase tracking-widest">
              Member Since: {new Date(profile?.memberSince || '').toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Settings Form */}
        <div className="md:col-span-2 space-y-6">
          <div className="p-8 glass-cell border-emerald-200/50 dark:border-white/5 rounded-[40px] space-y-8 transition-colors duration-300 shadow-sm">
            <h2 className="text-2xl font-bold flex items-center gap-3 text-gray-900 dark:text-white">
              Profile Settings
              <span className="text-[10px] font-mono text-gray-600 dark:text-gray-500 bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded-full uppercase tracking-widest">Edit Profile</span>
            </h2>

            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center gap-2">
                  <UserIcon className="w-3 h-3" />
                  Full Name
                </label>
                <input 
                  type="text" 
                  value={formData.displayName}
                  onChange={(e) => setFormData({...formData, displayName: e.target.value})}
                  className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-[#00ff9d] outline-none transition-colors text-gray-900 dark:text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center gap-2">
                  <Building2 className="w-3 h-3" />
                  Institution (optional)
                </label>
                <input 
                  type="text" 
                  value={formData.institution}
                  onChange={(e) => setFormData({...formData, institution: e.target.value})}
                  placeholder="University / Hospital"
                  className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-[#00ff9d] outline-none transition-colors text-gray-900 dark:text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center gap-2">
                  <Zap className="w-3 h-3" />
                  Custom Model ID (Advanced)
                </label>
                <input 
                  type="text" 
                  value={formData.customModelId}
                  onChange={(e) => setFormData({...formData, customModelId: e.target.value})}
                  placeholder="tunedModels/my-bacteria-model-123"
                  className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-[#00ff9d] outline-none transition-colors text-gray-900 dark:text-white"
                />
                <p className="text-[10px] text-gray-500 dark:text-gray-600 font-mono uppercase tracking-widest">Leave empty to use the default Swayam engine</p>
              </div>

              <div className="space-y-2 opacity-50">
                <label className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center gap-2">
                  <Mail className="w-3 h-3" />
                  Email address
                </label>
                <input 
                  type="email" 
                  value={profile?.email}
                  disabled
                  className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm cursor-not-allowed text-gray-900 dark:text-white"
                />
              </div>

              <button 
                onClick={handleSave}
                disabled={saving}
                className={cn(
                  "w-full py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-2 transition-all duration-300",
                  saved 
                    ? "bg-[#00ff9d]/20 text-[#00ff9d] border border-[#00ff9d]/30" 
                    : "bg-[#00ff9d] text-black hover:shadow-[0_0_30px_rgba(0,255,157,0.4)]"
                )}
              >
                {saving ? 'Saving Changes...' : saved ? (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    Changes Saved
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Password Settings */}
          <div className="p-8 glass-cell border-emerald-200/50 dark:border-white/5 rounded-[40px] space-y-8 transition-colors duration-300 shadow-sm">
            <h2 className="text-2xl font-bold flex items-center gap-3 text-gray-900 dark:text-white">
              Security
              <span className="text-[10px] font-mono text-gray-600 dark:text-gray-500 bg-gray-100 dark:bg-white/5 px-2 py-0.5 rounded-full uppercase tracking-widest">Update Password</span>
            </h2>

            <form onSubmit={handlePasswordChange} className="space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center gap-2">
                  <Key className="w-3 h-3" />
                  Current Password
                </label>
                <div className="relative">
                  <input 
                    type={showPasswords.current ? "text" : "password"}
                    value={passwordData.currentPassword}
                    onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                    required
                    className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-[#00ff9d] outline-none transition-colors text-gray-900 dark:text-white pr-10"
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPasswords({...showPasswords, current: !showPasswords.current})}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white"
                  >
                    {showPasswords.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center gap-2">
                    <Lock className="w-3 h-3" />
                    New Password
                  </label>
                  <div className="relative">
                    <input 
                      type={showPasswords.new ? "text" : "password"}
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                      required
                      className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-[#00ff9d] outline-none transition-colors text-gray-900 dark:text-white pr-10"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPasswords({...showPasswords, new: !showPasswords.new})}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white"
                    >
                      {showPasswords.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center gap-2">
                    <Lock className="w-3 h-3" />
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input 
                      type={showPasswords.confirm ? "text" : "password"}
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                      required
                      className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3 text-sm focus:border-[#00ff9d] outline-none transition-colors text-gray-900 dark:text-white pr-10"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPasswords({...showPasswords, confirm: !showPasswords.confirm})}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-white"
                    >
                      {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              {passwordError && (
                <div className="flex items-center gap-2 text-red-500 text-xs font-mono uppercase tracking-widest bg-red-500/5 p-3 rounded-xl border border-red-500/10">
                  <AlertCircle className="w-4 h-4" />
                  {passwordError}
                </div>
              )}

              {passwordSuccess && (
                <div className="flex items-center gap-2 text-[#00ff9d] text-xs font-mono uppercase tracking-widest bg-[#00ff9d]/5 p-3 rounded-xl border border-[#00ff9d]/10">
                  <CheckCircle2 className="w-4 h-4" />
                  Password updated successfully!
                </div>
              )}

              <button 
                type="submit"
                disabled={passwordChanging}
                className={cn(
                  "w-full py-4 rounded-2xl font-black text-lg flex items-center justify-center gap-2 transition-all duration-300",
                  passwordSuccess 
                    ? "bg-[#00ff9d]/20 text-[#00ff9d] border border-[#00ff9d]/30" 
                    : "bg-gray-900 dark:bg-white text-white dark:text-black hover:shadow-[0_0_30px_rgba(255,255,255,0.1)]"
                )}
              >
                {passwordChanging ? 'Updating Password...' : passwordSuccess ? (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    Password Updated
                  </>
                ) : (
                  <>
                    <Key className="w-5 h-5" />
                    Change Password
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="p-8 bg-red-500/5 border border-red-500/10 rounded-[40px] space-y-4">
            <h3 className="text-lg font-bold text-red-500 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5" />
              Danger Zone
            </h3>
            <p className="text-sm text-red-400/60">Deleting your account will permanently remove all your analysis history and data.</p>
            <button className="px-6 py-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-sm font-bold hover:bg-red-500/20 transition-all">
              Delete Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
