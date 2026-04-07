import React from 'react';
import { Box, Star, Send, ArrowRight, CheckCircle2, Clock, ShieldCheck, Palette, Type } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { useFirebase } from '../../FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { collection, addDoc, serverTimestamp, runTransaction, doc, query, where, orderBy, getDocs } from 'firebase/firestore';

interface Template {
  id: string;
  name: string;
  image: string;
  price: number;
  color: string;
}

const templates: Template[] = [
  { id: '3d-gold', name: 'الذهبي الملكي', image: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=400&h=300&fit=crop', price: 5000, color: 'from-yellow-400 to-yellow-600' },
  { id: '3d-neon', name: 'النيون المتوهج', image: 'https://images.unsplash.com/photo-1550684847-75bdda21cc95?w=400&h=300&fit=crop', price: 3000, color: 'from-cyan-400 to-blue-600' },
  { id: '3d-silver', name: 'الفضي اللامع', image: 'https://images.unsplash.com/photo-1550684848-86a5d8727436?w=400&h=300&fit=crop', price: 8000, color: 'from-gray-400 to-gray-600' },
  { id: 'fire', name: 'الناري المتحرك', image: 'https://images.unsplash.com/photo-1550684847-d5462079967d?w=400&h=300&fit=crop', price: 4000, color: 'from-red-400 to-orange-600' },
];

export default function Xara3D({ onBack }: { onBack: () => void }) {
  const { profile, user } = useFirebase();
  const [activeView, setActiveView] = React.useState<'request' | 'my-requests'>('request');
  const [selectedTemplate, setSelectedTemplate] = React.useState<Template | null>(null);
  const [name, setName] = React.useState('');
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [myRequests, setMyRequests] = React.useState<any[]>([]);

  // Fetch user requests
  React.useEffect(() => {
    if (!user || activeView !== 'my-requests') return;

    const fetchRequests = async () => {
      try {
        const q = query(
          collection(db, 'xara3d_requests'),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc')
        );
        const snapshot = await getDocs(q);
        const requests = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setMyRequests(requests);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, 'xara3d_requests');
      }
    };

    fetchRequests();
  }, [user, activeView]);

  const handleSubmit = async () => {
    if (!name || !selectedTemplate || !user || !profile) return;
    
    if (profile.balance < selectedTemplate.price) {
      alert('رصيدك غير كافٍ لإتمام هذه العملية');
      return;
    }

    setIsProcessing(true);
    try {
      await runTransaction(db, async (transaction) => {
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await transaction.get(userRef);
        
        if (!userDoc.exists()) throw new Error("User does not exist!");
        
        const newBalance = (userDoc.data().balance || 0) - selectedTemplate.price;
        transaction.update(userRef, { balance: newBalance });
        
        const requestRef = doc(collection(db, 'xara3d_requests'));
        transaction.set(requestRef, {
          userId: user.uid,
          requestedName: name,
          templateId: selectedTemplate.id,
          templateName: selectedTemplate.name,
          status: 'pending',
          createdAt: serverTimestamp()
        });

        const txRef = doc(collection(db, 'transactions'));
        transaction.set(txRef, {
          userId: user.uid,
          type: 'purchase',
          amount: -selectedTemplate.price,
          title: `طلب اسم 3D: ${name}`,
          timestamp: serverTimestamp()
        });
      });

      setIsSubmitted(true);
      setTimeout(() => {
        setIsSubmitted(false);
        setActiveView('my-requests');
      }, 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'xara3d_requests');
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'text-green-400 bg-green-400/10';
      case 'rejected': return 'text-red-400 bg-red-400/10';
      default: return 'text-yellow-400 bg-yellow-400/10';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'approved': return 'تمت الموافقة';
      case 'rejected': return 'مرفوض';
      default: return 'قيد المراجعة';
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0F0F1A] text-white font-sans rtl">
      {/* Header */}
      <header className="px-6 py-6 flex items-center justify-between">
        <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-full transition-colors">
          <ThreeDIcon icon={ArrowRight} size={24} color="white" />
        </button>
        <h1 className="text-xl font-bold text-accent">تخصيص الاسم 3D</h1>
        <div className="flex items-center gap-2 bg-accent/20 px-3 py-1 rounded-full border border-accent/30">
          <span className="text-sm font-bold text-accent">{(profile?.balance || 0).toLocaleString()}</span>
          <ThreeDIcon icon={Star} size={16} color="accent" />
        </div>
      </header>

      {/* Tabs */}
      <div className="px-6 mb-6">
        <div className="flex items-center bg-white/5 p-1 rounded-2xl border border-white/10">
          <button 
            onClick={() => setActiveView('request')}
            className={cn(
              "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
              activeView === 'request' ? "bg-accent text-primary shadow-lg" : "text-white/40 hover:text-white"
            )}
          >
            طلب جديد
          </button>
          <button 
            onClick={() => setActiveView('my-requests')}
            className={cn(
              "flex-1 py-3 rounded-xl text-sm font-bold transition-all",
              activeView === 'my-requests' ? "bg-accent text-primary shadow-lg" : "text-white/40 hover:text-white"
            )}
          >
            طلباتي
          </button>
        </div>
      </div>

      {activeView === 'request' ? (
        <>
          {/* Info Card */}
          <div className="px-6 mb-8">
            <div className="bg-gradient-to-br from-purple-600/20 to-blue-600/20 p-6 rounded-[2.5rem] border border-white/10 flex items-center gap-4">
              <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-md">
                <ThreeDIcon icon={Box} size={32} color="accent" />
              </div>
              <div>
                <h3 className="font-bold text-lg mb-1">تميز بحضورك</h3>
                <p className="text-xs text-white/60 leading-relaxed">
                  اختر قالبك المفضل، أرسل طلبك، وسيقوم فريق الدعم بتفعيل اسمك المتحرك خلال 24 ساعة.
                </p>
              </div>
            </div>
          </div>

          {/* Main Form */}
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
                  placeholder="أدخل الاسم الذي تريد تحويله لـ 3D"
                  className="w-full bg-white/5 border border-white/10 rounded-2xl py-5 px-8 focus:outline-none focus:border-accent transition-colors text-lg font-bold"
                />
              </section>

              {/* Template Selection */}
              <section>
                <h4 className="text-sm font-bold text-white/40 mb-4 mr-2 flex items-center gap-2">
                  <ThreeDIcon icon={Palette} size={14} color="white" />
                  <span>اختر القالب</span>
                </h4>
                <div className="grid grid-cols-2 gap-4">
                  {templates.map((template) => (
                    <button 
                      key={template.id}
                      onClick={() => setSelectedTemplate(template)}
                      className={cn(
                        "relative p-4 rounded-3xl border transition-all active:scale-95 text-right group",
                        selectedTemplate?.id === template.id ? "bg-accent/10 border-accent shadow-lg shadow-accent/10" : "bg-white/5 border-white/10"
                      )}
                    >
                      <div className="aspect-video rounded-2xl overflow-hidden mb-3">
                        <img src={template.image || undefined} alt={template.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                      </div>
                      <h5 className="font-bold text-xs mb-2">{template.name}</h5>
                      <div className="flex items-center gap-1 text-accent">
                        <span className="text-xs font-black">{template.price.toLocaleString()}</span>
                        <ThreeDIcon icon={Star} size={12} color="accent" />
                      </div>
                      {selectedTemplate?.id === template.id && (
                        <div className="absolute top-2 right-2 w-6 h-6 bg-accent rounded-full flex items-center justify-center text-primary">
                          <ThreeDIcon icon={CheckCircle2} size={16} color="primary" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </section>

              {/* Features */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex items-center gap-3">
                  <ThreeDIcon icon={Clock} size={20} color="info" />
                  <div>
                    <p className="text-[10px] text-white/40">وقت التفعيل</p>
                    <p className="text-xs font-bold">خلال 24 ساعة</p>
                  </div>
                </div>
                <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex items-center gap-3">
                  <ThreeDIcon icon={ShieldCheck} size={20} color="success" />
                  <div>
                    <p className="text-[10px] text-white/40">الحالة</p>
                    <p className="text-xs font-bold">مضمون 100%</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="p-6 bg-gradient-to-t from-black to-transparent">
            <button 
              onClick={handleSubmit}
              disabled={!name || !selectedTemplate || isProcessing}
              className={cn(
                "w-full py-5 rounded-2xl font-black shadow-xl transition-all flex items-center justify-center gap-3",
                (!name || !selectedTemplate || isProcessing) ? "bg-white/5 text-white/20 cursor-not-allowed" : "bg-accent text-primary shadow-accent/20 active:scale-95"
              )}
            >
              <ThreeDIcon icon={Send} size={20} color={(!name || !selectedTemplate || isProcessing) ? "white" : "primary"} className="rotate-[-90deg]" />
              <span>{isProcessing ? 'جاري الإرسال...' : 'إرسال الطلب للموافقة'}</span>
            </button>
          </div>
        </>
      ) : (
        /* My Requests View */
        <div className="flex-1 overflow-y-auto px-6 pb-24">
          {myRequests.length > 0 ? (
            <div className="space-y-4">
              {myRequests.map((req) => (
                <div key={req.id} className="bg-white/5 border border-white/10 p-5 rounded-3xl flex items-center justify-between group hover:bg-white/10 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-accent/10 rounded-2xl flex items-center justify-center">
                      <ThreeDIcon icon={Box} size={24} color="accent" />
                    </div>
                    <div>
                      <h4 className="font-bold text-white mb-1">{req.requestedName}</h4>
                      <p className="text-[10px] text-white/40">{req.templateName || 'قالب 3D'}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={cn("px-3 py-1 rounded-full text-[10px] font-bold", getStatusColor(req.status))}>
                      {getStatusText(req.status)}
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
              <p>لا توجد طلبات سابقة</p>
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
            <h2 className="text-2xl font-black mb-2">تم إرسال طلبك بنجاح!</h2>
            <p className="text-white/60 leading-relaxed max-w-xs">
              سيقوم فريق الدعم بمراجعة طلبك وتفعيل اسمك الـ 3D خلال 24 ساعة كحد أقصى.
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
