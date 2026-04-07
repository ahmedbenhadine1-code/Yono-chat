import React from 'react';
import { Gamepad2, Star, Trophy, Users, Play, Dices, Target, Swords, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { useFirebase } from '../../FirebaseContext';

interface Game {
  id: string;
  name: string;
  icon: React.ReactNode;
  players: number;
  minBet: number;
  image: string;
  color: string;
  description: string;
  isFeatured?: boolean;
}

const games: Game[] = [
  {
    id: '1',
    name: 'البارتشيسي',
    icon: <ThreeDIcon icon={Target} size={24} color="white" />,
    players: 4,
    minBet: 100,
    image: 'https://images.unsplash.com/photo-1610819013583-699784276140?w=400&h=300&fit=crop',
    color: 'bg-blue-500',
    description: 'لعبة الذكاء والحظ الكلاسيكية، العب مع أصدقائك واربح النقاط.',
    isFeatured: true
  },
  {
    id: '2',
    name: 'بوكر الملوك',
    icon: <ThreeDIcon icon={Swords} size={24} color="white" />,
    players: 6,
    minBet: 500,
    image: 'https://images.unsplash.com/photo-1511193311914-0346f16efe90?w=400&h=300&fit=crop',
    color: 'bg-red-500',
    description: 'تحدى المحترفين في أقوى طاولات البوكر العالمية.',
    isFeatured: true
  },
  {
    id: '3',
    name: 'نرد الحظ',
    icon: <ThreeDIcon icon={Dices} size={24} color="white" />,
    players: 2,
    minBet: 50,
    image: 'https://images.unsplash.com/photo-1553481187-be93c21490a9?w=400&h=300&fit=crop',
    color: 'bg-green-500',
    description: 'ارمي النرد وتوقع النتيجة لتربح أضعاف نقاطك.'
  },
  {
    id: '4',
    name: 'تحدي الأبطال',
    icon: <ThreeDIcon icon={Trophy} size={24} color="white" />,
    players: 2,
    minBet: 200,
    image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=400&h=300&fit=crop',
    color: 'bg-purple-500',
    description: 'تحديات سريعة وممتعة تختبر سرعتك وذكائك.',
    isFeatured: true
  }
];

export default function Games({ onBack }: { onBack: () => void }) {
  const { profile } = useFirebase();
  const [selectedGame, setSelectedGame] = React.useState<Game | null>(null);
  const [isConnecting, setIsConnecting] = React.useState(false);
  const [loadingProgress, setLoadingProgress] = React.useState(0);
  const [featuredIndex, setFeaturedIndex] = React.useState(0);

  const featuredGames = games.filter(g => g.isFeatured);

  const nextFeatured = () => setFeaturedIndex((prev) => (prev + 1) % featuredGames.length);
  const prevFeatured = () => setFeaturedIndex((prev) => (prev - 1 + featuredGames.length) % featuredGames.length);

  const handlePlayNow = () => {
    setIsConnecting(true);
    setLoadingProgress(0);
    
    const interval = setInterval(() => {
      setLoadingProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 1;
      });
    }, 30);

    setTimeout(() => {
      setIsConnecting(false);
      clearInterval(interval);
      setLoadingProgress(0);
    }, 3000);
  };

  return (
    <div className="flex flex-col h-full bg-[#0F0F1A] text-white font-sans rtl">
      {/* Header */}
      <header className="px-6 py-6 flex items-center justify-between">
        <h1 className="text-2xl font-black text-white">الألعاب</h1>
        <div className="flex items-center gap-2 bg-accent/20 px-3 py-1 rounded-full border border-accent/30">
          <span className="text-sm font-bold text-accent">{(profile?.balance || 0).toLocaleString()}</span>
          <ThreeDIcon icon={Star} size={16} color="accent" />
        </div>
      </header>

      {/* Featured Games Carousel */}
      <div className="px-6 mb-8 relative">
        <div className="relative h-48 rounded-[3rem] overflow-hidden group">
          <AnimatePresence mode="wait">
            <motion.img 
              key={featuredGames[featuredIndex].id}
              src={featuredGames[featuredIndex].image}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5 }}
              alt="Featured" 
              className="w-full h-full object-cover"
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent flex flex-col justify-end p-8">
            <motion.div
              key={featuredGames[featuredIndex].id + 'text'}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-accent text-primary text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest">مميز</span>
              </div>
              <h2 className="text-2xl font-black text-white mb-1">{featuredGames[featuredIndex].name}</h2>
              <p className="text-accent text-sm font-bold">{featuredGames[featuredIndex].description}</p>
            </motion.div>
          </div>
          
          {/* Carousel Controls */}
          <button onClick={prevFeatured} className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-white/10 rounded-full backdrop-blur-sm hover:bg-white/20 transition-colors">
            <ThreeDIcon icon={ChevronLeft} size={20} color="white" />
          </button>
          <button onClick={nextFeatured} className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white/10 rounded-full backdrop-blur-sm hover:bg-white/20 transition-colors">
            <ThreeDIcon icon={ChevronRight} size={20} color="white" />
          </button>
        </div>
      </div>

      {/* Games Grid */}
      <div className="flex-1 overflow-y-auto px-6 pb-24">
        <div className="grid grid-cols-1 gap-6">
          {games.map((game) => (
            <motion.div 
              key={game.id}
              whileHover={{ scale: 1.02 }}
              onClick={() => setSelectedGame(game)}
              className="bg-white/5 rounded-[2.5rem] overflow-hidden border border-white/10 flex group cursor-pointer h-32"
            >
              <div className="w-32 h-full overflow-hidden">
                <img 
                  src={game.image || undefined} 
                  alt={game.name} 
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </div>
              <div className="flex-1 p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-bold text-lg">{game.name}</h3>
                    <div className={cn("p-2 rounded-xl text-white", game.color)}>
                      {game.icon}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-[10px] text-white/40">
                    <div className="flex items-center gap-1">
                      <ThreeDIcon icon={Users} size={12} color="white" />
                      <span>{game.players} لاعبين</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <ThreeDIcon icon={Star} size={12} color="accent" />
                      <span>أقل رهان: {game.minBet}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-end">
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center text-primary shadow-lg shadow-accent/20">
                    <ThreeDIcon icon={Play} size={16} color="primary" className="ml-0.5" />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Game Detail Modal */}
      <AnimatePresence>
        {selectedGame && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedGame(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-md z-[110]"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="fixed bottom-0 inset-x-0 bg-[#1A1A2E] rounded-t-[3rem] p-8 z-[120]"
            >
              <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-8" />
              
              <AnimatePresence mode="wait">
                {isConnecting ? (
                  <motion.div 
                    key="loading"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.1 }}
                    className="h-[400px] flex flex-col items-center justify-center text-center py-10"
                  >
                    <div className="relative w-32 h-32 mb-8">
                      <motion.div 
                        animate={{ rotate: 360 }}
                        transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                        className="absolute inset-0 border-4 border-accent/20 rounded-full"
                      />
                      <motion.div 
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                        className="absolute inset-0 border-4 border-accent border-t-transparent rounded-full"
                      />
                      <div className="absolute inset-0 flex items-center justify-center">
                        <ThreeDIcon icon={Gamepad2} size={40} color="accent" className="animate-pulse" />
                      </div>
                    </div>
                    <h3 className="text-2xl font-black text-white mb-4">جاري تحميل اللعبة...</h3>
                    <div className="w-64 h-2 bg-white/5 rounded-full overflow-hidden mb-4">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${loadingProgress}%` }}
                        className="h-full bg-accent"
                      />
                    </div>
                    <p className="text-white/40 text-sm font-bold">{loadingProgress}%</p>
                  </motion.div>
                ) : (
                  <motion.div
                    key="details"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <div className="flex gap-6 mb-8">
                      <div className="w-32 h-32 rounded-3xl overflow-hidden flex-shrink-0">
                        <img src={selectedGame.image || undefined} alt={selectedGame.name} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex flex-col justify-center">
                        <h2 className="text-2xl font-black mb-2">{selectedGame.name}</h2>
                        <div className="flex items-center gap-4 text-sm text-white/60">
                          <div className="flex items-center gap-1">
                            <ThreeDIcon icon={Users} size={16} color="white" />
                            <span>{selectedGame.players} لاعبين</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <ThreeDIcon icon={Trophy} size={16} color="accent" />
                            <span>جوائز ضخمة</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6 mb-8">
                      <div>
                        <h4 className="text-sm font-bold text-white/60 mb-2">وصف اللعبة</h4>
                        <p className="text-sm leading-relaxed text-white/80">{selectedGame.description}</p>
                      </div>

                      <div className="bg-accent/10 p-6 rounded-3xl border border-accent/20 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-accent rounded-2xl flex items-center justify-center text-primary">
                            <ThreeDIcon icon={Star} size={24} color="accent" />
                          </div>
                          <div>
                            <p className="text-[10px] text-accent font-bold uppercase tracking-widest">أقل رهان للدخول</p>
                            <p className="text-xl font-black text-accent">{selectedGame.minBet.toLocaleString()} نقطة</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-white/40 mb-1">المتصلين الآن</p>
                          <p className="text-sm font-bold">1,240 لاعب</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <button 
                        onClick={handlePlayNow}
                        className="flex-1 bg-accent text-primary py-5 rounded-2xl font-black shadow-xl shadow-accent/20 active:scale-95 transition-transform flex items-center justify-center gap-2"
                      >
                        <ThreeDIcon icon={Play} size={20} color="primary" className="fill-current" />
                        <span>العب الآن</span>
                      </button>
                      <button 
                        onClick={() => setSelectedGame(null)}
                        className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center text-white/40 hover:text-white transition-colors"
                      >
                        <ThreeDIcon icon={Users} size={24} color="white" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
