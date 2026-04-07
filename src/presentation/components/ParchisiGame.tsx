import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, Bot, Users, Play, RotateCcw, Star } from 'lucide-react';
import { cn } from '@/src/core/utils/cn';
import { Member } from '@/src/types';
import { useFirebase } from '../../FirebaseContext';

interface ParchisiGameProps {
  allMembers?: Member[];
  socket?: any;
}

const PATH_COORDS = [
  [0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0],
  [7, 0], [8, 0],
  [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6],
  [14, 7], [14, 8],
  [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14],
  [7, 14], [6, 14],
  [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8],
  [0, 7]
];

const Token3D = ({ color, index, onClick }: { color: 'red'|'blue'|'green'|'yellow', index: number, onClick?: () => void }) => {
  const colors = {
    red: { base: 'bg-red-500', top: 'bg-red-400', dark: 'bg-red-700' },
    blue: { base: 'bg-blue-500', top: 'bg-blue-400', dark: 'bg-blue-700' },
    green: { base: 'bg-green-500', top: 'bg-green-400', dark: 'bg-green-700' },
    yellow: { base: 'bg-yellow-500', top: 'bg-yellow-400', dark: 'bg-yellow-700' },
  };
  const c = colors[color];

  return (
    <motion.div 
      className="relative w-full h-full cursor-pointer group flex items-center justify-center"
      style={{ transformStyle: 'preserve-3d' }}
      initial={{ scale: 0, z: 50 }}
      animate={{ scale: 1, z: 0 }}
      whileHover={{ z: 15, scale: 1.1 }}
      whileTap={{ z: 0, scale: 0.9 }}
      transition={{ type: "spring", bounce: 0.5, delay: index * 0.05 }}
      onClick={onClick}
    >
      {/* Shadow */}
      <div className="absolute w-5 h-5 bg-black/40 rounded-full blur-sm" style={{ transform: 'translateZ(-2px)' }} />
      {/* Base */}
      <div className={`absolute w-5 h-5 ${c.dark} rounded-full border border-white/30`} style={{ transform: 'translateZ(2px)' }} />
      {/* Middle */}
      <div className={`absolute w-4 h-4 ${c.base} rounded-full`} style={{ transform: 'translateZ(6px)' }} />
      {/* Top */}
      <div className={`absolute w-3 h-3 ${c.top} rounded-full shadow-inner`} style={{ transform: 'translateZ(10px)' }} />
      {/* Highlight */}
      <div className="absolute w-1 h-1 bg-white/80 rounded-full blur-[1px]" style={{ transform: 'translateZ(12px) translateX(-2px) translateY(-2px)' }} />
    </motion.div>
  );
};

export default function ParchisiGame({ allMembers = [], socket }: ParchisiGameProps) {
  const { profile } = useFirebase();
  const [gameMode, setGameMode] = React.useState<'select' | 'bot' | 'member'>('select');
  const [message, setMessage] = React.useState('اختر نمط اللعب للبدء!');
  const [diceValue, setDiceValue] = React.useState<number | null>(null);
  const [isRolling, setIsRolling] = React.useState(false);
  const [turn, setTurn] = React.useState<'red' | 'blue'>('red');
  
  // Simple token positions (0-51 track, -1 is home, 52 is win)
  const [redTokens, setRedTokens] = React.useState<number[]>([-1, -1, -1, -1]);
  const [blueTokens, setBlueTokens] = React.useState<number[]>([-1, -1, -1, -1]);

  const rollDice = () => {
    if (isRolling) return;
    setIsRolling(true);
    setMessage('جاري رمي النرد...');
    
    setTimeout(() => {
      const value = Math.floor(Math.random() * 6) + 1;
      setDiceValue(value);
      setIsRolling(false);
      setMessage(`حصلت على ${value}! اختر بيدقاً للتحريك.`);
      
      // Auto move if playing against bot and it's bot's turn
      if (gameMode === 'bot' && turn === 'blue') {
        setTimeout(() => {
          // Bot logic: find first movable token
          const movableIndex = blueTokens.findIndex(pos => (pos === -1 && value === 6) || (pos > -1 && pos < 52));
          if (movableIndex !== -1) {
            handleTokenClick('blue', movableIndex);
          } else {
            setMessage('لا يمكن للبوت التحرك.');
            setDiceValue(null);
            setTurn('red');
          }
        }, 1000);
      }
    }, 1000);
  };

  const handleTokenClick = (color: 'red' | 'blue', index: number) => {
    if (turn !== color || !diceValue) return;

    const tokens = color === 'red' ? [...redTokens] : [...blueTokens];
    let currentPos = tokens[index];

    if (currentPos === -1) {
      if (diceValue === 6) {
        tokens[index] = 0;
        setMessage('تم إخراج البيدق!');
        setDiceValue(null);
        // Turn stays with the player who rolled a 6
      } else {
        setMessage('تحتاج إلى 6 لإخراج البيدق.');
        return;
      }
    } else {
      tokens[index] += diceValue;
      if (tokens[index] >= 52) tokens[index] = 52; // Win position
      setMessage('تم تحريك البيدق.');
      setDiceValue(null);
      setTurn(turn === 'red' ? 'blue' : 'red');
    }

    if (color === 'red') setRedTokens(tokens);
    else setBlueTokens(tokens);
  };

  const getCoordinates = (color: 'red'|'blue', pos: number) => {
    if (pos === -1 || pos >= 52) return null;
    const offset = color === 'red' ? 0 : 26;
    return PATH_COORDS[(pos + offset) % 52];
  };

  const renderBoard = () => {
    return (
      <div className="relative w-full max-w-[350px] aspect-square perspective-[1200px] mx-auto my-4">
        <motion.div 
          className="w-full h-full relative"
          style={{ transformStyle: 'preserve-3d' }}
          initial={{ rotateX: 0, rotateZ: 0 }}
          animate={{ rotateX: 45, rotateZ: -45 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
        >
          {/* Board Base (Thickness) */}
          <div 
            className="absolute inset-0 bg-gray-800 rounded-2xl" 
            style={{ transform: 'translateZ(-20px)', boxShadow: '0 40px 80px rgba(0,0,0,0.6)' }} 
          />
          
          {/* Board Surface */}
          <div 
            className="absolute inset-0 bg-gray-50 border-[12px] border-gray-200 rounded-2xl overflow-hidden grid grid-cols-3 grid-rows-3 shadow-inner"
            style={{ transform: 'translateZ(0px)', transformStyle: 'preserve-3d' }}
          >
            {/* Top Left - Red Home */}
            <div className="bg-red-50 border-r-4 border-b-4 border-gray-300 flex items-center justify-center p-4 relative overflow-hidden" style={{ transformStyle: 'preserve-3d' }}>
              <div className="absolute inset-0 bg-gradient-to-br from-red-100 to-red-200 opacity-50" />
              <div className="w-full h-full bg-red-500 rounded-2xl flex flex-wrap items-center justify-center gap-2 p-3 shadow-[inset_0_0_20px_rgba(0,0,0,0.3)] border-4 border-red-600/50 relative z-10" style={{ transformStyle: 'preserve-3d' }}>
                {redTokens.map((pos, i) => (
                  <div key={`red-home-slot-${i}`} className="w-8 h-8 bg-black/20 rounded-full shadow-inner relative flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
                    {pos === -1 && <Token3D color="red" index={i} onClick={() => handleTokenClick('red', i)} />}
                  </div>
                ))}
              </div>
            </div>
            
            {/* Top Middle - Path */}
            <div className="bg-white border-b-4 border-gray-300 grid grid-cols-3 grid-rows-6">
               {Array.from({length: 18}).map((_, i) => <div key={`tm-${i}`} className="border border-gray-100 shadow-[inset_0_0_10px_rgba(0,0,0,0.02)]" />)}
            </div>

            {/* Top Right - Green Home */}
            <div className="bg-green-50 border-l-4 border-b-4 border-gray-300 flex items-center justify-center p-4 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-bl from-green-100 to-green-200 opacity-50" />
              <div className="w-full h-full bg-green-500 rounded-2xl shadow-[inset_0_0_20px_rgba(0,0,0,0.3)] border-4 border-green-600/50 opacity-50" />
            </div>

            {/* Middle Left - Path */}
            <div className="bg-white border-r-4 border-gray-300 grid grid-rows-3 grid-cols-6">
              {Array.from({length: 18}).map((_, i) => <div key={`ml-${i}`} className="border border-gray-100 shadow-[inset_0_0_10px_rgba(0,0,0,0.02)]" />)}
            </div>

            {/* Center - Win Area */}
            <div className="bg-gray-900 relative flex items-center justify-center overflow-hidden shadow-inner" style={{ transformStyle: 'preserve-3d' }}>
              <div className="absolute inset-0 border-[35px] border-t-green-600 border-r-yellow-600 border-b-blue-600 border-l-red-600 opacity-90 shadow-[inset_0_0_30px_rgba(0,0,0,0.8)]" style={{ transform: 'translateZ(-5px)' }} />
              <div className="z-10 flex flex-col items-center justify-center bg-gray-900/80 w-16 h-16 rounded-full backdrop-blur-md border-4 border-gray-700 shadow-2xl" style={{ transform: 'translateZ(15px)' }}>
                <Star size={20} className="text-yellow-400 mb-0.5 drop-shadow-[0_0_5px_rgba(250,204,21,0.8)]" />
                <span className="text-[8px] font-black text-white uppercase tracking-widest text-center leading-none">
                  Yono<br/>Chat
                </span>
              </div>
            </div>

            {/* Middle Right - Path */}
            <div className="bg-white border-l-4 border-gray-300 grid grid-rows-3 grid-cols-6">
              {Array.from({length: 18}).map((_, i) => <div key={`mr-${i}`} className="border border-gray-100 shadow-[inset_0_0_10px_rgba(0,0,0,0.02)]" />)}
            </div>

            {/* Bottom Left - Yellow Home */}
            <div className="bg-yellow-50 border-r-4 border-t-4 border-gray-300 flex items-center justify-center p-4 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-tr from-yellow-100 to-yellow-200 opacity-50" />
              <div className="w-full h-full bg-yellow-500 rounded-2xl shadow-[inset_0_0_20px_rgba(0,0,0,0.3)] border-4 border-yellow-600/50 opacity-50" />
            </div>

            {/* Bottom Middle - Path */}
            <div className="bg-white border-t-4 border-gray-300 grid grid-cols-3 grid-rows-6">
              {Array.from({length: 18}).map((_, i) => <div key={`bm-${i}`} className="border border-gray-100 shadow-[inset_0_0_10px_rgba(0,0,0,0.02)]" />)}
            </div>

            {/* Bottom Right - Blue Home */}
            <div className="bg-blue-50 border-l-4 border-t-4 border-gray-300 flex items-center justify-center p-4 relative overflow-hidden" style={{ transformStyle: 'preserve-3d' }}>
              <div className="absolute inset-0 bg-gradient-to-tl from-blue-100 to-blue-200 opacity-50" />
              <div className="w-full h-full bg-blue-500 rounded-2xl flex flex-wrap items-center justify-center gap-2 p-3 shadow-[inset_0_0_20px_rgba(0,0,0,0.3)] border-4 border-blue-600/50 relative z-10" style={{ transformStyle: 'preserve-3d' }}>
                {blueTokens.map((pos, i) => (
                  <div key={`blue-home-slot-${i}`} className="w-8 h-8 bg-black/20 rounded-full shadow-inner relative flex items-center justify-center" style={{ transformStyle: 'preserve-3d' }}>
                    {pos === -1 && <Token3D color="blue" index={i} onClick={() => handleTokenClick('blue', i)} />}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Active Tokens on Board */}
          <div className="absolute inset-0 pointer-events-none" style={{ transformStyle: 'preserve-3d' }}>
            {redTokens.map((pos, i) => {
              const coords = getCoordinates('red', pos);
              if (!coords) return null;
              return (
                <div 
                  key={`red-active-${i}`}
                  className="absolute w-[6.66%] h-[6.66%] pointer-events-auto flex items-center justify-center"
                  style={{ left: `${(coords[0] / 15) * 100}%`, top: `${(coords[1] / 15) * 100}%`, transformStyle: 'preserve-3d' }}
                >
                  <Token3D color="red" index={i} onClick={() => handleTokenClick('red', i)} />
                </div>
              );
            })}
            {blueTokens.map((pos, i) => {
              const coords = getCoordinates('blue', pos);
              if (!coords) return null;
              return (
                <div 
                  key={`blue-active-${i}`}
                  className="absolute w-[6.66%] h-[6.66%] pointer-events-auto flex items-center justify-center"
                  style={{ left: `${(coords[0] / 15) * 100}%`, top: `${(coords[1] / 15) * 100}%`, transformStyle: 'preserve-3d' }}
                >
                  <Token3D color="blue" index={i} onClick={() => handleTokenClick('blue', i)} />
                </div>
              );
            })}
          </div>
        </motion.div>
      </div>
    );
  };

  if (gameMode === 'select') {
    return (
      <div className="flex flex-col h-full bg-white p-8 rtl relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none rotate-[-15deg]">
          <span className="text-[12rem] font-black whitespace-nowrap">PARCHISI</span>
        </div>

        <div className="relative z-10 flex flex-col h-full">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-black text-gray-900 mb-2 drop-shadow-sm">لعبة بارشيسي 3D</h1>
            <p className="text-gray-500 font-medium">اختر نمط اللعب المفضل لديك</p>
          </div>

          <div className="space-y-4">
            <button 
              onClick={() => { setGameMode('bot'); setMessage('دورك! ارمي النرد.'); }}
              className="w-full p-6 bg-gradient-to-br from-blue-50 to-white border-2 border-blue-100 rounded-[2.5rem] flex items-center justify-between group hover:border-blue-500 hover:shadow-xl hover:shadow-blue-100 transition-all active:scale-95"
            >
              <ChevronRight className="text-blue-300 group-hover:text-blue-500" />
              <div className="flex items-center gap-4 text-right">
                <div>
                  <h3 className="font-black text-blue-900 text-lg">اللعب ضد البوت</h3>
                  <p className="text-sm text-blue-600/70 font-medium">تحدى الذكاء الاصطناعي</p>
                </div>
                <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-200 transform group-hover:rotate-12 transition-transform">
                  <Bot size={32} />
                </div>
              </div>
            </button>

            <button 
              onClick={() => { setGameMode('member'); setMessage('في انتظار اللاعب الآخر...'); }}
              className="w-full p-6 bg-gradient-to-br from-accent/5 to-white border-2 border-accent/10 rounded-[2.5rem] flex items-center justify-between group hover:border-accent hover:shadow-xl hover:shadow-accent/10 transition-all active:scale-95"
            >
              <ChevronRight className="text-accent/30 group-hover:text-accent" />
              <div className="flex items-center gap-4 text-right">
                <div>
                  <h3 className="font-black text-primary text-lg">اللعب ضد عضو</h3>
                  <p className="text-sm text-primary/50 font-medium">تحدى أصدقائك في الغرفة</p>
                </div>
                <div className="w-16 h-16 bg-gradient-to-br from-accent to-accent/80 rounded-2xl flex items-center justify-center text-primary shadow-lg shadow-accent/20 transform group-hover:rotate-12 transition-transform">
                  <Users size={32} />
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-gray-100 p-6 rtl relative overflow-hidden">
      {/* Background Logo */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.02]">
        <div className="flex flex-col items-center rotate-[-15deg]">
          <Star size={150} className="text-gray-900 mb-4" />
          <span className="text-7xl font-black text-gray-900 tracking-widest uppercase text-center">
            Yono<br/>Chat
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between mb-2 relative z-10">
        <button onClick={() => setGameMode('select')} className="p-3 bg-white shadow-sm hover:shadow-md hover:bg-gray-50 rounded-full transition-all active:scale-95">
          <ChevronRight size={24} className="text-gray-700" />
        </button>
        <div className="bg-white px-6 py-2 rounded-full shadow-sm border border-gray-100">
          <span className="font-black text-gray-800">
            {gameMode === 'bot' ? 'أنت ضد البوت' : 'لعب جماعي'}
          </span>
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center relative z-10">
        {renderBoard()}
        
        <div className="mt-12 flex flex-col items-center gap-6">
          <div className="h-24 flex items-center justify-center perspective-[1000px]">
            <AnimatePresence mode="wait">
              {diceValue ? (
                <motion.div
                  key="value"
                  initial={{ scale: 0, rotateX: 180, rotateY: 180 }}
                  animate={{ scale: 1, rotateX: 10, rotateY: -10 }}
                  exit={{ scale: 0, rotateX: -180, rotateY: -180 }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="w-20 h-20 bg-gradient-to-br from-white to-gray-100 rounded-2xl shadow-[0_15px_35px_rgba(0,0,0,0.2),inset_0_0_15px_rgba(0,0,0,0.05)] border-2 border-gray-200 flex items-center justify-center text-4xl font-black text-gray-800"
                >
                  <div className="absolute inset-0 bg-gray-300 rounded-2xl transform translate-z-[-10px]" />
                  <span className="transform translate-z-[10px] drop-shadow-md">{diceValue}</span>
                </motion.div>
              ) : isRolling ? (
                <motion.div
                  key="rolling"
                  animate={{ rotateX: [0, 360], rotateY: [0, 360], rotateZ: [0, 180] }}
                  transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                  style={{ transformStyle: 'preserve-3d' }}
                  className="w-20 h-20 bg-gradient-to-br from-white to-gray-100 rounded-2xl shadow-[0_15px_35px_rgba(0,0,0,0.2)] border-2 border-gray-200 flex items-center justify-center"
                >
                  <div className="absolute inset-0 bg-gray-300 rounded-2xl transform translate-z-[-10px]" />
                  <RotateCcw size={32} className="text-gray-400 transform translate-z-[10px]" />
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
          
          <div className="bg-white/80 backdrop-blur-md px-6 py-3 rounded-2xl shadow-sm border border-white/50">
            <p className="text-sm font-bold text-gray-700 text-center">{message}</p>
          </div>
        </div>
      </div>

      <div className="mt-auto pt-4 flex gap-3 relative z-10">
        <button
          onClick={rollDice}
          disabled={isRolling || !!diceValue || (gameMode === 'bot' && turn === 'blue')}
          className="flex-1 bg-gradient-to-b from-accent to-accent/90 text-white py-4 rounded-2xl font-black shadow-[0_8px_20px_rgba(var(--color-accent),0.3)] flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50 disabled:active:scale-100 border border-accent/20"
        >
          <Play size={20} className="fill-current" />
          رمي النرد
        </button>
      </div>
    </div>
  );
}
