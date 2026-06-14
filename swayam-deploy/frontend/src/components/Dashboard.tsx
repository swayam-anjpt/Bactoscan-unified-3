import React, { useState, useRef, useEffect } from 'react';
import { AppUser } from '../services/authService';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  Camera, 
  X, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  Microscope,
  FileText,
  Activity,
  ShieldAlert,
  Zap,
  RefreshCcw,
  Calendar,
  Info
} from 'lucide-react';
import { analyzeBacterialImage } from '../services/geminiService';
import { historyService } from '../services/historyService';
import { pdfService } from '../services/pdfService';
import { cn, generateBID, generateRFID, compressImage } from '../lib/utils';
import { ScanResult, UserProfile, AnalysisResponse } from '../types';

interface DashboardProps {
  user: AppUser;
  profile: UserProfile | null;
}

export default function Dashboard({ user, profile }: DashboardProps) {
  const [image, setImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recentScans, setRecentScans] = useState<ScanResult[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [metadata, setMetadata] = useState({
    sampleId: generateBID(),
    rfid: generateRFID(),
    stainType: 'Gram Stain',
    magnification: '400x',
    collectionDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const refreshSampleId = () => setMetadata(prev => ({ ...prev, sampleId: generateBID() }));
  const refreshRfid = () => setMetadata(prev => ({ ...prev, rfid: generateRFID() }));

  useEffect(() => {
    const unsubscribe = historyService.subscribeToHistory(user.uid, (data) => {
      // Sort by timestamp descending (most recent first)
      const sorted = [...data].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setRecentScans(sorted);
    });
    return () => unsubscribe();
  }, [user.uid]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setResult(null);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!image) return;

    setAnalyzing(true);
    setError(null);

    try {
      // Compress image before sending to Gemini to speed up upload
      const analysisImage = await compressImage(image, 800, 800, 0.7);
      const response = await analyzeBacterialImage(analysisImage, user.uid, profile?.customModelId);

      if (response.status === 'error') {
        setError(response.message || 'Invalid input: Not a bacterial image');
        setAnalyzing(false);
        return;
      }

      // Use the compressed image for storage as well
      const storageImageUrl = analysisImage;

      const scanResult: Omit<ScanResult, 'id'> = {
        userId: user.uid,
        timestamp: new Date().toISOString(),
        bacteriaType: response.bacteria_type || 'Unknown',
        confidence: response.confidence || 0,
        gramType: response.gram_type || 'Unknown',
        shape: response.shape || 'Unknown',
        tag: response.tag || 'Unknown',
        bacteriaId: metadata.sampleId,
        rfid: metadata.rfid,
        description: response.description || '',
        scientificDescription: response.scientific_description || '',
        imageUrl: storageImageUrl,
        stainType: metadata.stainType,
        magnification: metadata.magnification,
        notes: metadata.notes,
        colonyEstimate: response.colony_estimate || 0,
        riskLevel: response.risk_level || 'Low'
      };

      const id = await historyService.saveScan(scanResult);
      setResult({ id, ...scanResult });
    } catch (err) {
      console.error("Analysis Error:", err);
      setError(err instanceof Error ? err.message : 'TRY A RELEVANT IMAGE');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleReset = () => {
    setImage(null);
    setResult(null);
    setError(null);
  };

  const startCamera = async () => {
    setIsCameraOpen(true);
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } // Prefer back camera for microscopy
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera Error:", err);
      setError("Could not access camera. Please check permissions.");
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        setImage(dataUrl);
        setResult(null);
        setError(null);
        stopCamera();
      }
    }
  };

  const handleExport = () => {
    if (result) {
      pdfService.generateReport(result);
    }
  };

  const stats = {
    totalAnalyses: recentScans.length,
    speciesFound: new Set(recentScans.map(s => s.bacteriaType)).size,
    highRiskCases: recentScans.filter(s => s.riskLevel === 'High').length
  };

  return (
    <div className="max-w-7xl mx-auto space-y-12">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <h1 className="text-4xl font-black tracking-tight text-gray-900 dark:text-white">Analyse a Sample</h1>
          <p className="text-gray-600 dark:text-gray-500">Upload a microscopy image to identify bacteria instantly</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-[#00ff9d]/5 border border-emerald-200 dark:border-[#00ff9d]/10 rounded-full">
          <div className="w-2 h-2 bg-emerald-500 dark:bg-[#00ff9d] rounded-full animate-pulse"></div>
          <span className="text-[10px] font-mono text-emerald-700 dark:text-[#00ff9d] uppercase tracking-wider">स्वयम् Engine Active</span>
        </div>
      </div>

      {/* Stats Overview - Smaller Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Total Analyses', value: stats.totalAnalyses, icon: Microscope, color: 'text-blue-400', bg: 'bg-blue-400/10' },
          { label: 'Species Found', value: stats.speciesFound, icon: Activity, color: 'text-emerald-700 dark:text-[#00ff9d]', bg: 'bg-emerald-500/10 dark:bg-[#00ff9d]/10' },
          { label: 'High Risk Cases', value: stats.highRiskCases, icon: ShieldAlert, color: 'text-amber-400', bg: 'bg-amber-400/10' },
        ].map((stat, i) => (
          <div key={i} className="p-6 glass-cell border-emerald-200/50 dark:border-white/5 rounded-3xl flex items-center gap-6 transition-colors duration-300 shadow-sm">
            <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center", stat.bg)}>
              <stat.icon className={cn("w-6 h-6", stat.color)} />
            </div>
            <div>
              <div className="text-2xl font-black text-gray-900 dark:text-white">{stat.value}</div>
              <div className="text-[10px] text-gray-600 dark:text-gray-500 font-mono uppercase tracking-widest">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Upload */}
        <div className="lg:col-span-5 space-y-8">
          <div className="space-y-6">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "relative h-80 border-2 border-dashed rounded-[40px] flex flex-col items-center justify-center gap-6 transition-all duration-300 cursor-pointer overflow-hidden glass-cell",
                image 
                  ? "border-[#00ff9d]/50 bg-[#00ff9d]/5" 
                  : "border-emerald-200/50 dark:border-white/10 hover:border-[#00ff9d]/30 hover:bg-[#00ff9d]/5"
              )}
            >
              {image ? (
                <>
                  <img src={image} alt="Upload" className="absolute inset-0 w-full h-full object-cover opacity-40" />
                  <div className="relative z-10 flex flex-col items-center gap-3">
                    <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center border border-emerald-500/30">
                      <CheckCircle2 className="w-8 h-8 text-emerald-700 dark:text-[#00ff9d]" />
                    </div>
                    <span className="text-lg font-bold text-gray-900 dark:text-white">Image Ready</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 border-2 border-dashed border-emerald-500/30 rounded-full flex items-center justify-center">
                    <Upload className="w-8 h-8 text-emerald-700 dark:text-[#00ff9d]" />
                  </div>
                  <div className="text-center space-y-2">
                    <p className="text-xl font-bold text-gray-900 dark:text-white">Drag & drop image here</p>
                    <p className="text-sm text-gray-600 dark:text-gray-500">or click to browse • PNG, JPG, TIFF • up to 50MB</p>
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              {['Gram Stain', 'Brightfield', 'Phase Contrast', 'Fluorescent'].map((tag) => (
                <span key={tag} className="px-4 py-1.5 bg-emerald-500/5 border border-emerald-500/10 rounded-full text-[10px] font-mono text-emerald-700 dark:text-[#00ff9d] uppercase tracking-widest">
                  {tag}
                </span>
              ))}
            </div>

            <button 
              onClick={startCamera}
              className="w-full py-4 glass-cell border-emerald-200/50 dark:border-white/10 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-emerald-100/50 dark:hover:bg-white/5 transition-all"
            >
              <Camera className="w-5 h-5 text-emerald-700 dark:text-[#00ff9d]" />
              <span className="text-emerald-700 dark:text-white">Use Camera</span>
            </button>

            <button
              onClick={handleAnalyze}
              disabled={!image || analyzing}
              className={cn(
                "w-full py-5 rounded-2xl font-black text-lg flex items-center justify-center gap-3 transition-all duration-300",
                !image || analyzing
                  ? "bg-white/5 text-gray-500 cursor-not-allowed"
                  : "bg-[#00ff9d] text-black hover:shadow-[0_0_30px_rgba(0,255,157,0.4)]"
              )}
            >
              {analyzing ? (
                <>
                  <div className="w-6 h-6 border-3 border-black/20 border-t-black rounded-full animate-spin"></div>
                  Analyzing Sample...
                </>
              ) : (
                <>
                  <Zap className="w-6 h-6" />
                  Run AI Analysis
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Metadata */}
        <div className="lg:col-span-7">
          <div className="p-8 glass-cell border-emerald-200/50 dark:border-white/5 rounded-[40px] space-y-8 h-full">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Sample Insights</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <label className="text-[10px] font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center justify-between">
                  BACTO ID (BID) <span className="text-emerald-600/50 dark:text-[#00ff9d]/50">• auto</span>
                </label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={metadata.sampleId}
                    readOnly
                    className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3.5 text-sm font-mono text-emerald-700 dark:text-[#00ff9d] outline-none"
                  />
                  <button onClick={refreshSampleId} className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 bg-emerald-500/10 rounded-lg text-emerald-700 dark:text-[#00ff9d] hover:bg-emerald-500/20 transition-colors">
                    <RefreshCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest flex items-center justify-between">
                  RFID Tag <span className="text-emerald-600/50 dark:text-[#00ff9d]/50">• auto</span>
                </label>
                <div className="relative">
                  <input 
                    type="text" 
                    value={metadata.rfid}
                    readOnly
                    className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3.5 text-sm font-mono text-emerald-700 dark:text-[#00ff9d] outline-none"
                  />
                  <button onClick={refreshRfid} className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 bg-emerald-500/10 rounded-lg text-emerald-700 dark:text-[#00ff9d] hover:bg-emerald-500/20 transition-colors">
                    <RefreshCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest">Stain Type</label>
                <select 
                  value={metadata.stainType}
                  onChange={(e) => setMetadata(prev => ({ ...prev, stainType: e.target.value }))}
                  className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3.5 text-sm outline-none focus:border-[#00ff9d]/50 transition-colors text-gray-900 dark:text-white"
                >
                  <option>Gram Stain</option>
                  <option>Brightfield</option>
                  <option>Phase Contrast</option>
                  <option>Fluorescence</option>
                </select>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest">Magnification</label>
                <select 
                  value={metadata.magnification}
                  onChange={(e) => setMetadata(prev => ({ ...prev, magnification: e.target.value }))}
                  className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3.5 text-sm outline-none focus:border-[#00ff9d]/50 transition-colors text-gray-900 dark:text-white"
                >
                  <option>100x</option>
                  <option>400x</option>
                  <option>1000x (Oil)</option>
                </select>
              </div>

              <div className="space-y-3 md:col-span-2">
                <label className="text-[10px] font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest">Collection Date</label>
                <div className="relative">
                  <input 
                    type="date" 
                    value={metadata.collectionDate}
                    onChange={(e) => setMetadata(prev => ({ ...prev, collectionDate: e.target.value }))}
                    className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-xl px-4 py-3.5 text-sm outline-none focus:border-[#00ff9d]/50 transition-colors text-gray-900 dark:text-white"
                  />
                  <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Info Box */}
            <div className="p-6 bg-emerald-500/5 border border-emerald-500/10 rounded-3xl flex items-start gap-4">
              <div className="w-10 h-10 bg-emerald-500/10 rounded-xl flex items-center justify-center shrink-0">
                <Info className="w-5 h-5 text-emerald-700 dark:text-[#00ff9d]" />
              </div>
              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                <p className="text-[11px] text-gray-600 dark:text-gray-400 leading-relaxed">
                  <span className="inline-block w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
                  Gram Stain: Purple = Gram+, Pink = Gram-. Best for most bacteria.
                </p>
                <div className="text-right">
                  <span className="text-[10px] font-mono text-emerald-700 dark:text-[#00ff9d] uppercase tracking-widest block mb-1">Expected accuracy</span>
                  <span className="text-lg font-bold text-emerald-700 dark:text-[#00ff9d]">88-95%</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest">Notes</label>
              <textarea 
                value={metadata.notes}
                onChange={(e) => setMetadata(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Additional observations..."
                className="w-full bg-gray-50 dark:bg-[#0a0f1a] border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-4 text-sm outline-none focus:border-[#00ff9d]/50 transition-colors h-32 resize-none text-gray-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>

      <input 
        type="file" 
        ref={fileInputRef}
        onChange={handleImageUpload}
        accept="image/*"
        className="hidden"
      />

      <canvas ref={canvasRef} className="hidden" />

      {/* Camera Modal */}
      <AnimatePresence>
        {isCameraOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-2xl bg-[#0a0f1a] border border-white/10 rounded-[40px] overflow-hidden relative"
            >
              <div className="relative aspect-video bg-black">
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  className="w-full h-full object-cover"
                />
                
                {/* Camera UI Overlays */}
                <div className="absolute inset-0 pointer-events-none border-[40px] border-black/20">
                  <div className="w-full h-full border border-white/20 rounded-2xl flex items-center justify-center">
                    <div className="w-12 h-12 border-t-2 border-l-2 border-white/40 absolute top-4 left-4 rounded-tl-lg"></div>
                    <div className="w-12 h-12 border-t-2 border-r-2 border-white/40 absolute top-4 right-4 rounded-tr-lg"></div>
                    <div className="w-12 h-12 border-b-2 border-l-2 border-white/40 absolute bottom-4 left-4 rounded-bl-lg"></div>
                    <div className="w-12 h-12 border-b-2 border-r-2 border-white/40 absolute bottom-4 right-4 rounded-br-lg"></div>
                  </div>
                </div>
              </div>

              <div className="p-8 flex items-center justify-between gap-6">
                <button 
                  onClick={stopCamera}
                  className="p-4 bg-white/5 hover:bg-red-500/10 hover:text-red-500 rounded-2xl transition-all"
                >
                  <X className="w-6 h-6" />
                </button>
                
                <button 
                  onClick={capturePhoto}
                  className="w-20 h-20 bg-white rounded-full flex items-center justify-center group active:scale-95 transition-all"
                >
                  <div className="w-16 h-16 border-4 border-black/10 rounded-full flex items-center justify-center">
                    <div className="w-12 h-12 bg-black rounded-full group-hover:scale-90 transition-transform"></div>
                  </div>
                </button>

                <div className="w-14"></div> {/* Spacer for balance */}
              </div>

              <div className="absolute top-6 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-black/50 backdrop-blur-md rounded-full border border-white/10">
                <span className="text-[10px] font-mono text-white uppercase tracking-widest">Live Micro-Feed</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result Section */}
      <div className="space-y-8">
          <AnimatePresence mode="wait">
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="p-6 bg-red-500/10 border border-red-500/20 rounded-3xl flex items-start gap-4"
              >
                <AlertCircle className="w-6 h-6 text-red-500 shrink-0" />
                <div>
                  <h3 className="font-bold text-red-500 mb-1">Analysis Error</h3>
                  <p className="text-sm text-red-400/80">{error}</p>
                </div>
              </motion.div>
            )}

            {analyzing ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="h-full flex flex-col items-center justify-center text-center p-10 glass-cell border border-emerald-200/50 dark:border-white/5 rounded-[40px] transition-colors duration-300 shadow-sm"
              >
                <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mb-6">
                  <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Analyzing Sample</h3>
                <p className="text-sm text-gray-600 dark:text-gray-500 max-w-xs">Our AI is identifying bacterial patterns and morphological features...</p>
              </motion.div>
            ) : result ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-8 glass-cell border-emerald-200/50 dark:border-white/5 rounded-[40px] space-y-8 transition-colors duration-300 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Analysis Result</h2>
                  <div className={cn(
                    "px-4 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest border",
                    result.riskLevel === 'High' ? "bg-red-500/10 text-red-500 border-red-500/20" :
                    result.riskLevel === 'Medium' ? "bg-amber-500/10 text-amber-500 border-amber-500/20" :
                    "bg-emerald-500/10 text-emerald-700 dark:text-[#00ff9d] border-emerald-500/20"
                  )}>
                    {result.riskLevel} Risk
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <div className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest mb-2">Identified Species</div>
                    <div className="text-4xl font-black text-gray-900 dark:text-white tracking-tight italic">{result.bacteriaType}</div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <div className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest mb-2">AI Confidence</div>
                      <div className="flex items-center gap-3">
                        <div className="text-2xl font-bold text-emerald-700 dark:text-[#00ff9d]">{(result.confidence * 100).toFixed(1)}%</div>
                        <div className="flex-1 h-2 bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${result.confidence * 100}%` }}
                            className="h-full bg-emerald-500 dark:bg-[#00ff9d]"
                          />
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest mb-2">Colony Estimate</div>
                      <div className="text-2xl font-bold text-gray-900 dark:text-white">{result.colonyEstimate}</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { label: 'Gram Type', value: result.gramType, icon: Activity },
                      { label: 'Shape', value: result.shape, icon: Microscope },
                      { label: 'BACTO ID (BID)', value: result.bacteriaId, icon: FileText },
                      { label: 'RFID Tag', value: result.rfid, icon: Zap },
                    ].map((item, i) => (
                      <div key={i} className="p-4 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/5 rounded-2xl flex items-center gap-3">
                        <item.icon className="w-4 h-4 text-gray-500 dark:text-gray-500" />
                        <div>
                          <div className="text-[10px] text-gray-600 dark:text-gray-500 font-mono uppercase tracking-widest">{item.label}</div>
                          <div className="text-sm font-bold text-gray-900 dark:text-white/90">{item.value}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="p-6 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/5 rounded-3xl space-y-3">
                    <div className="text-xs font-mono text-gray-600 dark:text-gray-500 uppercase tracking-widest">Scientific Description</div>
                    <p className="text-sm text-gray-700 dark:text-gray-400 leading-relaxed italic">
                      {result.scientificDescription || result.description || "No detailed scientific description available for this sample. The model identified morphological patterns consistent with the species above."}
                    </p>
                  </div>

                  <div className="flex gap-4">
                    <button 
                      onClick={handleExport}
                      className="flex-1 py-4 bg-white/5 dark:bg-white/5 light:bg-gray-100 border border-white/10 dark:border-white/10 light:border-gray-200 rounded-2xl font-bold hover:bg-white/10 dark:hover:bg-white/10 light:hover:bg-gray-200 transition-all flex items-center justify-center gap-2"
                    >
                      <FileText className="w-5 h-5" />
                      Export PDF
                    </button>
                    <button 
                      onClick={handleReset}
                      className="px-8 py-4 bg-white/5 dark:bg-white/5 light:bg-gray-100 border border-white/10 dark:border-white/10 light:border-gray-200 rounded-2xl font-bold hover:bg-red-500/10 hover:text-red-500 transition-all"
                    >
                      New Scan
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : !analyzing && (
              <div className="h-full flex flex-col items-center justify-center text-center p-10 glass-cell border border-dashed border-emerald-200/50 dark:border-white/5 rounded-[40px] transition-colors duration-300 shadow-sm">
                <div className="w-20 h-20 bg-emerald-100/50 dark:bg-white/5 rounded-full flex items-center justify-center mb-6">
                  <Activity className="w-10 h-10 text-gray-400 dark:text-gray-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-700 dark:text-gray-500 mb-2">Ready for Analysis</h3>
                <p className="text-sm text-gray-600 dark:text-gray-600 max-w-xs">Upload a microscopic image on the left to begin the identification process.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
    </div>
  );
}
