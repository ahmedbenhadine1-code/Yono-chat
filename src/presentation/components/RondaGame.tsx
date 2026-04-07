import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, Trophy, Play, RotateCcw, Info, Check, X, Crown, Users } from 'lucide-react';
import { cn } from '@/src/core/utils/cn';
import { Member } from '@/src/types';
import { useFirebase } from '../../FirebaseContext';

interface RondaGameProps {
  allMembers?: Member[];
  socket?: any;
}

type Suit = 'Oros' | 'Copas' | 'Espadas' | 'Bastos';
type CardValue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 10 | 11 | 12;

interface Card {
  suit: Suit;
  value: CardValue;
  id: string;
}

interface GameState {
  deck: Card[];
  tableCards: Card[];
  playerHand: Card[];
  opponentHand: Card[];
  playerCaptured: Card[];
  opponentCaptured: Card[];
  playerScore: number;
  opponentScore: number;
  turn: 'player' | 'opponent';
  lastCaptureBy: 'player' | 'opponent' | null;
  lastCardPlayed: Card | null;
  message: string;
  phase: 'lobby' | 'playing' | 'result';
}

const SUITS: Suit[] = ['Oros', 'Copas', 'Espadas', 'Bastos'];
const VALUES: CardValue[] = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];

export default function RondaGame({ allMembers = [], socket }: RondaGameProps) {
  const { profile } = useFirebase();
  const [gameState, setGameState] = React.useState<GameState>({
    deck: [],
    tableCards: [],
    playerHand: [],
    opponentHand: [],
    playerCaptured: [],
    opponentCaptured: [],
    playerScore: 0,
    opponentScore: 0,
    turn: 'player',
    lastCaptureBy: null,
    lastCardPlayed: null,
    message: 'مرحباً بك في لعبة روندا!',
    phase: 'lobby',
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
    const newDeck = createDeck();
    const table = newDeck.splice(0, 4);
    const player = newDeck.splice(0, 3);
    const opponent = newDeck.splice(0, 3);

    const playerRT = checkRondaTrinka(player);
    const opponentRT = checkRondaTrinka(opponent);

    let message = 'بدأت اللعبة! دورك للعب.';
    let pScore = 0;
    let oScore = 0;

    if (playerRT) {
      pScore += playerRT.points;
      message = `لديك ${playerRT.type}! +${playerRT.points} نقاط.`;
    }

    if (opponentRT) {
      oScore += opponentRT.points;
    }

    setGameState({
      deck: newDeck,
      tableCards: table,
      playerHand: player,
      opponentHand: opponent,
      playerCaptured: [],
      opponentCaptured: [],
      playerScore: pScore,
      opponentScore: oScore,
      turn: 'player',
      lastCaptureBy: null,
      lastCardPlayed: null,
      message,
      phase: 'playing',
    });
  };

  const handlePlayerMove = (card: Card) => {
    if (gameState.turn !== 'player' || gameState.phase !== 'playing') return;

    const newPlayerHand = gameState.playerHand.filter(c => c.id !== card.id);
    let newTableCards = [...gameState.tableCards];
    let newPlayerCaptured = [...gameState.playerCaptured];
    let pointsGained = 0;
    let captureOccurred = false;
    let message = 'لقد وضعت ورقة على الطاولة.';

    // Check for Darba (capturing the card just played by opponent)
    const isDarba = gameState.lastCardPlayed && gameState.lastCardPlayed.value === card.value;

    // Check for capture
    const matchingCardIndex = newTableCards.findIndex(c => c.value === card.value);
    
    if (matchingCardIndex !== -1) {
      captureOccurred = true;
      const captured = [card, newTableCards[matchingCardIndex]];
      newTableCards.splice(matchingCardIndex, 1);
      
      // Check for consecutive captures
      let nextValue = card.value === 7 ? 10 : card.value + 1;
      if (card.value === 12) nextValue = 0;

      while (nextValue !== 0) {
        const nextIndex = newTableCards.findIndex(c => c.value === nextValue);
        if (nextIndex !== -1) {
          captured.push(newTableCards[nextIndex]);
          newTableCards.splice(nextIndex, 1);
          nextValue = nextValue === 7 ? 10 : nextValue + 1;
          if (nextValue > 12) nextValue = 0;
        } else {
          break;
        }
      }
      newPlayerCaptured = [...newPlayerCaptured, ...captured];

      if (isDarba) {
        pointsGained += 1;
        message = 'ضربة! (Darba) +1 نقطة';
      } else {
        message = 'عملية صيد ناجحة!';
      }

      // Check for Missa (Table Clear)
      if (newTableCards.length === 0) {
        pointsGained += 1;
        message = isDarba ? 'ضربة وميصة! +2 نقاط' : 'ميصة! (Missa) +1 نقطة';
      }
    } else {
      newTableCards.push(card);
    }

    setGameState(prev => ({
      ...prev,
      playerHand: newPlayerHand,
      tableCards: newTableCards,
      playerCaptured: newPlayerCaptured,
      playerScore: prev.playerScore + pointsGained,
      turn: 'opponent',
      lastCardPlayed: card,
      lastCaptureBy: captureOccurred ? 'player' : prev.lastCaptureBy,
      message,
    }));

    setTimeout(() => {
      makeAIMove();
    }, 1500);
  };

  const checkRondaTrinka = (hand: Card[]) => {
    const counts: Record<number, number> = {};
    hand.forEach(c => counts[c.value] = (counts[c.value] || 0) + 1);
    
    const maxCount = Math.max(...Object.values(counts));
    if (maxCount === 3) return { type: 'Trinka', points: 5 };
    if (maxCount === 2) return { type: 'Ronda', points: 1 };
    return null;
  };

  const makeAIMove = () => {
    setGameState(prev => {
      if (prev.opponentHand.length === 0) return prev;

      const card = prev.opponentHand[0];
      const newOpponentHand = prev.opponentHand.slice(1);
      let newTableCards = [...prev.tableCards];
      let newOpponentCaptured = [...prev.opponentCaptured];
      let newPlayerCaptured = [...prev.playerCaptured];
      let playerPointsGained = 0;
      let opponentPointsGained = 0;
      let captureOccurred = false;

      const matchingCardIndex = newTableCards.findIndex(c => c.value === card.value);
      
      if (matchingCardIndex !== -1) {
        captureOccurred = true;
        const captured = [card, newTableCards[matchingCardIndex]];
        newTableCards.splice(matchingCardIndex, 1);
        newOpponentCaptured = [...newOpponentCaptured, ...captured];
      } else {
        newTableCards.push(card);
      }

      // Check if hands are empty to deal more cards
      const nextTurn = 'player';
      let nextDeck = [...prev.deck];
      let nextPlayerHand = [...prev.playerHand];
      let nextOpponentHand = newOpponentHand;
      let nextPhase = prev.phase;

      if (nextPlayerHand.length === 0 && nextOpponentHand.length === 0) {
        if (nextDeck.length >= 6) {
          nextPlayerHand = nextDeck.splice(0, 3);
          nextOpponentHand = nextDeck.splice(0, 3);
          
          const playerRT = checkRondaTrinka(nextPlayerHand);
          const opponentRT = checkRondaTrinka(nextOpponentHand);
          
          if (playerRT) playerPointsGained += playerRT.points;
          if (opponentRT) opponentPointsGained += opponentRT.points;
        } else {
          nextPhase = 'result';
          if (prev.lastCaptureBy === 'player') {
            newPlayerCaptured = [...newPlayerCaptured, ...newTableCards];
          } else if (prev.lastCaptureBy === 'opponent' || captureOccurred) {
            newOpponentCaptured = [...newOpponentCaptured, ...newTableCards];
          }
          newTableCards = [];
        }
      }

      return {
        ...prev,
        deck: nextDeck,
        playerHand: nextPlayerHand,
        opponentHand: nextOpponentHand,
        tableCards: newTableCards,
        opponentCaptured: newOpponentCaptured,
        playerCaptured: newPlayerCaptured,
        playerScore: prev.playerScore + playerPointsGained,
        opponentScore: prev.opponentScore + opponentPointsGained,
        turn: nextTurn,
        lastCardPlayed: card,
        lastCaptureBy: captureOccurred ? 'opponent' : prev.lastCaptureBy,
        phase: nextPhase,
        message: captureOccurred ? 'الخصم قام بعملية صيد!' : 'الخصم وضع ورقة على الطاولة.',
      };
    });
  };

  const getCardImage = (card: Card) => {
    // Using placeholders for Spanish cards or just rendering them with symbols
    return null;
  };

  const renderCard = (card: Card, isHidden: boolean = false, onClick?: () => void) => {
    const suitConfig: Record<Suit, { symbol: string, color: string, bgColor: string, borderColor: string, pintas: number }> = {
      'Oros': { symbol: '🟡', color: 'text-amber-600', bgColor: 'bg-amber-50', borderColor: 'border-amber-400', pintas: 0 },
      'Copas': { symbol: '🍷', color: 'text-red-600', bgColor: 'bg-red-50', borderColor: 'border-red-400', pintas: 1 },
      'Espadas': { symbol: '⚔️', color: 'text-blue-600', bgColor: 'bg-blue-50', borderColor: 'border-blue-400', pintas: 2 },
      'Bastos': { symbol: '🪵', color: 'text-emerald-800', bgColor: 'bg-emerald-50', borderColor: 'border-emerald-400', pintas: 3 },
    };

    const config = suitConfig[card.suit];

    return (
      <motion.div
        layoutId={card.id}
        onClick={onClick}
        whileHover={onClick ? { y: -15, scale: 1.1, rotate: 2 } : {}}
        className={cn(
          "w-16 h-24 sm:w-24 sm:h-36 rounded-lg border-2 shadow-xl flex flex-col items-center justify-between p-1 cursor-pointer relative overflow-hidden transition-all",
          isHidden ? "bg-gradient-to-br from-indigo-900 to-indigo-800 border-indigo-700" : cn("bg-[#fffdf5]", config.borderColor)
        )}
      >
        {isHidden ? (
          <div className="w-full h-full flex items-center justify-center relative">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white via-transparent to-transparent" />
            <div className="w-10 h-10 border-2 border-white/30 rounded-full flex items-center justify-center rotate-45">
              <div className="w-6 h-6 border border-white/20 rounded-sm" />
            </div>
          </div>
        ) : (
          <>
            {/* Traditional "Pintas" (Borders indicating suit) */}
            <div className="absolute top-0 left-0 right-0 flex justify-center gap-1 px-2">
              {Array.from({ length: config.pintas }).map((_, i) => (
                <div key={i} className="w-full h-[3px] bg-black/20 rounded-b-full" />
              ))}
            </div>
            <div className="absolute bottom-0 left-0 right-0 flex justify-center gap-1 px-2 rotate-180">
              {Array.from({ length: config.pintas }).map((_, i) => (
                <div key={i} className="w-full h-[3px] bg-black/20 rounded-b-full" />
              ))}
            </div>

            {/* Top Left Value */}
            <div className={cn("self-start text-sm sm:text-lg font-black leading-none mt-1 ml-1", config.color)}>
              {card.value}
            </div>

            {/* Center Symbol with decorative background */}
            <div className="relative flex items-center justify-center flex-1 w-full">
              <div className={cn("absolute w-12 h-12 sm:w-20 sm:h-20 rounded-full opacity-20 blur-md", config.bgColor)} />
              <div className="text-4xl sm:text-6xl drop-shadow-md z-10 filter saturate-[1.2]">{config.symbol}</div>
              
              {/* Value in background */}
              <div className="absolute inset-0 flex items-center justify-center opacity-[0.05] pointer-events-none">
                <span className="text-6xl sm:text-8xl font-black">{card.value}</span>
              </div>
            </div>

            {/* Bottom Right Value (Inverted) */}
            <div className={cn("self-end text-sm sm:text-lg font-black leading-none mb-1 mr-1 rotate-180", config.color)}>
              {card.value}
            </div>
            
            {/* Inner Border */}
            <div className="absolute inset-1 pointer-events-none border-[1px] border-black/5 rounded-md" />
            
            {/* Card Texture */}
            <div className="absolute inset-0 opacity-[0.05] pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')]" />
          </>
        )}
      </motion.div>
    );
  };

  if (gameState.phase === 'lobby') {
    return (
      <div className="flex flex-col h-full bg-gradient-to-br from-emerald-900 to-emerald-950 p-8 rtl relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/felt.png')] opacity-30" />
        
        <div className="relative z-10 flex flex-col h-full items-center justify-center text-white">
          <motion.div 
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="text-center mb-12"
          >
            <div className="w-32 h-32 bg-yellow-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-[0_0_50px_rgba(234,179,8,0.3)] rotate-12 border-4 border-yellow-200">
              <Trophy size={64} className="text-emerald-900" />
            </div>
            <h1 className="text-6xl font-black mb-4 tracking-tighter">روندا</h1>
            <p className="text-emerald-200 text-xl font-medium">اللعبة المغربية الأصيلة</p>
          </motion.div>

          <div className="grid grid-cols-1 gap-4 w-full max-w-xs">
            <button 
              onClick={initGame}
              className="bg-yellow-500 hover:bg-yellow-400 text-emerald-950 font-black text-xl py-5 rounded-2xl transition-all shadow-xl flex items-center justify-center gap-3 group"
            >
              <Play size={24} fill="currentColor" />
              ابدأ اللعب الآن
            </button>
            
            <button className="bg-white/10 hover:bg-white/20 text-white font-bold py-4 rounded-2xl transition-all border border-white/10 flex items-center justify-center gap-3">
              <Info size={20} />
              كيفية اللعب
            </button>
          </div>

          <div className="mt-12 flex items-center gap-4 text-emerald-300">
            <div className="flex -space-x-3 rtl:space-x-reverse">
              {[1, 2, 3].map(i => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-emerald-900 bg-emerald-800 flex items-center justify-center overflow-hidden">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${i}`} alt="User" />
                </div>
              ))}
            </div>
            <span className="text-sm font-bold">124 لاعب متصل الآن</span>
          </div>
        </div>
      </div>
    );
  }

  if (gameState.phase === 'result') {
    const playerWon = gameState.playerCaptured.length > gameState.opponentCaptured.length;
    
    return (
      <div className="flex flex-col h-full bg-emerald-950 items-center justify-center p-8 rtl text-white">
        <motion.div 
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center"
        >
          <div className="text-8xl mb-6">{playerWon ? '🏆' : '💔'}</div>
          <h2 className="text-4xl font-black mb-2">{playerWon ? 'مبروك! لقد فزت' : 'حظ أوفر المرة القادمة'}</h2>
          <p className="text-emerald-300 mb-8">لقد جمعت {gameState.playerCaptured.length} ورقة مقابل {gameState.opponentCaptured.length} للخصم</p>
          
          <div className="bg-white/5 rounded-3xl p-8 border border-white/10 mb-8 grid grid-cols-2 gap-8">
            <div>
              <p className="text-xs text-emerald-400 uppercase font-bold mb-1">أنت</p>
              <p className="text-4xl font-black">{gameState.playerCaptured.length}</p>
            </div>
            <div>
              <p className="text-xs text-emerald-400 uppercase font-bold mb-1">الخصم</p>
              <p className="text-4xl font-black">{gameState.opponentCaptured.length}</p>
            </div>
          </div>

          <button 
            onClick={initGame}
            className="bg-yellow-500 text-emerald-950 font-black px-12 py-4 rounded-2xl text-xl hover:scale-105 transition-transform shadow-xl flex items-center gap-3 mx-auto"
          >
            <RotateCcw size={24} />
            العب مرة أخرى
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-emerald-900 p-4 rtl relative overflow-hidden font-sans">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/felt.png')] opacity-20" />
      
      {/* Top Bar */}
      <div className="flex items-center justify-between relative z-20 mb-8">
        <button onClick={() => setGameState(prev => ({ ...prev, phase: 'lobby' }))} className="w-10 h-10 bg-black/30 rounded-full flex items-center justify-center text-white hover:bg-black/50">
          <ChevronRight size={24} />
        </button>
        
        <div className="flex items-center gap-4">
          <div className="bg-black/30 px-4 py-2 rounded-2xl border border-white/10 flex items-center gap-3">
            <div className="text-right">
              <p className="text-[10px] text-emerald-400 font-bold leading-none">الخصم</p>
              <p className="text-lg font-black text-white leading-none">{gameState.opponentCaptured.length}</p>
            </div>
            <div className="w-10 h-10 rounded-full border-2 border-red-500 overflow-hidden bg-gray-800">
              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Opponent" alt="Opponent" />
            </div>
          </div>

          <div className="bg-black/30 px-4 py-2 rounded-2xl border border-white/10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-yellow-500 overflow-hidden bg-gray-800">
              <img src={profile?.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.uid}`} alt="Me" />
            </div>
            <div className="text-right">
              <p className="text-[10px] text-emerald-400 font-bold leading-none">أنت</p>
              <p className="text-lg font-black text-white leading-none">{gameState.playerCaptured.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Opponent Hand */}
      <div className="flex justify-center gap-2 mb-8 relative z-10 opacity-60">
        {gameState.opponentHand.map((_, i) => (
          <div key={i} className="transform -rotate-6">
            {renderCard({ suit: 'Oros', value: 1, id: `opp-${i}` }, true)}
          </div>
        ))}
      </div>

      {/* Table Area */}
      <div className="flex-1 flex flex-col items-center justify-center relative z-10">
        <div className="bg-emerald-800/50 w-full max-w-lg aspect-[4/3] rounded-[3rem] border-4 border-emerald-700/50 flex items-center justify-center p-8 relative shadow-inner">
          <div className="flex flex-wrap justify-center gap-4">
            <AnimatePresence>
              {gameState.tableCards.map((card) => (
                <motion.div
                  key={card.id}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0, y: gameState.lastCaptureBy === 'player' ? 200 : -200 }}
                >
                  {renderCard(card)}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Game Message */}
          <div className="absolute -bottom-6 bg-yellow-500 text-emerald-950 px-6 py-2 rounded-full font-black text-sm shadow-xl border-2 border-yellow-200">
            {gameState.message}
          </div>
        </div>
      </div>

      {/* Player Hand */}
      <div className="mt-12 flex flex-col items-center relative z-20">
        <div className="flex justify-center gap-3 mb-4">
          <AnimatePresence>
            {gameState.playerHand.map((card) => (
              <div key={card.id}>
                {renderCard(card, false, () => handlePlayerMove(card))}
              </div>
            ))}
          </AnimatePresence>
        </div>
        
        <div className={cn(
          "px-8 py-2 rounded-full font-black text-xs uppercase tracking-widest transition-all",
          gameState.turn === 'player' ? "bg-yellow-500 text-emerald-950 animate-pulse" : "bg-white/10 text-emerald-400"
        )}>
          {gameState.turn === 'player' ? 'دورك للعب' : 'انتظر الخصم...'}
        </div>
      </div>

      {/* Deck Info */}
      <div className="absolute bottom-4 left-4 flex items-center gap-2 text-emerald-400">
        <div className="w-12 h-16 bg-indigo-900/50 rounded-lg border border-indigo-700/50 flex items-center justify-center shadow-lg">
          <span className="font-black text-lg">{gameState.deck.length}</span>
        </div>
        <span className="text-[10px] font-bold uppercase vertical-text">الأوراق المتبقية</span>
      </div>
    </div>
  );
}
