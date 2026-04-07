import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, MessageSquare, Send, Phone, Mail, HelpCircle, CheckCircle } from 'lucide-react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { useFirebase } from '../../FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { collection, addDoc, serverTimestamp, query, where, orderBy, onSnapshot } from 'firebase/firestore';

export default function Support({ onBack }: { onBack: () => void }) {
  const { profile, user } = useFirebase();
  const [subject, setSubject] = React.useState('');
  const [message, setMessage] = React.useState('');
  const [isSending, setIsSending] = React.useState(false);
  const [status, setStatus] = React.useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [myTickets, setMyTickets] = React.useState<any[]>([]);

  React.useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'support_tickets'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMyTickets(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !subject || !message) return;

    setIsSending(true);
    try {
      await addDoc(collection(db, 'support_tickets'), {
        userId: user.uid,
        userName: profile.displayName || 'مستخدم',
        userEmail: user.email,
        subject,
        message,
        status: 'open',
        createdAt: serverTimestamp()
      });

      setStatus({ type: 'success', text: 'تم إرسال رسالتك بنجاح! سيرد عليك فريق الدعم قريباً.' });
      setSubject('');
      setMessage('');
      setTimeout(() => setStatus(null), 5000);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'support_tickets');
      setStatus({ type: 'error', text: 'حدث خطأ أثناء إرسال الرسالة. يرجى المحاولة مرة أخرى.' });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="h-full bg-[#0F0F1A] text-white font-sans rtl flex flex-col">
      {/* Header */}
      <header className="px-6 py-6 flex items-center justify-between border-b border-white/5">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-full transition-colors">
            <ThreeDIcon icon={ChevronLeft} size={24} color="white" className="rotate-180" />
          </button>
          <h1 className="text-xl font-black">الدعم الفني</h1>
        </div>
        <div className="w-10 h-10 bg-accent/20 rounded-xl flex items-center justify-center text-accent">
          <ThreeDIcon icon={HelpCircle} size={24} color="accent" />
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        {/* Status Message */}
        <AnimatePresence>
          {status && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={cn(
                "p-4 rounded-2xl text-center font-bold text-sm",
                status.type === 'success' ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"
              )}
            >
              {status.text}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Contact Info Cards */}
        <div className="grid grid-cols-1 gap-4">
          <div className="bg-white/5 p-6 rounded-[2rem] border border-white/5 flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-500/20 rounded-2xl flex items-center justify-center text-blue-500">
              <ThreeDIcon icon={Phone} size={24} color="info" />
            </div>
            <div>
              <p className="text-xs text-white/40 font-bold uppercase tracking-widest">اتصل بنا</p>
              <p className="text-lg font-black">+212 600-000000</p>
            </div>
          </div>
          <div className="bg-white/5 p-6 rounded-[2rem] border border-white/5 flex items-center gap-4">
            <div className="w-12 h-12 bg-accent/20 rounded-2xl flex items-center justify-center text-accent">
              <ThreeDIcon icon={Mail} size={24} color="accent" />
            </div>
            <div>
              <p className="text-xs text-white/40 font-bold uppercase tracking-widest">البريد الإلكتروني</p>
              <p className="text-lg font-black">support@yono.com</p>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="bg-white/5 p-8 rounded-[2.5rem] border border-white/5 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-accent/10 rounded-xl flex items-center justify-center text-accent">
              <ThreeDIcon icon={MessageSquare} size={20} color="accent" />
            </div>
            <h3 className="text-xl font-black">أرسل لنا رسالة</h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-bold text-white/40 mb-2 block mr-2">الموضوع</label>
              <input 
                type="text" 
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="ما هو موضوع استفسارك؟"
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-accent transition-colors"
                required
              />
            </div>
            <div>
              <label className="text-xs font-bold text-white/40 mb-2 block mr-2">الرسالة</label>
              <textarea 
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="اشرح لنا مشكلتك أو استفسارك بالتفصيل..."
                rows={5}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-accent transition-colors resize-none"
                required
              />
            </div>
            
            <button 
              type="submit"
              disabled={isSending || !subject || !message}
              className={cn(
                "w-full bg-accent text-primary py-5 rounded-2xl font-black shadow-xl shadow-accent/20 flex items-center justify-center gap-3 transition-all active:scale-95",
                (isSending || !subject || !message) && "opacity-50 cursor-not-allowed"
              )}
            >
              {isSending ? (
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <ThreeDIcon icon={Send} size={20} color="primary" />
                  إرسال الرسالة
                </>
              )}
            </button>
          </form>
        </div>

        {/* My Tickets */}
        {myTickets.length > 0 && (
          <div className="space-y-4">
            <h3 className="text-xl font-black mr-2">رسائلي السابقة</h3>
            <div className="space-y-4">
              {myTickets.map((ticket) => (
                <div key={ticket.id} className="bg-white/5 p-6 rounded-[2rem] border border-white/5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-sm">{ticket.subject}</span>
                    <span className={cn(
                      "text-[10px] px-3 py-1 rounded-full font-black uppercase",
                      ticket.status === 'open' ? "bg-blue-500/20 text-blue-400" : 
                      ticket.status === 'replied' ? "bg-green-500/20 text-green-400" : "bg-gray-500/20 text-gray-400"
                    )}>
                      {ticket.status === 'open' ? 'قيد الانتظار' : 
                       ticket.status === 'replied' ? 'تم الرد' : 'مغلقة'}
                    </span>
                  </div>
                  <p className="text-xs text-white/60 leading-relaxed">{ticket.message}</p>
                  {ticket.reply && (
                    <div className="bg-accent/10 p-4 rounded-2xl border border-accent/20 space-y-2">
                      <div className="flex items-center gap-2 text-accent">
                        <ThreeDIcon icon={CheckCircle} size={14} color="accent" />
                        <span className="text-[10px] font-black uppercase">رد الدعم الفني:</span>
                      </div>
                      <p className="text-xs text-accent leading-relaxed">{ticket.reply}</p>
                    </div>
                  )}
                  <div className="text-[10px] text-white/20 text-left">
                    {ticket.createdAt?.seconds ? new Date(ticket.createdAt.seconds * 1000).toLocaleString('ar-EG') : 'جاري الإرسال...'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* FAQ Preview */}
        <div className="space-y-4 pb-12">
          <h4 className="text-sm font-black text-white/40 uppercase tracking-widest mr-2">الأسئلة الشائعة</h4>
          <div className="space-y-3">
            <FAQItem question="كيف يمكنني شحن رصيدي؟" answer="يمكنك شحن رصيدك من خلال قسم المحفظة واختيار طريقة الدفع المناسبة لك." />
            <FAQItem question="كيف أحصل على رتبة VIP؟" answer="يمكنك طلب رتبة VIP من خلال متجر الرتب أو التواصل مع الإدارة مباشرة." />
            <FAQItem question="نسيت كلمة المرور الخاصة بي" answer="استخدم خيار 'نسيت كلمة المرور' في صفحة تسجيل الدخول لاستعادتها عبر البريد الإلكتروني." />
          </div>
        </div>
      </div>
    </div>
  );
}

function FAQItem({ question, answer }: { question: string, answer: string }) {
  const [isOpen, setIsOpen] = React.useState(false);
  return (
    <div className="bg-white/5 rounded-2xl border border-white/5 overflow-hidden">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-4 flex items-center justify-between text-right"
      >
        <span className="font-bold text-sm">{question}</span>
        <ThreeDIcon icon={HelpCircle} size={16} color={isOpen ? "accent" : "white"} className={cn("transition-transform", isOpen && "rotate-180")} />
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-4 pb-4 text-xs text-white/40 leading-relaxed"
          >
            {answer}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
