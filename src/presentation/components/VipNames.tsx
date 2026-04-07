import React from 'react';
import { Crown, Star, ArrowRight, CheckCircle2, Clock, Palette, Type, Sparkles, Wand2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { useFirebase } from '../../FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { collection, addDoc, serverTimestamp, runTransaction, doc, query, where, orderBy, getDocs, updateDoc } from 'firebase/firestore';
import { NAME_STYLES, RoomRole } from '../../types';

interface VipName {
  id: string;
  name: string;
  price: number;
  color: string;
  preview: string;
}

const vipNames: VipName[] = [
  { id: '1', name: 'الاسم الملكي الذهبي', price: 15000, color: 'from-yellow-400 to-yellow-600', preview: '👑 [الاسم] 👑' },
  { id: '2', name: 'الاسم الماسي الفاخر', price: 25000, color: 'from-purple-400 to-pink-600', preview: '💎 [الاسم] 💎' },
  { id: '3', name: 'الاسم النيوني المتوهج', price: 10000, color: 'from-cyan-400 to-blue-600', preview: '✨ [الاسم] ✨' },
  { id: '4', name: 'الاسم الناري المتحرك', price: 12000, color: 'from-red-400 to-orange-600', preview: '🔥 [الاسم] 🔥' },
  { id: '5', name: 'الاسم البرونزي', price: 5000, color: 'from-amber-600 to-amber-800', preview: '🥉 [الاسم] 🥉' },
];

const vipFrames = [
  { id: 'f1', name: 'إطار ذهبي', price: 8000, preview: 'https://i.imgur.com/gold-frame.png' },
  { id: 'f2', name: 'إطار ماسي', price: 12000, preview: 'https://i.imgur.com/diamond-frame.png' },
];

const vipEntrances = [
  { id: 'e1', name: 'دخول ملكي', price: 20000, preview: '👑' },
  { id: 'e2', name: 'دخول ناري', price: 15000, preview: '🔥' },
];

export default function VipNames({ onBack }: { onBack: () => void }) {
  const { profile, user } = useFirebase();
  const [activeView, setActiveView] = React.useState<'shop' | 'styles' | 'my-purchases'>('shop');
  const [selectedVip, setSelectedVip] = React.useState<VipName | null>(null);
  const [name, setName] = React.useState('');
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [myPurchases, setMyPurchases] = React.useState<any[]>([]);
  const [selectedStyle, setSelectedStyle] = React.useState(profile?.nameStyle || 'default');

  const isVipOrAdmin = profile?.isVip || 
    profile?.roomRole === RoomRole.WONER || 
    profile?.roomRole === RoomRole.CHATMASTER || 
    profile?.roomRole === RoomRole.SUPERADMIN;

  React.useEffect(() => {
    if (!user || activeView !== 'my-purchases') return;

    const fetchPurchases = async () => {
      try {
        const q = query(
          collection(db, 'vip_name_requests'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(q);
        const purchases = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setMyPurchases(purchases);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'vip_name_requests');
      }
    };

    fetchPurchases();
  }, [user, activeView]);

  const handleApplyStyle = async (styleClass: string) => {
    if (!user || !isVipOrAdmin) return;
    
    setIsProcessing(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        nameStyle: styleClass
      });
      setSelectedStyle(styleClass);
      setNotification('تم تطبيق ستايل الاسم بنجاح');
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'users');
    } finally {
      setIsProcessing(false);
    }
  };

  const [notification, setNotification] = React.useState<string | null>(null);

  const handlePurchase = async () => {
    if (!name || !selectedVip || !user || !profile) return;
    
    if (profile.balance < selectedVip.price) {
      alert('رصيدك غير كافٍ لإتمام هذه العملية');
      return;
    }

    setIsProcessing(true);
    try {
      await runTransaction(db, async (transaction) => {
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await transaction.get(userRef);
        
        if (!userDoc.exists()) throw new Error("User does not exist!");
        
        const newBalance = (userDoc.data().balance || 0) - selectedVip.price;
        transaction.update(userRef, { balance: newBalance });
        
        const requestRef = doc(collection(db, 'vip_name_requests'));
        transaction.set(requestRef, {
          userId: user.uid,
          requestedName: name,
          vipTypeId: selectedVip.id,
          vipTypeName: selectedVip.name,
          status: 'pending',
          createdAt: serverTimestamp()
        });

        const txRef = doc(collection(db, 'transactions'));
        transaction.set(txRef, {
          userId: user.uid,
          type: 'purchase',
          amount: -selectedVip.price,
          title: `شراء اسم VIP: ${name}`,
          timestamp: serverTimestamp()
        });
      });

      setIsSubmitted(true);
      setTimeout(() => {
        setIsSubmitted(false);
        setActiveView('my-purchases');
      }, 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'vip_name_requests');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0F0F1A] text-white font-sans rtl">
      {/* Header */}
      <header className="px-6 py-6 flex items-center justify-between">
        <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-full transition-colors">
          <ThreeDIcon icon={ArrowRight} size={24} color="white" />
        </button>
        <h1 className="text-xl font-bold text-accent">متجر أسماء VIP</h1>
        <div className="flex items-center gap-2 bg-accent/20 px-3 py-1 rounded-full border border-accent/30">
          <span className="text-sm font-bold text-accent">{(profile?.balance || 0).toLocaleString()}</span>
          <ThreeDIcon icon={Star} size={16} color="accent" />
        </div>
      </header>

      {/* Notification */}
      <AnimatePresence>
        {notification && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-24 left-6 right-6 bg-accent text-primary px-4 py-3 rounded-2xl font-black text-xs text-center shadow-2xl z-[160]"
          >
            {notification}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Tabs */}
      <div className="px-6 mb-6">
        <div className="flex items-center bg-white/5 p-1 rounded-2xl border border-white/10">
          <button 
            onClick={() => setActiveView('shop')}
            className={cn(
              "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
              activeView === 'shop' ? "bg-accent text-primary shadow-lg" : "text-white/40 hover:text-white"
            )}
          >
            المتجر
          </button>
          <button 
            onClick={() => setActiveView('styles')}
            className={cn(
              "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
              activeView === 'styles' ? "bg-accent text-primary shadow-lg" : "text-white/40 hover:text-white"
            )}
          >
            الستايلات
          </button>
          <button 
            onClick={() => setActiveView('my-purchases')}
            className={cn(
              "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
              activeView === 'my-purchases' ? "bg-accent text-primary shadow-lg" : "text-white/40 hover:text-white"
            )}
          >
            مشترياتي
          </button>
        </div>
      </div>

      {activeView === 'shop' ? (
        <>
          {/* Info Card */}
          <div className="px-6 mb-8">
            <div className="bg-gradient-to-br from-yellow-600/20 to-orange-600/20 p-6 rounded-[2.5rem] border border-white/10 flex items-center gap-4">
              <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-md">
                <ThreeDIcon icon={Crown} size={32} color="accent" />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">كن متميزاً</h3>
                <p className="text-xs text-white/60 leading-relaxed">
                  احصل على اسم VIP فريد يميزك في جميع الغرف والدردشات.
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 pb-24">
            <div className="space-y-8">
              {/* Name Input */}
              <section>
                <h4 className="text-sm font-bold text-white/40 mb-4 mr-2 flex items-center gap-2">
                  <ThreeDIcon icon={Type} size={14} color="white" />
                  <span>الاسم المطلوب</span>
                </h4>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="أدخل الاسم الذي تريد تمييزه"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 px-8 focus:outline-none focus:border-accent transition-colors text-lg font-bold"
                />
              </section>

              {/* VIP Selection */}
              <section>
                <h4 className="text-sm font-bold text-white/40 mb-4 mr-2 flex items-center gap-2">
                  <ThreeDIcon icon={Palette} size={14} color="white" />
                  <span>اختر نوع التميز</span>
                </h4>
                <div className="grid grid-cols-1 gap-4">
                  {vipNames.map((vip) => (
                    <button 
                      key={vip.id}
                      onClick={() => setSelectedVip(vip)}
                      className={cn(
                        "relative p-6 rounded-3xl border transition-all active:scale-95 text-right group flex items-center justify-between",
                        selectedVip?.id === vip.id ? "bg-accent/10 border-accent shadow-lg shadow-accent/10" : "bg-white/5 border-white/10"
                      )}
                    >
                      <div className="flex-1">
                        <h5 className="font-bold text-sm mb-1">{vip.name}</h5>
                        <div className={cn("text-lg font-black bg-gradient-to-r bg-clip-text text-transparent", vip.color)}>
                          {vip.preview.replace('[الاسم]', name || 'اسمك')}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <div className="flex items-center gap-1 text-accent">
                          <span className="text-sm font-black">{vip.price.toLocaleString()}</span>
                          <ThreeDIcon icon={Star} size={14} color="accent" />
                        </div>
                        {selectedVip?.id === vip.id && (
                          <div className="w-6 h-6 bg-accent rounded-full flex items-center justify-center text-primary">
                            <ThreeDIcon icon={CheckCircle2} size={16} color="primary" />
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              {/* Frames Selection */}
              <section>
                <h4 className="text-sm font-bold text-white/40 mb-4 mr-2 flex items-center gap-2">
                  <ThreeDIcon icon={Palette} size={14} color="white" />
                  <span>الإطارات</span>
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  {vipFrames.map((frame) => (
                    <button key={frame.id} className="bg-white/5 p-4 rounded-2xl border border-white/10 flex flex-col items-center gap-2">
                      <img src={frame.preview} alt={frame.name} className="w-16 h-16 object-contain" />
                      <span className="text-xs font-bold">{frame.name}</span>
                      <span className="text-xs text-accent">{frame.price.toLocaleString()}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Entrances Selection */}
              <section>
                <h4 className="text-sm font-bold text-white/40 mb-4 mr-2 flex items-center gap-2">
                  <ThreeDIcon icon={Sparkles} size={14} color="white" />
                  <span>الدخوليات</span>
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  {vipEntrances.map((entrance) => (
                    <button key={entrance.id} className="bg-white/5 p-4 rounded-2xl border border-white/10 flex flex-col items-center gap-2">
                      <span className="text-3xl">{entrance.preview}</span>
                      <span className="text-xs font-bold">{entrance.name}</span>
                      <span className="text-xs text-accent">{entrance.price.toLocaleString()}</span>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>

          {/* Submit Button */}
          <div className="p-6 bg-gradient-to-t from-black to-transparent">
            <button 
              onClick={handlePurchase}
              disabled={!name || !selectedVip || isProcessing}
              className={cn(
                "w-full py-5 rounded-2xl font-black shadow-xl transition-all flex items-center justify-center gap-3",
                (!name || !selectedVip || isProcessing) ? "bg-white/5 text-white/20 cursor-not-allowed" : "bg-accent text-primary shadow-accent/20 active:scale-95"
              )}
            >
              <ThreeDIcon icon={Sparkles} size={20} color={(!name || !selectedVip || isProcessing) ? "white" : "primary"} />
              <span>{isProcessing ? 'جاري المعالجة...' : 'تفعيل اسم VIP الآن'}</span>
            </button>
          </div>
        </>
      ) : activeView === 'styles' ? (
        /* Name Styles View */
        <div className="flex-1 overflow-y-auto px-6 pb-24">
          <div className="bg-accent/10 border border-accent/20 p-6 rounded-[2.5rem] mb-8 flex items-center gap-4">
            <div className="w-16 h-16 bg-accent/20 rounded-2xl flex items-center justify-center">
              <ThreeDIcon icon={Wand2} size={32} color="accent" />
            </div>
            <div>
              <h3 className="font-bold text-lg mb-1">ستايلات الأسماء</h3>
              <p className="text-xs text-white/60 leading-relaxed">
                {isVipOrAdmin ? 'اختر الستايل الذي يناسب شخصيتك' : 'هذه الميزة متاحة فقط لأعضاء VIP والمشرفين'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {NAME_STYLES.map((style) => (
              <button 
                key={style.id}
                disabled={!isVipOrAdmin || isProcessing}
                onClick={() => handleApplyStyle(style.class)}
                className={cn(
                  "relative p-6 rounded-3xl border transition-all active:scale-95 text-right group flex items-center justify-between",
                  selectedStyle === style.class ? "bg-accent/10 border-accent shadow-lg shadow-accent/10" : "bg-white/5 border-white/10",
                  !isVipOrAdmin && "opacity-50 grayscale cursor-not-allowed"
                )}
              >
                <div className="flex-1">
                  <h5 className="font-bold text-sm mb-2 text-white/40">{style.name}</h5>
                  <div className={cn("text-xl font-black", style.class)}>
                    {profile?.displayName || 'اسم المستخدم'}
                  </div>
                </div>
                {selectedStyle === style.class && (
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center text-primary shadow-lg shadow-accent/20">
                    <ThreeDIcon icon={CheckCircle2} size={20} color="primary" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      ) : (
        /* My Purchases View */
        <div className="flex-1 overflow-y-auto px-6 pb-24">
          {myPurchases.length > 0 ? (
            <div className="space-y-4">
              {myPurchases.map((req) => (
                <div key={req.id} className="bg-white/5 border border-white/10 p-5 rounded-3xl flex items-center justify-between group hover:bg-white/10 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-accent/10 rounded-2xl flex items-center justify-center">
                      <ThreeDIcon icon={Crown} size={24} color="accent" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white mb-1">{req.requestedName}</h4>
                      <p className="text-[10px] text-white/40">{req.vipTypeName}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold",
                      req.status === 'approved' ? 'text-green-400 bg-green-400/10' : 'text-yellow-400 bg-yellow-400/10'
                    )}>
                      {req.status === 'approved' ? 'مفعل' : 'قيد المراجعة'}
                    </span>
                    <span className="text-[10px] text-white/20">
                      {req.createdAt?.toDate ? req.createdAt.toDate().toLocaleDateString('ar-EG') : ''}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-white/20">
              <ThreeDIcon icon={Clock} size={48} color="white" className="mb-4 opacity-20" />
              <p>لا توجد مشتريات سابقة</p>
            </div>
          )}
        </div>
      )}

      {/* Success Overlay */}
      <AnimatePresence>
        {isSubmitted && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-xl flex flex-col items-center justify-center p-8 text-center"
          >
            <motion.div 
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mb-6 shadow-2xl shadow-green-500/20"
            >
              <ThreeDIcon icon={CheckCircle2} size={48} color="white" />
            </motion.div>
            <h2 className="text-2xl font-black mb-2">تم الشراء بنجاح!</h2>
            <p className="text-white/60 leading-relaxed max-w-xs">
              سيتم تفعيل اسم الـ VIP الخاص بك خلال 24 ساعة بعد مراجعة الطلب.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
