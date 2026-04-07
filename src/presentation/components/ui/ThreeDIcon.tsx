import React from 'react';
import { motion } from 'motion/react';
import { cn } from '@/src/core/utils/cn';

interface ThreeDIconProps {
  icon: React.ComponentType<any>;
  size?: number;
  className?: string;
  color?: 'primary' | 'accent' | 'success' | 'error' | 'info' | 'white' | 'gold';
  variant?: 'glow' | 'flat' | '3d';
}

const COLOR_MAP = {
  primary: 'from-blue-400 to-blue-600',
  accent: 'from-amber-300 to-amber-500',
  success: 'from-emerald-400 to-emerald-600',
  error: 'from-rose-400 to-rose-600',
  info: 'from-sky-400 to-sky-600',
  white: 'from-white to-gray-300',
  gold: 'from-yellow-200 via-yellow-400 to-yellow-600',
};

const SHADOW_MAP = {
  primary: 'drop-shadow-[0_2px_3px_rgba(59,130,246,0.5)]',
  accent: 'drop-shadow-[0_2px_3px_rgba(245,158,11,0.5)]',
  success: 'drop-shadow-[0_2px_3px_rgba(16,185,129,0.5)]',
  error: 'drop-shadow-[0_2px_3px_rgba(244,63,94,0.5)]',
  info: 'drop-shadow-[0_2px_3px_rgba(14,165,233,0.5)]',
  white: 'drop-shadow-[0_2px_3px_rgba(255,255,255,0.3)]',
  gold: 'drop-shadow-[0_2px_3px_rgba(234,179,8,0.5)]',
};

export const ThreeDIcon: React.FC<ThreeDIconProps> = ({ 
  icon: Icon, 
  size = 24, 
  className, 
  color = 'white',
  variant = '3d'
}) => {
  const gradientId = React.useId();

  return (
    <motion.div
      whileHover={{ scale: 1.1, rotateY: 10, rotateX: -10 }}
      whileTap={{ scale: 0.9 }}
      className={cn(
        "relative flex items-center justify-center transition-all duration-300",
        variant === '3d' && SHADOW_MAP[color],
        className
      )}
      style={{ width: size, height: size }}
    >
      <svg width="0" height="0" className="absolute">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" className={cn("stop-color", COLOR_MAP[color].split(' ')[0].replace('from-', 'text-'))} style={{ stopColor: 'currentColor' }} />
            <stop offset="100%" className={cn("stop-color", COLOR_MAP[color].split(' ').pop()?.replace('to-', 'text-'))} style={{ stopColor: 'currentColor' }} />
          </linearGradient>
        </defs>
      </svg>
      
      <div className={cn(
        "relative z-10",
        variant === 'glow' && "filter blur-[1px] opacity-50 absolute inset-0"
      )}>
        <Icon 
          size={size} 
          strokeWidth={2.5}
          className={cn(
            "transition-all duration-300",
            // We use a trick to apply gradient to stroke
            `[stroke:url(#${gradientId})]`
          )}
        />
      </div>

      {variant === '3d' && (
        <div className="absolute inset-0 opacity-20 blur-[2px] translate-y-[1px] translate-x-[1px]">
          <Icon size={size} strokeWidth={3} className="text-black" />
        </div>
      )}
    </motion.div>
  );
};
