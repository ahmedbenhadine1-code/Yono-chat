import React from 'react';
import { Phone, UserCircle2, Chrome, Mic, Crown, Globe } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { useLanguage } from '@/src/LanguageContext';

import { signInWithGoogle } from '../../firebase';

interface LoginProps {
  onLogin: () => void;
  onSwitchToSignup: () => void;
}

export default function Login({ onLogin, onSwitchToSignup }: LoginProps) {
  const { language, setLanguage, t } = useLanguage();
  
  const handleGoogleLogin = async () => {
    try {
      await signInWithGoogle();
      onLogin();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#0F0F1A] text-white font-sans relative overflow-hidden">
      {/* Language Switcher */}
      <div className="absolute top-6 right-6 z-20 flex gap-2">
        {(['ar', 'en', 'fr', 'es'] as const).map((lang) => (
          <button
            key={lang}
            onClick={() => setLanguage(lang)}
            className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold transition-all",
              language === lang ? "bg-accent text-primary" : "bg-white/10 text-white/50 hover:bg-white/20"
            )}
          >
            {lang.toUpperCase()}
          </button>
        ))}
      </div>
      {/* Background Elements */}
      <div className="absolute inset-0 z-0">
        <img 
          src="https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=2070&auto=format&fit=crop" 
          alt="Background" 
          className="w-full h-full object-cover opacity-20 blur-sm"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-primary/80 via-primary to-primary" />
      </div>

      {/* Floating Icons for visual flair */}
      <motion.div 
        animate={{ y: [0, -20, 0], rotate: [0, 10, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-20 left-10 text-accent/20"
      >
        <ThreeDIcon icon={Phone} size={48} color="accent" className="opacity-20" />
      </motion.div>
      <motion.div 
        animate={{ y: [0, 20, 0], rotate: [0, -10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute bottom-40 right-10 text-accent/20"
      >
        <ThreeDIcon icon={UserCircle2} size={64} color="accent" className="opacity-20" />
      </motion.div>

      {/* Logo Section */}
      <motion.div 
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center mb-16 relative z-10"
      >
        <div className="relative">
          <motion.div 
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute -inset-4 bg-gradient-to-r from-accent/20 via-transparent to-accent/20 rounded-full blur-xl"
          />
          <div className="w-28 h-28 bg-gradient-to-br from-accent via-yellow-500 to-yellow-700 rounded-[2.5rem] flex items-center justify-center mb-6 shadow-[0_0_60px_rgba(251,191,36,0.4)] border-4 border-white/10 relative">
            <div className="w-16 h-16 flex items-center justify-center">
              <ThreeDIcon icon={Mic} size={48} color="primary" />
            </div>
            <div className="absolute -top-4 -right-4 bg-white p-2 rounded-xl shadow-xl rotate-12">
              <ThreeDIcon icon={Crown} size={20} color="accent" />
            </div>
          </div>
        </div>
        <h1 className="text-6xl font-black italic tracking-tighter text-accent drop-shadow-2xl font-serif">yono</h1>
        <div className="h-1 w-12 bg-accent rounded-full mt-2 shadow-[0_0_10px_rgba(251,191,36,0.8)]" />
      </motion.div>

      {/* Welcome Text */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="text-center mb-12 relative z-10"
      >
        <h2 className="text-2xl font-black mb-2">{t('login.welcome')}</h2>
        <p className="text-white/60 font-medium">{t('login.subtitle')}</p>
      </motion.div>

      {/* Login Options */}
      <div className="w-full max-w-sm space-y-4 relative z-10">
        <LoginButton 
          onClick={handleGoogleLogin}
          icon={<div className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm"><ThreeDIcon icon={Chrome} size={20} color="error" /></div>} 
          label={t('login.google')}
          className="bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 text-white"
        />

        <LoginButton 
          onClick={onLogin}
          icon={<div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center"><ThreeDIcon icon={Phone} size={20} color="white" /></div>} 
          label={t('login.phone')}
          className="bg-gradient-to-r from-[#00b4d8] to-[#0077b6] shadow-lg shadow-cyan-500/20"
        />

        <div className="flex items-center gap-4 py-4">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest">{t('login.or')}</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <LoginButton 
          onClick={onLogin}
          icon={<div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center"><ThreeDIcon icon={UserCircle2} size={20} color="primary" /></div>} 
          label={t('login.guest')}
          className="bg-accent text-primary font-black shadow-accent/20"
        />
      </div>

      {/* Footer Links */}
      <div className="mt-12 text-center max-w-xs">
        <p className="text-xs text-white/40 leading-relaxed">
          {t('login.footer')}
          <br />
          <span className="text-accent hover:underline cursor-pointer">{t('login.terms')}</span> و <span className="text-accent hover:underline cursor-pointer">{t('login.privacy')}</span>
        </p>
      </div>
    </div>
  );
}

function LoginButton({ icon, label, className, onClick }: { icon: React.ReactNode, label: string, className?: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full h-14 rounded-full flex items-center justify-between px-6 transition-all duration-300 active:scale-95 shadow-lg group",
        className
      )}
    >
      <div className="w-8" /> {/* Spacer for balance */}
      <span className="text-sm font-bold flex-1 text-center">{label}</span>
      <div className="w-8 flex justify-center transition-transform group-hover:scale-110">
        {icon}
      </div>
    </button>
  );
}

