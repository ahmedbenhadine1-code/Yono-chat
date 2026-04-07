import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Gamepad2, Trophy, Star, ChevronRight } from 'lucide-react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';
import DiceGame from './DiceGame';
import ParchisiGame from './ParchisiGame';
import KingsPokerGame from './KingsPokerGame';
import RondaGame from './RondaGame';
import TicTacToeGame from './TicTacToeGame';

import { Member } from '@/src/types';

interface GamesModalProps {
  isOpen: boolean;
  onClose: () => void;
  allMembers?: Member[];
  socket?: any;
}

const games = [
  {
    id: 'parchisi',
    name: 'بارشيسي (Parchisi)',
    icon: '🎲',
    description: 'لعبة الذكاء والحظ الكلاسيكية',
    color: 'bg-blue-500',
    image: 'https://images.unsplash.com/photo-1611996598118-480ee8eb4d3f?q=80&w=2070&auto=format&fit=crop'
  },
  {
    id: 'kings_poker',
    name: 'بوكر الملوك (Kings Poker)',
    icon: '🃏',
    description: 'لعبة البطاقات والتحدي',
    color: 'bg-purple-500',
    image: 'https://images.unsplash.com/photo-1511193311914-0346f16efe90?q=80&w=2073&auto=format&fit=crop'
  },
  {
    id: 'dice',
    name: 'لعبة النرد (Dice)',
    icon: '🎰',
    description: 'تحدى أصدقائك في رمي النرد',
    color: 'bg-red-500',
    image: 'https://images.unsplash.com/photo-1553481187-be93c21490a9?q=80&w=2070&auto=format&fit=crop'
  },
  {
    id: 'ronda',
    name: 'روندا (Ronda)',
    icon: '🃏',
    description: 'اللعبة المغربية الأصيلة والذكاء',
    color: 'bg-emerald-500',
    image: 'https://images.unsplash.com/photo-1574626003264-159670155b55?q=80&w=2070&auto=format&fit=crop'
  },
  {
    id: 'tictactoe',
    name: 'تيك تاك تو (Tic-Tac-Toe)',
    icon: '❌',
    description: 'لعبة إكس أو الكلاسيكية',
    color: 'bg-yellow-500',
    image: 'https://images.unsplash.com/photo-1668901382969-8c73e450a1f5?q=80&w=2080&auto=format&fit=crop'
  }
];

export default function GamesModal({ isOpen, onClose, allMembers, socket }: GamesModalProps) {
  const [loadingGame, setLoadingGame] = React.useState<string | null>(null);
  const [selectedGameId, setSelectedGameId] = React.useState<string | null>(null);
  const [notification, setNotification] = React.useState<string | null>(null);

  const handleStartGame = (game: typeof games[0]) => {
    if (game.id === 'dice' || game.id === 'parchisi' || game.id === 'kings_poker' || game.id === 'ronda' || game.id === 'tictactoe') {
      setLoadingGame(game.name);
      setTimeout(() => {
        setLoadingGame(null);
        setSelectedGameId(game.id);
      }, 1500);
    } else {
      setLoadingGame(game.name);
      setTimeout(() => {
        setLoadingGame(null);
        setNotification(`عذراً، لعبة ${game.name} قيد التطوير حالياً وستتوفر قريباً!`);
        setTimeout(() => setNotification(null), 3000);
      }, 2000);
    }
  };

  const handleBack = () => {
    setSelectedGameId(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
          />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white rounded-[2.5rem] p-0 z-[101] border border-gray-100 shadow-2xl rtl overflow-hidden flex flex-col min-h-[500px]"
            >
              {/* Notification */}
              <AnimatePresence>
                {notification && (
                  <motion.div 
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="absolute top-6 left-6 right-6 bg-accent text-primary px-4 py-3 rounded-2xl font-black text-xs text-center shadow-xl z-[110]"
                  >
                    {notification}
                  </motion.div>
                )}
              </AnimatePresence>

              {loadingGame ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
                  <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="w-20 h-20 border-4 border-accent border-t-transparent rounded-full mb-6"
                  />
                  <h3 className="text-xl font-black text-gray-900 mb-2">جاري تحميل {loadingGame}</h3>
                  <p className="text-gray-400">يرجى الانتظار لحظة...</p>
                </div>
              ) : selectedGameId === 'dice' ? (
                <div className="flex-1 flex flex-col">
                  <div className="p-6 bg-white border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button onClick={handleBack} className="p-2 hover:bg-gray-50 rounded-full transition-colors">
                        <ThreeDIcon icon={ChevronRight} size={24} color="white" />
                      </button>
                      <h2 className="text-xl font-black text-gray-900">لعبة النرد</h2>
                    </div>
                    <button onClick={onClose} className="p-2 bg-gray-50 hover:bg-gray-100 rounded-full transition-colors">
                      <ThreeDIcon icon={X} size={24} color="white" />
                    </button>
                  </div>
                  <div className="flex-1">
                    <DiceGame 
                      allMembers={allMembers} 
                      socket={socket} 
                    />
                  </div>
                </div>
              ) : selectedGameId === 'parchisi' ? (
                <div className="flex-1 flex flex-col">
                  <div className="p-6 bg-white border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button onClick={handleBack} className="p-2 hover:bg-gray-50 rounded-full transition-colors">
                        <ThreeDIcon icon={ChevronRight} size={24} color="white" />
                      </button>
                      <h2 className="text-xl font-black text-gray-900">لعبة بارشيسي</h2>
                    </div>
                    <button onClick={onClose} className="p-2 bg-gray-50 hover:bg-gray-100 rounded-full transition-colors">
                      <ThreeDIcon icon={X} size={24} color="white" />
                    </button>
                  </div>
                  <div className="flex-1">
                    <ParchisiGame 
                      allMembers={allMembers} 
                      socket={socket} 
                    />
                  </div>
                </div>
              ) : selectedGameId === 'kings_poker' ? (
                <div className="flex-1 flex flex-col">
                  <div className="p-6 bg-white border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button onClick={handleBack} className="p-2 hover:bg-gray-50 rounded-full transition-colors">
                        <ThreeDIcon icon={ChevronRight} size={24} color="white" />
                      </button>
                      <h2 className="text-xl font-black text-gray-900">بوكر الملوك</h2>
                    </div>
                    <button onClick={onClose} className="p-2 bg-gray-50 hover:bg-gray-100 rounded-full transition-colors">
                      <ThreeDIcon icon={X} size={24} color="white" />
                    </button>
                  </div>
                  <div className="flex-1">
                    <KingsPokerGame 
                      allMembers={allMembers} 
                      socket={socket} 
                    />
                  </div>
                </div>
              ) : selectedGameId === 'ronda' ? (
                <div className="flex-1 flex flex-col">
                  <div className="p-6 bg-white border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button onClick={handleBack} className="p-2 hover:bg-gray-50 rounded-full transition-colors">
                        <ThreeDIcon icon={ChevronRight} size={24} color="white" />
                      </button>
                      <h2 className="text-xl font-black text-gray-900">لعبة روندا</h2>
                    </div>
                    <button onClick={onClose} className="p-2 bg-gray-50 hover:bg-gray-100 rounded-full transition-colors">
                      <ThreeDIcon icon={X} size={24} color="white" />
                    </button>
                  </div>
                  <div className="flex-1">
                    <RondaGame 
                      allMembers={allMembers} 
                      socket={socket} 
                    />
                  </div>
                </div>
              ) : selectedGameId === 'tictactoe' ? (
                <div className="flex-1 flex flex-col">
                  <div className="p-6 bg-white border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <button onClick={handleBack} className="p-2 hover:bg-gray-50 rounded-full transition-colors">
                        <ThreeDIcon icon={ChevronRight} size={24} color="white" />
                      </button>
                      <h2 className="text-xl font-black text-gray-900">تيك تاك تو</h2>
                    </div>
                    <button onClick={onClose} className="p-2 bg-gray-50 hover:bg-gray-100 rounded-full transition-colors">
                      <ThreeDIcon icon={X} size={24} color="white" />
                    </button>
                  </div>
                  <div className="flex-1">
                    <TicTacToeGame 
                      allMembers={allMembers} 
                      socket={socket} 
                    />
                  </div>
                </div>
              ) : (
                <div className="p-6">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 bg-accent rounded-2xl flex items-center justify-center text-primary shadow-lg shadow-accent/20">
                        <ThreeDIcon icon={Gamepad2} size={24} color="accent" />
                      </div>
                      <div>
                        <h2 className="text-xl font-black text-gray-900">مركز الألعاب</h2>
                        <p className="text-xs text-gray-400">العب واستمتع مع أصدقائك</p>
                      </div>
                    </div>
                    <button onClick={onClose} className="p-2 bg-gray-50 hover:bg-gray-100 rounded-full transition-colors">
                      <ThreeDIcon icon={X} size={24} color="white" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    {games.map((game) => (
                      <button 
                        key={game.id}
                        onClick={() => handleStartGame(game)}
                        className="w-full group relative h-32 rounded-3xl overflow-hidden border border-gray-100 hover:border-accent/50 transition-all active:scale-[0.98] shadow-sm hover:shadow-md"
                      >
                        <img src={game.image || undefined} alt={game.name} className="absolute inset-0 w-full h-full object-cover opacity-20 group-hover:scale-110 transition-transform duration-700" />
                        <div className="absolute inset-0 bg-gradient-to-l from-white via-white/80 to-transparent" />
                        
                        <div className="relative h-full flex items-center justify-between px-6">
                          <div className="flex items-center gap-4">
                            <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shadow-xl", game.color)}>
                              {game.icon}
                            </div>
                            <div className="text-right">
                              <h3 className="font-black text-gray-900 text-lg">{game.name}</h3>
                              <p className="text-xs text-gray-400">{game.description}</p>
                            </div>
                          </div>
                          <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center group-hover:bg-accent group-hover:text-primary transition-all">
                            <ThreeDIcon icon={Trophy} size={20} color="accent" />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="mt-8 p-4 bg-accent/5 rounded-2xl border border-accent/10 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-accent/20 rounded-full flex items-center justify-center">
                        <ThreeDIcon icon={Star} size={20} color="accent" />
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-gray-900">نقاط الألعاب</p>
                        <p className="text-lg font-black text-accent">2,450</p>
                      </div>
                    </div>
                    <button className="bg-accent text-primary px-6 py-2 rounded-full text-xs font-black shadow-lg shadow-accent/20">
                      المتصدرين
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
