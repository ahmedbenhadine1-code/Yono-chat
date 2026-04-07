import React from 'react';
import { Key, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';

interface RoomEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEnter: (name: string) => void;
}

export default function RoomEntryModal({ isOpen, onClose, onEnter }: RoomEntryModalProps) {
  const [activeTab, setActiveTab] = React.useState<'member' | 'guest'>('member');
  const [name, setName] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');

  const handleEnter = () => {
    setError('');
    if (!name) {
      setError('الرجاء إدخال الاسم');
      return;
    }
    if (activeTab === 'member' && !password) {
      setError('الرجاء إدخال كلمة المرور');
      return;
    }
    onEnter(name);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 rtl">
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
          />

          {/* Modal Content */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-sm bg-[#0F0F1A] border border-accent/30 rounded-[2.5rem] p-8 shadow-[0_0_50px_rgba(251,191,36,0.1)] overflow-hidden"
          >
            {/* Gold Accent Glow */}
            <div className="absolute -top-24 -right-24 w-48 h-48 bg-accent/10 blur-[80px] rounded-full" />
            <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-accent/10 blur-[80px] rounded-full" />

            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="bg-red-500/20 border border-red-500/50 text-red-500 text-[10px] font-bold py-2 px-4 rounded-xl mb-4 text-center relative z-10"
                >
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Tabs */}
            <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-2xl p-1.5 mb-8 relative z-10">
              <TabButton 
                active={activeTab === 'member'} 
                onClick={() => setActiveTab('member')}
                label="Member"
              />
              <TabButton 
                active={activeTab === 'guest'} 
                onClick={() => setActiveTab('guest')}
                label="Guest"
              />
            </div>

            {/* Form Fields */}
            <div className="space-y-5 relative z-10">
              {/* Name Input */}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-accent uppercase tracking-widest mr-4">الاسم</label>
                <div className="relative group">
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-accent transition-colors">
                    <ThreeDIcon icon={User} size={20} color="accent" />
                  </div>
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="أدخل اسمك هنا"
                    className="w-full h-16 bg-white/5 border border-white/10 rounded-2xl pr-14 pl-5 text-white placeholder:text-white/20 focus:outline-none focus:border-accent/50 transition-all text-right font-bold"
                  />
                </div>
              </div>

              {/* Password Input (Only for Member) */}
              <AnimatePresence mode="wait">
                {activeTab === 'member' && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-2 overflow-hidden"
                  >
                    <label className="text-[10px] font-black text-accent uppercase tracking-widest mr-4">كلمة السر</label>
                    <div className="relative group">
                      <div className="absolute right-5 top-1/2 -translate-y-1/2 text-white/20 group-focus-within:text-accent transition-colors">
                        <ThreeDIcon icon={Key} size={20} color="accent" />
                      </div>
                      <input 
                        type="password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full h-16 bg-white/5 border border-white/10 rounded-2xl pr-14 pl-5 text-white placeholder:text-white/20 focus:outline-none focus:border-accent/50 transition-all text-right font-bold"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-3 mt-10 relative z-10">
              <button 
                onClick={handleEnter}
                className="w-full h-16 bg-gradient-to-r from-accent via-yellow-500 to-yellow-600 text-primary font-black rounded-2xl shadow-xl shadow-accent/20 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                <span>دخول الغرفة</span>
              </button>
              <button 
                onClick={onClose}
                className="w-full h-14 bg-white/5 hover:bg-white/10 text-white/40 font-bold rounded-2xl transition-all active:scale-95"
              >
                إلغاء
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function TabButton({ active, label, onClick }: { active: boolean, label: string, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex-1 py-3.5 px-4 rounded-xl text-xs font-black transition-all duration-500 uppercase tracking-wider",
        active ? "bg-accent text-primary shadow-lg shadow-accent/20" : "text-white/20 hover:text-white/40"
      )}
    >
      {label}
    </button>
  );
}
