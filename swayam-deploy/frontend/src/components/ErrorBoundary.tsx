import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle, RefreshCcw } from "lucide-react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0a0f1a] flex items-center justify-center p-6">
          <div className="max-w-md w-full p-8 bg-[#0d1424] border border-white/5 rounded-[40px] text-center space-y-6">
            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle className="w-10 h-10 text-red-500" />
            </div>
            
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">Something went wrong</h2>
              <p className="text-sm text-gray-500 leading-relaxed">
                An unexpected error occurred. This might be due to a connection issue or a temporary glitch.
              </p>
            </div>

            <div className="p-4 bg-black/20 rounded-2xl text-left overflow-hidden">
              <p className="text-[10px] font-mono text-red-400/70 uppercase tracking-widest mb-2">Error Details</p>
              <p className="text-xs font-mono text-gray-600 break-all">
                {this.state.error?.message || "Unknown error"}
              </p>
            </div>

            <button 
              onClick={() => window.location.reload()}
              className="w-full py-4 bg-[#00ff9d] text-black font-black rounded-2xl flex items-center justify-center gap-2 hover:shadow-[0_0_30px_rgba(0,255,157,0.4)] transition-all duration-300"
            >
              <RefreshCcw className="w-5 h-5" />
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
