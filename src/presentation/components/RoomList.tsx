import React from 'react';
import { Search, Users, Heart, MessageSquare, User, Radio, Star, ChevronDown, Loader2, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';
import RoomEntryModal from './RoomEntryModal';
import RoomSettingsModal from './RoomSettingsModal';
import { collection, onSnapshot, query, orderBy, doc, setDoc } from 'firebase/firestore';
import { db } from '@/src/firebase';
import { useFirebase } from '../../FirebaseContext';

interface Room {
  id: string;
  name: string;
  description: string;
  image: string;
  country: string;
  flag: string;
  listeners: number;
  isPopular?: boolean;
  ownerId?: string;
  isLocked?: boolean;
  isPrivate?: boolean;
  announcement?: string;
  welcomeMessage?: string;
  permissions?: any;
  bannedUsers?: string[];
}

const rooms: Room[] = [
  {
    id: 'admin-room-1',
    name: '👑 الإدارة العامة 👑',
    description: 'الغرفة الرسمية للإدارة - قوانين صارمة وفخامة مطلقة',
    image: 'https://picsum.photos/seed/admin/200/200',
    country: 'الإدارة',
    flag: '🛡️',
    listeners: 1,
    isPopular: true
  }
];

const categories = [
  { name: 'الغرف الرسمية', icon: '👑', count: 0, active: true, color: 'bg-accent' },
  { name: 'السعودية', flag: '🇸🇦', count: 0, color: 'bg-white/5' },
  { name: 'مصر', flag: '🇪🇬', count: 0, color: 'bg-white/5' },
  { name: 'المغرب', flag: '🇲🇦', count: 0, color: 'bg-white/5' },
  { name: 'الجزائر', flag: '🇩🇿', count: 0, color: 'bg-white/5' },
  { name: 'تونس', flag: '🇹🇳', count: 0, color: 'bg-white/5' },
  { name: 'ليبيا', flag: '🇱🇾', count: 0, color: 'bg-white/5' },
  { name: 'السودان', flag: '🇸🇩', count: 0, color: 'bg-white/5' },
  { name: 'موريتانيا', flag: '🇲🇷', count: 0, color: 'bg-white/5' },
  { name: 'اليمن', flag: '🇾🇪', count: 0, color: 'bg-white/5' },
  { name: 'عمان', flag: '🇴🇲', count: 0, color: 'bg-white/5' },
  { name: 'الإمارات', flag: '🇦🇪', count: 0, color: 'bg-white/5' },
  { name: 'قطر', flag: '🇶🇦', count: 0, color: 'bg-white/5' },
  { name: 'البحرين', flag: '🇧🇭', count: 0, color: 'bg-white/5' },
  { name: 'الكويت', flag: '🇰🇼', count: 0, color: 'bg-white/5' },
  { name: 'العراق', flag: '🇮🇶', count: 0, color: 'bg-white/5' },
  { name: 'سوريا', flag: '🇸🇾', count: 0, color: 'bg-white/5' },
  { name: 'لبنان', flag: '🇱🇧', count: 0, color: 'bg-white/5' },
  { name: 'الأردن', flag: '🇯🇴', count: 0, color: 'bg-white/5' },
  { name: 'فلسطين', flag: '🇵🇸', count: 0, color: 'bg-white/5' },
];

import { useLanguage } from '../../LanguageContext';

export default function RoomList({ onRoomClick }: { onRoomClick: (room: Room, name: string) => void }) {
  const { profile } = useFirebase();
  const { language } = useLanguage();
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [selectedRoomForEntry, setSelectedRoomForEntry] = React.useState<Room | null>(null);
  const [editingRoom, setEditingRoom] = React.useState<Room | null>(null);
  const [favoriteIds, setFavoriteIds] = React.useState<Set<string>>(new Set());
  const [activeCategory, setActiveCategory] = React.useState('الغرف الرسمية');
  const [firestoreRooms, setFirestoreRooms] = React.useState<Room[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const q = query(collection(db, 'rooms'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const roomsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Room[];
      setFirestoreRooms(roomsData);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const allRooms = React.useMemo(() => {
    // Combine hardcoded rooms with firestore rooms, avoiding duplicates by ID
    const combined = [...rooms];
    firestoreRooms.forEach(fr => {
      if (!combined.find(r => r.id === fr.id)) {
        combined.push(fr);
      }
    });
    return combined;
  }, [firestoreRooms]);

  const handleRoomClick = (room: Room) => {
    setSelectedRoomForEntry(room);
    setIsModalOpen(true);
  };

  const handleEnterRoom = (name: string) => {
    if (selectedRoomForEntry) {
      setIsModalOpen(false);
      onRoomClick(selectedRoomForEntry, name);
    }
  };

  const handleUpdateRoomSettings = async (updates: any) => {
    if (!editingRoom) return;
    try {
      const roomRef = doc(db, 'rooms', editingRoom.id);
      // Map 'title' back to 'name' if necessary for RoomSettingsModal compatibility
      const firestoreUpdates = { ...updates };
      if (updates.title) {
        firestoreUpdates.name = updates.title;
        delete firestoreUpdates.title;
      }
      await setDoc(roomRef, firestoreUpdates, { merge: true });
      setEditingRoom(prev => prev ? { ...prev, ...updates } : null);
    } catch (error) {
      console.error('Error updating room settings:', error);
      throw error;
    }
  };

  const isAdmin = profile?.role === 'admin' || profile?.email === 'ahmedbenhadine1@gmail.com';
  const canEdit = (room: Room) => isAdmin || room.ownerId === profile?.uid;

  const toggleFavorite = (e: React.MouseEvent, roomId: string) => {
    e.stopPropagation();
    setFavoriteIds(prev => {
      const next = new Set(prev);
      if (next.has(roomId)) next.delete(roomId);
      else next.add(roomId);
      return next;
    });
  };

  const filteredRooms = React.useMemo(() => {
    let base = allRooms;
    // Filter out private rooms if not admin/owner
    if (!isAdmin) {
      base = base.filter(r => !r.isPrivate || r.ownerId === profile?.uid);
    }

    if (activeCategory === 'المفضلة') {
      return base.filter(r => favoriteIds.has(r.id));
    }
    if (activeCategory === 'الغرف الرسمية') {
      return base.filter(r => r.country === 'الإدارة' || r.isPopular);
    }
    return base.filter(r => r.country === activeCategory);
  }, [activeCategory, favoriteIds, allRooms, isAdmin, profile?.uid]);

  const displayCategories = [
    ...categories,
    { name: 'المفضلة', icon: '❤️', count: favoriteIds.size, color: 'bg-red-500/20' }
  ];

  return (
    <div className="flex flex-col h-full bg-primary text-white font-sans" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4">
        <button className="p-2 hover:bg-white/5 rounded-full transition-colors">
          <ThreeDIcon icon={Search} size={24} color="white" />
        </button>
        <div className="flex items-center gap-2 bg-white/5 px-3 py-1 rounded-full border border-white/10">
          <span className="text-sm font-bold text-accent">{(profile?.balance || 0).toLocaleString()}</span>
          <ThreeDIcon icon={Star} size={18} color="accent" />
        </div>
      </header>

      {/* Categories Horizontal Scroll */}
      <div className="flex items-center gap-3 px-6 py-4 overflow-x-auto thin-scrollbar scroll-smooth">
        <button className="p-2 bg-white/5 rounded-lg flex-shrink-0">
          <ThreeDIcon icon={ChevronDown} size={20} color="white" />
        </button>
        {displayCategories.map((cat, i) => (
          <button 
            key={i}
            onClick={() => setActiveCategory(cat.name)}
            className={cn(
              "flex items-center gap-3 px-4 py-2 rounded-xl min-w-fit border border-white/10 transition-all relative",
              activeCategory === cat.name ? "border-cyan-500/50" : "bg-white/5"
            )}
          >
            {activeCategory === cat.name && (
              <motion.div
                layoutId="activeCategoryBg"
                className="absolute inset-0 bg-cyan-600/20 rounded-xl -z-10"
                transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
              />
            )}
            <div className="flex flex-col items-end">
              <span className={cn("text-sm font-bold", activeCategory === cat.name ? "text-cyan-400" : "text-white")}>
                {cat.name}
              </span>
              <div className="flex items-center gap-1 text-[10px] text-white/40">
                <span>0</span>
                <ThreeDIcon icon={Users} size={10} color="white" />
                <span className="mx-1">|</span>
                <span>0</span>
                <ThreeDIcon icon={MessageSquare} size={10} color="white" />
              </div>
            </div>
            <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-xl">
              {(cat as any).icon || (cat as any).flag}
            </div>
          </button>
        ))}
      </div>

      {/* Room List */}
      <div className="flex-1 overflow-y-auto px-6 space-y-4 pb-24 custom-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-accent">
            <ThreeDIcon icon={Loader2} size={40} color="accent" className="animate-spin mb-4" />
            <p className="text-sm font-bold">جاري تحميل الغرف...</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {filteredRooms.length > 0 ? (
              filteredRooms.map((room) => (
                <motion.div 
                  key={room.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  onClick={() => handleRoomClick(room)}
                  className={cn(
                    "flex items-center gap-4 p-4 bg-white/5 border rounded-3xl transition-all cursor-pointer group relative overflow-hidden",
                    room.id === 'admin-room-1' ? "border-accent shadow-[0_0_15px_rgba(251,191,36,0.3)]" : 
                    room.id === 'meeting-room-hidden' ? "border-blue-500/50 bg-blue-900/10" : "border-white/10"
                  )}
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-accent/10 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <button 
                    onClick={(e) => toggleFavorite(e, room.id)}
                    className={cn(
                      "p-2 transition-colors",
                      favoriteIds.has(room.id) ? "text-red-500" : "text-white/20 hover:text-red-400"
                    )}
                  >
                    <ThreeDIcon icon={Heart} size={20} color={favoriteIds.has(room.id) ? "error" : "white"} />
                  </button>
                  
                  <div className="flex-1 text-right">
                    <div className="flex items-center justify-end gap-2 mb-1">
                      {canEdit(room) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingRoom(room);
                          }}
                          className="p-1 hover:bg-white/10 rounded-lg text-white/40 hover:text-accent transition-all"
                        >
                          <ThreeDIcon icon={Settings} size={16} color="white" />
                        </button>
                      )}
                      <h3 className="font-bold text-white group-hover:text-accent transition-colors">
                        {room.name}
                      </h3>
                    </div>
                    <p className="text-xs text-white/40 mb-2 line-clamp-1">{room.description}</p>
                    <div className="flex items-center justify-end gap-3">
                      <div className="flex items-center gap-1 text-[10px] text-white/40">
                        <span>{room.listeners}</span>
                        <ThreeDIcon icon={Radio} size={12} color="white" />
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-white/60">
                        <span>{room.country}</span>
                        <span className="text-sm">{room.flag}</span>
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    <div className="w-16 h-16 rounded-2xl overflow-hidden border border-white/10">
                      <img src={room.image || undefined} alt={room.name} className="w-full h-full object-cover" />
                    </div>
                    {room.isPopular && (
                      <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-accent rounded-full flex items-center justify-center border-2 border-primary">
                        <ThreeDIcon icon={Star} size={12} color="accent" />
                      </div>
                    )}
                  </div>
                </motion.div>
              ))
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center py-20 text-white/20"
              >
                <ThreeDIcon icon={Heart} size={48} color="white" className="mb-4 opacity-20" />
                <p>لا توجد غرف في المفضلة</p>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Room Entry Modal */}
      <RoomEntryModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onEnter={handleEnterRoom}
      />

      {/* Room Settings Modal */}
      {editingRoom && (
        <RoomSettingsModal
          isOpen={!!editingRoom}
          onClose={() => setEditingRoom(null)}
          roomData={{
            ...editingRoom,
            title: editingRoom.name // Map name to title for the modal
          }}
          onUpdate={handleUpdateRoomSettings}
        />
      )}
    </div>
  );
}
