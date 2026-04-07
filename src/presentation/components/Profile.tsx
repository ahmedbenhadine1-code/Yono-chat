import React from 'react';
import { 
  User, 
  Settings, 
  LogOut, 
  Star, 
  TrendingUp, 
  Gift, 
  Award, 
  ChevronLeft, 
  Edit3, 
  ShieldCheck,
  Crown,
  Wallet,
  Heart,
  MessageSquare,
  Users,
  Info,
  Plus,
  Globe,
  ShoppingBag,
  Home,
  HelpCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { useFirebase } from '../../FirebaseContext';
import { useLanguage } from '../../LanguageContext';
import { auth } from '../../firebase';
import FriendsDrawer from './FriendsDrawer';
import { NAME_STYLES } from '@/src/types';

interface ProfileProps {
  onBack?: () => void;
  onAboutClick?: () => void;
}

export default function Profile({ onBack, onAboutClick }: ProfileProps) {
  const { profile, user } = useFirebase();
  const { t, language, setLanguage } = useLanguage();
  const [isFriendsOpen, setIsFriendsOpen] = React.useState(false);
  const [showNameCustomizer, setShowNameCustomizer] = React.useState(false);
  const [selectedStyle, setSelectedStyle] = React.useState(profile?.nameStyle || 'default');

  const nameStyles = NAME_STYLES;

  const handleLogout = async () => {
    try {
      await auth.signOut();
      window.location.reload();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const toggleLanguage = () => {
    setLanguage(language === 'ar' ? 'en' : 'ar');
  };

  if (!profile) return null;

  const stats = [
    { label: 'الهدايا المرسلة', value: '1.2K', icon: <ThreeDIcon icon={Gift} size={18} color="accent" /> },
    { label: 'الهدايا المستلمة', value: '4.5K', icon: <ThreeDIcon icon={Heart} size={18} color="error" /> },
    { label: 'الرتبة', value: 'برونزي', icon: <ThreeDIcon icon={Award} size={18} color="accent" /> },
    { label: 'المتابعين', value: '850', icon: <ThreeDIcon icon={Star} size={18} color="accent" /> },
  ];

  return (
    <div className="h-full bg-[#0F0F1A] text-white font-sans flex flex-col overflow-hidden" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      {/* Header */}
      <header className="px-6 py-6 flex items-center justify-between z-10">
        {onBack && (
          <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-full transition-colors">
            <ThreeDIcon icon={ChevronLeft} size={24} color="white" className={language === 'ar' ? 'rotate-180' : ''} />
          </button>
        )}
        <h1 className="text-xl font-black text-white flex-1 text-center">{t('profile.title')}</h1>
        <div className="flex items-center gap-2">
          <button className="p-2 hover:bg-white/5 rounded-full transition-colors">
            <ThreeDIcon icon={Settings} size={24} color="white" />
          </button>
          <button onClick={handleLogout} className="p-2 hover:bg-red-500/10 rounded-full transition-colors">
            <ThreeDIcon icon={LogOut} size={24} color="error" />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-6 pb-24 scrollbar-hide">
        {/* Profile Card */}
        <div className="relative mb-8">
          <div className="absolute inset-0 bg-gradient-to-br from-accent/20 via-purple-500/10 to-blue-500/20 blur-3xl rounded-full" />
          
          <div className="relative bg-white/5 border border-white/10 rounded-[3rem] p-8 flex flex-col items-center text-center backdrop-blur-xl">
            {/* Avatar Section */}
            <div className="relative mb-6">
              <div className="w-32 h-32 rounded-[2.5rem] border-4 border-accent p-1 shadow-[0_0_30px_rgba(251,191,36,0.3)]">
                <img 
                  src={profile.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.uid}`} 
                  alt={profile.displayName || 'User'} 
                  className="w-full h-full object-cover rounded-[2rem]"
                />
              </div>
              <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-accent rounded-2xl flex items-center justify-center border-4 border-[#1a1a2e] shadow-lg">
                <span className="text-xs font-black text-primary">{profile.level}</span>
              </div>
              {profile.role === 'admin' && (
                <div className="absolute -top-2 -left-2 w-10 h-10 bg-red-500 rounded-2xl flex items-center justify-center border-4 border-[#1a1a2e] shadow-lg">
                  <ThreeDIcon icon={ShieldCheck} size={20} color="white" />
                </div>
              )}
            </div>

            <h2 className={cn(
              "text-2xl font-black mb-1 flex items-center gap-2",
              nameStyles.find(s => s.id === (profile.nameStyle || 'default'))?.class
            )}>
              {profile.displayName || t('user.new')}
              {profile.has3DName && <ThreeDIcon icon={Crown} size={20} color="accent" className="animate-bounce" />}
            </h2>
            <p className="text-white/40 text-xs mb-4 font-mono tracking-widest uppercase">ID: {profile.uid.slice(0, 8)}</p>

            {profile.bio && (
              <p className="text-sm text-white/80 mb-6 max-w-xs leading-relaxed">
                {profile.bio}
              </p>
            )}

            {/* Level Progress */}
            <div className="w-full space-y-2 mb-8">
              <div className="flex justify-between text-[10px] font-bold px-1">
                <span className="text-accent">{t('level')} {profile.level}</span>
                <span className="text-white/40">{t('level')} {profile.level + 1}</span>
              </div>
              <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '65%' }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  className="h-full bg-gradient-to-r from-accent via-yellow-500 to-accent shadow-[0_0_10px_rgba(251,191,36,0.5)]"
                />
              </div>
              <p className="text-[9px] text-white/20 text-center">{t('level.points')}</p>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-4 w-full">
              <button 
                onClick={() => window.dispatchEvent(new CustomEvent('navigate-to', { detail: { tab: 'edit-profile' } }))}
                className="flex items-center justify-center gap-2 bg-accent text-primary py-4 rounded-2xl font-black shadow-xl shadow-accent/20 active:scale-95 transition-transform"
              >
                <ThreeDIcon icon={Edit3} size={18} color="primary" />
                <span>{t('profile.edit')}</span>
              </button>
              <button 
                onClick={() => window.dispatchEvent(new CustomEvent('navigate-to', { detail: { tab: 'wallet' } }))}
                className="flex items-center justify-center gap-2 bg-white/10 text-white py-4 rounded-2xl font-bold border border-white/10 active:scale-95 transition-transform"
              >
                <ThreeDIcon icon={Wallet} size={18} color="accent" />
                <span>{t('profile.recharge')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Balance Section */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-gradient-to-br from-yellow-500/10 to-orange-500/10 p-5 rounded-3xl border border-yellow-500/20 flex flex-col gap-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-yellow-500/60 uppercase tracking-wider">{t('profile.balance')}</span>
              <ThreeDIcon icon={Star} size={16} color="accent" />
            </div>
            <span className="text-2xl font-black text-white">{(profile.balance || 0).toLocaleString()}</span>
            <span className="text-[10px] text-white/40">{t('profile.balance.unit')}</span>
          </div>
          <div className="bg-gradient-to-br from-cyan-500/10 to-blue-500/10 p-5 rounded-3xl border border-cyan-500/20 flex flex-col gap-1">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-cyan-500/60 uppercase tracking-wider">{t('profile.diamonds')}</span>
              <ThreeDIcon icon={TrendingUp} size={16} color="info" />
            </div>
            <span className="text-2xl font-black text-white">420</span>
            <span className="text-[10px] text-white/40">{t('profile.diamonds.unit')}</span>
          </div>
        </div>

        {/* Achievements Section */}
        <div className="mb-8">
          <h3 className="text-lg font-black mb-4">{t('profile.achievements')}</h3>
          <div className="grid grid-cols-3 gap-4">
            {[
              { icon: '🏆', label: 'أول فوز' },
              { icon: '🔥', label: 'نشط 7 أيام' },
              { icon: '💎', label: 'جامع جواهر' },
            ].map((ach, i) => (
              <div key={i} className="bg-white/5 border border-white/10 p-4 rounded-2xl flex flex-col items-center text-center gap-2">
                <span className="text-2xl">{ach.icon}</span>
                <span className="text-[10px] font-bold text-white/60">{ach.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Friends Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-black">{t('profile.friends')}</h3>
            <button onClick={() => setIsFriendsOpen(true)} className="text-xs font-bold text-accent">{t('profile.friends.viewAll')}</button>
          </div>
          <div className="flex gap-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                <ThreeDIcon icon={User} size={24} color="white" />
              </div>
            ))}
            <button onClick={() => setIsFriendsOpen(true)} className="w-14 h-14 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent">
              <ThreeDIcon icon={Plus} size={24} color="accent" />
            </button>
          </div>
        </div>

        {/* Menu List */}
        <div className="space-y-3">
          {profile.role === 'admin' && (
            <MenuButton 
              icon={<ThreeDIcon icon={ShieldCheck} size={20} color="error" />} 
              label={t('profile.menu.admin')} 
              onClick={() => {
                const event = new CustomEvent('navigate-to-dashboard');
                window.dispatchEvent(event);
              }}
            />
          )}
          <MenuButton 
            icon={<ThreeDIcon icon={Users} size={20} color="accent" />} 
            label={t('profile.menu.friends')} 
            onClick={() => setIsFriendsOpen(true)}
          />
          <MenuButton 
            icon={<ThreeDIcon icon={Edit3} size={20} color="accent" />} 
            label={t('profile.menu.edit')} 
            onClick={() => window.dispatchEvent(new CustomEvent('navigate-to', { detail: { tab: 'edit-profile' } }))}
          />
          <MenuButton 
            icon={<ThreeDIcon icon={Wallet} size={20} color="accent" />} 
            label={t('profile.menu.wallet')} 
            onClick={() => window.dispatchEvent(new CustomEvent('navigate-to', { detail: { tab: 'wallet' } }))}
          />
          <MenuButton 
            icon={<ThreeDIcon icon={Crown} size={20} color="accent" />} 
            label={t('profile.menu.store')} 
            onClick={() => window.dispatchEvent(new CustomEvent('navigate-to', { detail: { tab: 'store' } }))}
          />
          <MenuButton 
            icon={<ThreeDIcon icon={MessageSquare} size={20} color="accent" />} 
            label={t('profile.menu.history')} 
            onClick={() => window.dispatchEvent(new CustomEvent('navigate-to', { detail: { tab: 'chat-history' } }))}
          />
          <MenuButton 
            icon={<ThreeDIcon icon={ShieldCheck} size={20} color="success" />} 
            label={t('profile.menu.security')} 
            onClick={() => window.dispatchEvent(new CustomEvent('navigate-to', { detail: { tab: 'security-center' } }))}
          />
          <MenuButton 
            icon={<ThreeDIcon icon={ShieldCheck} size={20} color="accent" />} 
            label={t('profile.menu.privacy')} 
            onClick={() => window.dispatchEvent(new CustomEvent('navigate-to', { detail: { tab: 'privacy-policy' } }))}
          />
          <MenuButton 
            icon={<ThreeDIcon icon={Crown} size={20} color="accent" />} 
            label={t('profile.menu.3dname')} 
            onClick={() => setShowNameCustomizer(true)}
          />
          <MenuButton 
            icon={<ThreeDIcon icon={Globe} size={20} color="accent" />} 
            label={t('profile.menu.language')} 
            onClick={toggleLanguage}
          />
          <MenuButton 
            icon={<ThreeDIcon icon={HelpCircle} size={20} color="accent" />} 
            label="الدعم الفني" 
            onClick={() => window.dispatchEvent(new CustomEvent('navigate-to', { detail: { tab: 'support' } }))}
          />
          <MenuButton 
            icon={<ThreeDIcon icon={Info} size={20} color="accent" />} 
            label={t('profile.menu.about')} 
            onClick={onAboutClick || (() => alert('حول التطبيق'))}
          />
        </div>

        <FriendsDrawer isOpen={isFriendsOpen} onClose={() => setIsFriendsOpen(false)} />

        {/* Name Style Customizer Modal */}
        <AnimatePresence>
          {showNameCustomizer && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowNameCustomizer(false)}
                className="fixed inset-0 bg-black/60 backdrop-blur-md z-[150]"
              />
              <motion.div 
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                className="fixed bottom-0 inset-x-0 bg-[#1A1A2E] rounded-t-[3rem] p-8 z-[160] max-h-[80vh] overflow-y-auto rtl"
              >
                <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-8" />
                <h2 className="text-2xl font-black text-white mb-6 text-center">تخصيص نمط الاسم 3D</h2>
                
                <div className="space-y-4 mb-8">
                  {nameStyles.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setSelectedStyle(style.id)}
                      className={cn(
                        "w-full p-6 rounded-2xl border-2 transition-all flex items-center justify-between group",
                        selectedStyle === style.id 
                          ? "bg-accent/10 border-accent shadow-lg shadow-accent/10" 
                          : "bg-white/5 border-white/5 hover:border-white/20"
                      )}
                    >
                      <div className={cn("text-xl font-black", style.class)}>
                        {profile.displayName || 'اسم المستخدم'}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-bold text-white/60">{style.name}</span>
                        <div className={cn(
                          "w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all",
                          selectedStyle === style.id ? "border-accent bg-accent" : "border-white/20"
                        )}>
                          {selectedStyle === style.id && <Check size={14} className="text-primary font-black" />}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                <button 
                  onClick={async () => {
                    if (!user) return;
                    try {
                      const { doc, updateDoc } = await import('firebase/firestore');
                      const { db } = await import('../../firebase');
                      await updateDoc(doc(db, 'users', user.uid), {
                        nameStyle: selectedStyle
                      });
                      setShowNameCustomizer(false);
                    } catch (error) {
                      console.error('Failed to update name style:', error);
                    }
                  }}
                  className="w-full bg-accent text-primary py-5 rounded-2xl font-black shadow-xl shadow-accent/20 active:scale-95 transition-transform"
                >
                  حفظ النمط المختار
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Check({ size, className }: { size: number, className?: string }) {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="4" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function MenuButton({ icon, label, onClick }: { icon: React.ReactNode, label: string, onClick?: () => void }) {
  const { language } = useLanguage();
  return (
    <button 
      onClick={onClick}
      className="w-full flex items-center justify-between p-5 bg-white/5 hover:bg-white/10 border border-white/5 rounded-2xl transition-all group"
    >
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
          {icon}
        </div>
        <span className="text-sm font-bold">{label}</span>
      </div>
      <ThreeDIcon icon={ChevronLeft} size={18} color="white" className={language === 'ar' ? '' : 'rotate-180'} />
    </button>
  );
}
