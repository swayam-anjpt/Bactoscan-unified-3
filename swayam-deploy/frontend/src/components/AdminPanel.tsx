import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Microscope, 
  MessageSquare, 
  Target, 
  BarChart3, 
  PieChart as PieChartIcon, 
  Search, 
  Filter, 
  MoreVertical, 
  Shield, 
  Ban, 
  User as UserIcon, 
  Trash2, 
  ArrowUpCircle, 
  ArrowDownCircle,
  Download,
  Database,
  CheckCircle2,
  X,
  Image as ImageIcon,
  ExternalLink,
  RefreshCcw
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  Legend
} from 'recharts';
import { UserProfile, ScanResult } from '../types';

interface AdminStats {
  totalUsers: number;
  totalAnalyses: number;
  feedbackCollected: number;
  speciesTracked: number;
  speciesDistribution: { name: string; value: number }[];
  riskDistribution: { name: string; value: number }[];
  last14Days: { date: string; count: number }[];
}

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<'analyses' | 'users'>('analyses');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [analyses, setAnalyses] = useState<ScanResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [verifyingScan, setVerifyingScan] = useState<ScanResult | null>(null);
  const [viewingImage, setViewingImage] = useState<string | null>(null);
  const [expertLabel, setExpertLabel] = useState('');
  const [expertNotes, setExpertNotes] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(null);
    try {
      console.log("Fetching admin data...");
      const [statsRes, usersRes, analysesRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/admin/users'),
        fetch('/api/admin/analyses')
      ]);
      
      if (!statsRes.ok || !usersRes.ok || !analysesRes.ok) {
        throw new Error(`API Error: Stats(${statsRes.status}), Users(${usersRes.status}), Analyses(${analysesRes.status})`);
      }

      const statsData = await statsRes.json();
      const usersData = await usersRes.json();
      const analysesData = await analysesRes.json();

      console.log("Admin data fetched successfully:", { stats: !!statsData, users: usersData.length, analyses: analysesData.length });

      setStats(statsData);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setAnalyses(Array.isArray(analysesData) ? analysesData : []);
    } catch (error) {
      console.error("Failed to fetch admin data:", error);
      setError(error instanceof Error ? error.message : "Failed to connect to the server. Please ensure the backend is running.");
    } finally {
      setLoading(false);
    }
  };

  const handleBackup = async () => {
    try {
      const response = await fetch('/api/admin/backup');
      if (!response.ok) throw new Error('Backup failed');
      
      const data = await response.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `bactoscan_db_backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Backup error:", error);
      alert("Failed to generate backup file.");
    }
  };

  const handleUpdateRole = async (uid: string, newRole: string) => {
    try {
      await fetch(`/api/admin/users/${uid}/role`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole })
      });
      fetchData();
    } catch (error) {
      console.error("Failed to update role:", error);
    }
  };

  const handleDeleteUser = async (uid: string) => {
    if (!confirm("Are you sure you want to delete this user and all their data?")) return;
    try {
      await fetch(`/api/admin/users/${uid}`, { method: 'DELETE' });
      fetchData();
    } catch (error) {
      console.error("Failed to delete user:", error);
    }
  };

  const handleVerifyScan = async () => {
    if (!verifyingScan) return;
    try {
      await fetch(`/api/admin/scans/${verifyingScan.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          bacteriaType: expertLabel || verifyingScan.bacteriaType, 
          feedback: expertNotes || 'expert_verified' 
        })
      });
      setVerifyingScan(null);
      setExpertLabel('');
      setExpertNotes('');
      fetchData();
    } catch (error) {
      console.error("Failed to verify scan:", error);
    }
  };

  const exportTrainingCSV = () => {
    const headers = [
      "User", "Email", "StainType", "Magnification", 
      "Notes", "Species", "Gram", "Confidence", "Colonies", 
      "Risk", "Feedback", "ImageFile"
    ];
    
    const rows = analyses.map(s => [
      s.userName, s.userEmail, s.stainType, s.magnification,
      s.notes, s.bacteriaType, s.gramType, s.confidence,
      s.colonyEstimate, s.riskLevel, s.feedback || "", s.imageUrl.substring(0, 50) + "..."
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `bactoscan_training_data_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredUsers = users.filter(u => 
    (u.displayName.toLowerCase().includes(searchQuery.toLowerCase()) || 
     u.email.toLowerCase().includes(searchQuery.toLowerCase())) &&
    (roleFilter === 'all' || u.role === roleFilter)
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Admin Panel</h1>
          <p className="text-gray-500 dark:text-gray-400">Full control — users, data, training export</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => fetchData()}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            <RefreshCcw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button 
            onClick={handleBackup}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          >
            <Database className="w-4 h-4" />
            Backup DB
          </button>
          <button 
            onClick={exportTrainingCSV}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-500/20"
          >
            <Download className="w-4 h-4" />
            Export Training CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-8 p-6 bg-red-500/10 border border-red-500/20 rounded-3xl flex items-start gap-4">
          <X className="w-6 h-6 text-red-500 shrink-0" />
          <div>
            <h3 className="font-bold text-red-500 mb-1">Connection Error</h3>
            <p className="text-sm text-red-400/80">{error}</p>
            <button 
              onClick={() => fetchData()}
              className="mt-3 px-4 py-1.5 bg-red-500 text-white text-xs font-bold rounded-lg hover:bg-red-600 transition-colors"
            >
              Retry Connection
            </button>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[
          { label: 'Total Users', value: stats?.totalUsers, icon: Users, color: 'text-purple-500', bg: 'bg-purple-500/10' },
          { label: 'Total Analyses', value: stats?.totalAnalyses, icon: Microscope, color: 'text-blue-500', bg: 'bg-blue-500/10' },
          { label: 'Feedback Collected', value: stats?.feedbackCollected, icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
          { label: 'Species Tracked', value: stats?.speciesTracked, icon: Target, color: 'text-pink-500', bg: 'bg-pink-500/10' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm"
          >
            <div className={`w-12 h-12 ${stat.bg} rounded-xl flex items-center justify-center mb-4`}>
              <stat.icon className={`w-6 h-6 ${stat.color}`} />
            </div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{stat.value}</div>
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wider">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-6">Species Distribution (Top 10)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.speciesDistribution} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#374151" opacity={0.1} />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" width={150} tick={{ fontSize: 12, fontStyle: 'italic' }} stroke="#9ca3af" />
                <Tooltip 
                  cursor={false}
                  contentStyle={{ backgroundColor: '#111827', border: 'none', borderRadius: '12px', color: '#fff' }}
                  itemStyle={{ color: '#10b981' }}
                />
                <Bar dataKey="value" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-6">Risk Level Distribution</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats?.riskDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats?.riskDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.name === 'High' ? '#ef4444' : entry.name === 'Medium' ? '#f59e0b' : '#10b981'} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', border: 'none', borderRadius: '12px', color: '#fff' }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm mb-8">
        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-6">Analyses (Last 14 Days)</h3>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats?.last14Days}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#374151" opacity={0.1} />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip 
                cursor={false}
                contentStyle={{ backgroundColor: '#111827', border: 'none', borderRadius: '12px', color: '#fff' }}
              />
              <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tabs & Tables */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden">
        <div className="flex border-b border-gray-100 dark:border-gray-800">
          <button 
            onClick={() => setActiveTab('analyses')}
            className={`flex items-center gap-2 px-8 py-4 text-sm font-bold transition-all border-b-2 ${activeTab === 'analyses' ? 'text-emerald-500 border-emerald-500' : 'text-gray-500 border-transparent hover:text-gray-700 dark:hover:text-gray-300'}`}
          >
            <Microscope className="w-4 h-4" />
            Analyses
          </button>
          <button 
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-8 py-4 text-sm font-bold transition-all border-b-2 ${activeTab === 'users' ? 'text-emerald-500 border-emerald-500' : 'text-gray-500 border-transparent hover:text-gray-700 dark:hover:text-gray-300'}`}
          >
            <Users className="w-4 h-4" />
            User Management
          </button>
        </div>

        <div className="p-6">
          {activeTab === 'analyses' ? (
            <div className="overflow-x-auto">
              {analyses.length === 0 ? (
                <div className="text-center py-20">
                  <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Microscope className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">No analyses found</h3>
                  <p className="text-sm text-gray-500">Bacterial scans will appear here once users start analyzing samples.</p>
                </div>
              ) : (
                <table className="w-full text-left">
                  <thead>
                  <tr className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100 dark:border-gray-800">
                    <th className="px-4 py-4">#</th>
                    <th className="px-4 py-4">User</th>
                    <th className="px-4 py-4">Species</th>
                    <th className="px-4 py-4">Confidence</th>
                    <th className="px-4 py-4">Risk</th>
                    <th className="px-4 py-4">Bacto-Id</th>
                    <th className="px-4 py-4">Feedback</th>
                    <th className="px-4 py-4">Date</th>
                    <th className="px-4 py-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {analyses.map((scan, idx) => (
                    <tr key={`${scan.id}-${idx}`} className="text-sm hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                      <td className="px-4 py-4 font-mono text-emerald-500">#{analyses.length - idx}</td>
                      <td className="px-4 py-4">
                        <div className="font-bold text-gray-900 dark:text-white">{scan.userName}</div>
                        <div className="text-xs text-gray-500">{scan.userEmail}</div>
                      </td>
                      <td className="px-4 py-4 italic font-medium text-gray-700 dark:text-gray-300">{scan.bacteriaType}</td>
                      <td className="px-4 py-4 font-mono">{(scan.confidence * 100).toFixed(1)}%</td>
                      <td className="px-4 py-4">
                        <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${
                          scan.riskLevel === 'High' ? 'bg-red-500/10 text-red-500' :
                          scan.riskLevel === 'Medium' ? 'bg-amber-500/10 text-amber-500' :
                          'bg-emerald-500/10 text-emerald-500'
                        }`}>
                          {scan.riskLevel}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-gray-500">{scan.bacteriaId}</td>
                      <td className="px-4 py-4">
                        {scan.feedback ? (
                          <span className="text-xs text-emerald-500 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            {scan.feedback}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-gray-500">{new Date(scan.timestamp).toLocaleDateString()}</td>
                      <td className="px-4 py-4">
                        <div className="flex gap-2">
                          <button 
                            onClick={() => setViewingImage(scan.imageUrl)}
                            className="p-2 bg-emerald-500/10 text-emerald-500 rounded-lg hover:bg-emerald-500/20 transition-colors"
                            title="View Image"
                          >
                            <ImageIcon className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => setVerifyingScan(scan)}
                            className="p-2 bg-blue-500/10 text-blue-500 rounded-lg hover:bg-blue-500/20 transition-colors"
                            title="Verify"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            </div>
          ) : (
            <div>
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input 
                    type="text"
                    placeholder="Search by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div className="flex gap-4">
                  <select 
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="px-4 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                  >
                    <option value="all">All Roles</option>
                    <option value="admin">Admin</option>
                    <option value="user">User</option>
                    <option value="ban">Banned</option>
                  </select>
                  <div className="flex items-center text-xs font-bold text-gray-400 uppercase tracking-widest px-2">
                    {filteredUsers.length} users
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                {filteredUsers.length === 0 ? (
                  <div className="text-center py-20">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Users className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1">No users found</h3>
                    <p className="text-sm text-gray-500">Try adjusting your search or filters.</p>
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead>
                    <tr className="text-xs font-bold text-gray-400 uppercase tracking-wider border-b border-gray-100 dark:border-gray-800">
                      <th className="px-4 py-4">#</th>
                      <th className="px-4 py-4">Name & Email</th>
                      <th className="px-4 py-4">Institution</th>
                      <th className="px-4 py-4">Role</th>
                      <th className="px-4 py-4">Analyses</th>
                      <th className="px-4 py-4">Joined</th>
                      <th className="px-4 py-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {filteredUsers.map((user, idx) => (
                      <tr key={`${user.uid}-${idx}`} className="text-sm hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                        <td className="px-4 py-4 font-mono text-emerald-500">#{filteredUsers.length - idx}</td>
                        <td className="px-4 py-4">
                          <div className="font-bold text-gray-900 dark:text-white">{user.displayName}</div>
                          <div className="text-xs text-gray-500">{user.email}</div>
                        </td>
                        <td className="px-4 py-4 text-gray-600 dark:text-gray-400">{user.institution || '—'}</td>
                        <td className="px-4 py-4">
                          <span className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase ${
                            user.role === 'admin' ? 'bg-purple-500/10 text-purple-500' :
                            user.role === 'ban' ? 'bg-red-500/10 text-red-500' :
                            'bg-emerald-500/10 text-emerald-500'
                          }`}>
                            {user.role || 'user'}
                          </span>
                        </td>
                        <td className="px-4 py-4 font-bold">{user.analysisCount || 0}</td>
                        <td className="px-4 py-4 text-gray-500">{new Date(user.memberSince).toLocaleDateString()}</td>
                        <td className="px-4 py-4">
                          <div className="flex justify-end gap-2">
                            <button 
                              onClick={() => handleUpdateRole(user.uid, user.role === 'admin' ? 'user' : 'admin')}
                              className="p-2 bg-purple-500/10 text-purple-500 rounded-lg hover:bg-purple-500/20 transition-colors"
                              title={user.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
                            >
                              {user.role === 'admin' ? <ArrowDownCircle className="w-4 h-4" /> : <ArrowUpCircle className="w-4 h-4" />}
                            </button>
                            <button 
                              onClick={() => handleUpdateRole(user.uid, user.role === 'ban' ? 'user' : 'ban')}
                              className="p-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500/20 transition-colors"
                              title={user.role === 'ban' ? 'Unban' : 'Ban User'}
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => handleDeleteUser(user.uid)}
                              className="p-2 bg-gray-500/10 text-gray-500 rounded-lg hover:bg-gray-500/20 transition-colors"
                              title="Delete Profile"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Verify Modal */}
      <AnimatePresence>
        {verifyingScan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-gray-900 w-full max-w-md rounded-3xl p-8 shadow-2xl border border-gray-100 dark:border-gray-800"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Expert Verify — Analysis #{verifyingScan.bacteriaId}</h2>
                <button onClick={() => setVerifyingScan(null)} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6" /></button>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-2">AI prediction: <span className="italic font-bold text-emerald-500">{verifyingScan.bacteriaType}</span></label>
                  <p className="text-xs text-gray-400 mb-4">Correct it to create a verified training label.</p>
                  <input 
                    type="text"
                    value={expertLabel || verifyingScan.bacteriaType}
                    onChange={(e) => setExpertLabel(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-2">Expert notes (optional)</label>
                  <textarea 
                    value={expertNotes}
                    onChange={(e) => setExpertNotes(e.target.value)}
                    placeholder="e.g., expert_verified, morphology_confirmed"
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 h-24 resize-none"
                  />
                </div>
                <button 
                  onClick={handleVerifyScan}
                  className="w-full py-4 bg-emerald-500 text-white font-bold rounded-2xl hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-500/20"
                >
                  Confirm Expert Label
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Image Viewer Modal */}
      <AnimatePresence>
        {viewingImage && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative max-w-4xl w-full bg-white dark:bg-gray-900 rounded-[40px] overflow-hidden shadow-2xl border border-white/10"
            >
              <button 
                onClick={() => setViewingImage(null)}
                className="absolute top-6 right-6 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-all z-10"
              >
                <X className="w-6 h-6" />
              </button>
              
              <div className="aspect-video w-full bg-black flex items-center justify-center">
                <img 
                  src={viewingImage} 
                  alt="Analysis Sample" 
                  className="max-w-full max-h-full object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              
              <div className="p-6 flex items-center justify-between bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center">
                    <ImageIcon className="w-5 h-5 text-emerald-500" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white">Microscopic Sample View</h4>
                    <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Original Analysis Image</p>
                  </div>
                </div>
                <button 
                  onClick={() => window.open(viewingImage, '_blank')}
                  className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 text-emerald-500 rounded-xl hover:bg-emerald-500/20 transition-colors text-xs font-bold"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open Original
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
