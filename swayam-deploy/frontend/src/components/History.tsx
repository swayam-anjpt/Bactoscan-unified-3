import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppUser } from '../services/authService';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Trash2, 
  FileText, 
  ChevronRight, 
  Calendar,
  Microscope,
  Activity,
  ShieldAlert,
  Zap,
  X,
  History as HistoryIcon,
  MessageSquare,
  CheckCircle2
} from 'lucide-react';
import { historyService } from '../services/historyService';
import { pdfService } from '../services/pdfService';
import { ScanResult } from '../types';
import { cn } from '../lib/utils';

interface HistoryProps {
  user: AppUser;
}

export default function History({ user }: HistoryProps) {
  const navigate = useNavigate();
  const [scans, setScans] = useState<ScanResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedScan, setSelectedScan] = useState<ScanResult | null>(null);
  const [feedback, setFeedback] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  useEffect(() => {
    if (selectedScan) {
      setFeedback(selectedScan.feedback || '');
    }
  }, [selectedScan]);

  const handleFeedbackSubmit = async () => {
    if (!selectedScan) return;
    setIsSubmittingFeedback(true);
    try {
      await historyService.updateScan(selectedScan.id, { feedback });
      setSelectedScan({ ...selectedScan, feedback });
    } catch (error) {
      console.error("Failed to submit feedback:", error);
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  useEffect(() => {
    const unsubscribe = historyService.subscribeToHistory(user.uid, (data) => {
      setScans(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user.uid]);

  const filteredScans = scans.filter(scan => 
    scan.bacteriaType.toLowerCase().includes(search.toLowerCase()) ||
    scan.bacteriaId.toLowerCase().includes(search.toLowerCase()) ||
    scan.rfid.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this analysis?')) {
      await historyService.deleteScan(id);
      if (selectedScan?.id === id) setSelectedScan(null);
    }
  };

  const handleExport = (e: React.MouseEvent, scan: ScanResult) => {
    e.stopPropagation();
    pdfService.generateReport(scan);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500 dark:text-gray-500 light:text-gray-600" />
          <input 
            type="text" 
            placeholder="Search species, BACTO ID (BID), notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/50 dark:bg-[#0d1424] border border-emerald-200/50 dark:border-white/5 rounded-2xl pl-12 pr-6 py-4 text-sm focus:border-emerald-500 dark:focus:border-[#00ff9d] outline-none transition-colors text-gray-900 dark:text-white"
          />
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <button 
            onClick={() => navigate('/dashboard')}
            className="flex-1 md:flex-none px-6 py-4 bg-emerald-500 dark:bg-[#00ff9d] text-white dark:text-black font-bold rounded-2xl text-sm hover:shadow-[0_0_20px_rgba(0,255,157,0.4)] transition-all"
          >
            + New Analysis
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="aspect-[4/3] bg-[#0d1424] dark:bg-[#0d1424] light:bg-white border border-white/5 dark:border-white/5 light:border-gray-200 rounded-[32px] animate-pulse"></div>
          ))}
        </div>
      ) : filteredScans.length === 0 ? (
        <div className="text-center py-20 glass-cell border border-dashed border-emerald-200/50 dark:border-white/5 rounded-[40px] transition-colors duration-300">
          <div className="w-20 h-20 bg-emerald-100/50 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
            <HistoryIcon className="w-10 h-10 text-gray-400 dark:text-gray-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-700 dark:text-gray-500 mb-2">No history found</h3>
          <p className="text-sm text-gray-600 dark:text-gray-600 max-w-xs mx-auto">Your analysis history will appear here once you start scanning samples.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredScans.map((scan, idx) => (
            <motion.div
              key={`${scan.id}-${idx}`}
              layoutId={scan.id}
              onClick={() => setSelectedScan(scan)}
              whileHover={{ y: -5 }}
              className="group glass-cell border-emerald-200/50 dark:border-white/5 rounded-[32px] overflow-hidden cursor-pointer hover:border-emerald-500/50 dark:hover:border-[#00ff9d]/30 transition-all duration-300 shadow-sm"
            >
              <div className="aspect-video relative overflow-hidden">
                <img src={scan.imageUrl} alt={scan.bacteriaType} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d1424] via-transparent to-transparent opacity-60"></div>
                <div className={cn(
                  "absolute top-4 right-4 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest border",
                  scan.riskLevel === 'High' ? "bg-red-500/10 text-red-500 border-red-500/20" :
                  scan.riskLevel === 'Medium' ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                  "bg-emerald-500/10 text-emerald-700 dark:text-[#00ff9d] border-emerald-500/20"
                )}>
                  {scan.riskLevel}
                </div>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <h3 className="text-xl font-bold italic mb-1 text-white dark:text-white light:text-gray-900">{scan.bacteriaType}</h3>
                  <div className="flex items-center justify-between text-[10px] font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest">
                    <span>{scan.bacteriaId}</span>
                    <span className="text-emerald-700 dark:text-[#00ff9d]">{(scan.confidence * 100).toFixed(1)}% Confidence</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-white/5">
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <Calendar className="w-3 h-3" />
                    {new Date(scan.timestamp).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={(e) => handleExport(e, scan)}
                      className="p-2 text-gray-500 dark:text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                      <FileText className="w-4 h-4" />
                    </button>
                    <button 
                      onClick={(e) => handleDelete(e, scan.id)}
                      className="p-2 text-gray-500 dark:text-gray-500 hover:text-red-500 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedScan && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 sm:p-10">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedScan(null)}
              className="absolute inset-0 bg-[#0a0f1a]/90 dark:bg-[#0a0f1a]/90 light:bg-white/90 backdrop-blur-xl"
            />
            <motion.div 
              layoutId={selectedScan.id}
              className="relative w-full max-w-4xl glass-cell border-emerald-200/50 dark:border-white/10 rounded-[40px] overflow-hidden shadow-2xl flex flex-col lg:flex-row transition-colors duration-300"
            >
              <div className="lg:w-1/2 aspect-square lg:aspect-auto relative overflow-hidden">
                <img src={selectedScan.imageUrl} alt={selectedScan.bacteriaType} className="w-full h-full object-cover" />
                <div className="absolute top-6 left-6 flex flex-col gap-2">
                  <div className="px-4 py-1.5 bg-black/50 backdrop-blur-xl border border-white/10 rounded-full text-xs font-mono text-white">
                    {selectedScan.stainType}
                  </div>
                  <div className="px-4 py-1.5 bg-black/50 backdrop-blur-xl border border-white/10 rounded-full text-xs font-mono text-white">
                    {selectedScan.magnification}
                  </div>
                </div>
              </div>

              <div className="lg:w-1/2 p-8 lg:p-12 space-y-8 overflow-y-auto max-h-[80vh] lg:max-h-none">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest">Analysis Report</div>
                  <button 
                    onClick={() => setSelectedScan(null)}
                    className="p-2 text-gray-500 dark:text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div>
                  <h2 className="text-4xl font-black italic mb-2 text-gray-900 dark:text-white">{selectedScan.bacteriaType}</h2>
                  <p className="text-sm text-gray-600 dark:text-gray-500 font-mono uppercase tracking-widest">{selectedScan.bacteriaId} • {new Date(selectedScan.timestamp).toLocaleString()}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: 'Confidence', value: `${(selectedScan.confidence * 100).toFixed(1)}%`, icon: Activity, color: 'text-emerald-700 dark:text-[#00ff9d]' },
                    { label: 'Risk Level', value: selectedScan.riskLevel, icon: ShieldAlert, color: selectedScan.riskLevel === 'High' ? 'text-red-500' : 'text-amber-500' },
                    { label: 'Gram Type', value: selectedScan.gramType, icon: Zap, color: 'text-blue-400' },
                    { label: 'Shape', value: selectedScan.shape, icon: Microscope, color: 'text-purple-400' },
                  ].map((item, i) => (
                    <div key={i} className="p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/5 rounded-2xl">
                      <div className="flex items-center gap-2 mb-1">
                        <item.icon className={cn("w-3 h-3", item.color)} />
                        <span className="text-[10px] text-gray-600 dark:text-gray-500 font-mono uppercase tracking-widest">{item.label}</span>
                      </div>
                      <div className={cn("text-lg font-bold", item.color)}>{item.value}</div>
                    </div>
                  ))}
                </div>

                <div className="space-y-3">
                  <div className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest">Scientific Description</div>
                  <p className="text-sm text-gray-700 dark:text-gray-400 leading-relaxed italic">
                    {selectedScan.scientificDescription || selectedScan.description}
                  </p>
                </div>

                <div className="space-y-4 p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-3xl">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-emerald-500" />
                    <span className="text-xs font-bold text-emerald-500 uppercase tracking-widest">User Feedback</span>
                  </div>
                  <textarea 
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Provide feedback on this analysis results..."
                    className="w-full h-24 bg-white/50 dark:bg-black/20 border border-emerald-200/50 dark:border-white/5 rounded-2xl p-4 text-sm outline-none focus:ring-2 focus:ring-emerald-500 transition-all resize-none"
                  />
                  <button 
                    onClick={handleFeedbackSubmit}
                    disabled={isSubmittingFeedback || feedback === selectedScan.feedback}
                    className="w-full py-3 bg-emerald-500 text-white font-bold rounded-xl hover:bg-emerald-600 transition-all disabled:opacity-50 disabled:hover:bg-emerald-500 flex items-center justify-center gap-2"
                  >
                    {isSubmittingFeedback ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    {selectedScan.feedback ? 'Update Feedback' : 'Submit Feedback'}
                  </button>
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    onClick={(e) => handleExport(e, selectedScan)}
                    className="flex-1 py-4 bg-[#00ff9d] text-black font-black rounded-2xl hover:shadow-[0_0_20px_rgba(0,255,157,0.4)] transition-all flex items-center justify-center gap-2"
                  >
                    <FileText className="w-5 h-5" />
                    Download PDF
                  </button>
                  <button 
                    onClick={(e) => handleDelete(e, selectedScan.id)}
                    className="px-6 py-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-2xl hover:bg-red-500/20 transition-all"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
