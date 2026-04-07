import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User, Bot, RotateCcw, Users, ChevronRight, Send, X, Check, Trophy } from 'lucide-react';
import { cn } from '@/src/core/utils/cn';
import { Member } from '@/src/types';
import { useFirebase } from '../../FirebaseContext';

interface TicTacToeGameProps {
  allMembers?: Member[];
  socket?: any;
}

type Player = 'X' | 'O' | null;

export default function TicTacToeGame({ allMembers = [], socket }: TicTacToeGameProps) {
  const { profile } = useFirebase();
  const [gameMode, setGameMode] = useState<'select' | 'bot' | 'member'>('select');
  const [board, setBoard] = useState<Player[]>(Array(9).fill(null));
  const [xIsNext, setXIsNext] = useState<boolean>(true);
  const [winner, setWinner] = useState<Player | 'draw'>(null);
  const [opponent, setOpponent] = useState<Member | null>(null);
  const [challengeStatus, setChallengeStatus] = useState<'idle' | 'challenging' | 'waiting' | 'playing'>('idle');
  const [playerSymbol, setPlayerSymbol] = useState<Player>('X');

  const calculateWinner = (squares: Player[]) => {
    const lines = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
      [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
      [0, 4, 8], [2, 4, 6] // diagonals
    ];
    for (let i = 0; i < lines.length; i++) {
      const [a, b, c] = lines[i];
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return squares[a];
      }
    }
    if (!squares.includes(null)) return 'draw';
    return null;
  };

  useEffect(() => {
    const newWinner = calculateWinner(board);
    if (newWinner) {
      setWinner(newWinner);
    } else if (gameMode === 'bot' && !xIsNext && !winner) {
      // Bot's turn
      const timer = setTimeout(() => {
        makeBotMove();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [board, xIsNext, gameMode, winner]);

  useEffect(() => {
    if (!socket) return;

    const handleChallenge = (data: { fromId: string, fromName: string }) => {
      const challenger = allMembers.find(m => m.id === data.fromId);
      if (challenger) {
        setOpponent(challenger);
        setChallengeStatus('waiting');
        setGameMode('member');
      }
    };

    const handleAccept = (data: { fromId: string }) => {
      setChallengeStatus('playing');
      setPlayerSymbol('X'); // Challenger is X
      resetGame();
    };

    const handleMove = (data: { fromId: string, board: Player[], xIsNext: boolean }) => {
      if (data.fromId === opponent?.id) {
        setBoard(data.board);
        setXIsNext(data.xIsNext);
      }
    };

    socket.on('tictactoe-challenge', handleChallenge);
    socket.on('tictactoe-accept', handleAccept);
    socket.on('tictactoe-move', handleMove);

    return () => {
      socket.off('tictactoe-challenge');
      socket.off('tictactoe-accept');
      socket.off('tictactoe-move');
    };
  }, [socket, allMembers, opponent]);

  const makeBotMove = () => {
    const availableSpots = board.map((val, idx) => val === null ? idx : null).filter(val => val !== null) as number[];
    if (availableSpots.length > 0) {
      const randomSpot = availableSpots[Math.floor(Math.random() * availableSpots.length)];
      const newBoard = [...board];
      newBoard[randomSpot] = 'O';
      setBoard(newBoard);
      setXIsNext(true);
    }
  };

  const handleClick = (index: number) => {
    if (board[index] || winner) return;

    if (gameMode === 'bot' && !xIsNext) return; // Wait for bot

    if (gameMode === 'member') {
      const currentSymbol = xIsNext ? 'X' : 'O';
      if (currentSymbol !== playerSymbol) return; // Not player's turn
    }

    const newBoard = [...board];
    newBoard[index] = xIsNext ? 'X' : 'O';
    setBoard(newBoard);
    setXIsNext(!xIsNext);

    if (gameMode === 'member' && socket && opponent) {
      socket.emit('tictactoe-move', { toId: opponent.id, fromId: profile?.uid, board: newBoard, xIsNext: !xIsNext });
    }
  };

  const handleChallengeMember = (member: Member) => {
    if (!socket) return;
    setOpponent(member);
    setChallengeStatus('challenging');
    socket.emit('tictactoe-challenge', { toId: member.id, fromId: profile?.uid, fromName: profile?.displayName || 'زائر' });
  };

  const handleAcceptChallenge = () => {
    if (!socket || !opponent) return;
    setChallengeStatus('playing');
    setPlayerSymbol('O'); // Accepter is O
    socket.emit('tictactoe-accept', { toId: opponent.id, fromId: profile?.uid });
    resetGame();
  };

  const resetGame = () => {
    setBoard(Array(9).fill(null));
    setXIsNext(true);
    setWinner(null);
  };

  const renderSquare = (index: number) => {
    return (
      <button
        className="w-20 h-20 sm:w-24 sm:h-24 bg-slate-800 border-2 border-slate-700 rounded-2xl text-4xl font-black flex items-center justify-center hover:bg-slate-700 transition-colors"
        onClick={() => handleClick(index)}
      >
        <span className={cn(
          board[index] === 'X' ? 'text-blue-500' : 'text-red-500'
        )}>
          {board[index]}
        </span>
      </button>
    );
  };

  if (gameMode === 'select') {
    return (
      <div className="flex flex-col h-full bg-slate-900 p-8 rtl relative overflow-hidden text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black pointer-events-none" />
        <div className="relative z-10 flex flex-col h-full">
          <div className="text-center mb-12">
            <h1 className="text-4xl font-black text-white mb-2 drop-shadow-lg">تيك تاك تو</h1>
            <p className="text-slate-400">اختر نمط اللعب المفضل لديك</p>
          </div>
          <div className="space-y-4">
            <button 
              onClick={() => setGameMode('bot')}
              className="w-full p-6 bg-slate-800/50 border-2 border-slate-700/50 rounded-[2.5rem] flex items-center justify-between group hover:border-blue-500 hover:bg-slate-800 transition-all active:scale-95 backdrop-blur-sm"
            >
              <ChevronRight className="text-slate-500 group-hover:text-blue-500" />
              <div className="flex items-center gap-4 text-right">
                <div>
                  <h3 className="font-black text-white text-lg">اللعب ضد البوت</h3>
                  <p className="text-xs text-slate-400">تحدى الذكاء الاصطناعي</p>
                </div>
                <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/20">
                  <Bot size={32} />
                </div>
              </div>
            </button>
            <button 
              onClick={() => setGameMode('member')}
              className="w-full p-6 bg-slate-800/50 border-2 border-slate-700/50 rounded-[2.5rem] flex items-center justify-between group hover:border-accent hover:bg-slate-800 transition-all active:scale-95 backdrop-blur-sm"
            >
              <ChevronRight className="text-slate-500 group-hover:text-accent" />
              <div className="flex items-center gap-4 text-right">
                <div>
                  <h3 className="font-black text-white text-lg">اللعب ضد عضو</h3>
                  <p className="text-xs text-slate-400">تحدى أصدقائك في الغرفة</p>
                </div>
                <div className="w-14 h-14 bg-gradient-to-br from-accent to-orange-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-accent/20">
                  <Users size={32} />
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameMode === 'member' && challengeStatus === 'idle') {
    return (
      <div className="flex flex-col h-full bg-slate-900 p-6 rtl text-white">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => setGameMode('select')} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
            <ChevronRight size={24} />
          </button>
          <h2 className="font-black text-xl">تحدى عضو</h2>
          <div className="w-10" />
        </div>
        <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar">
          {allMembers.filter(m => m.id !== profile?.uid).map((member) => (
            <button
              key={member.id}
              onClick={() => handleChallengeMember(member)}
              className="w-full flex items-center justify-between p-4 bg-slate-800/50 hover:bg-slate-800 rounded-2xl border border-slate-700/50 transition-all group backdrop-blur-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl overflow-hidden border border-slate-600">
                  <img src={member.avatar || undefined} alt={member.name} className="w-full h-full object-cover" />
                </div>
                <div className="text-right">
                  <p className="font-bold text-sm text-white">{member.name}</p>
                  <p className="text-[10px] text-slate-400">Lv.{member.level}</p>
                </div>
              </div>
              <Send size={18} className="text-slate-500 group-hover:text-accent transition-colors" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (gameMode === 'member' && challengeStatus === 'challenging') {
    return (
      <div className="flex flex-col h-full items-center justify-center p-8 text-center bg-slate-900 rtl text-white">
        <div className="w-24 h-24 bg-accent/20 rounded-full flex items-center justify-center mb-6 animate-pulse shadow-lg shadow-accent/20">
          <Send size={48} className="text-accent" />
        </div>
        <h2 className="text-2xl font-black text-white mb-2">في انتظار الموافقة...</h2>
        <p className="text-slate-400 mb-8">لقد أرسلت تحدياً لـ <span className="text-accent font-bold">{opponent?.name}</span></p>
        <button 
          onClick={() => setChallengeStatus('idle')}
          className="px-8 py-3 bg-slate-800 text-slate-300 rounded-2xl font-bold hover:bg-slate-700 transition-all border border-slate-700"
        >
          إلغاء التحدي
        </button>
      </div>
    );
  }

  if (gameMode === 'member' && challengeStatus === 'waiting') {
    return (
      <div className="flex flex-col h-full items-center justify-center p-8 text-center bg-slate-900 rtl text-white">
        <div className="w-24 h-24 bg-accent/20 rounded-full flex items-center justify-center mb-6 shadow-lg shadow-accent/20">
          <Users size={48} className="text-accent" />
        </div>
        <h2 className="text-2xl font-black text-white mb-2">تحدي جديد!</h2>
        <p className="text-slate-400 mb-8">يريد <span className="text-accent font-bold">{opponent?.name}</span> تحديك في لعبة تيك تاك تو</p>
        <div className="flex gap-4 w-full">
          <button 
            onClick={handleAcceptChallenge}
            className="flex-1 py-4 bg-gradient-to-r from-accent to-orange-500 text-white rounded-2xl font-black shadow-lg shadow-accent/20 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Check size={20} />
            قبول
          </button>
          <button 
            onClick={() => {
              setChallengeStatus('idle');
              setGameMode('select');
            }}
            className="flex-1 py-4 bg-slate-800 text-slate-300 rounded-2xl font-black active:scale-95 transition-all flex items-center justify-center gap-2 border border-slate-700"
          >
            <X size={20} />
            رفض
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-900 p-6 rtl relative overflow-hidden text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black pointer-events-none" />
      
      <div className="relative z-10 flex flex-col h-full">
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => setGameMode('select')} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
            <ChevronRight size={24} />
          </button>
          <div className="px-4 py-1 bg-slate-800 rounded-full text-sm font-black text-slate-400 border border-slate-700">
            {winner ? (winner === 'draw' ? 'تعادل!' : `الفائز: ${winner}`) : `دور: ${xIsNext ? 'X' : 'O'}`}
          </div>
          <div className="w-10" />
        </div>

        <div className="flex items-center justify-between mb-8">
          <div className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center text-blue-400 border-2 border-blue-500/30 shadow-lg shadow-blue-500/20 relative backdrop-blur-sm">
              <User size={32} />
              <div className="absolute -bottom-2 bg-blue-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg">أنت (X)</div>
            </div>
          </div>

          <div className="text-2xl font-black text-slate-500">VS</div>

          <div className="flex flex-col items-center gap-2">
            <div className="w-16 h-16 rounded-2xl bg-slate-800 flex items-center justify-center text-red-400 border-2 border-red-500/30 shadow-lg shadow-red-500/20 relative backdrop-blur-sm">
              {gameMode === 'bot' ? <Bot size={32} /> : <Users size={32} />}
              <div className="absolute -bottom-2 bg-red-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-lg">
                {gameMode === 'bot' ? 'البوت (O)' : `${opponent?.name || 'الخصم'} (O)`}
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div className="grid grid-cols-3 gap-2 sm:gap-3 bg-slate-800/50 p-3 sm:p-4 rounded-3xl border border-slate-700/50 shadow-2xl">
            {board.map((_, index) => (
              <React.Fragment key={index}>
                {renderSquare(index)}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="mt-auto pt-6">
          <button
            onClick={resetGame}
            className="w-full bg-slate-800 text-white font-black py-4 rounded-[2rem] flex items-center justify-center gap-2 hover:bg-slate-700 transition-all shadow-xl border border-slate-700"
          >
            <RotateCcw size={20} />
            إعادة اللعب
          </button>
        </div>
      </div>

      <AnimatePresence>
        {winner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex items-center justify-center bg-slate-900/90 backdrop-blur-md z-50 rounded-3xl"
          >
            <div className="text-center p-8">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className={cn(
                  "w-32 h-32 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl",
                  winner === 'X' ? "bg-gradient-to-br from-blue-400 to-blue-600 shadow-blue-500/50" :
                  winner === 'O' ? "bg-gradient-to-br from-red-400 to-red-600 shadow-red-500/50" :
                  "bg-gradient-to-br from-slate-400 to-slate-600 shadow-slate-500/50"
                )}
              >
                {winner === 'draw' ? (
                  <RotateCcw size={64} className="text-white drop-shadow-lg" />
                ) : (
                  <Trophy size={64} className="text-white drop-shadow-lg" />
                )}
              </motion.div>
              <h2 className="text-4xl font-black text-white mb-2 drop-shadow-lg">
                {winner === 'draw' ? 'تعادل!' : winner === 'X' ? 'لقد فزت!' : 'لقد خسرت!'}
              </h2>
              <p className="text-slate-400 mb-8">
                {winner === 'draw' ? 'لعبة جيدة من الطرفين' : winner === 'X' ? 'أداء رائع!' : 'حظ أوفر في المرة القادمة'}
              </p>
              <button
                onClick={resetGame}
                className="bg-gradient-to-r from-accent to-orange-500 text-white font-black px-12 py-4 rounded-2xl shadow-xl shadow-accent/20 active:scale-95 transition-all"
              >
                لعب مرة أخرى
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
