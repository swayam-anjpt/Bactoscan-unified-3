import React from 'react';
import { cn } from '../lib/utils';

interface SwayamLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  hindiText?: boolean;
}

export default function SwayamLogo({ className, size = 'md', showText = true }: SwayamLogoProps) {
  const sizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-16 h-16'
  };

  const textSizes = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-4xl'
  };

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className={cn(sizes[size], "relative flex items-center justify-center")}>
        {/* Refined Spiral Logo based on provided reference image */}
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-sm">
          <defs>
            <linearGradient id="spiral-grad-1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#a2dce1" />
              <stop offset="100%" stopColor="#88c8cd" />
            </linearGradient>
            <linearGradient id="spiral-grad-2" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#5fa09d" />
              <stop offset="100%" stopColor="#4a8683" />
            </linearGradient>
            <linearGradient id="spiral-grad-3" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#98e0ab" />
              <stop offset="100%" stopColor="#7bc891" />
            </linearGradient>
          </defs>
          
          {/* Segment 1: Light Teal */}
          <path 
            d="M50 10 A 40 40 0 0 0 10 50 L 30 50 A 20 20 0 0 1 50 30 Z" 
            fill="url(#spiral-grad-1)" 
          />
          
          {/* Segment 2: Medium Teal */}
          <path 
            d="M10 50 A 40 40 0 0 0 50 90 L 50 70 A 20 20 0 0 1 30 50 Z" 
            fill="url(#spiral-grad-2)" 
          />
          
          {/* Segment 3: Green */}
          <path 
            d="M50 90 A 40 40 0 0 0 90 50 A 40 40 0 0 0 50 10 L 50 30 A 20 20 0 0 1 70 50 A 20 20 0 0 1 50 70 Z" 
            fill="url(#spiral-grad-3)" 
          />
          
          {/* Center Hole */}
          <circle cx="50" cy="50" r="10" fill="white" className="dark:fill-[#0a0f1a] transition-colors duration-300" />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className={cn(textSizes[size], "font-bold tracking-tight text-black dark:text-white transition-colors duration-300")}>
            स्वयम्
          </span>
        </div>
      )}
    </div>
  );
}
