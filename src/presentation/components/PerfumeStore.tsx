import React from 'react';
import { ShoppingBag, Star, Truck, ArrowRight, Package, ShieldCheck, CheckCircle, XCircle, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { useFirebase } from '../../FirebaseContext';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { collection, addDoc, serverTimestamp, runTransaction, doc, query, where, orderBy, onSnapshot } from 'firebase/firestore';

interface Perfume {
  id: string;
  name: string;
  brand: string;
  price: number;
  image: string;
  description: string;
  rating: number;
  reviews: number;
}

const perfumes: Perfume[] = [
  {
    id: '1',
    name: 'Royal Oud',
    brand: 'Exclusive Collection',
    price: 50000,
    image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=400&h=500&fit=crop',
    description: 'عطر ملكي فاخر برائحة العود الكمبودي النادر، يمنحك هيبة لا تقاوم.',
    rating: 4.9,
    reviews: 128
  },
  {
    id: '2',
    name: 'Desert Rose',
    brand: 'Exclusive Collection',
    price: 35000,
    image: 'https://images.unsplash.com/photo-1594035910387-fea47794261f?w=400&h=500&fit=crop',
    description: 'مزيج ساحر من الورد الطائفي والمسك الأبيض، يعكس جمال الصحراء.',
    rating: 4.8,
    reviews: 95
  },
  {
    id: '3',
    name: 'Midnight Musk',
    brand: 'Exclusive Collection',
    price: 42000,
    image: 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=400&h=500&fit=crop',
    description: 'عطر ليلي غامض وجذاب، يجمع بين المسك الأسود والعنبر.',
    rating: 4.7,
    reviews: 112
  },
  {
    id: '4',
    name: 'Golden Amber',
    brand: 'Exclusive Collection',
    price: 48000,
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=400&h=500&fit=crop',
    description: 'دفء العنبر الذهبي مع لمسات من الفانيليا والزعفران.',
    rating: 4.9,
    reviews: 84
  }
];

export default function PerfumeStore({ onBack }: { onBack: () => void }) {
  const { profile, user } = useFirebase();
  const [activeTab, setActiveTab] = React.useState<'store' | 'orders'>('store');
  const [myOrders, setMyOrders] = React.useState<any[]>([]);
  const [selectedPerfume, setSelectedPerfume] = React.useState<Perfume | null>(null);
  const [pendingPerfume, setPendingPerfume] = React.useState<Perfume | null>(null);
  const [showCheckout, setShowCheckout] = React.useState(false);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [notification, setNotification] = React.useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [cartCount, setCartCount] = React.useState(0);
  const [shippingData, setShippingData] = React.useState({
    fullName: '',
    phone: '',
    address: ''
  });

  React.useEffect(() => {
    if (!user) return;
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMyOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'orders');
    });
    return () => unsubscribe();
  }, [user]);

  const handleAddToCart = (perfume: Perfume) => {
    setCartCount(prev => prev + 1);
    setNotification({ message: `تم إضافة ${perfume.name} إلى السلة`, type: 'success' });
    setTimeout(() => setNotification(null), 3000);
  };

  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'pending': return { label: 'قيد المراجعة', color: 'text-yellow-500', icon: Package, step: 1 };
      case 'approved': return { label: 'تمت الموافقة', color: 'text-blue-500', icon: ShieldCheck, step: 2 };
      case 'shipping': return { label: 'جاري الشحن', color: 'text-purple-500', icon: Truck, step: 3 };
      case 'delivered': return { label: 'تم التوصيل', color: 'text-green-500', icon: CheckCircle, step: 4 };
      case 'completed': return { label: 'مكتمل', color: 'text-green-500', icon: CheckCircle, step: 4 };
      case 'rejected': return { label: 'مرفوض', color: 'text-red-500', icon: XCircle, step: 0 };
      default: return { label: 'غير معروف', color: 'text-gray-500', icon: Package, step: 0 };
    }
  };

  const handleConfirmOrder = async () => {
    if (!user || !profile || !pendingPerfume) return;
    if (profile.balance < pendingPerfume.price) {
      setNotification({ message: 'رصيدك غير كافٍ لإتمام هذه العملية', type: 'error' });
      setTimeout(() => setNotification(null), 3000);
      return;
    }

    setIsProcessing(true);
    try {
      // Basic validation
      if (!shippingData.fullName.trim() || !shippingData.phone.trim() || !shippingData.address.trim()) {
        setNotification({ message: 'يرجى ملء جميع البيانات المطلوبة', type: 'error' });
        setTimeout(() => setNotification(null), 3000);
        setIsProcessing(false);
        return;
      }

      await runTransaction(db, async (transaction) => {
        const userRef = doc(db, 'users', user.uid);
        const userDoc = await transaction.get(userRef);
        
        if (!userDoc.exists()) throw new Error("User does not exist!");
        
        const newBalance = (userDoc.data().balance || 0) - pendingPerfume.price;
        transaction.update(userRef, { balance: newBalance });
        
        const orderRef = doc(collection(db, 'orders'));
        transaction.set(orderRef, {
          userId: user.uid,
          userName: profile.displayName || 'مستخدم',
          perfumeId: pendingPerfume.id,
          perfumeName: pendingPerfume.name,
          perfumeImage: pendingPerfume.image,
          totalPrice: pendingPerfume.price,
          shippingInfo: shippingData,
          status: 'pending',
          createdAt: serverTimestamp()
        });

        const txRef = doc(collection(db, 'transactions'));
        transaction.set(txRef, {
          userId: user.uid,
          type: 'purchase',
          amount: -pendingPerfume.price,
          title: `شراء عطر: ${pendingPerfume.name}`,
          timestamp: serverTimestamp()
        });
      });
      
      setNotification({ message: 'تم استلام طلبك بنجاح! سيتم التوصيل خلال 24-72 ساعة.', type: 'success' });
      setTimeout(() => setNotification(null), 5000);
      setShowCheckout(false);
      setPendingPerfume(null);
      setShippingData({ fullName: '', phone: '', address: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'orders');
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
            className={cn(
              "fixed top-24 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl font-black shadow-2xl z-[200] text-white",
              notification.type === 'success' ? "bg-green-500" : "bg-red-500"
            )}
          >
            {notification.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="px-6 py-6 flex items-center justify-between bg-gradient-to-b from-black/40 to-transparent">
        <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-full transition-colors">
          <ThreeDIcon icon={ArrowRight} size={24} color="white" />
        </button>
        <h1 className="text-xl font-bold text-accent">متجر العطور الملكي</h1>
        <div className="flex items-center gap-4">
          <div className="relative">
            <ThreeDIcon icon={ShoppingBag} size={24} color="white" className="opacity-60" />
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center border-2 border-[#0F0F1A] font-bold">
                {cartCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 bg-accent/20 px-3 py-1 rounded-full border border-accent/30">
            <span className="text-sm font-bold text-accent">{(profile?.balance || 0).toLocaleString()}</span>
            <ThreeDIcon icon={Star} size={16} color="accent" />
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="px-6 mb-6 flex gap-4">
        <button 
          onClick={() => setActiveTab('store')}
          className={cn(
            "flex-1 py-3 rounded-2xl font-black text-sm transition-all",
            activeTab === 'store' ? "bg-accent text-primary shadow-lg shadow-accent/20" : "bg-white/5 text-white/40"
          )}
        >
          المتجر
        </button>
        <button 
          onClick={() => setActiveTab('orders')}
          className={cn(
            "flex-1 py-3 rounded-2xl font-black text-sm transition-all relative",
            activeTab === 'orders' ? "bg-accent text-primary shadow-lg shadow-accent/20" : "bg-white/5 text-white/40"
          )}
        >
          مشترياتي
          {myOrders.filter(o => o.status !== 'delivered' && o.status !== 'completed' && o.status !== 'rejected').length > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center border-2 border-[#0F0F1A]">
              {myOrders.filter(o => o.status !== 'delivered' && o.status !== 'completed' && o.status !== 'rejected').length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'store' ? (
        <>
          {/* Hero Banner */}
          <div className="px-6 mb-8">
            <div className="relative h-40 rounded-3xl overflow-hidden group">
              <img 
                src="https://images.unsplash.com/photo-1583467875263-d50dec37a88c?w=800&h=400&fit=crop" 
                alt="Banner" 
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-l from-black/80 via-black/40 to-transparent flex flex-col justify-center px-8">
                <h2 className="text-2xl font-black text-white mb-1">استبدل نقاطك</h2>
                <p className="text-accent text-sm font-bold">بأفخم العطور العالمية</p>
                <div className="mt-4 flex items-center gap-2 text-[10px] text-white/60">
                  <ThreeDIcon icon={ShieldCheck} size={12} color="success" />
                  <span>ضمان الجودة والأصالة</span>
                </div>
              </div>
            </div>
          </div>

          {/* Perfume Grid */}
          <div className="flex-1 overflow-y-auto px-6 pb-24">
            <div className="grid grid-cols-2 gap-4">
              {perfumes.map((perfume) => (
                <motion.div 
                  key={perfume.id}
                  whileHover={{ y: -5 }}
                  onClick={() => setSelectedPerfume(perfume)}
                  className="bg-white/5 rounded-[2rem] overflow-hidden border border-white/10 group cursor-pointer"
                >
                  <div className="relative aspect-[4/5]">
                    <img 
                      src={perfume.image || undefined} 
                      alt={perfume.name} 
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute top-3 right-3 bg-black/40 backdrop-blur-md px-2 py-1 rounded-full flex items-center gap-1">
                      <ThreeDIcon icon={Star} size={10} color="accent" />
                      <span className="text-[10px] font-bold">{perfume.rating}</span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-bold text-sm mb-1 truncate">{perfume.name}</h3>
                    <p className="text-[10px] text-white/40 mb-3">{perfume.brand}</p>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-accent">
                          <span className="text-xs font-black">{perfume.price.toLocaleString()}</span>
                          <ThreeDIcon icon={Star} size={12} color="accent" />
                        </div>
                        <div className="flex gap-1">
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddToCart(perfume);
                            }}
                            className="p-2 bg-white/5 hover:bg-white/10 text-white rounded-xl transition-colors"
                            title="إضافة للسلة"
                          >
                            <ThreeDIcon icon={ShoppingBag} size={14} color="white" />
                          </button>
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPerfume(perfume);
                            }}
                            className="p-2 bg-accent text-primary rounded-xl shadow-lg shadow-accent/20"
                            title="شراء الآن"
                          >
                            <span className="text-[10px] font-black">شراء</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div className="flex-1 overflow-y-auto px-6 pb-24 space-y-4">
          {myOrders.length > 0 ? (
            myOrders.map((order) => {
              const statusInfo = getStatusInfo(order.status);
              return (
                <div key={order.id} className="bg-white/5 rounded-3xl p-6 border border-white/10 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden flex-shrink-0">
                      <img src={order.perfumeImage} alt={order.perfumeName} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-black text-lg">{order.perfumeName}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={cn("text-xs font-bold", statusInfo.color)}>{statusInfo.label}</span>
                        <ThreeDIcon icon={statusInfo.icon} size={14} color={statusInfo.color.includes('yellow') ? 'accent' : statusInfo.color.includes('blue') ? 'info' : statusInfo.color.includes('green') ? 'success' : 'error'} />
                      </div>
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] text-white/20">{new Date(order.createdAt?.seconds * 1000).toLocaleDateString('ar-EG')}</p>
                      <div className="flex items-center gap-1 text-accent mt-1">
                        <span className="text-sm font-black">{order.totalPrice.toLocaleString()}</span>
                        <ThreeDIcon icon={Star} size={12} color="accent" />
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  {order.status !== 'rejected' && (
                    <div className="pt-4">
                      <div className="flex justify-between mb-2">
                        {['طلب', 'موافقة', 'شحن', 'توصيل'].map((step, i) => (
                          <span key={i} className={cn(
                            "text-[10px] font-bold",
                            statusInfo.step >= i + 1 ? "text-accent" : "text-white/20"
                          )}>
                            {step}
                          </span>
                        ))}
                      </div>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden flex">
                        {[1, 2, 3, 4].map((step) => (
                          <div 
                            key={step}
                            className={cn(
                              "flex-1 h-full transition-all duration-500",
                              statusInfo.step >= step ? "bg-accent" : "bg-transparent"
                            )}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-2 border-t border-white/5 flex items-center gap-2 text-[10px] text-white/40">
                    <ThreeDIcon icon={Clock} size={10} color="white" />
                    <span>رقم الطلب: {order.id.slice(-8).toUpperCase()}</span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-white/20">
              <ThreeDIcon icon={Package} size={48} color="white" className="mb-4 opacity-20" />
              <p>ليس لديك أي طلبات سابقة</p>
            </div>
          )}
        </div>
      )}

      {/* Perfume Detail Modal */}
      <AnimatePresence>
        {selectedPerfume && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPerfume(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-md z-[110]"
            />
            <motion.div 
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="fixed bottom-0 inset-x-0 bg-[#1A1A2E] rounded-t-[3rem] p-8 z-[120] max-h-[90vh] overflow-y-auto"
            >
              <div className="w-12 h-1.5 bg-white/10 rounded-full mx-auto mb-8" />
              
              <div className="flex gap-6 mb-8">
                <div className="w-32 h-40 rounded-2xl overflow-hidden flex-shrink-0">
                  <img src={selectedPerfume.image || undefined} alt={selectedPerfume.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex flex-col justify-center">
                  <h2 className="text-2xl font-black mb-2">{selectedPerfume.name}</h2>
                  <p className="text-accent font-bold mb-4">{selectedPerfume.brand}</p>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1">
                      <ThreeDIcon icon={Star} size={16} color="accent" />
                      <span className="font-bold">{selectedPerfume.rating}</span>
                    </div>
                    <span className="text-white/40 text-sm">{selectedPerfume.reviews} تقييم</span>
                  </div>
                </div>
              </div>

              <div className="space-y-6 mb-8">
                <div>
                  <h4 className="text-sm font-bold text-white/60 mb-2">عن العطر</h4>
                  <p className="text-sm leading-relaxed text-white/80">{selectedPerfume.description}</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center">
                      <ThreeDIcon icon={Truck} size={20} color="info" />
                    </div>
                    <div>
                      <p className="text-[10px] text-white/40">توصيل سريع</p>
                      <p className="text-xs font-bold">24-72 ساعة</p>
                    </div>
                  </div>
                  <div className="bg-white/5 p-4 rounded-2xl border border-white/5 flex items-center gap-3">
                    <div className="w-10 h-10 bg-green-500/20 rounded-xl flex items-center justify-center">
                      <ThreeDIcon icon={Package} size={20} color="success" />
                    </div>
                    <div>
                      <p className="text-[10px] text-white/40">التغليف</p>
                      <p className="text-xs font-bold">فاخر ملكي</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <p className="text-[10px] text-white/40 mb-1">السعر بالنقاط</p>
                  <div className="flex items-center gap-2 text-accent">
                    <span className="text-2xl font-black">{selectedPerfume.price.toLocaleString()}</span>
                    <ThreeDIcon icon={Star} size={20} color="accent" />
                  </div>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={() => handleAddToCart(selectedPerfume)}
                    className="bg-white/5 text-white px-6 py-4 rounded-2xl font-black border border-white/10 active:scale-95 transition-transform"
                  >
                    إضافة للسلة
                  </button>
                  <button 
                    onClick={() => {
                      setPendingPerfume(selectedPerfume);
                      setSelectedPerfume(null);
                      setShowCheckout(true);
                    }}
                    className="bg-accent text-primary px-10 py-4 rounded-2xl font-black shadow-xl shadow-accent/20 active:scale-95 transition-transform"
                  >
                    شراء الآن
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Checkout Modal */}
      <AnimatePresence>
        {showCheckout && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed inset-0 z-[130] flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl"
          >
            <div className="bg-[#1A1A2E] w-full max-w-md rounded-[3rem] p-8 border border-white/10">
              <h2 className="text-2xl font-black mb-6 text-center">بيانات الشحن</h2>
              <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                <div>
                  <label className="text-xs font-bold text-white/40 mb-2 block mr-2">الاسم الكامل</label>
                  <input 
                    type="text" 
                    placeholder="أدخل اسمك الكامل"
                    value={shippingData.fullName}
                    onChange={(e) => setShippingData({...shippingData, fullName: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-accent transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-white/40 mb-2 block mr-2">رقم الهاتف</label>
                  <input 
                    type="tel" 
                    placeholder="05xxxxxxxx"
                    value={shippingData.phone}
                    onChange={(e) => setShippingData({...shippingData, phone: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-accent transition-colors"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-white/40 mb-2 block mr-2">العنوان بالتفصيل</label>
                  <textarea 
                    placeholder="المدينة، الحي، الشارع..."
                    rows={3}
                    value={shippingData.address}
                    onChange={(e) => setShippingData({...shippingData, address: e.target.value})}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-accent transition-colors resize-none"
                  />
                </div>
                
                <div className="pt-4 space-y-3">
                  <button 
                    onClick={handleConfirmOrder}
                    disabled={isProcessing || !shippingData.fullName || !shippingData.phone || !shippingData.address}
                    className={cn(
                      "w-full bg-accent text-primary py-4 rounded-2xl font-black shadow-xl shadow-accent/20",
                      (isProcessing || !shippingData.fullName || !shippingData.phone || !shippingData.address) && "opacity-50 cursor-not-allowed"
                    )}
                  >
                    {isProcessing ? 'جاري المعالجة...' : 'تأكيد الطلب'}
                  </button>
                  <button 
                    onClick={() => {
                      setShowCheckout(false);
                      setPendingPerfume(null);
                    }}
                    className="w-full bg-white/5 py-4 rounded-2xl font-bold text-white/60"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
