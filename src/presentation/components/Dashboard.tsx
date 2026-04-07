import React, { useState, useEffect } from 'react';
import { 
  Users, Shield, Ban, Activity, Settings, Plus, Trash2, 
  Search, CheckCircle, XCircle, 
  ArrowLeft, Crown, Star, AlertTriangle, TrendingUp,
  MessageSquare, Mic, Gamepad, ChevronDown, ShoppingCart, HelpCircle, Printer, Truck
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { useFirebase } from '@/src/FirebaseContext';
import { 
  collection, query, getDocs, doc, updateDoc, 
  deleteDoc, onSnapshot, orderBy, limit, where,
  addDoc, serverTimestamp, Timestamp 
} from 'firebase/firestore';
import { db } from '@/src/firebase';
import RoomSettingsModal from './RoomSettingsModal';
import { VIP_FRAMES, VIP_BACKGROUNDS } from '@/src/types';

interface DashboardProps {
  onBack: () => void;
}

export default function Dashboard({ onBack }: DashboardProps) {
  const { profile } = useFirebase();
  const [activeSection, setActiveSection] = useState<'overview' | 'users' | 'rooms' | 'moderation' | 'logs' | 'store-approval' | 'orders' | 'support'>('overview');
  const [selectedRoom, setSelectedRoom] = useState<any | null>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [xara3dRequests, setXara3dRequests] = useState<any[]>([]);
  const [vipRequests, setVipRequests] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [supportTickets, setSupportTickets] = useState<any[]>([]);
  const [replyText, setReplyText] = useState<{ [key: string]: string }>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [selectedUserForVip, setSelectedUserForVip] = useState<any | null>(null);
  const [isVipModalOpen, setIsVipModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<any | null>(null);
  const [newRoom, setNewRoom] = useState({
    name: '',
    ownerName: '',
    ownerId: '',
    type: 'normal' as 'normal' | 'royal',
    country: 'المغرب',
    flag: '🇲🇦',
    validityDays: 30
  });

  const countries = [
    { name: 'السعودية', flag: '🇸🇦' },
    { name: 'مصر', flag: '🇪🇬' },
    { name: 'المغرب', flag: '🇲🇦' },
    { name: 'الجزائر', flag: '🇩🇿' },
    { name: 'تونس', flag: '🇹🇳' },
    { name: 'ليبيا', flag: '🇱🇾' },
    { name: 'السودان', flag: '🇸🇩' },
    { name: 'موريتانيا', flag: '🇲🇷' },
    { name: 'اليمن', flag: '🇾🇪' },
    { name: 'عمان', flag: '🇴🇲' },
    { name: 'الإمارات', flag: '🇦🇪' },
    { name: 'قطر', flag: '🇶🇦' },
    { name: 'البحرين', flag: '🇧🇭' },
    { name: 'الكويت', flag: '🇰🇼' },
    { name: 'العراق', flag: '🇮🇶' },
    { name: 'سوريا', flag: '🇸🇾' },
    { name: 'لبنان', flag: '🇱🇧' },
    { name: 'الأردن', flag: '🇯🇴' },
    { name: 'فلسطين', flag: '🇵🇸' },
  ];

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoom.name || !newRoom.ownerName) return;

    const limits = newRoom.type === 'royal' ? {
      owner: 1,
      chatmaster: 50,
      superadmin: 50,
      coadmin: 50,
      admin: 50,
      opérateur: 20
    } : {
      owner: 5,
      chatmaster: 100,
      superadmin: 80,
      coadmin: 60,
      admin: 50,
      opérateur: 30
    };

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + newRoom.validityDays);

    try {
      await addDoc(collection(db, 'rooms'), {
        ...newRoom,
        limits,
        activeUsers: 0,
        moderators: [],
        image: `https://picsum.photos/seed/${Math.random()}/200/200`,
        description: `غرفة ${newRoom.name} - أهلاً بكم في عالم الفخامة`,
        listeners: 0,
        isPopular: newRoom.type === 'royal',
        createdAt: serverTimestamp(),
        expiresAt: Timestamp.fromDate(expiresAt)
      });
      setIsCreateModalOpen(false);
      setNewRoom({ name: '', ownerName: '', ownerId: '', type: 'normal', country: 'المغرب', flag: '🇲🇦', validityDays: 30 });
    } catch (error) {
      console.error('Error creating room:', error);
    }
  };

  // Protect the dashboard
  if (profile?.role !== 'admin') {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-primary">
        <ThreeDIcon icon={Shield} size={64} color="error" className="mb-4 opacity-20" />
        <h2 className="text-2xl font-black text-white mb-2">غير مصرح لك بالدخول</h2>
        <p className="text-white/40 mb-8">هذه الصفحة مخصصة للمشرفين فقط.</p>
        <button 
          onClick={onBack}
          className="bg-white/5 hover:bg-white/10 text-white px-8 py-3 rounded-2xl transition-all"
        >
          العودة للرئيسية
        </button>
      </div>
    );
  }

  useEffect(() => {
    const unsubscribeUsers = onSnapshot(
      query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(50)),
      (snapshot) => {
        setUsers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoading(false);
      }
    );

    const unsubscribeRooms = onSnapshot(
      collection(db, 'rooms'),
      (snapshot) => {
        setRooms(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }
    );

    const unsubscribeXara3D = onSnapshot(
      query(collection(db, 'xara3d_requests'), where('status', '==', 'pending')),
      (snapshot) => {
        setXara3dRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }
    );

    const unsubscribeVip = onSnapshot(
      query(collection(db, 'vip_name_requests'), where('status', '==', 'pending')),
      (snapshot) => {
        setVipRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }
    );

    const unsubscribeOrders = onSnapshot(
      query(collection(db, 'orders'), where('status', 'in', ['pending', 'approved', 'shipping', 'delivered'])),
      (snapshot) => {
        setOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }
    );

    const unsubscribeSupport = onSnapshot(
      query(collection(db, 'support_tickets'), where('status', '==', 'open')),
      (snapshot) => {
        setSupportTickets(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      }
    );

    return () => {
      unsubscribeUsers();
      unsubscribeRooms();
      unsubscribeXara3D();
      unsubscribeVip();
      unsubscribeOrders();
      unsubscribeSupport();
    };
  }, []);

  const handleUpdateRole = async (userId: string, newRole: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { role: newRole });
    } catch (error) {
      console.error('Error updating role:', error);
    }
  };

  const handleUpdateRoom = async (updates: any) => {
    if (!editingRoom) return;
    try {
      await updateDoc(doc(db, 'rooms', editingRoom.id), updates);
      setIsSettingsModalOpen(false);
      setEditingRoom(null);
    } catch (error) {
      console.error('Error updating room:', error);
    }
  };

  const handleToggleBan = async (userId: string, currentBanStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'users', userId), { isBanned: !currentBanStatus });
    } catch (error) {
      console.error('Error toggling ban:', error);
    }
  };

  const handleApproveXara3D = async (requestId: string, userId: string, templateId: string) => {
    try {
      await updateDoc(doc(db, 'xara3d_requests', requestId), { status: 'approved' });
      // Update user profile to have 3D name enabled and set the style
      await updateDoc(doc(db, 'users', userId), { 
        has3DName: true,
        nameStyle: templateId 
      });
    } catch (error) {
      console.error('Error approving Xara3D request:', error);
    }
  };

  const handleRejectXara3D = async (requestId: string) => {
    try {
      await updateDoc(doc(db, 'xara3d_requests', requestId), { status: 'rejected' });
    } catch (error) {
      console.error('Error rejecting Xara3D request:', error);
    }
  };

  const handleApproveVip = async (requestId: string, userId: string) => {
    try {
      await updateDoc(doc(db, 'vip_name_requests', requestId), { status: 'approved' });
      await updateDoc(doc(db, 'users', userId), { isVip: true });
    } catch (error) {
      console.error('Error approving VIP request:', error);
    }
  };

  const handleUpdateVipSettings = async (userId: string, frame: string, background: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { 
        vipFrame: frame,
        vipBackground: background,
        isVip: true
      });
      setIsVipModalOpen(false);
    } catch (error) {
      console.error('Error updating VIP settings:', error);
    }
  };

  const handleRejectVip = async (requestId: string) => {
    try {
      await updateDoc(doc(db, 'vip_name_requests', requestId), { status: 'rejected' });
    } catch (error) {
      console.error('Error rejecting VIP request:', error);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string, extraData?: any) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { 
        status: newStatus,
        ...extraData
      });
    } catch (error) {
      console.error('Error updating order status:', error);
    }
  };

  const handlePrintSlip = (order: any) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <html dir="rtl">
        <head>
          <title>وصل توصيل - ${order.perfumeName}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap');
            body { font-family: 'Inter', sans-serif; padding: 40px; color: #333; }
            .slip-container { border: 2px solid #000; padding: 30px; border-radius: 15px; max-width: 600px; margin: 0 auto; }
            .header { text-align: center; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 20px; }
            .app-name { font-size: 24px; font-weight: 900; color: #fbbf24; margin-bottom: 5px; }
            .slip-title { font-size: 18px; font-weight: bold; color: #666; }
            .info-row { display: flex; justify-content: space-between; margin-bottom: 15px; font-size: 16px; border-bottom: 1px solid #f5f5f5; padding-bottom: 5px; }
            .label { font-weight: bold; color: #888; }
            .value { font-weight: 900; }
            .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #aaa; }
            .qr-placeholder { width: 100px; height: 100px; border: 1px solid #eee; margin: 20px auto; display: flex; items-center; justify-content: center; font-size: 10px; }
          </style>
        </head>
        <body>
          <div class="slip-container">
            <div class="header">
              <div class="app-name">👑 متجر العطور الملكي 👑</div>
              <div class="slip-title">وصل طلبية عطر</div>
            </div>
            
            <div class="info-row">
              <span class="label">نوع العطر:</span>
              <span class="value">${order.perfumeName}</span>
            </div>
            <div class="info-row">
              <span class="label">الاسم الكامل:</span>
              <span class="value">${order.shippingInfo?.fullName}</span>
            </div>
            <div class="info-row">
              <span class="label">رقم الهاتف:</span>
              <span class="value">${order.shippingInfo?.phone}</span>
            </div>
            <div class="info-row">
              <span class="label">العنوان:</span>
              <span class="value">${order.shippingInfo?.address}</span>
            </div>
            <div class="info-row">
              <span class="label">شركة الشحن:</span>
              <span class="value">${order.shippingCompany || 'Livreur'}</span>
            </div>
            <div class="info-row">
              <span class="label">رقم الطلب:</span>
              <span class="value">#${order.id.slice(-8).toUpperCase()}</span>
            </div>
            <div class="info-row">
              <span class="label">التاريخ:</span>
              <span class="value">${new Date(order.createdAt?.seconds * 1000).toLocaleDateString('ar-EG')}</span>
            </div>

            <div class="qr-placeholder">QR CODE</div>
            
            <div class="footer">
              شكراً لثقتكم بمتجرنا الملكي. يرجى التأكد من سلامة الطرد عند الاستلام.
            </div>
          </div>
          <script>window.print();</script>
        </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handleShipAndPrint = async (order: any, company: string) => {
    if (!company) return;
    try {
      // 1. Update status to shipping and set company
      await handleUpdateOrderStatus(order.id, 'shipping', { shippingCompany: company });
      
      // 2. Print the slip
      handlePrintSlip({ ...order, shippingCompany: company });
    } catch (error) {
      console.error('Error in ship and print:', error);
    }
  };

  const handleRejectOrder = async (orderId: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: 'rejected' });
    } catch (error) {
      console.error('Error rejecting order:', error);
    }
  };

  const handleCloseTicket = async (ticketId: string) => {
    try {
      await updateDoc(doc(db, 'support_tickets', ticketId), { status: 'closed' });
    } catch (error) {
      console.error('Error closing ticket:', error);
    }
  };

  const handleReplyTicket = async (ticketId: string) => {
    const text = replyText[ticketId];
    if (!text?.trim()) return;

    try {
      await updateDoc(doc(db, 'support_tickets', ticketId), { 
        reply: text,
        repliedAt: serverTimestamp(),
        status: 'replied'
      });
      setReplyText(prev => ({ ...prev, [ticketId]: '' }));
    } catch (error) {
      console.error('Error replying to ticket:', error);
    }
  };

  const handleUnbanAll = async () => {
    try {
      const bannedUsers = users.filter(u => u.isBanned);
      for (const user of bannedUsers) {
        await updateDoc(doc(db, 'users', user.id), { isBanned: false });
      }
    } catch (error) {
      console.error('Error unbanning all users:', error);
    }
  };

  const executeFactoryReset = async () => {
    setIsResetting(true);
    try {
      const collectionsToDelete = [
        'users', 'rooms', 'transactions', 'vip_name_requests', 
        'orders', 'xara3d_requests', 'friend_requests', 'support_tickets'
      ];

      const allDeletions: Promise<void>[] = [];

      for (const colName of collectionsToDelete) {
        const snapshot = await getDocs(collection(db, colName));
        snapshot.docs.forEach(doc => {
          allDeletions.push(deleteDoc(doc.ref));
        });
      }

      // Wait for all deletions to complete
      await Promise.all(allDeletions);
      
      setIsResetModalOpen(false);
      // The user will likely be logged out automatically if their user document is deleted,
      // but we can also trigger a reload or redirect if needed.
      window.location.reload();
    } catch (error) {
      console.error('Error during factory reset:', error);
    } finally {
      setIsResetting(false);
    }
  };

  const filteredUsers = users.filter(u => 
    u.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-full flex flex-col bg-white text-black overflow-hidden rtl">
      {/* Top Navigation Bar */}
      <header className="bg-gray-100 border-b border-gray-200 flex flex-col">
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={onBack}
              className="p-2 hover:bg-gray-200 rounded-full transition-all text-gray-600"
            >
              <ThreeDIcon icon={ArrowLeft} size={24} color="white" />
            </button>
            <div>
              <h1 className="text-xl font-black flex items-center gap-2 text-black">
                <ThreeDIcon icon={Shield} color="accent" size={20} />
                لوحة التحكم
              </h1>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">إدارة النظام العام</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <motion.p 
                animate={{ opacity: [1, 0, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="text-sm font-bold"
              >
                {profile?.displayName}
              </motion.p>
              <p className="text-[10px] text-accent font-black uppercase">مدير النظام</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-accent/20 border border-accent/20 flex items-center justify-center">
              <ThreeDIcon icon={Crown} size={20} color="accent" />
            </div>
          </div>
        </div>

        {/* Horizontal Navigation Links */}
        <nav className="flex items-center gap-2 px-4 pb-2 overflow-x-auto custom-scrollbar">
          <SidebarButton 
            active={activeSection === 'overview'} 
            onClick={() => setActiveSection('overview')}
            icon={<ThreeDIcon icon={Activity} size={20} color={activeSection === 'overview' ? "primary" : "white"} />}
            label="نظرة عامة"
          />
          <SidebarButton 
            active={activeSection === 'users'} 
            onClick={() => setActiveSection('users')}
            icon={<ThreeDIcon icon={Users} size={20} color={activeSection === 'users' ? "primary" : "white"} />}
            label="المستخدمين"
          />
          <SidebarButton 
            active={activeSection === 'rooms'} 
            onClick={() => setActiveSection('rooms')}
            icon={<ThreeDIcon icon={MessageSquare} size={20} color={activeSection === 'rooms' ? "primary" : "white"} />}
            label="الغرف"
          />
          <SidebarButton 
            active={activeSection === 'moderation'} 
            onClick={() => setActiveSection('moderation')}
            icon={<ThreeDIcon icon={Ban} size={20} color={activeSection === 'moderation' ? "primary" : "white"} />}
            label="الرقابة"
          />
          <SidebarButton 
            active={activeSection === 'logs'} 
            onClick={() => setActiveSection('logs')}
            icon={<ThreeDIcon icon={Activity} size={20} color={activeSection === 'logs' ? "primary" : "white"} />}
            label="سجلات النظام"
          />
          <SidebarButton 
            active={activeSection === 'store-approval'} 
            onClick={() => setActiveSection('store-approval')}
            icon={<ThreeDIcon icon={ShoppingCart} size={20} color={activeSection === 'store-approval' ? "primary" : "white"} />}
            label="طلبات المتجر"
            badge={xara3dRequests.length + vipRequests.length}
          />
          <SidebarButton 
            active={activeSection === 'orders'} 
            onClick={() => setActiveSection('orders')}
            icon={<ThreeDIcon icon={ShoppingCart} size={20} color={activeSection === 'orders' ? "primary" : "white"} />}
            label="طلبات العطور"
            badge={orders.length}
          />
          <SidebarButton 
            active={activeSection === 'support'} 
            onClick={() => setActiveSection('support')}
            icon={<ThreeDIcon icon={MessageSquare} size={20} color={activeSection === 'support' ? "primary" : "white"} />}
            label="الدعم الفني"
            badge={supportTickets.length}
          />
        </nav>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Section Header */}
        <div className="h-14 px-8 border-b border-gray-200 flex items-center bg-gray-50">
          <h2 className="text-lg font-black">
            {activeSection === 'overview' && 'الإحصائيات العامة'}
            {activeSection === 'users' && 'إدارة المستخدمين'}
            {activeSection === 'rooms' && 'إدارة الغرف الصوتية'}
            {activeSection === 'moderation' && 'مركز الرقابة'}
            {activeSection === 'store-approval' && 'طلبات المتجر'}
            {activeSection === 'orders' && 'طلبات العطور'}
            {activeSection === 'support' && 'رسائل الدعم الفني'}
          </h2>
        </div>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-8 custom-scrollbar">
          <AnimatePresence mode="wait">
            {activeSection === 'overview' && (
              <motion.div 
                key="overview"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatCard 
                    label="إجمالي المستخدمين" 
                    value={users.length} 
                    icon={<ThreeDIcon icon={Users} color="info" />} 
                    trend="+12%"
                  />
                  <StatCard 
                    label="الغرف النشطة" 
                    value={rooms.length} 
                    icon={<ThreeDIcon icon={Mic} color="success" />} 
                    trend="+5"
                  />
                  <StatCard 
                    label="المتصلين الآن" 
                    value={users.filter(u => u.isOnline).length} 
                    icon={<ThreeDIcon icon={Activity} color="accent" />} 
                  />
                  <StatCard 
                    label="المحظورين" 
                    value={users.filter(u => u.isBanned).length} 
                    icon={<ThreeDIcon icon={Ban} color="error" />} 
                  />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Recent Activity */}
                  <div className="lg:col-span-2 bg-white/5 rounded-[2.5rem] p-8 border border-white/5">
                    <h3 className="text-xl font-black mb-6 flex items-center gap-3">
                      <ThreeDIcon icon={TrendingUp} size={24} color="accent" />
                      النشاط الأخير في النظام
                    </h3>
                    <div className="space-y-4">
                      {users.slice(0, 8).map(user => (
                        <div key={user.id} className="flex items-center justify-between p-4 bg-white/5 rounded-3xl hover:bg-white/10 transition-all border border-white/5">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gray-700 to-gray-600 overflow-hidden">
                              {user.photoURL && <img src={user.photoURL || undefined} alt="" className="w-full h-full object-cover" />}
                            </div>
                            <div>
                              <p className="font-bold">{user.displayName || 'مستخدم جديد'}</p>
                              <p className="text-[10px] text-white/40">انضم {new Date(user.createdAt?.toDate()).toLocaleDateString('ar-EG')}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className={cn(
                              "text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-wider",
                              user.role === 'admin' ? "bg-accent/20 text-accent" : "bg-white/10 text-white/60"
                            )}>
                              {user.role}
                            </span>
                            <div className={cn(
                              "w-2 h-2 rounded-full",
                              user.isOnline ? "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]" : "bg-gray-600"
                            )} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="space-y-6">
                    <div className="bg-accent/10 rounded-[2.5rem] p-8 border border-accent/20">
                      <h3 className="text-lg font-black mb-4 flex items-center gap-2">
                        <ThreeDIcon icon={Gamepad} size={20} color="accent" />
                        إجراءات سريعة
                      </h3>
                      <div className="space-y-3">
                        <button 
                          onClick={() => console.log('Send alert clicked')}
                          className="w-full p-4 bg-accent text-primary rounded-2xl font-black text-sm hover:scale-[1.02] transition-transform"
                        >
                          إرسال تنبيه عام
                        </button>
                        <button 
                          onClick={() => console.log('Update gifts clicked')}
                          className="w-full p-4 bg-white/10 text-white rounded-2xl font-black text-sm hover:bg-white/20 transition-all"
                        >
                          تحديث قائمة الهدايا
                        </button>
                      </div>
                    </div>

                    <div className="bg-white/5 rounded-[2.5rem] p-8 border border-white/5">
                      <h3 className="text-lg font-black mb-4">حالة الخادم</h3>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-white/40">وقت التشغيل</span>
                          <span className="text-xs font-bold">99.9%</span>
                        </div>
                        <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                          <div className="w-[99%] h-full bg-green-500" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeSection === 'users' && (
              <motion.div 
                key="users"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                {/* Search Bar */}
                <div className="relative">
                  <ThreeDIcon icon={Search} size={24} color="white" className="absolute right-6 top-1/2 -translate-y-1/2 opacity-20" />
                  <input 
                    type="text"
                    placeholder="البحث عن مستخدم بالاسم أو البريد الإلكتروني..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-[2rem] py-6 pr-16 pl-6 text-lg focus:outline-none focus:border-accent/50 transition-all shadow-2xl"
                  />
                </div>

                {/* Users Table Header */}
                <div className="grid grid-cols-12 gap-4 px-6 py-4 text-[10px] font-black text-white/40 uppercase tracking-widest border-b border-white/5">
                  <div className="col-span-5">المستخدم</div>
                  <div className="col-span-3">الرتبة</div>
                  <div className="col-span-2 text-center">الحالة</div>
                  <div className="col-span-2 text-left">الإجراءات</div>
                </div>

                {/* Users List */}
                <div className="space-y-3">
                  {filteredUsers.map(user => (
                    <div key={user.id} className="grid grid-cols-12 gap-4 items-center bg-white/5 rounded-3xl p-6 border border-white/5 hover:bg-white/10 transition-all group">
                      <div className="col-span-5 flex items-center gap-4">
                        <div className="relative">
                          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-gray-700 to-gray-600 overflow-hidden shadow-xl">
                            {user.photoURL ? <img src={user.photoURL} alt="" className="w-full h-full object-cover" /> : null}
                          </div>
                          {user.isOnline && <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-4 border-primary rounded-full" />}
                        </div>
                        <div>
                          <h4 className="font-black text-lg flex items-center gap-2">
                            {user.displayName}
                            {user.role === 'admin' && <ThreeDIcon icon={Shield} size={16} color="accent" />}
                            {user.isBanned && <ThreeDIcon icon={Ban} size={16} color="error" />}
                          </h4>
                          <p className="text-xs text-white/40">{user.email}</p>
                        </div>
                      </div>

                      <div className="col-span-3">
                        <select 
                          value={user.role}
                          onChange={(e) => handleUpdateRole(user.id, e.target.value)}
                          className="bg-white/10 border border-white/10 rounded-2xl px-4 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-accent/50 transition-all"
                        >
                          <option value="user" className="bg-primary">مستخدم</option>
                          <option value="moderator" className="bg-primary">مراقب</option>
                          <option value="admin" className="bg-primary">مشرف</option>
                        </select>
                      </div>

                      <div className="col-span-2 text-center">
                        <span className={cn(
                          "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider",
                          user.isBanned ? "bg-red-500/20 text-red-500" : "bg-green-500/20 text-green-500"
                        )}>
                          {user.isBanned ? 'محظور' : 'نشط'}
                        </span>
                      </div>

                      <div className="col-span-2 flex justify-end gap-2">
                        <button 
                          onClick={() => handleToggleBan(user.id, user.isBanned)}
                          className={cn(
                            "p-3 rounded-2xl transition-all shadow-lg",
                            user.isBanned ? "bg-red-500 text-white" : "bg-white/5 text-white/40 hover:bg-red-500 hover:text-white"
                          )}
                        >
                          <ThreeDIcon icon={Ban} size={20} color={user.isBanned ? "white" : "white"} />
                        </button>
                        <button 
                          onClick={() => {
                            setSelectedUserForVip(user);
                            setIsVipModalOpen(true);
                          }}
                          className="p-3 bg-white/5 text-white/40 hover:bg-accent hover:text-primary rounded-2xl transition-all shadow-lg"
                        >
                          <ThreeDIcon icon={Crown} size={20} color="white" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeSection === 'rooms' && (
              <motion.div 
                key="rooms"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="flex items-center justify-between bg-white/5 p-8 rounded-[2.5rem] border border-white/5">
                  <div>
                    <h3 className="text-2xl font-black mb-2">إدارة الغرف الصوتية</h3>
                    <p className="text-white/40 text-sm">تحكم في جميع الغرف الصوتية النشطة في النظام</p>
                  </div>
                  <button 
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-accent text-primary px-8 py-4 rounded-2xl font-black flex items-center gap-3 shadow-xl shadow-accent/20 hover:scale-105 transition-transform"
                  >
                    <ThreeDIcon icon={Plus} size={24} color="primary" />
                    إنشاء غرفة جديدة
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {rooms.map(room => (
                    <div key={room.id} className="bg-white/5 rounded-[2.5rem] p-8 border border-white/5 flex flex-col gap-6 hover:bg-white/10 transition-all group">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-3xl bg-accent/10 flex items-center justify-center shadow-inner relative overflow-hidden">
                            <img src={room.image || 'https://picsum.photos/seed/room/200/200'} alt="" className="w-full h-full object-cover opacity-50" />
                            <ThreeDIcon icon={Mic} size={32} color="accent" className="absolute" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-black text-xl">{room.name}</h4>
                              <span className="text-lg">{room.flag}</span>
                            </div>
                            <p className="text-xs text-white/40 mt-1">المالك: {room.ownerName}</p>
                          </div>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-2xl font-black text-accent">{room.activeUsers || 0}</span>
                          <span className="text-[10px] text-white/40 font-black uppercase">متصل الآن</span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-black/20 p-4 rounded-2xl border border-white/5">
                          <p className="text-[10px] text-white/40 font-black uppercase mb-1">المراقبين</p>
                          <p className="text-lg font-bold">{room.moderators?.length || 0}</p>
                        </div>
                        <div className="bg-black/20 p-4 rounded-2xl border border-white/5">
                          <p className="text-[10px] text-white/40 font-black uppercase mb-1">تاريخ الإنشاء</p>
                          <p className="text-sm font-bold">{new Date(room.createdAt?.toDate()).toLocaleDateString('ar-EG')}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 pt-4 border-t border-white/5">
                        <button 
                          onClick={() => {
                            setEditingRoom(room);
                            setIsSettingsModalOpen(true);
                          }}
                          className="flex-1 py-3 bg-white/5 hover:bg-white/10 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2"
                        >
                          <ThreeDIcon icon={Settings} size={18} color="white" />
                          الإعدادات
                        </button>
                        <button 
                          onClick={() => console.log('Delete room clicked', room.id)}
                          className="p-3 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-2xl transition-all"
                        >
                          <ThreeDIcon icon={Trash2} size={20} color="error" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeSection === 'moderation' && (
              <motion.div 
                key="moderation"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-red-500/10 border border-red-500/20 rounded-[2.5rem] p-8">
                    <h3 className="text-2xl font-black text-red-500 mb-4 flex items-center gap-3">
                      <ThreeDIcon icon={AlertTriangle} size={28} color="error" />
                      إجراءات الرقابة الصارمة
                    </h3>
                    <p className="text-white/60 mb-8 leading-relaxed">
                      نظام الحماية التلقائي يعمل على تصفية المحتوى ومنع التجاوزات قبل حدوثها. يمكنك تخصيص الحساسية هنا.
                    </p>
                    
                    <div className="space-y-4">
                      <ModerationToggle 
                        label="تصفية الكلمات التلقائية" 
                        description="حظر الكلمات النابية والشتائم تلقائياً في جميع الغرف"
                        active={true}
                      />
                      <ModerationToggle 
                        label="حظر الروابط الخارجية" 
                        description="منع إرسال أي روابط خارجية لحماية المستخدمين من الاحتيال"
                        active={false}
                      />
                      <ModerationToggle 
                        label="حماية الميكروفون" 
                        description="منع المستخدمين الجدد من فتح الميكروفون لمدة 5 دقائق"
                        active={true}
                      />
                    </div>
                  </div>

                  <div className="bg-white/5 rounded-[2.5rem] p-8 border border-white/5 flex flex-col">
                    <div className="flex items-center justify-between mb-8">
                      <h3 className="text-2xl font-black">قائمة المحظورين</h3>
                      <div className="flex items-center gap-3">
                        {users.filter(u => u.isBanned).length > 0 && (
                          <button 
                            onClick={handleUnbanAll}
                            className="bg-accent text-primary px-4 py-1 rounded-full text-xs font-black hover:scale-105 transition-all shadow-lg shadow-accent/20"
                          >
                            فك الحظر عن الجميع
                          </button>
                        )}
                        <span className="bg-red-500 text-white px-4 py-1 rounded-full text-xs font-black">
                          {users.filter(u => u.isBanned).length} محظور
                        </span>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-4 custom-scrollbar pr-2">
                      {users.filter(u => u.isBanned).length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-white/20 py-12">
                          <ThreeDIcon icon={CheckCircle} size={64} color="white" className="mb-4 opacity-10" />
                          <p className="font-bold">لا يوجد مستخدمين محظورين حالياً</p>
                        </div>
                      ) : (
                        users.filter(u => u.isBanned).map(user => (
                          <div key={user.id} className="flex items-center justify-between p-5 bg-red-500/5 rounded-3xl border border-red-500/10 hover:bg-red-500/10 transition-all">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-2xl bg-gray-700 overflow-hidden shadow-lg">
                                {user.photoURL ? <img src={user.photoURL} alt="" className="w-full h-full object-cover" /> : null}
                              </div>
                              <div>
                                <p className="font-black">{user.displayName}</p>
                                <p className="text-[10px] text-red-500/60 font-bold uppercase tracking-wider">محظور من النظام</p>
                              </div>
                            </div>
                            <button 
                              onClick={() => handleToggleBan(user.id, true)}
                              className="bg-white/5 hover:bg-accent hover:text-primary px-6 py-2 rounded-xl text-xs font-black transition-all shadow-lg"
                            >
                              إلغاء الحظر
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>

                {/* Danger Zone */}
                <div className="bg-red-500/10 border border-red-500/20 rounded-[2.5rem] p-8 mt-8">
                  <h3 className="text-2xl font-black text-red-500 mb-4 flex items-center gap-3">
                    <ThreeDIcon icon={AlertTriangle} size={28} color="error" />
                    منطقة الخطر (إعادة ضبط المصنع)
                  </h3>
                  <p className="text-white/60 mb-6 leading-relaxed">
                    هذا الإجراء سيقوم بحذف جميع المستخدمين (بما في ذلك الإدارة)، جميع الغرف، وجميع الحظورات. لا يمكن التراجع عن هذا الإجراء.
                  </p>
                  <button
                    onClick={() => setIsResetModalOpen(true)}
                    className="bg-red-500 hover:bg-red-600 text-white px-8 py-4 rounded-2xl font-black transition-all shadow-lg shadow-red-500/20 flex items-center gap-3"
                  >
                    <ThreeDIcon icon={Trash2} size={24} color="white" />
                    إعادة تعيين التطبيق بالكامل
                  </button>
                </div>
              </motion.div>
            )}
            {activeSection === 'logs' && (
              <motion.div 
                key="logs"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="bg-white/5 rounded-[2.5rem] p-8 border border-white/5">
                  <h3 className="text-2xl font-black mb-6">سجلات أحداث النظام</h3>
                  <div className="space-y-4">
                    {[
                      { action: 'إنشاء غرفة', user: 'Admin', time: 'منذ دقيقتين', details: 'تم إنشاء غرفة "المغرب الملكية"' },
                      { action: 'حظر مستخدم', user: 'Moderator', time: 'منذ 15 دقيقة', details: 'تم حظر المستخدم "ahmed" لمحاولة التحرش' },
                      { action: 'تغيير رتبة', user: 'Admin', time: 'منذ ساعة', details: 'ترقية "Sara" إلى رتبة أدمن' },
                      { action: 'تعديل إعدادات', user: 'Admin', time: 'منذ ساعتين', details: 'تحديث قائمة الكلمات المحظورة' },
                    ].map((log, i) => (
                      <div key={i} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent">
                            <ThreeDIcon icon={Activity} size={18} color="accent" />
                          </div>
                          <div>
                            <p className="font-bold text-sm">{log.action}</p>
                            <p className="text-[10px] text-white/40">{log.details}</p>
                          </div>
                        </div>
                        <div className="text-left">
                          <p className="text-[10px] font-black text-accent uppercase">{log.user}</p>
                          <p className="text-[10px] text-white/20">{log.time}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {activeSection === 'store-approval' && (
              <motion.div 
                key="store-approval"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="bg-white/5 rounded-[2.5rem] p-8 border border-white/5">
                  <h3 className="text-2xl font-black mb-6">طلبات الأسماء 3D المعلقة</h3>
                  <div className="space-y-4">
                    {xara3dRequests.length > 0 ? (
                      xara3dRequests.map((request) => (
                        <div key={request.id} className="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/5 hover:bg-white/10 transition-all">
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center text-accent">
                              <ThreeDIcon icon={ShoppingCart} size={24} color="accent" />
                            </div>
                            <div>
                              <p className="font-black text-lg">{request.requestedName}</p>
                              <p className="text-xs text-white/40 font-bold">{request.templateName} - بواسطة {users.find(u => u.id === request.userId)?.displayName || 'مستخدم'}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <button 
                              onClick={() => handleApproveXara3D(request.id, request.userId, request.templateId)}
                              className="p-3 bg-green-500/20 text-green-500 hover:bg-green-500 hover:text-white rounded-2xl transition-all"
                            >
                              <ThreeDIcon icon={CheckCircle} size={20} color="success" />
                            </button>
                            <button 
                              onClick={() => handleRejectXara3D(request.id)}
                              className="p-3 bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white rounded-2xl transition-all"
                            >
                              <ThreeDIcon icon={XCircle} size={20} color="error" />
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 text-white/20">
                        <p>لا توجد طلبات 3D معلقة</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bg-white/5 rounded-[2.5rem] p-8 border border-white/5">
                  <h3 className="text-2xl font-black mb-6">طلبات الأسماء VIP المعلقة</h3>
                  <div className="space-y-4">
                    {vipRequests.length > 0 ? (
                      vipRequests.map((request) => (
                        <div key={request.id} className="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/5 hover:bg-white/10 transition-all">
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-yellow-500/10 flex items-center justify-center text-yellow-500">
                              <ThreeDIcon icon={Crown} size={24} color="accent" />
                            </div>
                            <div>
                              <p className="font-black text-lg">{request.requestedName}</p>
                              <p className="text-xs text-white/40 font-bold">{request.vipTypeName} - بواسطة {users.find(u => u.id === request.userId)?.displayName || 'مستخدم'}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <button 
                              onClick={() => handleApproveVip(request.id, request.userId)}
                              className="p-3 bg-green-500/20 text-green-500 hover:bg-green-500 hover:text-white rounded-2xl transition-all"
                            >
                              <ThreeDIcon icon={CheckCircle} size={20} color="success" />
                            </button>
                            <button 
                              onClick={() => handleRejectVip(request.id)}
                              className="p-3 bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white rounded-2xl transition-all"
                            >
                              <ThreeDIcon icon={XCircle} size={20} color="error" />
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 text-white/20">
                        <p>لا توجد طلبات VIP معلقة</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeSection === 'orders' && (
              <motion.div 
                key="orders"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="bg-white/5 rounded-[2.5rem] p-8 border border-white/5">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-2xl font-black">إدارة طلبات العطور</h3>
                    <div className="flex gap-2">
                      <span className="px-3 py-1 bg-yellow-500/10 text-yellow-500 text-[10px] font-black rounded-full border border-yellow-500/20">معلق: {orders.filter(o => o.status === 'pending').length}</span>
                      <span className="px-3 py-1 bg-blue-500/10 text-blue-500 text-[10px] font-black rounded-full border border-blue-500/20">جاري: {orders.filter(o => o.status === 'approved' || o.status === 'shipping').length}</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    {orders.length > 0 ? (
                      orders.map((order) => (
                        <div key={order.id} className="flex items-center justify-between p-6 bg-white/5 rounded-3xl border border-white/5 hover:bg-white/10 transition-all">
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center text-accent overflow-hidden">
                              <img src={order.perfumeImage} alt={order.perfumeName} className="w-full h-full object-cover" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-black text-lg">{order.perfumeName}</p>
                                <span className={cn(
                                  "px-2 py-0.5 rounded-full text-[10px] font-black",
                                  order.status === 'pending' ? "bg-yellow-500/20 text-yellow-500" :
                                  order.status === 'approved' ? "bg-blue-500/20 text-blue-500" :
                                  order.status === 'shipping' ? "bg-purple-500/20 text-purple-500" :
                                  "bg-green-500/20 text-green-500"
                                )}>
                                  {order.status === 'pending' ? 'قيد المراجعة' :
                                   order.status === 'approved' ? 'تمت الموافقة' :
                                   order.status === 'shipping' ? 'جاري الشحن' : 'تم التوصيل'}
                                </span>
                              </div>
                              <div className="mt-1 space-y-0.5">
                                <p className="text-xs font-bold text-accent">العميل: {order.shippingInfo?.fullName || order.userName}</p>
                                <p className="text-[10px] text-white/60">الهاتف: {order.shippingInfo?.phone}</p>
                                <p className="text-[10px] text-white/40 truncate max-w-[200px]">العنوان: {order.shippingInfo?.address}</p>
                                {order.shippingCompany && (
                                  <p className="text-[10px] text-purple-400 font-bold">شركة الشحن: {order.shippingCompany}</p>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {order.status === 'pending' && (
                              <button 
                                onClick={() => handleUpdateOrderStatus(order.id, 'approved')}
                                className="px-4 py-2 bg-blue-500/20 text-blue-500 hover:bg-blue-500 hover:text-white rounded-xl transition-all text-xs font-black"
                              >
                                موافقة
                              </button>
                            )}
                            {order.status === 'approved' && (
                              <div className="flex items-center gap-2">
                                <select 
                                  className="bg-white/5 border border-white/10 rounded-xl px-2 py-2 text-[10px] font-bold text-white focus:outline-none focus:border-accent"
                                  onChange={(e) => handleShipAndPrint(order, e.target.value)}
                                  defaultValue=""
                                >
                                  <option value="" disabled>شركة الشحن</option>
                                  <option value="Amana">Amana</option>
                                  <option value="Aramex">Aramex</option>
                                  <option value="Livreur">Livreur</option>
                                </select>
                                <button 
                                  onClick={() => handlePrintSlip(order)}
                                  className="p-2 bg-gray-500/20 text-gray-400 hover:bg-gray-500 hover:text-white rounded-xl transition-all"
                                  title="طباعة الوصل"
                                >
                                  <ThreeDIcon icon={Printer} size={16} color="white" />
                                </button>
                              </div>
                            )}
                            {order.status === 'shipping' && (
                              <div className="flex items-center gap-2">
                                <button 
                                  onClick={() => handleUpdateOrderStatus(order.id, 'delivered')}
                                  className="px-4 py-2 bg-green-500/20 text-green-500 hover:bg-green-500 hover:text-white rounded-xl transition-all text-xs font-black"
                                >
                                  توصيل
                                </button>
                                <button 
                                  onClick={() => handlePrintSlip(order)}
                                  className="p-2 bg-gray-500/20 text-gray-400 hover:bg-gray-500 hover:text-white rounded-xl transition-all"
                                  title="طباعة الوصل"
                                >
                                  <ThreeDIcon icon={Printer} size={16} color="white" />
                                </button>
                              </div>
                            )}
                            {order.status === 'delivered' && (
                              <button 
                                onClick={() => handlePrintSlip(order)}
                                className="p-2 bg-gray-500/20 text-gray-400 hover:bg-gray-500 hover:text-white rounded-xl transition-all"
                                title="طباعة الوصل"
                              >
                                <ThreeDIcon icon={Printer} size={16} color="white" />
                              </button>
                            )}
                            {order.status !== 'delivered' && (
                              <button 
                                onClick={() => handleRejectOrder(order.id)}
                                className="p-2 bg-red-500/20 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-all"
                                title="رفض الطلب"
                              >
                                <ThreeDIcon icon={XCircle} size={16} color="error" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 text-white/20">
                        <p>لا توجد طلبات عطور حالياً</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeSection === 'support' && (
              <motion.div 
                key="support"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="bg-white/5 rounded-[2.5rem] p-8 border border-white/5">
                  <h3 className="text-2xl font-black mb-6">رسائل الدعم الفني المفتوحة</h3>
                  <div className="space-y-4">
                    {supportTickets.length > 0 ? (
                      supportTickets.map((ticket) => (
                        <div key={ticket.id} className="p-6 bg-white/5 rounded-3xl border border-white/5 hover:bg-white/10 transition-all space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                                <ThreeDIcon icon={HelpCircle} size={20} color="info" />
                              </div>
                              <div>
                                <p className="font-black text-lg">{ticket.subject}</p>
                                <p className="text-xs text-white/40 font-bold">من: {ticket.userName} ({ticket.userEmail})</p>
                              </div>
                            </div>
                            <button 
                              onClick={() => handleCloseTicket(ticket.id)}
                              className="px-4 py-2 bg-green-500/20 text-green-500 hover:bg-green-500 hover:text-white rounded-xl transition-all text-xs font-black"
                            >
                              إغلاق التذكرة
                            </button>
                          </div>
                          <div className="bg-black/20 p-4 rounded-2xl text-sm text-white/80 leading-relaxed">
                            {ticket.message}
                          </div>
                          {ticket.reply && (
                            <div className="bg-accent/10 p-4 rounded-2xl text-sm text-accent leading-relaxed border border-accent/20">
                              <p className="text-[10px] font-black uppercase mb-1">رد الإدارة:</p>
                              {ticket.reply}
                            </div>
                          )}
                          <div className="flex gap-2">
                            <input 
                              type="text"
                              value={replyText[ticket.id] || ''}
                              onChange={(e) => setReplyText(prev => ({ ...prev, [ticket.id]: e.target.value }))}
                              placeholder="اكتب ردك هنا..."
                              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-accent transition-all"
                            />
                            <button 
                              onClick={() => handleReplyTicket(ticket.id)}
                              className="bg-accent text-primary px-4 py-2 rounded-xl text-xs font-black hover:scale-105 transition-all"
                            >
                              إرسال الرد
                            </button>
                          </div>
                          <div className="text-[10px] text-white/20 text-left">
                            {new Date(ticket.createdAt?.seconds * 1000).toLocaleString('ar-EG')}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="flex flex-col items-center justify-center py-10 text-white/20">
                        <p>لا توجد تذاكر دعم فني مفتوحة</p>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      {/* Create Room Modal */}
      <AnimatePresence>
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="w-full max-w-lg bg-primary border border-white/10 rounded-[2.5rem] p-8 shadow-2xl"
            >
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-black">إنشاء غرفة جديدة</h3>
                <button 
                  onClick={() => setIsCreateModalOpen(false)}
                  className="p-2 hover:bg-white/5 rounded-full transition-all"
                >
                  <ThreeDIcon icon={XCircle} size={24} color="white" className="opacity-40" />
                </button>
              </div>

              <form onSubmit={handleCreateRoom} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-white/40 uppercase tracking-widest mr-4">اسم الغرفة</label>
                  <input 
                    type="text"
                    required
                    value={newRoom.name}
                    onChange={(e) => setNewRoom(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-accent transition-all"
                    placeholder="أدخل اسم الغرفة..."
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-white/40 uppercase tracking-widest mr-4">صاحب الغرفة</label>
                  <div className="relative">
                    <select 
                      required
                      value={newRoom.ownerId}
                      onChange={(e) => {
                        const user = users.find(u => u.id === e.target.value);
                        setNewRoom(prev => ({ ...prev, ownerId: e.target.value, ownerName: user?.displayName || '' }));
                      }}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 focus:outline-none focus:border-accent transition-all appearance-none text-white"
                    >
                      <option value="" disabled className="bg-primary">اختر صاحب الغرفة...</option>
                      {users.map(user => (
                        <option key={user.id} value={user.id} className="bg-primary">
                          {user.displayName} ({user.email})
                        </option>
                      ))}
                    </select>
                    <div className="absolute left-6 top-1/2 -translate-y-1/2 pointer-events-none text-white/20">
                      <ThreeDIcon icon={ChevronDown} size={18} color="white" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-white/40 uppercase tracking-widest mr-4">الدولة</label>
                  <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto p-2 bg-white/5 rounded-2xl thin-scrollbar">
                    {countries.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => setNewRoom(prev => ({ ...prev, country: c.name, flag: c.flag }))}
                        className={cn(
                          "flex flex-col items-center gap-1 p-2 rounded-xl border transition-all",
                          newRoom.country === c.name ? "bg-accent/20 border-accent text-accent" : "bg-white/5 border-white/5 text-white/40"
                        )}
                      >
                        <span className="text-xl">{c.flag}</span>
                        <span className="text-[8px] font-bold truncate w-full text-center">{c.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-white/40 uppercase tracking-widest mr-4">نوع الغرفة</label>
                  <div className="grid grid-cols-2 gap-4">
                    <button 
                      type="button"
                      onClick={() => setNewRoom(prev => ({ ...prev, type: 'normal' }))}
                      className={cn(
                        "p-4 rounded-2xl border transition-all flex flex-col items-center gap-2",
                        newRoom.type === 'normal' ? "bg-accent/10 border-accent text-accent" : "bg-white/5 border-white/5 text-white/40"
                      )}
                    >
                      <ThreeDIcon icon={Star} size={24} color={newRoom.type === 'normal' ? "accent" : "white"} />
                      <span className="font-black text-sm">غرفة عادية</span>
                    </button>
                    <button 
                      type="button"
                      onClick={() => setNewRoom(prev => ({ ...prev, type: 'royal' }))}
                      className={cn(
                        "p-4 rounded-2xl border transition-all flex flex-col items-center gap-2",
                        newRoom.type === 'royal' ? "bg-accent/10 border-accent text-accent" : "bg-white/5 border-white/5 text-white/40"
                      )}
                    >
                      <ThreeDIcon icon={Crown} size={24} color={newRoom.type === 'royal' ? "accent" : "white"} />
                      <span className="font-black text-sm">غرفة ملكية</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-white/40 uppercase tracking-widest mr-4">مدة الصلاحية (بالأيام)</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={newRoom.validityDays}
                      onChange={(e) => setNewRoom(prev => ({ ...prev, validityDays: parseInt(e.target.value) || 0 }))}
                      className="w-full bg-white/5 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-white/20 focus:outline-none focus:border-accent transition-all font-bold"
                      placeholder="مثلاً: 30"
                      min="1"
                    />
                    <div className="absolute left-6 top-1/2 -translate-y-1/2 text-white/20 text-xs font-bold">يوم</div>
                  </div>
                </div>

                <div className="bg-white/5 p-6 rounded-3xl border border-white/5">
                  <h4 className="text-xs font-black text-white/40 uppercase tracking-widest mb-4">حدود المشرفين المتاحة</h4>
                  <div className="grid grid-cols-2 gap-y-3 gap-x-6">
                    <div className="flex justify-between text-xs">
                      <span className="text-white/40">المالك:</span>
                      <span className="font-bold text-accent">{newRoom.type === 'royal' ? 1 : 5}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-white/40">شات ماستر:</span>
                      <span className="font-bold text-accent">{newRoom.type === 'royal' ? 50 : 100}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-white/40">سوبر أدمن:</span>
                      <span className="font-bold text-accent">{newRoom.type === 'royal' ? 50 : 80}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-white/40">كو أدمن:</span>
                      <span className="font-bold text-accent">{newRoom.type === 'royal' ? 50 : 60}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-white/40">أدمن:</span>
                      <span className="font-bold text-accent">50</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-white/40">أوبريتور:</span>
                      <span className="font-bold text-accent">{newRoom.type === 'royal' ? 20 : 30}</span>
                    </div>
                  </div>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-accent text-primary py-5 rounded-2xl font-black text-lg shadow-xl shadow-accent/20 hover:scale-[1.02] transition-transform"
                >
                  تأكيد الإنشاء
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isResetModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 rtl">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
              onClick={() => !isResetting && setIsResetModalOpen(false)}
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative bg-[#1a1b26] border border-red-500/20 w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-red-600 to-red-400" />
              
              <div className="flex flex-col items-center text-center mb-8">
                <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-6 border border-red-500/20">
                  <ThreeDIcon icon={AlertTriangle} size={40} color="error" />
                </div>
                <h2 className="text-3xl font-black text-white mb-2">تحذير خطير!</h2>
                <p className="text-white/60 leading-relaxed">
                  أنت على وشك مسح جميع بيانات التطبيق (المستخدمين، الغرف، والحظورات). هذا الإجراء <span className="text-red-500 font-bold">لا يمكن التراجع عنه</span>. هل أنت متأكد تماماً؟
                </p>
              </div>

              <div className="flex gap-4">
                <button 
                  onClick={executeFactoryReset}
                  disabled={isResetting}
                  className={cn(
                    "flex-1 py-4 rounded-2xl font-black transition-all flex items-center justify-center gap-2",
                    isResetting 
                      ? "bg-red-500/50 text-white/50 cursor-not-allowed" 
                      : "bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/20 active:scale-95"
                  )}
                >
                  {isResetting ? 'جاري المسح...' : 'نعم، امسح كل شيء'}
                </button>
                <button 
                  onClick={() => setIsResetModalOpen(false)}
                  disabled={isResetting}
                  className="flex-1 bg-white/5 text-white py-4 rounded-2xl font-black hover:bg-white/10 transition-all active:scale-95"
                >
                  إلغاء
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isVipModalOpen && selectedUserForVip && (
          <VipSettingsModal 
            user={selectedUserForVip}
            onClose={() => setIsVipModalOpen(false)}
            onUpdate={handleUpdateVipSettings}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function VipSettingsModal({ user, onClose, onUpdate }: { user: any, onClose: () => void, onUpdate: (userId: string, frame: string, background: string) => void }) {
  const [selectedFrame, setSelectedFrame] = useState(user.vipFrame || 'none');
  const [selectedBackground, setSelectedBackground] = useState(user.vipBackground || 'none');

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm rtl">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="w-full max-w-2xl bg-primary border border-white/10 rounded-[2.5rem] p-8 shadow-2xl overflow-hidden relative"
      >
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-yellow-600 to-yellow-400" />
        
        <div className="flex items-center justify-between mb-8">
          <div>
            <h3 className="text-2xl font-black">إعدادات VIP للمستخدم</h3>
            <p className="text-white/40 text-xs font-bold mt-1">{user.displayName}</p>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-white/5 rounded-full transition-all"
          >
            <ThreeDIcon icon={XCircle} size={24} color="white" className="opacity-40" />
          </button>
        </div>

        <div className="space-y-8">
          {/* Frames Selection */}
          <div className="space-y-4">
            <h4 className="text-sm font-black text-white/60 uppercase tracking-widest">اختر الإطار المميز</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {VIP_FRAMES.map((frame) => (
                <button
                  key={frame.id}
                  onClick={() => setSelectedFrame(frame.id)}
                  className={cn(
                    "p-4 rounded-2xl border transition-all flex flex-col items-center gap-2",
                    selectedFrame === frame.id ? "bg-accent/10 border-accent text-accent" : "bg-white/5 border-white/5 text-white/40"
                  )}
                >
                  <div className={cn("w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center", frame.class)}>
                    <ThreeDIcon icon={Crown} size={20} color={selectedFrame === frame.id ? "accent" : "white"} />
                  </div>
                  <span className="text-[10px] font-black text-center">{frame.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Backgrounds Selection */}
          <div className="space-y-4">
            <h4 className="text-sm font-black text-white/60 uppercase tracking-widest">اختر الخلفية المميزة</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {VIP_BACKGROUNDS.map((bg) => (
                <button
                  key={bg.id}
                  onClick={() => setSelectedBackground(bg.id)}
                  className={cn(
                    "p-4 rounded-2xl border transition-all flex flex-col items-center gap-2 overflow-hidden relative",
                    selectedBackground === bg.id ? "bg-accent/10 border-accent text-accent" : "bg-white/5 border-white/5 text-white/40"
                  )}
                >
                  <div className={cn("w-full h-12 rounded-xl", bg.class)} />
                  <span className="text-[10px] font-black text-center">{bg.name}</span>
                </button>
              ))}
            </div>
          </div>

          <button 
            onClick={() => onUpdate(user.id, selectedFrame, selectedBackground)}
            className="w-full bg-accent text-primary py-5 rounded-2xl font-black text-lg shadow-xl shadow-accent/20 hover:scale-[1.02] transition-transform mt-4"
          >
            حفظ التغييرات
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function SidebarButton({ active, onClick, icon, label, badge }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string, badge?: number }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 px-6 py-4 rounded-2xl text-sm font-black transition-all relative group",
        active 
          ? "bg-accent text-white shadow-2xl shadow-accent/20" 
          : "text-gray-500 hover:text-black hover:bg-gray-200"
      )}
    >
      {icon}
      {label}
      {badge && badge > 0 && (
        <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white animate-bounce">
          {badge}
        </span>
      )}
      {active && (
        <motion.div 
          layoutId="active-pill"
          className="absolute left-2 w-1.5 h-6 bg-accent rounded-full"
        />
      )}
    </button>
  );
}

function ModerationToggle({ label, description, active }: { label: string, description: string, active: boolean }) {
  return (
    <div className="p-5 bg-white/5 rounded-3xl flex items-center justify-between border border-white/5 hover:bg-white/10 transition-all">
      <div className="flex-1">
        <p className="font-black text-sm">{label}</p>
        <p className="text-[10px] text-white/40 mt-1 leading-relaxed">{description}</p>
      </div>
      <div className={cn(
        "w-14 h-8 rounded-full relative p-1 cursor-pointer transition-colors",
        active ? "bg-accent" : "bg-white/10"
      )}>
        <motion.div 
          animate={{ x: active ? (document.dir === 'rtl' ? -24 : 24) : 0 }}
          className="w-6 h-6 bg-white rounded-full shadow-lg" 
        />
      </div>
    </div>
  );
}

function StatCard({ label, value, icon, trend }: { label: string, value: number | string, icon: React.ReactElement<{ size?: number }>, trend?: string }) {
  return (
    <div className="bg-gray-100 rounded-[2rem] p-8 border border-gray-200 relative overflow-hidden group hover:bg-gray-200 transition-all">
      <div className="absolute -top-4 -right-4 p-8 opacity-5 group-hover:opacity-10 group-hover:scale-110 transition-all">
        {React.cloneElement(icon, { size: 80 })}
      </div>
      <div className="relative z-10">
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">{label}</p>
        <div className="flex items-end gap-3">
          <span className="text-4xl font-black tracking-tighter text-black">{value}</span>
          {trend && (
            <div className="flex items-center gap-1 text-[10px] text-green-600 font-black mb-2 bg-green-100 px-2 py-0.5 rounded-full">
              <ThreeDIcon icon={TrendingUp} size={10} color="success" />
              {trend}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
