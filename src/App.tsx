import React from 'react';
import { MessageCircle, Users, Settings, Search, Send, MoreVertical, Bell, LogOut, Mic2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import Login from '@/src/presentation/components/Login';
import Signup from '@/src/presentation/components/Signup';
import AudioRoom from '@/src/presentation/components/AudioRoom';
import RoomList from '@/src/presentation/components/RoomList';

import MainLayout from '@/src/presentation/components/MainLayout';
import { FirebaseProvider, ErrorBoundary, useFirebase } from './FirebaseContext';
import { LanguageProvider } from './LanguageContext';
import { Ban } from 'lucide-react';
import { ThreeDIcon } from './presentation/components/ui/ThreeDIcon';

type ViewState = 'login' | 'signup' | 'chat';

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <LanguageProvider>
          <AppContent />
        </LanguageProvider>
      </FirebaseProvider>
    </ErrorBoundary>
  );
}

function AppContent() {
  const { profile, loading } = useFirebase();
  const [view, setView] = React.useState<ViewState>('login');
  const [showAudioRoom, setShowAudioRoom] = React.useState(false);
  const [selectedRoom, setSelectedRoom] = React.useState<any>(null);
  const [guestName, setGuestName] = React.useState<string | null>(null);
  const [isLoadingRoom, setIsLoadingRoom] = React.useState(false);

  React.useEffect(() => {
    if (profile) {
      setView('chat');
    }
  }, [profile]);

  if (loading) {
    return (
      <div className="h-screen bg-primary flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (profile?.isBanned && profile?.uid !== 'U2DbqzEnMlf05qouGL0UJ7UuQdT2') {
    return (
      <div className="h-screen bg-primary flex flex-col items-center justify-center p-8 text-center" dir={document.documentElement.dir}>
        <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mb-6">
          <ThreeDIcon icon={Ban} size={48} color="error" />
        </div>
        <h2 className="text-3xl font-black text-white mb-4">تم حظر حسابك</h2>
        <p className="text-white/40 mb-8 max-w-md">
          لقد تم حظر حسابك من قبل الإدارة لمخالفة شروط الاستخدام. 
          إذا كنت تعتقد أن هذا خطأ، يرجى التواصل مع الدعم الفني.
        </p>
        <div className="p-4 bg-white/5 rounded-2xl border border-white/10 text-xs text-white/20">
          معرف الحساب: {profile.uid}
        </div>
      </div>
    );
  }

  const handleLogin = () => setView('chat');
  const handleSignup = () => setView('chat');
  const handleLogout = () => setView('login');

  const handleEnterRoom = (room: any, name: string) => {
    setSelectedRoom(room);
    setGuestName(name);
    setIsLoadingRoom(true);
    // Simulate loading time as seen in the video
    setTimeout(() => {
      setIsLoadingRoom(false);
      setShowAudioRoom(true);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-primary font-sans text-white overflow-hidden">
      <AnimatePresence mode="wait">
        {view === 'login' && (
          <motion.div
            key="login"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
          >
            <Login onLogin={handleLogin} onSwitchToSignup={() => setView('signup')} />
          </motion.div>
        )}

        {view === 'signup' && (
          <motion.div
            key="signup"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Signup onSignup={handleSignup} onSwitchToLogin={() => setView('login')} />
          </motion.div>
        )}

        {view === 'chat' && (
          <motion.div
            key="chat"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="h-screen relative"
          >
            <MainLayout onRoomClick={handleEnterRoom} />

            {/* Loading Overlay */}
            <AnimatePresence>
              {isLoadingRoom && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex flex-col items-center justify-center"
                >
                  <div className="w-16 h-16 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mb-4" />
                  <p className="text-white font-bold animate-pulse">جاري الدخول...</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Audio Room Modal */}
            <AnimatePresence>
              {showAudioRoom && (
                <AudioRoom 
                  room={selectedRoom}
                  guestName={guestName}
                  onClose={() => setShowAudioRoom(false)} 
                />
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}



function SidebarIcon({ icon, active, onClick }: { icon: React.ReactNode, active?: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "p-3 rounded-xl transition-all duration-300",
        active ? "bg-accent text-primary shadow-[0_0_15px_rgba(251,191,36,0.2)]" : "text-white/40 hover:text-white hover:bg-white/5"
      )}
    >
      <ThreeDIcon icon={icon as any} size={24} color={active ? "accent" : "white"} />
    </button>
  );
}

function ChatItem({ name, message, time, unread, online }: { name: string, message: string, time: string, unread?: number, online?: boolean }) {
  return (
    <div className="flex items-center gap-4 p-4 rounded-2xl hover:bg-white/5 cursor-pointer transition-colors group">
      <div className="relative">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-gray-700 to-gray-600" />
        {online && <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-primary rounded-full" />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-center mb-1">
          <h3 className="font-medium text-white truncate">{name}</h3>
          <span className="text-[10px] text-white/40">{time}</span>
        </div>
        <p className="text-xs text-white/40 truncate group-hover:text-white/60 transition-colors">{message}</p>
      </div>
      {unread && (
        <div className="w-5 h-5 bg-accent rounded-full flex items-center justify-center text-[10px] font-bold text-primary">
          {unread}
        </div>
      )}
    </div>
  );
}

function Message({ text, time, isMe }: { text: string, time: string, isMe: boolean }) {
  return (
    <div className={cn("flex flex-col", isMe ? "items-end" : "items-start")}>
      <div className={cn(
        "max-w-[70%] p-4 rounded-2xl text-sm",
        isMe ? "bg-accent text-primary rounded-tr-none" : "bg-white/5 text-white rounded-tl-none border border-white/10"
      )}>
        {text}
      </div>
      <span className="text-[10px] text-white/30 mt-1 px-1">{time}</span>
    </div>
  );
}
