import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, Users, Play, Coins, Crown, Check, X, ArrowUp, RotateCcw, Info, Settings, User } from 'lucide-react';
import { cn } from '@/src/core/utils/cn';
import { Member } from '@/src/types';
import { useFirebase } from '../../FirebaseContext';

interface KingsPokerGameProps {
  allMembers?: Member[];
  socket?: any;
}

type Suit = '♥' | '♦' | '♣' | '♠';
type CardValue = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

interface Card {
  suit: Suit;
  value: CardValue;
  id: string;
}

interface Player {
  id: string;
  name: string;
  chips: number;
  hand: Card[];
  isFolded: boolean;
  currentBet: number;
  isAI: boolean;
  position: 'bottom' | 'left-middle' | 'top' | 'right-middle';
}

interface GameState {
  phase: 'lobby' | 'dealing' | 'betting' | 'flop' | 'turn' | 'river' | 'showdown' | 'result';
  deck: Card[];
  communityCards: Card[];
  players: Player[];
  pot: number;
  currentBet: number;
  dealerIndex: number;
  turnIndex: number;
  message: string;
  lastAction: string;
}

const SUITS: Suit[] = ['♥', '♦', '♣', '♠'];
const VALUES: CardValue[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export default function KingsPokerGame({ allMembers = [], socket }: KingsPokerGameProps) {
  const { profile } = useFirebase();
  const [gameState, setGameState] = React.useState<GameState>({
    phase: 'lobby',
    deck: [],
    communityCards: [],
    players: [],
    pot: 0,
    currentBet: 0,
    dealerIndex: 0,
    turnIndex: 0,
    message: 'مرحباً بك في بوكر الملوك!',
    lastAction: '',
  });

  const createDeck = (): Card[] => {
    const deck: Card[] = [];
    SUITS.forEach(suit => {
      VALUES.forEach(value => {
        deck.push({ suit, value, id: `${suit}-${value}` });
      });
    });
    return deck.sort(() => Math.random() - 0.5);
  };

  const initGame = () => {
    const deck = createDeck();
    const otherMembers = allMembers.filter(m => m.id !== profile?.uid).slice(0, 3);
    
    const initialPlayers: Player[] = [
      {
        id: profile?.uid || 'me',
        name: profile?.displayName || 'أنت',
        chips: 10000,
        hand: [],
        isFolded: false,
        currentBet: 0,
        isAI: false,
        position: 'bottom'
      }
    ];

    const positions: ('left-middle' | 'top' | 'right-middle')[] = ['left-middle', 'top', 'right-middle'];
    
    // Fill with real members or AI
    for (let i = 0; i < 3; i++) {
      if (otherMembers[i]) {
        initialPlayers.push({
          id: otherMembers[i].id,
          name: otherMembers[i].name,
          chips: 10000,
          hand: [],
          isFolded: false,
          currentBet: 0,
          isAI: true, // For now, treat others as AI for local play
          position: positions[i]
        });
      } else {
        initialPlayers.push({
          id: `ai-${i}`,
          name: `لاعب آلي ${i + 1}`,
          chips: 10000,
          hand: [],
          isFolded: false,
          currentBet: 0,
          isAI: true,
          position: positions[i]
        });
      }
    }

    setGameState({
      phase: 'dealing',
      deck,
      communityCards: [],
      players: initialPlayers,
      pot: 0,
      currentBet: 0,
      dealerIndex: 0,
      turnIndex: 1, // Start after dealer
      message: 'جاري توزيع الأوراق...',
      lastAction: '',
    });

    // Start dealing animation
    setTimeout(() => dealCards(deck, initialPlayers), 1000);
  };

  const dealCards = (deck: Card[], players: Player[]) => {
    const newDeck = [...deck];
    const newPlayers = players.map(p => ({
      ...p,
      hand: newDeck.splice(0, 2)
    }));

    setGameState(prev => ({
      ...prev,
      deck: newDeck,
      players: newPlayers,
      phase: 'betting',
      message: 'بدأت الجولة! ضع رهانك.',
      turnIndex: 0, // Player starts
    }));
  };

  const handleAction = (type: 'fold' | 'check' | 'call' | 'raise', amount: number = 0) => {
    if (gameState.turnIndex !== 0 || gameState.phase === 'result') return;

    setGameState(prev => {
      const newPlayers = [...prev.players];
      const player = { ...newPlayers[0] };
      let newPot = prev.pot;
      let newCurrentBet = prev.currentBet;
      let message = '';

      if (type === 'fold') {
        player.isFolded = true;
        message = 'لقد انسحبت من الجولة';
      } else if (type === 'check') {
        message = 'لقد مررت الدور (Check)';
      } else if (type === 'call') {
        const callAmount = prev.currentBet - player.currentBet;
        player.chips -= callAmount;
        player.currentBet += callAmount;
        newPot += callAmount;
        message = `لقد دفعت ${callAmount} للمساواة`;
      } else if (type === 'raise') {
        const raiseAmount = amount;
        player.chips -= raiseAmount;
        player.currentBet += raiseAmount;
        newPot += raiseAmount;
        newCurrentBet = player.currentBet;
        message = `لقد رفعت الرهان بـ ${amount}`;
      }

      newPlayers[0] = player;

      return {
        ...prev,
        players: newPlayers,
        pot: newPot,
        currentBet: newCurrentBet,
        message,
        turnIndex: 1, // Next is AI
      };
    });

    // Trigger AI moves
    setTimeout(() => makeAIMoves(), 1000);
  };

  const makeAIMoves = () => {
    setGameState(prev => {
      let currentTurn = prev.turnIndex;
      let newPlayers = [...prev.players];
      let newPot = prev.pot;
      let newCurrentBet = prev.currentBet;
      let message = prev.message;

      // Simple AI logic for each AI player
      while (currentTurn > 0 && currentTurn < 4) {
        const ai = { ...newPlayers[currentTurn] };
        if (!ai.isFolded) {
          // AI Decision: 80% call/check, 10% fold, 10% raise
          const rand = Math.random();
          if (rand < 0.1 && newCurrentBet > 0) {
            ai.isFolded = true;
            message = `${ai.name} انسحب`;
          } else if (rand < 0.2) {
            const raise = 200;
            ai.chips -= (newCurrentBet - ai.currentBet) + raise;
            ai.currentBet = newCurrentBet + raise;
            newCurrentBet = ai.currentBet;
            newPot += (newCurrentBet - ai.currentBet) + raise;
            message = `${ai.name} رفع الرهان`;
          } else {
            const callAmount = newCurrentBet - ai.currentBet;
            ai.chips -= callAmount;
            ai.currentBet += callAmount;
            newPot += callAmount;
            message = `${ai.name} وافق على الرهان`;
          }
        }
        newPlayers[currentTurn] = ai;
        currentTurn++;
      }

      // After all AI moved, proceed to next phase
      setTimeout(() => nextPhase(), 1000);

      return {
        ...prev,
        players: newPlayers,
        pot: newPot,
        currentBet: newCurrentBet,
        turnIndex: 0,
        message,
      };
    });
  };

  const nextPhase = () => {
    setGameState(prev => {
      const newDeck = [...prev.deck];
      let newCommunity = [...prev.communityCards];
      let nextPhase = prev.phase;
      let message = '';

      if (prev.phase === 'betting') {
        newCommunity = newDeck.splice(0, 3); // Flop
        nextPhase = 'flop';
        message = 'توزيع أوراق الفلوب (Flop)';
      } else if (prev.phase === 'flop') {
        newCommunity.push(newDeck.splice(0, 1)[0]); // Turn
        nextPhase = 'turn';
        message = 'توزيع ورقة التيرن (Turn)';
      } else if (prev.phase === 'turn') {
        newCommunity.push(newDeck.splice(0, 1)[0]); // River
        nextPhase = 'river';
        message = 'توزيع ورقة الريفر (River)';
      } else if (prev.phase === 'river') {
        nextPhase = 'result';
        message = 'انتهت الجولة! كشف الأوراق.';
      }

      // Reset current bets for next round
      const newPlayers = prev.players.map(p => ({ ...p, currentBet: 0 }));

      return {
        ...prev,
        phase: nextPhase,
        deck: newDeck,
        communityCards: newCommunity,
        players: newPlayers,
        currentBet: 0,
        message,
      };
    });
  };

  const renderCard = (card: Card, index: number, hidden: boolean = false, small: boolean = false) => {
    const isRed = card.suit === '♥' || card.suit === '♦';
    
    return (
      <motion.div
        key={card.id || index}
        initial={{ scale: 0, rotateY: 180, y: -20 }}
        animate={{ scale: 1, rotateY: 0, y: 0 }}
        className={cn(
          "bg-white rounded-lg flex flex-col items-center justify-between shadow-xl border-2 relative overflow-hidden transition-all",
          small ? "w-10 h-14 text-xs p-1" : "w-16 h-24 sm:w-20 sm:h-32 text-xl sm:text-3xl p-2",
          hidden ? "bg-gradient-to-br from-red-800 to-red-950 border-red-900" : "border-gray-200",
          isRed && !hidden ? "text-red-600" : "text-black"
        )}
      >
        {hidden ? (
          <div className="w-full h-full flex items-center justify-center relative">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent" />
            <div className="w-8 h-8 border-2 border-white/20 rounded-full flex items-center justify-center rotate-45">
              <div className="w-4 h-4 bg-white/20 rounded-full" />
            </div>
          </div>
        ) : (
          <>
            <div className="self-start font-black leading-none">{card.value}</div>
            <div className="text-center drop-shadow-sm">{card.suit}</div>
            <div className="self-end font-black leading-none rotate-180">{card.value}</div>
            
            {/* Texture */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')]" />
          </>
        )}
      </motion.div>
    );
  };

  const renderPlayer = (player: Player) => {
    const positionClasses: Record<string, string> = {
      'top': 'top-0 left-1/2 -translate-x-1/2 -translate-y-1/2',
      'right-middle': 'top-1/2 right-0 translate-x-1/2 -translate-y-1/2',
      'bottom': 'bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2',
      'left-middle': 'top-1/2 left-0 -translate-x-1/2 -translate-y-1/2',
    };

    const isActive = gameState.players[gameState.turnIndex]?.id === player.id;

    return (
      <div key={player.id} className={cn("absolute flex flex-col items-center z-20 transition-all duration-500", positionClasses[player.position])}>
        {/* Player Cards */}
        {gameState.phase !== 'lobby' && !player.isFolded && (
          <div className="flex gap-1 mb-[-15px] z-0">
            {player.hand.map((card, idx) => (
              <div key={idx} className={cn("transform transition-transform", idx === 0 ? "-rotate-12" : "rotate-12")}>
                {renderCard(card, idx, !player.isAI ? false : gameState.phase !== 'result', true)}
              </div>
            ))}
          </div>
        )}
        
        {/* Avatar Container */}
        <div className="relative">
          <AnimatePresence>
            {isActive && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="absolute -inset-3 border-4 border-yellow-500 rounded-full animate-pulse z-0"
              />
            )}
          </AnimatePresence>
          
          <div className={cn(
            "w-16 h-16 sm:w-20 sm:h-20 rounded-full border-4 flex items-center justify-center bg-slate-900 shadow-2xl relative z-10 transition-all",
            player.isFolded ? "grayscale opacity-50 border-gray-600" : "border-yellow-500"
          )}>
            <User size={32} className={cn(player.isFolded ? "text-gray-500" : "text-yellow-500")} />
            {player.isFolded && (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center rounded-full">
                <span className="text-[10px] font-black text-white uppercase tracking-widest rotate-[-20deg]">Folded</span>
              </div>
            )}
          </div>

          {/* Dealer Button */}
          {gameState.players[gameState.dealerIndex]?.id === player.id && (
            <div className="absolute -top-2 -right-2 w-8 h-8 bg-white rounded-full border-2 border-gray-300 flex items-center justify-center text-black font-black text-[10px] shadow-lg z-20">
              D
            </div>
          )}
        </div>
        
        {/* Info Box */}
        <div className={cn(
          "bg-black/90 text-white text-[10px] sm:text-xs px-4 py-1.5 rounded-2xl mt-2 border flex flex-col items-center min-w-[100px] shadow-2xl",
          isActive ? "border-yellow-500" : "border-gray-700"
        )}>
          <span className="font-black truncate w-full text-center">{player.name}</span>
          <div className="flex items-center gap-1 text-yellow-400 font-black">
            <Coins size={10} />
            <span>{(player.chips || 0).toLocaleString()}</span>
          </div>
          {player.currentBet > 0 && (
            <div className="mt-1 bg-yellow-500/20 text-yellow-500 px-2 rounded-full font-bold">
              Bet: {player.currentBet}
            </div>
          )}
        </div>
      </div>
    );
  };

  if (gameState.phase === 'lobby') {
    return (
      <div className="flex flex-col h-full bg-slate-950 p-8 rtl relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1511193311914-0346f16efe90?q=80&w=2073&auto=format&fit=crop')] bg-cover bg-center opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent" />

        <div className="relative z-10 flex flex-col h-full text-white">
          <div className="text-center mb-12 mt-8">
            <motion.div
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
            >
              <h1 className="text-6xl font-black text-yellow-500 mb-4 drop-shadow-[0_0_20px_rgba(234,179,8,0.6)] tracking-tighter">بوكر الملوك</h1>
              <p className="text-slate-400 text-xl font-medium">النسخة الكلاسيكية الفاخرة</p>
            </motion.div>
          </div>

          <div className="flex-1 flex items-center justify-center">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-slate-900/80 backdrop-blur-2xl p-10 rounded-[3rem] border border-yellow-500/30 text-center w-full max-w-sm shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-yellow-500 to-transparent opacity-50" />
              
              <div className="w-28 h-28 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-3xl flex flex-col items-center justify-center mx-auto mb-8 shadow-[0_0_40px_rgba(234,179,8,0.3)] rotate-6 border-4 border-yellow-200 p-2">
                <Crown size={48} className="text-slate-950" />
                <span className="text-[10px] font-black text-slate-950 uppercase tracking-tighter mt-1">Yono Chat</span>
              </div>
              
              <div className="space-y-2 mb-10">
                <h3 className="text-3xl font-black text-white">طاولة النخبة</h3>
                <div className="flex items-center justify-center gap-2 text-yellow-500 font-bold">
                  <Users size={18} />
                  <span>4 لاعبين كحد أقصى</span>
                </div>
                <p className="text-slate-400">الرهان المبدئي: 100 عملة</p>
              </div>
              
              <button 
                onClick={initGame}
                className="w-full bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black text-xl py-5 rounded-2xl transition-all shadow-xl active:scale-95 flex items-center justify-center gap-3"
              >
                <Play size={24} fill="currentColor" />
                ابدأ اللعب الآن
              </button>
            </motion.div>
          </div>

          <div className="mt-auto flex justify-center gap-8 text-slate-500 pb-4">
            <button className="flex flex-col items-center gap-1 hover:text-white transition-colors">
              <Settings size={20} />
              <span className="text-[10px] font-bold uppercase">الإعدادات</span>
            </button>
            <button className="flex flex-col items-center gap-1 hover:text-white transition-colors">
              <Info size={20} />
              <span className="text-[10px] font-bold uppercase">القوانين</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#0a0a0a] p-4 rtl relative overflow-hidden font-sans">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/felt.png')] opacity-30" />
      
      {/* Header */}
      <div className="flex items-center justify-between relative z-20 mb-4">
        <button onClick={() => setGameState(prev => ({ ...prev, phase: 'lobby' }))} className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-white hover:bg-white/10 border border-white/10">
          <ChevronRight size={24} />
        </button>
        
        <div className="flex flex-col items-center">
          <div className="bg-black/60 px-6 py-2 rounded-full border border-yellow-500/30 flex items-center gap-3 shadow-2xl">
            <div className="w-6 h-6 bg-yellow-500 rounded-full flex items-center justify-center text-black font-black text-xs shadow-lg">$</div>
            <span className="text-white font-black text-xl tracking-wider">{((gameState.pot) || 0).toLocaleString()}</span>
          </div>
          <p className="text-[10px] text-yellow-500 font-black uppercase mt-1 tracking-[0.2em]">Total Pot</p>
        </div>

        <div className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-white border border-white/10">
          <Users size={20} />
        </div>
      </div>

      {/* Poker Table Area */}
      <div className="flex-1 flex items-center justify-center relative z-10 w-full max-w-5xl mx-auto py-12">
        
        {/* The Table */}
        <div className="relative w-full aspect-[2.2/1] bg-emerald-900 rounded-[200px] border-[20px] border-[#2a1a10] shadow-[0_30px_100px_rgba(0,0,0,0.9),inset_0_0_80px_rgba(0,0,0,0.7)] flex items-center justify-center">
          
          {/* Yono Chat Logo Watermark */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10 select-none">
            <div className="flex flex-col items-center">
              <Crown size={120} className="text-white mb-2" />
              <span className="text-4xl font-black text-white tracking-[0.3em] uppercase">Yono Chat</span>
            </div>
          </div>
          
          {/* Table Inner Felt Detail */}
          <div className="absolute inset-4 border-2 border-emerald-950/40 rounded-[180px] pointer-events-none" />
          
          {/* Community Cards */}
          <div className="flex justify-center gap-2 z-10">
            <AnimatePresence>
              {gameState.communityCards.map((card, idx) => renderCard(card, idx))}
              {Array.from({ length: 5 - gameState.communityCards.length }).map((_, i) => (
                <div key={`empty-${i}`} className="w-16 h-24 sm:w-20 sm:h-32 rounded-lg border-2 border-emerald-800/50 bg-emerald-950/20" />
              ))}
            </AnimatePresence>
          </div>

          {/* Game Message Overlay */}
          <div className="absolute top-1/4 bg-black/40 backdrop-blur-md px-6 py-1 rounded-full border border-white/5">
            <p className="text-emerald-400 text-[10px] font-black uppercase tracking-widest">{gameState.message}</p>
          </div>

          {/* Players */}
          {gameState.players.map(player => renderPlayer(player))}
        </div>
      </div>

      {/* Action Controls */}
      <div className="mt-auto pb-6 relative z-20">
        <div className="flex justify-center gap-4 sm:gap-6">
          <button 
            onClick={() => handleAction('fold')}
            disabled={gameState.turnIndex !== 0}
            className="flex flex-col items-center group disabled:opacity-30"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-900 border-b-4 border-red-700 flex items-center justify-center text-red-500 group-hover:bg-red-700 group-hover:text-white transition-all shadow-xl active:translate-y-1">
              <X size={32} strokeWidth={3} />
            </div>
            <span className="text-red-500 font-black mt-2 text-xs uppercase tracking-widest">Fold</span>
          </button>

          <button 
            onClick={() => handleAction('check')}
            disabled={gameState.turnIndex !== 0 || gameState.currentBet > 0}
            className="flex flex-col items-center group disabled:opacity-30"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-900 border-b-4 border-emerald-600 flex items-center justify-center text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white transition-all shadow-xl active:translate-y-1">
              <Check size={32} strokeWidth={3} />
            </div>
            <span className="text-emerald-400 font-black mt-2 text-xs uppercase tracking-widest">Check</span>
          </button>

          <button 
            onClick={() => handleAction('call')}
            disabled={gameState.turnIndex !== 0 || gameState.currentBet === 0}
            className="flex flex-col items-center group disabled:opacity-30"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-900 border-b-4 border-blue-600 flex items-center justify-center text-blue-400 group-hover:bg-blue-600 group-hover:text-white transition-all shadow-xl active:translate-y-1">
              <Coins size={32} strokeWidth={3} />
            </div>
            <span className="text-blue-400 font-black mt-2 text-xs uppercase tracking-widest">Call</span>
          </button>

          <button 
            onClick={() => handleAction('raise', 500)}
            disabled={gameState.turnIndex !== 0}
            className="flex flex-col items-center group disabled:opacity-30"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-900 border-b-4 border-yellow-600 flex items-center justify-center text-yellow-500 group-hover:bg-yellow-600 group-hover:text-black transition-all shadow-xl active:translate-y-1">
              <ArrowUp size={32} strokeWidth={3} />
            </div>
            <span className="text-yellow-500 font-black mt-2 text-xs uppercase tracking-widest">Raise</span>
          </button>
        </div>
      </div>
    </div>
  );
}
