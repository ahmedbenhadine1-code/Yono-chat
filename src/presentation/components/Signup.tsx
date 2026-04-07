import React from 'react';
import { Mail, Lock, User, ArrowRight, Camera } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';

interface SignupProps {
  onSignup: () => void;
  onSwitchToLogin: () => void;
}

export default function Signup({ onSignup, onSwitchToLogin }: SignupProps) {
  const [avatar, setAvatar] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatar(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-primary">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md bg-white/5 border border-white/10 rounded-[2rem] p-8 md:p-12 backdrop-blur-xl shadow-2xl"
      >
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">Create Account</h1>
          <p className="text-white/40">Join the yono community</p>
        </div>

        <div className="flex justify-center mb-8">
          <input 
            type="file" 
            accept="image/*" 
            capture="environment" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleAvatarChange}
          />
          <div 
            className="relative group cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="w-24 h-24 rounded-3xl bg-white/5 border-2 border-dashed border-white/20 flex items-center justify-center group-hover:border-accent transition-colors overflow-hidden">
              {avatar ? (
                <img src={avatar} alt="Avatar" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <ThreeDIcon icon={Camera} size={32} color="white" className="opacity-20 group-hover:opacity-100 transition-opacity" />
              )}
            </div>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-accent rounded-xl flex items-center justify-center text-primary shadow-lg">
              <span className="text-lg font-bold">{avatar ? '✎' : '+'}</span>
            </div>
          </div>
        </div>

        <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); onSignup(); }}>
          <div className="space-y-2">
            <label className="text-sm font-medium text-white/60 ml-1">Full Name</label>
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-accent transition-colors">
                <ThreeDIcon icon={User} size={20} color="white" />
              </div>
              <input 
                type="text" 
                placeholder="John Doe"
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-accent/50 transition-all"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-white/60 ml-1">Email Address</label>
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-accent transition-colors">
                <ThreeDIcon icon={Mail} size={20} color="white" />
              </div>
              <input 
                type="email" 
                placeholder="name@example.com"
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-accent/50 transition-all"
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-white/60 ml-1">Password</label>
            <div className="relative group">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-white/30 group-focus-within:text-accent transition-colors">
                <ThreeDIcon icon={Lock} size={20} color="white" />
              </div>
              <input 
                type="password" 
                placeholder="Create a strong password"
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-accent/50 transition-all"
                required
              />
            </div>
          </div>

          <div className="flex items-start gap-3 ml-1 py-2">
            <input type="checkbox" className="mt-1 accent-accent" required />
            <p className="text-xs text-white/40 leading-relaxed">
              I agree to the <a href="/terms" className="text-accent hover:underline cursor-pointer">Terms of Service</a> and <a href="/privacy" className="text-accent hover:underline cursor-pointer">Privacy Policy</a>
            </p>
          </div>

          <button 
            type="submit"
            className="w-full bg-accent text-primary font-bold py-4 rounded-2xl flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-accent/20"
          >
            Create Account
            <ThreeDIcon icon={ArrowRight} size={20} color="primary" />
          </button>
        </form>

        <p className="mt-8 text-center text-white/40 text-sm">
          Already have an account?{' '}
          <button onClick={onSwitchToLogin} className="text-accent font-semibold hover:underline">Sign In</button>
        </p>
      </motion.div>
    </div>
  );
}
