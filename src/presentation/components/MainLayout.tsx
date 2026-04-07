import React from 'react';
import { Home, Wallet as WalletIcon, ShoppingBag, Gamepad2, User, Box, Crown, Shield, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { useFirebase } from '@/src/FirebaseContext';
import { useLanguage } from '@/src/LanguageContext';
import { ThreeDIcon } from './ui/ThreeDIcon';
import RoomList from './RoomList';
import Wallet from './Wallet';
import PerfumeStore from './PerfumeStore';
import Games from './Games';
import Xara3D from './Xara3D';
import Profile from './Profile';
import VipNames from './VipNames';
import AboutUs from './AboutUs';

import Dashboard from './Dashboard';

import EditProfile from './EditProfile';
import ChatHistory from './ChatHistory';
import SecurityCenter from './SecurityCenter';

import PrivacyPolicy from './PrivacyPolicy';

import Support from './Support';

type Tab = 'home' | 'wallet' | 'store' | 'games' | 'xara3d' | 'profile' | 'vip-names' | 'dashboard' | 'about' | 'edit-profile' | 'chat-history' | 'security-center' | 'privacy-policy' | 'support';

export default function MainLayout({ onRoomClick }: { onRoomClick: (room: any, name: string) => void }) {
  const { profile } = useFirebase();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = React.useState<Tab>('home');

  React.useEffect(() => {
    const handleNavigate = (e: any) => {
      if (e.detail?.tab) {
        setActiveTab(e.detail.tab);
      } else if (profile?.role === 'admin') {
        setActiveTab('dashboard');
      }
    };
    window.addEventListener('navigate-to', handleNavigate);
    window.addEventListener('navigate-to-dashboard', handleNavigate);
    return () => {
      window.removeEventListener('navigate-to', handleNavigate);
      window.removeEventListener('navigate-to-dashboard', handleNavigate);
    };
  }, [profile]);

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return <RoomList onRoomClick={onRoomClick} />;
      case 'wallet':
        return <Wallet onBack={() => setActiveTab('home')} />;
      case 'store':
        return <PerfumeStore onBack={() => setActiveTab('home')} />;
      case 'games':
        return <Games onBack={() => setActiveTab('home')} />;
      case 'xara3d':
        return <Xara3D onBack={() => setActiveTab('home')} />;
      case 'vip-names':
        return <VipNames onBack={() => setActiveTab('home')} />;
      case 'profile':
        return <Profile onBack={() => setActiveTab('home')} onAboutClick={() => setActiveTab('about')} />;
      case 'dashboard':
        return <Dashboard onBack={() => setActiveTab('home')} />;
      case 'about':
        return <AboutUs onBack={() => setActiveTab('profile')} />;
      case 'edit-profile':
        return <EditProfile onBack={() => setActiveTab('profile')} />;
      case 'chat-history':
        return <ChatHistory onBack={() => setActiveTab('profile')} />;
      case 'security-center':
        return <SecurityCenter onBack={() => setActiveTab('profile')} />;
      case 'privacy-policy':
        return <PrivacyPolicy onBack={() => setActiveTab('profile')} />;
      case 'support':
        return <Support onBack={() => setActiveTab('profile')} />;
      default:
        return <RoomList onRoomClick={onRoomClick} />;
    }
  };

  return (
    <div className="h-screen flex flex-col bg-primary overflow-hidden relative">
      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Floating Admin Button */}
      {profile?.role === 'admin' && activeTab !== 'dashboard' && (
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setActiveTab('dashboard')}
          className="fixed bottom-24 right-6 z-50 w-14 h-14 bg-red-600 text-white rounded-2xl flex items-center justify-center shadow-2xl shadow-red-600/40 border-2 border-white/20"
        >
          <ThreeDIcon icon={ShieldCheck} size={28} color="error" />
          <motion.div 
            animate={{ scale: [1, 1.2, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full border-2 border-red-600"
          />
        </motion.button>
      )}

      {/* Bottom Navigation */}
      <nav className="bg-black/40 backdrop-blur-2xl border-t border-white/5 px-4 py-4 flex items-center justify-between z-50">
        <NavButton 
          icon={<ThreeDIcon icon={Home} size={22} color={activeTab === 'home' ? "accent" : "white"} />} 
          active={activeTab === 'home'} 
          onClick={() => setActiveTab('home')} 
          label={t('nav.home')}
        />
        <NavButton 
          icon={<ThreeDIcon icon={WalletIcon} size={22} color={activeTab === 'wallet' ? "accent" : "white"} />} 
          active={activeTab === 'wallet'} 
          onClick={() => setActiveTab('wallet')} 
          label={t('nav.wallet')}
        />
        <NavButton 
          icon={<ThreeDIcon icon={ShoppingBag} size={22} color={activeTab === 'store' ? "accent" : "white"} />} 
          active={activeTab === 'store'} 
          onClick={() => setActiveTab('store')} 
          label={t('nav.store')}
        />
        <NavButton 
          icon={<ThreeDIcon icon={Crown} size={22} color={activeTab === 'vip-names' ? "accent" : "white"} />} 
          active={activeTab === 'vip-names'} 
          onClick={() => setActiveTab('vip-names')} 
          label={t('nav.vip')}
        />
        <NavButton 
          icon={<ThreeDIcon icon={Gamepad2} size={22} color={activeTab === 'games' ? "accent" : "white"} />} 
          active={activeTab === 'games'} 
          onClick={() => setActiveTab('games')} 
          label={t('nav.games')}
        />
        <NavButton 
          icon={<ThreeDIcon icon={Box} size={22} color={activeTab === 'xara3d' ? "accent" : "white"} />} 
          active={activeTab === 'xara3d'} 
          onClick={() => setActiveTab('xara3d')} 
          label={t('nav.xara3d')}
        />
        <NavButton 
          icon={<ThreeDIcon icon={User} size={22} color={activeTab === 'profile' ? "accent" : "white"} />} 
          active={activeTab === 'profile'} 
          onClick={() => setActiveTab('profile')} 
          label={t('nav.profile')}
        />
        {profile?.role === 'admin' && (
          <NavButton 
            icon={<ThreeDIcon icon={Shield} size={22} color={activeTab === 'dashboard' ? "accent" : "white"} />} 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
            label={t('nav.admin')}
          />
        )}
      </nav>
    </div>
  );
}

function NavButton({ icon, active, onClick, label }: { icon: React.ReactNode, active: boolean, onClick: () => void, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1.5 transition-all duration-500 relative py-1 px-3 rounded-2xl",
        active ? "text-accent scale-110" : "text-white/30 hover:text-white/60"
      )}
    >
      {active && (
        <>
          <motion.div 
            layoutId="nav-glow"
            className="absolute inset-0 bg-accent/10 blur-md rounded-2xl"
          />
          <motion.div 
            layoutId="nav-dot"
            className="absolute -bottom-1 w-1 h-1 bg-accent rounded-full shadow-[0_0_5px_rgba(251,191,36,1)]"
          />
        </>
      )}
      <div className={cn(
        "relative z-10 transition-transform duration-500",
        active && "drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]"
      )}>
        {icon}
      </div>
      <span className={cn(
        "text-[9px] font-black relative z-10 uppercase tracking-tighter transition-all duration-500",
        active ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
      )}>
        {label}
      </span>
    </button>
  );
}
