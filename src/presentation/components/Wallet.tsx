import React from 'react';
import { CreditCard, Star, History, ArrowUpRight, ArrowDownLeft, ShieldCheck, Zap, Gift, PlayCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { useFirebase } from '../../FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { collection, addDoc, serverTimestamp, runTransaction, doc } from 'firebase/firestore';

interface Transaction {
  id: string;
  type: 'recharge' | 'gift' | 'reward';
  amount: number;
  date: string;
  status: 'completed' | 'pending';
  title: string;
}

const transactions: Transaction[] = [
  { id: '1', type: 'recharge', amount: 5000, date: '2024-03-20 14:30', status: 'completed', title: 'شحن رصيد' },
  { id: '2', type: 'gift', amount: -500, date: '2024-03-19 21:15', status: 'completed', title: 'إرسال تاج' },
  { id: '3', type: 'reward', amount: 100, date: '2024-03-19 18:45', status: 'completed', title: 'مشاهدة إعلان' },
  { id: '4', type: 'gift', amount: -10, date: '2024-03-18 12:00', status: 'completed', title: 'إرسال وردة' },
];

export default function Wallet({ onBack }: { onBack: () => void }) {
  const { profile, user } = useFirebase();
  const [showRecharge, setShowRecharge] = React.useState(false);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [notification, setNotification] = React.useState<string | null>(null);

  const handleRecharge = async (pkg: { points: number, price: string }) => {
    if (!user || !profile) return;
    setIsProcessing(true);

    try {
      await runTransaction(db, async (transaction) => {
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await transaction.get(userRef);
        
        if (!userDoc.exists()) throw new Error("User does not exist!");
        
        const newBalance = (userDoc.data().balance || 0) + pkg.points;
        transaction.update(userRef, { balance: newBalance });
        
        const txRef = doc(collection(db, 'transactions'));
        transaction.set(txRef, {
          userId: user.uid,
          type: 'recharge',
          amount: pkg.points,
          title: `شحن رصيد (${pkg.price})`,
          timestamp: serverTimestamp()
        });
      });
      
      setShowRecharge(false);
      setNotification('تم شحن الرصيد بنجاح!');
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'transactions');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleWatchAd = async () => {
    if (!user || !profile) return;
    setIsProcessing(true);

    try {
      await runTransaction(db, async (transaction) => {
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await transaction.get(userRef);
        
        const newBalance = (userDoc.data().balance || 0) + 100;
        transaction.update(userRef, { balance: newBalance });
        
        const txRef = doc(collection(db, 'transactions'));
        transaction.set(txRef, {
          userId: user.uid,
          type: 'reward',
          amount: 100,
          title: 'مشاهدة إعلان',
          timestamp: serverTimestamp()
        });
      });
      setNotification('تمت إضافة 100 نقطة إلى رصيدك!');
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'transactions');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0F0F1A] text-white font-sans rtl">
      {/* Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 bg-accent text-primary px-6 py-3 rounded-2xl font-black shadow-2xl z-[200]"
          >
            {notification}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="px-6 py-6 flex items-center justify-between">
        <h1 className="text-2xl font-black text-white">المحفظة</h1>
        <button className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition-colors">
          <ThreeDIcon icon={History} size={24} color="white" />
        </button>
      </header>

      {/* Balance Card */}
      <div className="px-6 mb-8">
        <div className="relative h-48 rounded-[3rem] overflow-hidden p-8 flex flex-col justify-between bg-gradient-to-br from-accent via-accent/80 to-yellow-600 shadow-2xl shadow-accent/20 group">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-black/10 rounded-full translate-y-1/2 -translate-x-1/2 blur-2xl" />
          
          <div className="flex justify-between items-start relative z-10">
            <div className="flex flex-col">
              <span className="text-primary/60 text-xs font-bold mb-1">رصيدك الحالي</span>
              <div className="flex items-center gap-2">
                <span className="text-4xl font-black text-primary">{(profile?.balance || 0).toLocaleString()}</span>
                <ThreeDIcon icon={Star} size={24} color="primary" />
              </div>
            </div>
            <div className="w-12 h-12 bg-primary/10 rounded-2xl flex items-center justify-center backdrop-blur-md">
              <ThreeDIcon icon={CreditCard} size={24} color="primary" />
            </div>
          </div>

          <div className="flex items-center justify-between relative z-10">
            <div className="flex flex-col">
              <span className="text-primary/40 text-[10px] font-bold">رقم المحفظة</span>
              <span className="text-primary/80 font-mono text-sm tracking-widest">**** **** {user?.uid.slice(-4) || '0000'}</span>
            </div>
            <button 
              onClick={() => setShowRecharge(true)}
              className="bg-primary text-accent px-6 py-3 rounded-2xl font-black shadow-xl shadow-black/10 active:scale-95 transition-transform"
            >
              شحن الرصيد
            </button>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="px-6 mb-8 grid grid-cols-2 gap-4">
        <div 
          onClick={handleWatchAd}
          className="bg-white/5 p-4 rounded-3xl border border-white/10 flex items-center gap-4 group cursor-pointer hover:bg-white/10 transition-colors"
        >
          <div className="w-12 h-12 bg-green-500/20 rounded-2xl flex items-center justify-center text-green-400 group-hover:scale-110 transition-transform">
            <ThreeDIcon icon={PlayCircle} size={24} color="success" />
          </div>
          <div>
            <h4 className="text-sm font-bold">نقاط مجانية</h4>
            <p className="text-[10px] text-white/40">شاهد إعلان واحصل على 100 نقطة</p>
          </div>
        </div>
        <div className="bg-white/5 p-4 rounded-3xl border border-white/10 flex items-center gap-4 group cursor-pointer hover:bg-white/10 transition-colors">
          <div className="w-12 h-12 bg-blue-500/20 rounded-2xl flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform">
            <ThreeDIcon icon={Zap} size={24} color="info" />
          </div>
          <div>
            <h4 className="text-sm font-bold">تحويل نقاط</h4>
            <p className="text-[10px] text-white/40">حول نقاطك لأصدقائك</p>
          </div>
        </div>
      </div>

      {/* Transactions List */}
      <div className="flex-1 bg-white/[0.02] rounded-t-[3rem] p-8 overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-black">العمليات الأخيرة</h3>
          <button className="text-accent text-xs font-bold">عرض الكل</button>
        </div>

        <div className="space-y-4">
          {transactions.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
              <div className="flex items-center gap-4">
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center",
                  tx.type === 'recharge' ? "bg-green-500/20 text-green-400" : 
                  tx.type === 'gift' ? "bg-red-500/20 text-red-400" : "bg-accent/20 text-accent"
                )}>
                  {tx.type === 'recharge' ? <ThreeDIcon icon={ArrowDownLeft} size={24} color="success" /> : 
                   tx.type === 'gift' ? <ThreeDIcon icon={ArrowUpRight} size={24} color="error" /> : <ThreeDIcon icon={Gift} size={24} color="accent" />}
                </div>
                <div>
                  <h4 className="text-sm font-bold">{tx.title}</h4>
                  <p className="text-[10px] text-white/40">{tx.date}</p>
                </div>
              </div>
              <div className="flex flex-col items-end">
                <div className={cn(
                  "flex items-center gap-1 font-black",
                  tx.amount > 0 ? "text-green-400" : "text-red-400"
                )}>
                  <span>{tx.amount > 0 ? '+' : ''}{tx.amount.toLocaleString()}</span>
                  <ThreeDIcon icon={Star} size={12} color={tx.amount > 0 ? "success" : "error"} />
                </div>
                <span className="text-[8px] text-white/20 uppercase tracking-widest">{tx.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recharge Modal */}
      <AnimatePresence>
        {showRecharge && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowRecharge(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-md z-[110]"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="fixed bottom-0 inset-x-0 bg-[#1A1A2E] rounded-t-[3rem] p-8 z-[120]"
            >
              <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-8" />
              <h2 className="text-2xl font-black mb-8 text-center">اختر باقة الشحن</h2>
              
              <div className="grid grid-cols-2 gap-4 mb-8">
                {[
                  { points: 1000, price: '1.99$' },
                  { points: 5000, price: '8.99$', popular: true },
                  { points: 10000, price: '15.99$' },
                  { points: 50000, price: '69.99$' },
                ].map((pkg, i) => (
                  <button 
                    key={i}
                    onClick={() => handleRecharge(pkg)}
                    disabled={isProcessing}
                    className={cn(
                      "relative p-6 rounded-3xl border transition-all active:scale-95",
                      pkg.popular ? "bg-accent/10 border-accent shadow-lg shadow-accent/10" : "bg-white/5 border-white/10",
                      isProcessing && "opacity-50 cursor-not-allowed"
                    )}
                  >
                    {pkg.popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent text-primary text-[8px] font-black px-3 py-1 rounded-full uppercase tracking-widest">
                        الأكثر مبيعاً
                      </div>
                    )}
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex items-center gap-2 text-accent">
                        <span className="text-xl font-black">{pkg.points.toLocaleString()}</span>
                        <ThreeDIcon icon={Star} size={20} color="accent" />
                      </div>
                      <span className="text-sm font-bold text-white/60">{pkg.price}</span>
                    </div>
                  </button>
                ))}
              </div>

              <div className="bg-white/5 p-6 rounded-3xl border border-white/10 flex items-center gap-4 mb-8">
                <ThreeDIcon icon={ShieldCheck} size={24} color="success" />
                <p className="text-xs text-white/60 leading-relaxed">
                  جميع عمليات الشحن تتم عبر بوابات دفع آمنة ومشفرة بالكامل لضمان حماية بياناتك البنكية.
                </p>
              </div>

              <button 
                onClick={() => setShowRecharge(false)}
                className="w-full bg-accent text-primary py-5 rounded-2xl font-black shadow-xl shadow-accent/20"
              >
                تأكيد الشراء
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
