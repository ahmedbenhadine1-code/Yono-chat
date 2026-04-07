import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, User, Bot, RotateCcw, Play, Users, ChevronRight, Send, X, Check, Info } from 'lucide-react';
import { cn } from '@/src/core/utils/cn';
import { Member } from '@/src/types';
import { useFirebase } from '../../FirebaseContext';
import { Canvas, useFrame } from '@react-three/fiber';
import { RoundedBox, Environment, ContactShadows, PerspectiveCamera, Float } from '@react-three/drei';
import * as THREE from 'three';

const offset = 0.48;
const dots = [
  // 1 (Front)
  [0, 0, offset],
  // 6 (Back)
  [-0.25, -0.25, -offset], [-0.25, 0, -offset], [-0.25, 0.25, -offset],
  [0.25, -0.25, -offset], [0.25, 0, -offset], [0.25, 0.25, -offset],
  // 2 (Top)
  [-0.25, offset, -0.25], [0.25, offset, 0.25],
  // 5 (Bottom)
  [-0.25, -offset, -0.25], [0.25, -offset, 0.25], [-0.25, -offset, 0.25], [0.25, -offset, -0.25], [0, -offset, 0],
  // 3 (Right)
  [offset, -0.25, -0.25], [offset, 0, 0], [offset, 0.25, 0.25],
  // 4 (Left)
  [-offset, -0.25, -0.25], [-offset, -0.25, 0.25], [-offset, 0.25, -0.25], [-offset, 0.25, 0.25]
];

interface Dice3DProps {
  value: number;
  isRolling: boolean;
  color?: string;
}

const DiceMesh: React.FC<Dice3DProps> = ({ value, isRolling, color = "#ffffff" }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [targetRotation, setTargetRotation] = useState<[number, number, number]>([0, 0, 0]);
  const targetQuaternion = useRef(new THREE.Quaternion());
  const euler = useRef(new THREE.Euler());

  useEffect(() => {
    const rotations: Record<number, [number, number, number]> = {
      1: [0, 0, 0],
      6: [0, Math.PI, 0],
      2: [Math.PI / 2, 0, 0],
      5: [-Math.PI / 2, 0, 0],
      3: [0, -Math.PI / 2, 0],
      4: [0, Math.PI / 2, 0],
    };
    setTargetRotation(rotations[value] || [0, 0, 0]);
  }, [value]);

  useFrame((state, delta) => {
    if (isRolling && meshRef.current) {
      meshRef.current.rotation.x += delta * 15;
      meshRef.current.rotation.y += delta * 18;
      meshRef.current.rotation.z += delta * 12;
      // Add some bouncing
      meshRef.current.position.y = Math.abs(Math.sin(state.clock.elapsedTime * 10)) * 0.5;
    } else if (meshRef.current) {
      meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, 0, 0.1);
      euler.current.set(targetRotation[0], targetRotation[1], targetRotation[2]);
      targetQuaternion.current.setFromEuler(euler.current);
      meshRef.current.quaternion.slerp(targetQuaternion.current, 0.15);
    }
  });

  return (
    <RoundedBox ref={meshRef} args={[1, 1, 1]} radius={0.15} smoothness={4}>
      <meshStandardMaterial color={color} roughness={0.2} metalness={0.1} />
      {dots.map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshStandardMaterial color="#111" roughness={0.8} />
        </mesh>
      ))}
    </RoundedBox>
  );
};

const DiceScene = ({ value, isRolling, color }: Dice3DProps) => {
  return (
    <div className="w-32 h-32 md:w-48 md:h-48">
      <Canvas>
        <PerspectiveCamera makeDefault position={[0, 0, 3]} fov={45} />
        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 5, 5]} intensity={1} castShadow />
        <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
          <DiceMesh value={value} isRolling={isRolling} color={color} />
        </Float>
        <Environment preset="city" />
        <ContactShadows position={[0, -0.8, 0]} opacity={0.5} scale={5} blur={2} far={2} />
      </Canvas>
    </div>
  );
};

interface DiceGameProps {
  allMembers?: Member[];
  socket?: any;
}

export default function DiceGame({ allMembers = [], socket }: DiceGameProps) {
  const { profile } = useFirebase();
  const [gameMode, setGameMode] = React.useState<'select' | 'bot' | 'member'>('select');
  const [playerScore, setPlayerScore] = React.useState(0);
  const [opponentScore, setOpponentScore] = React.useState(0);
  const [currentRoll, setCurrentRoll] = React.useState(1);
  const [opponentRoll, setOpponentRoll] = React.useState(1);
  const [isRolling, setIsRolling] = React.useState(false);
  const [winner, setWinner] = React.useState<'player' | 'opponent' | null>(null);
  const [message, setMessage] = React.useState('اضغط على الزر للبدء!');
  const [opponent, setOpponent] = React.useState<Member | null>(null);
  const [challengeStatus, setChallengeStatus] = React.useState<'idle' | 'challenging' | 'waiting' | 'playing'>('idle');
  const [showRules, setShowRules] = React.useState(false);

  const TARGET_SCORE = 50;

  // Socket Listeners
  React.useEffect(() => {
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
      setMessage('بدأت اللعبة! حظاً موفقاً.');
    };

    const handleRoll = (data: { fromId: string, roll: number, score: number }) => {
      if (data.fromId === opponent?.id) {
        setOpponentRoll(data.roll);
        setOpponentScore(data.score);
        if (data.score >= TARGET_SCORE) {
          setWinner('opponent');
          setMessage(`للأسف، فاز ${opponent.name}!`);
        }
      }
    };

    socket.on('dice-game-challenge', handleChallenge);
    socket.on('dice-game-accept', handleAccept);
    socket.on('dice-game-roll', handleRoll);

    return () => {
      socket.off('dice-game-challenge');
      socket.off('dice-game-accept');
      socket.off('dice-game-roll');
    };
  }, [socket, allMembers, opponent]);

  const rollDice = async () => {
    if (isRolling || winner) return;

    setIsRolling(true);
    setMessage('جاري رمي النرد...');

    // Simulate rolling animation
    await new Promise(resolve => setTimeout(resolve, 2000));

    const pRoll = Math.floor(Math.random() * 6) + 1;
    let oRoll = Math.floor(Math.random() * 6) + 1;

    setCurrentRoll(pRoll);
    
    if (gameMode === 'bot') {
      setOpponentRoll(oRoll);
      const newPlayerScore = playerScore + pRoll;
      const newOpponentScore = opponentScore + oRoll;
      setPlayerScore(newPlayerScore);
      setOpponentScore(newOpponentScore);
      checkWinner(newPlayerScore, newOpponentScore);
    } else if (gameMode === 'member' && socket && opponent) {
      const newPlayerScore = playerScore + pRoll;
      setPlayerScore(newPlayerScore);
      socket.emit('dice-game-roll', { toId: opponent.id, fromId: profile?.uid, roll: pRoll, score: newPlayerScore });
      checkWinner(newPlayerScore, opponentScore);
    }

    setIsRolling(false);
  };

  const checkWinner = (pScore: number, oScore: number) => {
    if (pScore >= TARGET_SCORE) {
      setWinner('player');
      setMessage('مبروك! لقد فزت! 🎉');
    } else if (oScore >= TARGET_SCORE) {
      setWinner('opponent');
      setMessage(gameMode === 'bot' ? 'للأسف، فاز البوت! 🤖' : `للأسف، فاز ${opponent?.name}! 👤`);
    } else {
      setMessage('استمر في الرمي للوصول للهدف!');
    }
  };

  const handleChallengeMember = (member: Member) => {
    if (!socket) return;
    setOpponent(member);
    setChallengeStatus('challenging');
    socket.emit('dice-game-challenge', { toId: member.id, fromId: profile?.uid, fromName: profile?.displayName || 'زائر' });
  };

  const handleAcceptChallenge = () => {
    if (!socket || !opponent) return;
    setChallengeStatus('playing');
    socket.emit('dice-game-accept', { toId: opponent.id, fromId: profile?.uid });
    resetGame();
  };

  const resetGame = () => {
    setPlayerScore(0);
    setOpponentScore(0);
    setCurrentRoll(1);
    setOpponentRoll(1);
    setWinner(null);
    setMessage('لعبة جديدة! ابدأ الرمي.');
  };

  if (showRules) {
    return (
      <div className="flex flex-col h-full bg-slate-900 p-6 rtl text-white">
        <div className="flex items-center justify-between mb-6">
          <button onClick={() => setShowRules(false)} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
            <ChevronRight size={24} />
          </button>
          <h2 className="font-black text-xl">قوانين اللعبة</h2>
          <div className="w-10" />
        </div>
        <div className="flex-1 overflow-y-auto space-y-4 text-right">
          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
            <h3 className="font-bold text-accent mb-2">الهدف من اللعبة</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              الهدف هو الوصول إلى {TARGET_SCORE} نقطة قبل خصمك.
            </p>
          </div>
          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
            <h3 className="font-bold text-accent mb-2">طريقة اللعب</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              يقوم كل لاعب برمي النرد في دوره. الرقم الذي يظهر على النرد يتم إضافته إلى مجموع نقاط اللاعب.
            </p>
          </div>
          <div className="bg-slate-800/50 p-4 rounded-2xl border border-slate-700/50">
            <h3 className="font-bold text-accent mb-2">النقاط</h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              تحصل على نقاط مساوية للرقم الظاهر على النرد (من 1 إلى 6).
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (gameMode === 'select') {
    return (
      <div className="flex flex-col h-full bg-slate-900 p-8 rtl relative overflow-hidden text-white">
        {/* Background Spotlight */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black pointer-events-none" />

        <div className="relative z-10 flex flex-col h-full">
          <div className="flex justify-end mb-4">
            <button onClick={() => setShowRules(true)} className="p-2 bg-slate-800/50 rounded-full hover:bg-slate-700 transition-colors">
              <Info size={20} className="text-slate-400" />
            </button>
          </div>
          <div className="text-center mb-12">
            <h1 className="text-4xl font-black text-white mb-2 drop-shadow-lg">لعبة النرد 3D</h1>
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

          <div className="mt-auto text-center">
            <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">YONO GAMES 3D</p>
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
        <p className="text-slate-400 mb-8">يريد <span className="text-accent font-bold">{opponent?.name}</span> تحديك في لعبة النرد</p>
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
      {/* Background Spotlight */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black pointer-events-none" />
      
      {/* Background Text */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
        <span className="text-[10rem] font-black text-white/5 uppercase tracking-widest rotate-[-15deg] select-none">Yono chat</span>
      </div>

      <div className="relative z-10 flex flex-col h-full">
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => setGameMode('select')} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
            <ChevronRight size={24} />
          </button>
          <div className="px-4 py-1 bg-slate-800 rounded-full text-[10px] font-black text-slate-400 border border-slate-700">
            الهدف: {TARGET_SCORE}
          </div>
          <div className="w-10" />
        </div>

        <div className="flex items-center justify-between mb-12">
          <div className="flex flex-col items-center gap-2">
            <div className="w-20 h-20 rounded-[2rem] bg-slate-800 flex items-center justify-center text-blue-400 border-2 border-blue-500/30 shadow-lg shadow-blue-500/20 relative backdrop-blur-sm">
              <User size={40} />
              <div className="absolute -bottom-2 bg-blue-500 text-white text-[10px] font-black px-3 py-0.5 rounded-full shadow-lg">أنت</div>
            </div>
            <span className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-b from-blue-400 to-blue-600 mt-2 drop-shadow-sm">{playerScore}</span>
          </div>

          <div className="flex flex-col items-center gap-2">
            <div className="w-20 h-20 rounded-[2rem] bg-slate-800 flex items-center justify-center text-red-400 border-2 border-red-500/30 shadow-lg shadow-red-500/20 relative backdrop-blur-sm">
              {gameMode === 'bot' ? <Bot size={40} /> : <Users size={40} />}
              <div className="absolute -bottom-2 bg-red-500 text-white text-[10px] font-black px-3 py-0.5 rounded-full shadow-lg">
                {gameMode === 'bot' ? 'البوت' : (opponent?.name || 'الخصم')}
              </div>
            </div>
            <span className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-b from-red-400 to-red-600 mt-2 drop-shadow-sm">{opponentScore}</span>
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center gap-12">
          <div className="flex gap-4 md:gap-16">
            <DiceScene value={currentRoll} isRolling={isRolling} color="#3b82f6" />
            <DiceScene value={opponentRoll} isRolling={isRolling} color="#ef4444" />
          </div>

          <div className="text-center max-w-[250px]">
            <p className={cn(
              "text-xl font-black transition-all leading-tight drop-shadow-lg",
              winner === 'player' ? "text-green-400 scale-110" : winner === 'opponent' ? "text-red-400" : "text-slate-300"
            )}>
              {message}
            </p>
          </div>
        </div>

        <div className="mt-auto space-y-3">
          {winner ? (
            <button
              onClick={resetGame}
              className="w-full bg-gradient-to-r from-accent to-orange-500 text-white font-black py-5 rounded-[2rem] flex items-center justify-center gap-2 hover:scale-[1.02] transition-all shadow-xl shadow-accent/20"
            >
              <RotateCcw size={20} />
              لعب مرة أخرى
            </button>
          ) : (
            <button
              onClick={rollDice}
              disabled={isRolling}
              className={cn(
                "w-full font-black py-5 rounded-[2rem] flex items-center justify-center gap-2 transition-all shadow-xl",
                isRolling 
                  ? "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700" 
                  : "bg-gradient-to-r from-blue-600 to-blue-500 text-white hover:scale-[1.02] active:scale-95 shadow-blue-500/20"
              )}
            >
              <Play size={20} />
              {isRolling ? 'جاري الرمي...' : 'ارمي النرد'}
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {winner === 'player' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex items-center justify-center bg-slate-900/90 backdrop-blur-md z-50 rounded-3xl"
          >
            <div className="text-center p-8">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-32 h-32 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-yellow-500/50"
              >
                <Trophy size={64} className="text-white drop-shadow-lg" />
              </motion.div>
              <h2 className="text-4xl font-black text-white mb-2 drop-shadow-lg">مبروك الفوز!</h2>
              <p className="text-slate-400 mb-8">لقد أثبت جدارتك في الميدان</p>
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
