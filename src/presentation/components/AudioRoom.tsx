import React from 'react';
import { 
  Mic, 
  Users,
  MessageSquare,
  ArrowRight,
  Zap,
  Send, 
  Smile, 
  Volume2, 
  VolumeX,
  Bell, 
  X,
  Crown,
  Music,
  Gift,
  Star,
  Gamepad2,
  Shield,
  Trash2,
  Megaphone,
  ChevronLeft,
  Phone,
  Video,
  PhoneOff,
  Settings,
  Type,
  Image as ImageIcon,
  Hand,
  Check,
  Globe
} from 'lucide-react';
import { useLanguage, Language } from '@/src/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/src/core/utils/cn';
import MembersDrawer from './MembersDrawer';
import RoomSettingsModal from './RoomSettingsModal';
import { useFirebase } from '../../FirebaseContext';
import { RoomRole, ROLE_HIERARCHY, ROLE_COLORS, ROLE_ICONS, Permission, hasPermission, Member, MEMBERS, NAME_STYLES, VIP_FRAMES, VIP_BACKGROUNDS } from '@/src/types';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/src/firebase';

interface AudioRoomProps {
  onClose: () => void;
  room?: {
    id: string;
    title: string;
    description: string;
  };
  guestName?: string | null;
}

interface ChatMessageData {
  id: string;
  user: string;
  subUser?: string | null;
  text: string;
  time: string;
  borderColor: string;
  roomRole?: RoomRole;
  icon?: React.ReactNode;
  font?: string;
  color?: string;
  nameStyle?: string;
  isVip?: boolean;
  vipFrame?: string;
  vipBackground?: string;
}

import GamesModal from './GamesModal';

import { useAudioRoom } from '../hooks/useAudioRoom';
import io from 'socket.io-client';
import { ThreeDIcon } from './ui/ThreeDIcon';

export default function AudioRoom({ onClose, room, guestName }: AudioRoomProps) {
  const { profile, updateStatus } = useFirebase();
  const [isMicOn, setIsMicOn] = React.useState(false);
  const [showStatusPicker, setShowStatusPicker] = React.useState(false);
  const [isHandRaised, setIsHandRaised] = React.useState(false);
  const [isRoomMuted, setIsRoomMuted] = React.useState(false);
  const { 
    peers, 
    error: micError, 
    retryMic, 
    emitModeration, 
    emitChatMessage, 
    emitDirectMessage, 
    emitToggleHand, 
    directMessages, 
    socket,
    availableDevices,
    selectedDeviceId,
    setSelectedDeviceId,
    availableOutputDevices,
    selectedOutputDeviceId,
    setSelectedOutputDeviceId,
    micVolume,
    setMicVolume,
    roomVolume,
    setRoomVolume,
    getDevices
  } = useAudioRoom(room?.id || 'default-room', profile?.uid || guestName || 'anonymous', isMicOn);
  const [message, setMessage] = React.useState('');
  const [privateChatTarget, setPrivateChatTarget] = React.useState<any | null>(null);
  const [privateMessage, setPrivateMessage] = React.useState('');
  const [privateChatNotification, setPrivateChatNotification] = React.useState<any | null>(null);
  const [roomData, setRoomData] = React.useState<any | null>(null);
  const [isManagementModalOpen, setIsManagementModalOpen] = React.useState(false);
  const [notification, setNotification] = React.useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);
  const [confirmModal, setConfirmModal] = React.useState<{ title: string, message: string, onConfirm: () => void } | null>(null);
  const [promptModal, setPromptModal] = React.useState<{ title: string, placeholder: string, onConfirm: (val: string) => void } | null>(null);
  const [promptValue, setPromptValue] = React.useState('');
  const [assignedRoles, setAssignedRoles] = React.useState<Record<string, RoomRole>>({});
  const [showAudioSettings, setShowAudioSettings] = React.useState(false);
  const [editRoom, setEditRoom] = React.useState({
    name: '',
    description: '',
    isPopular: false
  });

  // Fetch full room data
  React.useEffect(() => {
    if (room?.id) {
      const fetchRoom = async () => {
        const docRef = doc(db, 'rooms', room.id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setRoomData({ id: docSnap.id, ...data });
          setEditRoom({
            name: data.name || data.title || '',
            description: data.description || '',
            isPopular: data.isPopular || false
          });
        }
      };
      fetchRoom();
    }
  }, [room?.id]);

  const handleUpdateRoomSettings = async (updates: any) => {
    if (!room?.id) return;
    try {
      await setDoc(doc(db, 'rooms', room.id), updates, { merge: true });
      setRoomData(prev => ({ ...prev, ...updates }));
      setNotification({ message: 'تم تحديث الإعدادات بنجاح', type: 'success' });
    } catch (error) {
      console.error('Error updating room settings:', error);
      setNotification({ message: 'فشل تحديث الإعدادات', type: 'error' });
      throw error;
    }
  };

  const isOwner = roomData?.ownerId === profile?.uid;

  const myRoomRole = React.useMemo(() => {
    if (!profile) return RoomRole.USER;
    if (profile.email === 'ahmedbenhadine1@gmail.com' || roomData?.ownerId === profile.uid) return RoomRole.WONER;
    if (assignedRoles[profile.uid]) return assignedRoles[profile.uid];
    return (profile.role === 'admin' ? RoomRole.ADMIN : RoomRole.USER) as RoomRole;
  }, [profile, roomData, assignedRoles]);

  const canManageRoom = isOwner || hasPermission(myRoomRole, Permission.ROOM_SETTINGS);

  // Welcome message
  React.useEffect(() => {
    if (room && roomData) {
      const welcomeMessages: Record<string, string> = {
        'admin-room-1': 'مرحباً بك في الغرفة الرسمية للإدارة. يرجى الالتزام بالقوانين.',
        'vip-morocco-1': 'أهلاً بك في عالم الفخامة والتميز. استمتع بوقتك معنا.',
        'meeting-room-hidden': 'غرفة اجتماعات خاصة. يرجى الحفاظ على السرية.',
      };

      let welcomeText = roomData.welcomeMessage || welcomeMessages[room.id] || `مرحباً بك في ${room.title || roomData.name}. نتمنى لك وقتاً ممتعاً.`;
      
      // Replace %NAME% with user's name if present
      if (profile?.displayName) {
        welcomeText = welcomeText.replace(/%NAME%/g, profile.displayName);
      }

      setMessages(prev => {
        // Prevent duplicate welcome messages
        if (prev.some(m => m.id.startsWith('welcome-'))) return prev;
        
        return [{
          id: 'welcome-' + Date.now(),
          user: 'النظام',
          text: welcomeText,
          time: new Date().toLocaleTimeString(),
          borderColor: 'border-accent',
          font: 'font-sans',
          color: 'text-accent',
        }, ...prev];
      });
    }
  }, [room, roomData, profile]);

  // Handle socket events
  React.useEffect(() => {
    if (!socket) return;

    const handleModeration = (data: { targetId: string, action: string, adminId: string, targetName?: string, adminName?: string }) => {
      // Find target member name
      const targetName = data.targetName || (data.targetId === profile?.uid ? (profile?.displayName || 'أنت') : `عضو ${data.targetId.slice(0, 4)}`);
      const adminName = data.adminName || (data.adminId === profile?.uid ? (profile?.displayName || 'أنت') : `مشرف ${data.adminId.slice(0, 4)}`);

      setModerationNotification({
        admin: adminName,
        target: targetName,
        action: data.action
      });

      if (data.targetId === profile?.uid || data.adminId === profile?.uid) {
        if (data.action === 'Mute' && data.targetId === profile?.uid) setIsMicOn(false);
        if (data.action === 'Unmute' && data.targetId === profile?.uid) setIsMicOn(true);
        if (data.action === 'Move to Meeting') setIsMeetingRoom(true);
      }

      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        user: 'النظام',
        text: `قام ${adminName} بـ ${data.action} للعضو ${targetName}`,
        time: new Date().toLocaleTimeString(),
        borderColor: 'border-red-500',
      }]);

      setTimeout(() => setModerationNotification(null), 6000);
    };

    const handleChatMessage = (data: { userId: string, userName: string, subUser?: string, text: string, time: string, borderColor: string, roomRole?: RoomRole, font?: string, color?: string, nameStyle?: string, isVip?: boolean, vipFrame?: string, vipBackground?: string }) => {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        user: data.userName,
        subUser: data.subUser,
        text: data.text,
        time: data.time,
        borderColor: data.borderColor,
        roomRole: data.roomRole,
        font: data.font,
        color: data.color,
        nameStyle: data.nameStyle,
        isVip: data.isVip,
        vipFrame: data.vipFrame,
        vipBackground: data.vipBackground
      }]);
      // Remove from typing users when message is received
      setTypingUsers(prev => {
        const next = { ...prev };
        delete next[data.userId];
        return next;
      });
    };

    const handleTyping = (data: { userId: string, userName: string, isPrivate: boolean, toId?: string }) => {
      if (data.isPrivate) {
        if (data.toId === profile?.uid) setPrivateTyping(true);
        return;
      }
      setTypingUsers(prev => ({ ...prev, [data.userId]: data.userName }));
      // Auto-remove after 3 seconds if no more typing events
      setTimeout(() => {
        setTypingUsers(prev => {
          const next = { ...prev };
          delete next[data.userId];
          return next;
        });
      }, 3000);
    };

    const handleStopTyping = (data: { userId: string, isPrivate: boolean, toId?: string }) => {
      if (data.isPrivate) {
        if (data.toId === profile?.uid) setPrivateTyping(false);
        return;
      }
      setTypingUsers(prev => {
        const next = { ...prev };
        delete next[data.userId];
        return next;
      });
    };

    socket.on('moderation-event', handleModeration);
    socket.on('chat-message', handleChatMessage);
    socket.on('typing', handleTyping);
    socket.on('stop-typing', handleStopTyping);
    
    socket.on('gift-event', (data: { giftId: string, senderName: string }) => {
      const gift = gifts.find(g => g.id === data.giftId);
      if (gift) {
        setActiveGift(gift);
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          user: 'النظام',
          text: `أرسل ${data.senderName} هدية ${gift.name} 🎁`,
          time: new Date().toLocaleTimeString(),
          borderColor: 'border-pink-500',
        }]);
        setTimeout(() => setActiveGift(null), 3000);
      }
    });

    return () => {
      socket.off('moderation-event', handleModeration);
      socket.off('chat-message', handleChatMessage);
      socket.off('typing', handleTyping);
      socket.off('stop-typing', handleStopTyping);
      socket.off('gift-event');
    };
  }, [socket, profile]);
  const chatEndRef = React.useRef<HTMLDivElement>(null);
  const [messages, setMessages] = React.useState<ChatMessageData[]>([]);
  const [isMembersOpen, setIsMembersOpen] = React.useState(false);
  const [showEmojis, setShowEmojis] = React.useState(false);
  const [showGifts, setShowGifts] = React.useState(false);
  const [showGames, setShowGames] = React.useState(false);
  const [isMeetingRoom, setIsMeetingRoom] = React.useState(false);
  const [activeGift, setActiveGift] = React.useState<{ id: string, icon: string, name: string } | null>(null);
  const [micSeconds, setMicSeconds] = React.useState(0);
  const [giftNotification, setGiftNotification] = React.useState<{ sender: string, recipient: string, gift: string, icon: string } | null>(null);
  const [moderationNotification, setModerationNotification] = React.useState<{ admin: string, target: string, action: string } | null>(null);
  const [selectedRecipient, setSelectedRecipient] = React.useState<{ name: string, id?: string } | null>(null);
  const [messageFont, setMessageFont] = React.useState('font-sans');
  const [messageColor, setMessageColor] = React.useState('text-black');
  const [showStyleSettings, setShowStyleSettings] = React.useState(false);
  const [showBackgroundSettings, setShowBackgroundSettings] = React.useState(false);
  const { language, setLanguage, t } = useLanguage();
  const [showLanguageSettings, setShowLanguageSettings] = React.useState(false);
  const languages: { code: Language, name: string }[] = [
    { code: 'ar', name: 'العربية' },
    { code: 'en', name: 'English' },
    { code: 'fr', name: 'Français' },
    { code: 'es', name: 'Español' }
  ];
  const [roomBackground, setRoomBackground] = React.useState<string | null>(() => {
    return localStorage.getItem('roomBackground') || null;
  });

  React.useEffect(() => {
    if (roomBackground) {
      localStorage.setItem('roomBackground', roomBackground);
    } else {
      localStorage.removeItem('roomBackground');
    }
  }, [roomBackground]);
  const [sendIcon, setSendIcon] = React.useState('Send');
  const sendIcons = [
    { name: 'طائرة', value: 'Send' },
    { name: 'رسالة', value: 'MessageSquare' },
    { name: 'سهم', value: 'ArrowRight' },
    { name: 'برق', value: 'Zap' },
  ];
  const [themeColor, setThemeColor] = React.useState<string>(() => {
    return localStorage.getItem('themeColor') || 'from-blue-900/60 to-black/90';
  });

  React.useEffect(() => {
    localStorage.setItem('themeColor', themeColor);
  }, [themeColor]);

  const themes = [
    { id: 'default', name: 'أزرق داكن', class: 'from-blue-900/60 to-black/90' },
    { id: 'purple', name: 'بنفسجي', class: 'from-purple-900/60 to-black/90' },
    { id: 'green', name: 'أخضر', class: 'from-emerald-900/60 to-black/90' },
    { id: 'red', name: 'أحمر', class: 'from-red-900/60 to-black/90' },
    { id: 'orange', name: 'برتقالي', class: 'from-orange-900/60 to-black/90' },
  ];

  const backgrounds = [
    { id: 'default', name: 'افتراضي', url: null },
    { id: 'bg1', name: 'طبيعة', url: 'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?q=80&w=2070&auto=format&fit=crop' },
    { id: 'bg2', name: 'مدينة', url: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=2064&auto=format&fit=crop' },
    { id: 'bg3', name: 'فضاء', url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=2048&auto=format&fit=crop' },
    { id: 'bg4', name: 'تجريدي', url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=2070&auto=format&fit=crop' },
    { id: 'bg5', name: 'مقهى', url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=2047&auto=format&fit=crop' },
  ];

  const [callStatus, setCallStatus] = React.useState<'idle' | 'calling' | 'ringing' | 'connected'>('idle');
  const [callType, setCallType] = React.useState<'voice' | 'video'>('voice');
  const [incomingCall, setIncomingCall] = React.useState<any | null>(null);
  const [typingUsers, setTypingUsers] = React.useState<Record<string, string>>({});
  const [privateTyping, setPrivateTyping] = React.useState(false);
  const typingTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  const allMembers = React.useMemo(() => {
    if (!profile) return MEMBERS;
    
    const isSystemAdmin = profile.email === 'ahmedbenhadine1@gmail.com';
    const displayName = isSystemAdmin ? 'المدير النظامي Ahmed benhadine' : (profile.displayName || 'أنت');
    const nameStyle = isSystemAdmin ? 'animate-pulse text-red-500 font-black drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]' : profile.nameStyle;

    const me: Member = {
      id: profile.uid,
      name: displayName,
      avatar: profile.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.uid}`,
      level: profile.level || 1,
      quote: 'متصل الآن',
      isVip: profile.role === 'admin' || isSystemAdmin || assignedRoles[profile.uid] === RoomRole.VIP,
      roomRole: myRoomRole,
      isSpeaking: isMicOn,
      hasHandRaised: isHandRaised,
      nameStyle: nameStyle
    };
    const peerMembers: Member[] = peers.map(p => ({
      id: p.userId || p.peerId,
      name: p.userId ? (MEMBERS.find(m => m.id === p.userId)?.name || `عضو ${p.userId.slice(0, 4)}`) : `عضو ${p.peerId.slice(0, 4)}`,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.userId || p.peerId}`,
      level: 1,
      quote: 'في الغرفة',
      isVip: assignedRoles[p.userId || p.peerId] === RoomRole.VIP,
      roomRole: assignedRoles[p.userId || p.peerId] || RoomRole.USER,
      isSpeaking: p.isSpeaking,
      hasHandRaised: p.hasHandRaised
    }));
    
    const mappedMembers = MEMBERS.map(m => ({
      ...m,
      roomRole: assignedRoles[m.id] || m.roomRole,
      isVip: assignedRoles[m.id] === RoomRole.VIP || m.isVip
    }));

    return [me, ...peerMembers, ...mappedMembers].sort((a, b) => 
      ROLE_HIERARCHY[b.roomRole] - ROLE_HIERARCHY[a.roomRole]
    );
  }, [profile, isMicOn, isHandRaised, peers, myRoomRole, assignedRoles]);

  // Bot Simulation Logic
  React.useEffect(() => {
    const botInterval = setInterval(() => {
      const bots = allMembers.filter(m => m.isBot);
      if (bots.length > 0 && Math.random() > 0.7) {
        const randomBot = bots[Math.floor(Math.random() * bots.length)];
        const botMessages = [
          'مرحباً بالجميع! كيف حالكم اليوم؟',
          'من يريد لعب النرد معي؟ 🎲',
          'لا تنسوا شحن رصيدكم من المتجر! 💎',
          'ديما مغرب! 🇲🇦❤️',
          'الغرفة رائعة اليوم! ✨',
          'أهلاً بالعضو الجديد! 👋',
        ];
        const randomText = botMessages[Math.floor(Math.random() * botMessages.length)];
        
        const now = new Date();
        const timeStr = `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}`;
        
        setMessages(prev => [...prev, {
          id: 'bot-msg-' + Date.now(),
          user: randomBot.name,
          text: randomText,
          time: timeStr,
          borderColor: 'border-accent',
          roomRole: randomBot.roomRole,
          font: 'font-sans',
          color: 'text-accent'
        }]);
      }
    }, 15000); // Every 15 seconds, maybe a bot speaks

    return () => clearInterval(botInterval);
  }, [allMembers]);

  // Gift Sound Effects
  React.useEffect(() => {
    if (activeGift) {
      const giftSounds: Record<string, string> = {
        '1': 'https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3', // Rose
        '2': 'https://assets.mixkit.co/active_storage/sfx/2014/2014-preview.mp3', // Heart
        '3': 'https://assets.mixkit.co/active_storage/sfx/2015/2015-preview.mp3', // Crown
        '4': 'https://assets.mixkit.co/active_storage/sfx/2016/2016-preview.mp3', // Car
        '5': 'https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3', // Ring
        '6': 'https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3', // Plane
        '7': 'https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3', // Palace
        '8': 'https://assets.mixkit.co/active_storage/sfx/2020/2020-preview.mp3', // Rocket
        '9': 'https://assets.mixkit.co/active_storage/sfx/2021/2021-preview.mp3', // Yacht
        '10': 'https://assets.mixkit.co/active_storage/sfx/2022/2022-preview.mp3', // Island
        '11': 'https://assets.mixkit.co/active_storage/sfx/2023/2023-preview.mp3', // Planet
        '12': 'https://assets.mixkit.co/active_storage/sfx/2024/2024-preview.mp3', // Galaxy
        '13': 'https://assets.mixkit.co/active_storage/sfx/2025/2025-preview.mp3', // Lion
        '14': 'https://assets.mixkit.co/active_storage/sfx/2026/2026-preview.mp3', // Throne
      };

      const soundUrl = giftSounds[activeGift.id] || giftSounds['1'];
      const audio = new Audio(soundUrl);
      audio.play().catch(e => console.error('Error playing gift sound:', e));
    }
  }, [activeGift]);

  // Handle Call Socket Events
  React.useEffect(() => {
    if (!socket) return;

    socket.on('incoming-call', (data: { fromId: string, fromName: string, type: 'voice' | 'video' }) => {
      setIncomingCall(data);
      setCallType(data.type);
      setCallStatus('ringing');
      
      // Play ringtone
      const ringtone = new Audio('https://assets.mixkit.co/active_storage/sfx/1351/1351-preview.mp3');
      ringtone.loop = true;
      ringtone.play().catch(e => console.error('Error playing ringtone:', e));
      (window as any).ringtone = ringtone;
    });

    socket.on('call-accepted', () => {
      setCallStatus('connected');
      if ((window as any).ringtone) {
        (window as any).ringtone.pause();
      }
    });

    socket.on('call-rejected', () => {
      setCallStatus('idle');
      setIncomingCall(null);
      if ((window as any).ringtone) {
        (window as any).ringtone.pause();
      }
      setNotification({ message: 'تم رفض المكالمة', type: 'info' });
    });

    socket.on('call-ended', () => {
      setCallStatus('idle');
      setIncomingCall(null);
      if ((window as any).ringtone) {
        (window as any).ringtone.pause();
      }
    });

    socket.on('user-typing', (data: { userId: string, userName: string, isPrivate: boolean, toId?: string }) => {
      if (data.isPrivate) {
        if (data.toId === profile?.uid && privateChatTarget?.id === data.userId) {
          setPrivateTyping(true);
        }
      } else {
        setTypingUsers(prev => ({ ...prev, [data.userId]: data.userName }));
      }
    });

    socket.on('user-stop-typing', (data: { userId: string, isPrivate: boolean, toId?: string }) => {
      if (data.isPrivate) {
        if (data.toId === profile?.uid && privateChatTarget?.id === data.userId) {
          setPrivateTyping(false);
        }
      } else {
        setTypingUsers(prev => {
          const next = { ...prev };
          delete next[data.userId];
          return next;
        });
      }
    });

    return () => {
      socket.off('incoming-call');
      socket.off('call-accepted');
      socket.off('call-rejected');
      socket.off('call-ended');
    };
  }, [socket]);

  const handleStartCall = (type: 'voice' | 'video') => {
    if (!privateChatTarget) return;
    setCallType(type);
    setCallStatus('calling');
    socket?.emit('start-call', {
      toId: privateChatTarget.id,
      fromId: profile?.uid,
      fromName: profile?.displayName || 'زائر',
      type
    });
  };

  const handleAcceptCall = () => {
    if (!incomingCall) return;
    setCallStatus('connected');
    socket?.emit('accept-call', { toId: incomingCall.fromId });
    if ((window as any).ringtone) {
      (window as any).ringtone.pause();
    }
  };

  const handleRejectCall = () => {
    if (!incomingCall) return;
    setCallStatus('idle');
    setIncomingCall(null);
    socket?.emit('reject-call', { toId: incomingCall.fromId });
    if ((window as any).ringtone) {
      (window as any).ringtone.pause();
    }
  };

  const handleEndCall = () => {
    const targetId = privateChatTarget?.id || incomingCall?.fromId;
    if (!targetId) return;
    setCallStatus('idle');
    setIncomingCall(null);
    socket?.emit('end-call', { toId: targetId });
    if ((window as any).ringtone) {
      (window as any).ringtone.pause();
    }
  };

  const fonts = [
    { name: 'افتراضي', value: 'font-sans' },
    { name: 'كلاسيكي', value: 'font-serif' },
    { name: 'تقني', value: 'font-mono' },
    { name: 'عريض', value: 'font-black' },
    { name: 'أنيق', value: 'font-cursive' },
    { name: 'مرح', value: 'font-comic' },
  ];

  const colors = [
    { name: 'أسود', value: 'text-black' },
    { name: 'أزرق', value: 'text-blue-600' },
    { name: 'أحمر', value: 'text-red-600' },
    { name: 'أخضر', value: 'text-green-600' },
    { name: 'بنفسجي', value: 'text-purple-600' },
    { name: 'ذهبي', value: 'text-yellow-600' },
    { name: 'وردي', value: 'text-pink-600' },
    { name: 'برتقالي', value: 'text-orange-600' },
    { name: 'سماوي', value: 'text-cyan-600' },
    { name: 'رمادي', value: 'text-gray-600' },
    { name: 'أصفر', value: 'text-yellow-500' },
    { name: 'بني', value: 'text-amber-800' },
    { name: 'أزرق فاتح', value: 'text-blue-400' },
    { name: 'أحمر داكن', value: 'text-red-900' },
    { name: 'أخضر فاتح', value: 'text-green-400' },
    { name: 'أرجواني', value: 'text-fuchsia-600' },
    { name: 'نيلي', value: 'text-indigo-600' },
    { name: 'ليموني', value: 'text-lime-600' },
    { name: 'فضي', value: 'text-gray-400' },
    { name: 'برونزي', value: 'text-amber-700' },
    { name: 'زمردي', value: 'text-emerald-600' },
    { name: 'فيروزي', value: 'text-teal-500' },
    { name: 'أرجواني فاتح', value: 'text-violet-400' },
    { name: 'مرجاني', value: 'text-rose-500' },
  ];

  const handleModerationAction = (member: any, action: string) => {
    // Emit moderation event to server
    emitModeration(member.id, action, member.name, profile?.displayName || 'المشرف');
  };

  const handleClearChat = () => {
    setConfirmModal({
      title: 'مسح الدردشة',
      message: 'هل أنت متأكد من مسح الدردشة للجميع؟',
      onConfirm: () => {
        setMessages([]);
        emitModeration('all', 'Clear Chat', 'الجميع', profile?.displayName || 'المشرف');
        setConfirmModal(null);
      }
    });
  };

  // Private Chat Notifications
  React.useEffect(() => {
    if (directMessages.length > 0) {
      const lastMsg = directMessages[directMessages.length - 1];
      // Only notify if it's an incoming message and chat is not open with that person
      if (lastMsg.fromId !== profile?.uid && (!privateChatTarget || privateChatTarget.id !== lastMsg.fromId)) {
        setPrivateChatNotification(lastMsg);
        // Auto hide after 5 seconds
        const timer = setTimeout(() => setPrivateChatNotification(null), 5000);
        return () => clearTimeout(timer);
      }
    }
  }, [directMessages, privateChatTarget, profile]);
  
  const handleBroadcast = () => {
    setPromptModal({
      title: 'إرسال رسالة عامة',
      placeholder: 'ادخل الرسالة العامة هنا...',
      onConfirm: (text) => {
        if (text) {
          emitModeration('all', 'Broadcast', text, profile?.displayName || 'المشرف');
        }
        setPromptModal(null);
        setPromptValue('');
      }
    });
  };

  const handleSendPrivateMessage = () => {
    if (!privateMessage.trim() || !privateChatTarget) return;
    emitDirectMessage(privateChatTarget.id, privateMessage, profile?.displayName || 'زائر');
    setPrivateMessage('');
    socket?.emit('stop-typing', { isPrivate: true, toId: privateChatTarget.id });
  };

  const filteredPrivateMessages = React.useMemo(() => {
    if (!privateChatTarget) return [];
    return directMessages.filter(m => 
      (m.fromId === profile?.uid && m.toId === privateChatTarget.id) ||
      (m.fromId === privateChatTarget.id && m.toId === profile?.uid)
    );
  }, [directMessages, privateChatTarget, profile]);

  const handleMoveToMeeting = (member: any) => {
    emitModeration(member.id, 'Move to Meeting', member.name, profile?.displayName || 'المشرف');
  };

  const handleSendGiftToMember = (member: any) => {
    setSelectedRecipient(member);
    setShowGifts(true);
    setIsMembersOpen(false);
  };

  React.useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isMicOn) {
      interval = setInterval(() => {
        setMicSeconds(prev => prev + 1);
      }, 1000);
    } else {
      setMicSeconds(0);
    }
    return () => clearInterval(interval);
  }, [isMicOn]);

  const formatMicTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const emojis = ['😀', '😂', '😍', '🤔', '🔥', '💡', '❤️', '🤣'];

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  React.useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleLeaveMeeting = () => {
    setIsMeetingRoom(false);
  };

  const handleSendMessage = () => {
    if (!message.trim()) return;
    
    const now = new Date();
    const timeStr = `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}`;
    const borderColor = profile?.has3DName ? 'border-accent' : 'border-gray-200';
    
    const isSystemAdmin = profile?.email === 'ahmedbenhadine1@gmail.com';
    const displayName = isSystemAdmin ? 'الدعم الفني' : (guestName || profile?.displayName || 'أنت');
    const subName = isSystemAdmin ? (profile?.displayName || 'Ahmed benhadine') : null;
    let nameStyle = isSystemAdmin ? 'animate-pulse text-red-500 font-black drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]' : NAME_STYLES.find(s => s.id === (profile?.nameStyle || 'default'))?.class;
    
    if (profile?.has3DName) {
      nameStyle = cn(nameStyle, 'name-3d text-accent');
    }

    const newMessage: ChatMessageData = {
      id: Date.now().toString(),
      user: displayName,
      subUser: subName,
      text: message,
      time: timeStr,
      borderColor: borderColor,
      roomRole: myRoomRole,
      font: messageFont,
      color: messageColor,
      nameStyle: nameStyle,
      isVip: profile?.isVip,
      vipFrame: profile?.vipFrame,
      vipBackground: profile?.vipBackground
    };
    
    setMessages(prev => [...prev, newMessage]);
    emitChatMessage(message, displayName, borderColor, myRoomRole, messageFont, messageColor, nameStyle, profile?.isVip, subName, profile?.vipFrame, profile?.vipBackground);
    setMessage('');
    socket?.emit('stop-typing', { isPrivate: false });
  };

  const handleTyping = (val: string, isPrivate: boolean) => {
    if (isPrivate) setPrivateMessage(val);
    else setMessage(val);

    socket?.emit('typing', {
      userId: profile?.uid || 'guest',
      userName: profile?.displayName || guestName || 'زائر',
      isPrivate,
      toId: isPrivate ? privateChatTarget?.id : undefined
    });

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket?.emit('stop-typing', { isPrivate, toId: isPrivate ? privateChatTarget?.id : undefined });
    }, 2000);
  };

  const handleSetRoleAction = (member: any, role: RoomRole) => {
    setAssignedRoles(prev => ({ ...prev, [member.id]: role }));
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      user: 'النظام',
      text: `قام ${profile?.displayName || 'المشرف'} بتعيين رتبة ${role} للعضو ${member.name}`,
      time: new Date().toLocaleTimeString(),
      borderColor: 'border-blue-500',
      roomRole: RoomRole.SUPERADMIN,
      isVip: true
    }]);
    emitChatMessage(`قام ${profile?.displayName || 'المشرف'} بتعيين رتبة ${role} للعضو ${member.name}`, 'النظام', 'border-blue-500', RoomRole.SUPERADMIN, undefined, undefined, undefined, true);
  };
  
  const gifts = [
    { id: '1', name: 'وردة', icon: '🌹', price: 10 },
    { id: '2', name: 'قلب', icon: '❤️', price: 50 },
    { id: '3', name: 'تاج', icon: '👑', price: 500 },
    { id: '4', name: 'سيارة', icon: '🚗', price: 1000 },
    { id: '5', name: 'خاتم', icon: '💍', price: 2000 },
    { id: '6', name: 'طائرة', icon: '✈️', price: 5000 },
    { id: '7', name: 'قصر', icon: '🏰', price: 10000 },
    { id: '8', name: 'صاروخ', icon: '🚀', price: 50000 },
    { id: '9', name: 'يخت', icon: '🛥️', price: 75000 },
    { id: '10', name: 'جزيرة', icon: '🏝️', price: 100000 },
    { id: '11', name: 'كوكب', icon: '🪐', price: 250000 },
    { id: '12', name: 'مجرة', icon: '🌌', price: 500000 },
    { id: '13', name: 'أسد', icon: '🦁', price: 34000 },
    { id: '14', name: 'عرش ملكي', icon: '🪑', price: 45000 },
  ];

  const handleSendGift = async (gift: typeof gifts[0]) => {
    if (!profile || profile.balance < gift.price) {
      setNotification({ message: 'رصيدك غير كافٍ لإرسال هذه الهدية', type: 'error' });
      return;
    }

    try {
      // Deduct balance
      const userDocRef = doc(db, 'users', profile.uid);
      await updateDoc(userDocRef, {
        balance: profile.balance - gift.price
      });
    } catch (error) {
      console.error('Error deducting balance:', error);
      setNotification({ message: 'فشل إرسال الهدية', type: 'error' });
      return;
    }

    const recipientName = selectedRecipient?.name || 'الجميع';
    const senderName = profile?.displayName || 'أنت';
    
    setActiveGift({ ...gift });
    setGiftNotification({ 
      sender: senderName, 
      recipient: recipientName, 
      gift: gift.name, 
      icon: gift.icon 
    });
    setShowGifts(false);
    
    // Emit gift action to server
    socket?.emit('gift-action', {
      roomId: room?.id || 'default-room',
      giftId: gift.id,
      senderName: senderName,
      recipientName: recipientName
    });
    
    // Add gift message to chat
    const now = new Date();
    const timeStr = `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}`;
    
    if (selectedRecipient && selectedRecipient.id !== profile?.uid) {
      emitDirectMessage(selectedRecipient.id, `أرسلت لك هدية: ${gift.name} ${gift.icon}`, senderName);
    }

    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      user: senderName,
      text: `أرسل ${gift.name} ${gift.icon} إلى ${recipientName}`,
      time: timeStr,
      borderColor: 'border-yellow-500',
      icon: <ThreeDIcon icon={Gift} size={14} color="accent" />
    }]);

    // Clear animation after 5 seconds
    setTimeout(() => {
      setActiveGift(null);
      setGiftNotification(null);
    }, 5000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-0 bg-black/60 backdrop-blur-sm" dir={document.documentElement.dir}>
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="w-full max-w-md h-full bg-white flex flex-col overflow-hidden shadow-2xl relative"
      >
        {/* Audio Elements for Peers */}
        <div className="hidden">
          {peers.map(p => (
            <AudioStream key={p.peerId} stream={p.stream} volume={roomVolume} outputDeviceId={selectedOutputDeviceId} isMuted={isRoomMuted} />
          ))}
        </div>

        {/* Gift Animation Overlay (TikTok Style) */}
        <AnimatePresence>
          {activeGift && (
            <motion.div 
              initial={{ scale: 0, opacity: 0, y: 100 }}
              animate={{ 
                scale: [0, 1.5, 1], 
                opacity: 1, 
                y: 0,
                rotate: [0, -20, 20, 0]
              }}
              exit={{ scale: 0, opacity: 0, y: -100 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="absolute inset-0 z-[60] flex items-center justify-center pointer-events-none"
            >
              <div className="flex flex-col items-center bg-black/50 p-8 rounded-3xl backdrop-blur-md border border-white/20">
                <motion.div
                  animate={{ 
                    scale: [1, 1.5, 1],
                    rotate: [0, 360]
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="relative"
                >
                  <span className="text-9xl drop-shadow-[0_0_30px_rgba(255,255,255,0.8)]">{activeGift.icon}</span>
                  {/* Sparkles */}
                  <motion.div 
                    animate={{ opacity: [0, 1, 0], scale: [0.5, 1.5, 0.5] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="absolute -top-4 -right-4 text-yellow-400"
                  >
                    <ThreeDIcon icon={Star} size={32} color="accent" />
                  </motion.div>
                </motion.div>
                
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-gradient-to-r from-accent via-yellow-500 to-accent backdrop-blur-md px-6 py-3 rounded-full mt-6 shadow-2xl border-2 border-white/20"
                >
                  <p className="text-primary font-black text-lg flex items-center gap-2">
                    <span>أرسل زائر</span>
                    <span className="bg-white/20 px-2 rounded">{activeGift.name}</span>
                    <span>!</span>
                  </p>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Moderation Notification (Diamond Frame + Marquee) */}
        <AnimatePresence>
          {moderationNotification && (
            <motion.div 
              initial={{ opacity: 0, x: 100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -100 }}
              className="absolute top-40 inset-x-4 z-40"
            >
              <div className="relative h-14 bg-gradient-to-r from-red-600/80 via-orange-500/80 to-red-600/80 backdrop-blur-md rounded-xl border-2 border-red-300 shadow-[0_0_20px_rgba(239,68,68,0.5)] overflow-hidden">
                {/* Diamond Corners */}
                <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-6 h-6 bg-red-300 rotate-45 border border-white/50 shadow-lg" />
                <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-6 h-6 bg-red-300 rotate-45 border border-white/50 shadow-lg" />
                
                {/* Marquee Content */}
                <div className="h-full flex items-center overflow-hidden">
                  <motion.div 
                    animate={{ x: ['100%', '-100%'] }}
                    transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                    className="whitespace-nowrap flex items-center gap-4 px-4"
                  >
                    <span className="text-white font-black text-lg drop-shadow-md">
                      ⚠️ {moderationNotification.admin} قام بتنفيذ إجراء {moderationNotification.action} على {moderationNotification.target} ⚠️
                    </span>
                    <span className="text-white/60 font-bold text-sm">يرجى الالتزام بالقواعد!</span>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Gift Notification (Diamond Frame + Marquee) */}
        <AnimatePresence>
          {giftNotification && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-24 inset-x-4 z-40"
            >
              <div className="relative h-14 bg-gradient-to-r from-blue-600/80 via-cyan-500/80 to-blue-600/80 backdrop-blur-md rounded-xl border-2 border-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.5)] overflow-hidden">
                {/* Diamond Corners */}
                <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-6 h-6 bg-cyan-300 rotate-45 border border-white/50 shadow-lg" />
                <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-6 h-6 bg-cyan-300 rotate-45 border border-white/50 shadow-lg" />
                
                {/* Marquee Content */}
                <div className="h-full flex items-center overflow-hidden">
                  <motion.div 
                    animate={{ x: ['100%', '-100%'] }}
                    transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                    className="whitespace-nowrap flex items-center gap-4 px-4"
                  >
                    <span className="text-white font-black text-lg drop-shadow-md">
                      💎 {giftNotification.sender} أرسل {giftNotification.gift} {giftNotification.icon} إلى {giftNotification.recipient} 💎
                    </span>
                    <span className="text-white/60 font-bold text-sm">شكراً لك على كرمك!</span>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <header className={cn(
          "p-4 flex items-center justify-between shadow-md z-10 border-b border-white/10 transition-colors duration-500",
          isMeetingRoom ? "bg-blue-900" : "bg-black"
        )}>
          <div className="flex items-center gap-3 bg-white/20 px-4 py-2 rounded-full border border-white/10">
            {isMeetingRoom && (
              <button 
                onClick={handleLeaveMeeting}
                className="bg-red-500 text-white text-[10px] px-2 py-1 rounded-lg font-bold hover:bg-red-600 transition-colors"
              >
                إنهاء الاجتماع
              </button>
            )}
            <div className="flex flex-col relative">
              <AnimatePresence mode="wait">
                <motion.div 
                  key={isMeetingRoom ? 'meeting' : (isMicOn ? 'speaker' : 'room')}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="flex items-center gap-2 cursor-pointer"
                  onClick={() => setShowStatusPicker(!showStatusPicker)}
                >
                  <h1 className={cn(
                    "text-sm font-black leading-tight font-serif italic transition-colors",
                    isMicOn ? "text-green-100" : "text-white"
                  )}>
                    {isMeetingRoom ? 'غرفة الاجتماعات الخاصة' : (isMicOn ? (profile?.displayName || 'أنت تتحدث...') : 'الميك متاح')}
                  </h1>
                  {!isMeetingRoom && (
                    <div className={cn(
                      "w-2 h-2 rounded-full border border-white/20",
                      profile?.status === 'online' ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" :
                      profile?.status === 'busy' ? "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]" :
                      "bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]"
                    )} />
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Quick Status Picker */}
              <AnimatePresence>
                {showStatusPicker && !isMeetingRoom && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.9 }}
                    className="absolute top-full mt-2 right-0 bg-black/90 backdrop-blur-xl border border-white/10 rounded-2xl p-2 shadow-2xl z-[100] min-w-[120px]"
                  >
                    {[
                      { id: 'online', label: 'متصل', color: 'bg-green-500' },
                      { id: 'busy', label: 'مشغول', color: 'bg-red-500' },
                      { id: 'sleeping', label: 'نائم', color: 'bg-blue-500' }
                    ].map((s) => (
                      <button
                        key={s.id}
                        onClick={() => {
                          updateStatus(s.id as any);
                          setShowStatusPicker(false);
                        }}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2 rounded-xl transition-all hover:bg-white/10 text-right",
                          profile?.status === s.id ? "text-accent" : "text-white/60"
                        )}
                      >
                        <div className={cn("w-2 h-2 rounded-full", s.color)} />
                        <span className="text-xs font-bold">{s.label}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex items-center gap-1 text-[10px] text-white/80">
                {isMicOn || peers.some(p => p.isSpeaking) ? (
                  <span className="flex items-center gap-1 text-green-200 animate-pulse">
                    <ThreeDIcon icon={Mic} size={10} color="accent" />
                    {isMicOn ? 'أنت تتحدث' : 'شخص ما يتحدث'}
                  </span>
                ) : (
                  <>
                    <span>{peers.length + 1}</span>
                    <ThreeDIcon icon={Volume2} size={10} color="white" />
                  </>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4 text-white">
            <button className="hover:scale-110 transition-transform"><ThreeDIcon icon={Volume2} size={24} color="white" /></button>
            <button className="hover:scale-110 transition-transform"><ThreeDIcon icon={Bell} size={24} color="white" /></button>
            <div className="flex items-center gap-2">
              {canManageRoom && (
                <button 
                  onClick={() => setIsManagementModalOpen(true)}
                  className="hover:scale-110 transition-transform text-accent flex flex-col items-center"
                  title="إدارة الغرفة"
                >
                  <ThreeDIcon icon={Shield} size={24} color="accent" />
                </button>
              )}
              <button 
                onClick={() => setIsMembersOpen(true)}
                className="hover:scale-110 transition-transform"
                title="أعضاء الغرفة"
              >
                <ThreeDIcon icon={Users} size={24} color="white" />
              </button>
            </div>
            <button onClick={onClose} className="hover:scale-110 transition-transform ml-2"><ThreeDIcon icon={X} size={24} color="white" /></button>
          </div>
        </header>

        {/* Sub-header / Announcement Bar */}
        <div className={cn(
          "py-2 text-center border-b border-white/5 transition-colors duration-500",
          isMeetingRoom ? "bg-blue-800/50" : "bg-[#1A1A1A]"
        )}>
          <p className="text-xs font-bold text-white/70">{isMicOn ? 'يتحدث الآن' : (isMeetingRoom ? 'اجتماع مغلق' : 'Mic Free')}</p>
          <p className="text-[10px] text-white/40">{isMicOn ? formatMicTime(micSeconds) : '--:--'}</p>
        </div>

        {/* Main Content Area (Scrollable) */}
        <div className="flex-1 overflow-hidden relative flex flex-col">
          {/* Meeting Room Background or Custom Background */}
          <div className="absolute inset-0 z-0">
            <AnimatePresence>
              {(isMeetingRoom || roomBackground) && (
                <motion.img 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  src={isMeetingRoom ? "https://images.unsplash.com/photo-1517502884422-41eaead166d4?q=80&w=2070&auto=format&fit=crop" : roomBackground!} 
                  alt="Room Background" 
                  className="absolute inset-0 w-full h-full object-cover opacity-40"
                />
              )}
            </AnimatePresence>
            <div className={cn("absolute inset-0 bg-gradient-to-b transition-colors duration-500", themeColor)} />
          </div>

          {/* Chat Messages */}
          <div className="flex-1 p-4 space-y-2 overflow-y-auto scrollbar-hide relative z-10">
            {Object.keys(typingUsers).length > 0 && (
              <div className="text-[10px] text-accent/60 font-bold italic animate-pulse mb-2">
                {Object.values(typingUsers).join(', ')} جاري الكتابة...
              </div>
            )}
            {micError && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-4 mb-4 flex flex-col gap-3 backdrop-blur-md">
                <div className="flex items-start gap-3 text-red-500">
                  <div className="w-8 h-8 bg-red-500/20 rounded-full flex items-center justify-center shrink-0">
                    <ThreeDIcon icon={Shield} size={16} color="error" />
                  </div>
                  <div className="flex flex-col gap-1 text-right">
                    <span className="text-sm font-black">مشكلة في الوصول للميكروفون</span>
                    <p className="text-[10px] text-red-500/70 leading-relaxed">
                      {micError === 'Permission denied' 
                        ? 'يرجى السماح بالوصول للميكروفون من إعدادات المتصفح وقفل القفل بجانب رابط الموقع.' 
                        : micError}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <button 
                    onClick={() => window.location.reload()}
                    className="bg-gray-200 text-gray-700 text-[10px] font-black py-2 px-4 rounded-xl hover:bg-gray-300 transition-colors"
                  >
                    تحديث الصفحة
                  </button>
                  <button 
                    onClick={retryMic}
                    className="bg-red-500 text-white text-[10px] font-black py-2 px-4 rounded-xl hover:bg-red-600 transition-colors shadow-lg shadow-red-500/20"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              </div>
            )}
            {messages.map((msg) => (
              <ChatMessage 
                key={msg.id}
                user={msg.user} 
                subUser={msg.subUser || undefined}
                text={msg.text} 
                time={msg.time} 
                borderColor={msg.borderColor} 
                roomRole={msg.roomRole}
                icon={msg.icon} 
                font={msg.font}
                color={msg.color}
                nameStyle={msg.nameStyle}
                isVip={msg.isVip}
                vipFrame={msg.vipFrame}
                vipBackground={msg.vipBackground}
              />
            ))}
            <div ref={chatEndRef} />
          </div>
        </div>

        {/* Bottom Input Bar */}
        <footer className="bg-black p-4 flex flex-col gap-2 shadow-[0_-4px_10px_rgba(0,0,0,0.3)] border-t border-white/10">
          {/* Style Settings Menu */}
          <AnimatePresence>
            {showStyleSettings && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="bg-white rounded-2xl p-4 flex flex-col gap-4 shadow-2xl border border-accent/20"
              >
                <div className="flex flex-col gap-2">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">أيقونة الإرسال</p>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {sendIcons.map((i) => {
                      const Icon = i.value === 'Send' ? Send : i.value === 'MessageSquare' ? MessageSquare : i.value === 'ArrowRight' ? ArrowRight : Zap;
                      return (
                        <button 
                          key={i.value}
                          onClick={() => setSendIcon(i.value)}
                          className={cn(
                            "px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-2",
                            sendIcon === i.value ? "bg-accent text-primary" : "bg-gray-100 text-gray-600"
                          )}
                        >
                          <ThreeDIcon icon={Icon} size={16} color={sendIcon === i.value ? "primary" : "accent"} />
                          {i.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">نوع الخط</p>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {fonts.map((f) => (
                      <button 
                        key={f.value}
                        onClick={() => setMessageFont(f.value)}
                        className={cn(
                          "px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                          messageFont === f.value ? "bg-accent text-primary" : "bg-gray-100 text-gray-600"
                        )}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">لون النص</p>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {colors.map((c) => (
                      <button 
                        key={c.value}
                        onClick={() => setMessageColor(c.value)}
                        className={cn(
                          "w-8 h-8 rounded-full border-2 transition-all shrink-0",
                          c.value.replace('text-', 'bg-'),
                          messageColor === c.value ? "border-accent scale-110" : "border-transparent"
                        )}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Background Settings Menu */}
          <AnimatePresence>
            {showBackgroundSettings && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="bg-white rounded-2xl p-4 flex flex-col gap-4 shadow-2xl border border-accent/20"
              >
                <div className="flex flex-col gap-2">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">خلفية الغرفة</p>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {backgrounds.map((bg) => (
                      <button 
                        key={bg.id}
                        onClick={() => setRoomBackground(bg.url)}
                        className={cn(
                          "px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                          roomBackground === bg.url ? "bg-accent text-primary" : "bg-gray-100 text-gray-600"
                        )}
                      >
                        {bg.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">لون السمة</p>
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {themes.map((theme) => (
                      <button 
                        key={theme.id}
                        onClick={() => setThemeColor(theme.class)}
                        className={cn(
                          "px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                          themeColor === theme.class ? "bg-accent text-primary" : "bg-gray-100 text-gray-600"
                        )}
                      >
                        {theme.name}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Emoji Picker */}
          <AnimatePresence>
            {showEmojis && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="bg-white/80 backdrop-blur-md rounded-xl p-2 flex gap-2 overflow-x-auto"
              >
                {emojis.map((emoji) => (
                  <button 
                    key={emoji}
                    onClick={() => {
                      setMessage(prev => prev + emoji);
                      setShowEmojis(false);
                    }}
                    className="text-xl hover:scale-125 transition-transform"
                  >
                    {emoji}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Audio Settings Menu */}
          <AnimatePresence>
            {showAudioSettings && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="bg-white rounded-2xl p-4 flex flex-col gap-4 shadow-2xl border border-accent/20 mb-2"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <button onClick={() => setShowAudioSettings(false)} className="text-gray-400">
                      <ThreeDIcon icon={X} size={16} color="white" />
                    </button>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">إعدادات الصوت</p>
                  </div>

                  {/* Volume Controls */}
                  <div className="flex flex-col gap-6 border-b border-white/10 pb-6">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-black text-white/60 uppercase tracking-widest text-right">مستوى صوت الميكروفون</p>
                        <span className="text-[11px] font-black text-accent">{micVolume}%</span>
                      </div>
                      <div className="relative h-2 bg-white/5 rounded-full overflow-hidden">
                        <input 
                          type="range" 
                          min="0" 
                          max="200" 
                          value={micVolume} 
                          onChange={(e) => setMicVolume(Number(e.target.value))}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <div className="absolute inset-y-0 left-0 bg-accent rounded-full" style={{ width: `${(micVolume / 200) * 100}%` }} />
                      </div>
                    </div>
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-black text-white/60 uppercase tracking-widest text-right">مستوى صوت الغرفة</p>
                        <span className="text-[11px] font-black text-accent">{roomVolume}%</span>
                      </div>
                      <div className="relative h-2 bg-white/5 rounded-full overflow-hidden">
                        <input 
                          type="range" 
                          min="0" 
                          max="100" 
                          value={roomVolume} 
                          onChange={(e) => setRoomVolume(Number(e.target.value))}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                        />
                        <div className="absolute inset-y-0 left-0 bg-accent rounded-full" style={{ width: `${roomVolume}%` }} />
                      </div>
                    </div>
                  </div>

                  {/* Input Device Selection */}
                  <div className="flex flex-col gap-4 border-b border-white/10 pb-6 pt-2">
                    <p className="text-[11px] font-black text-white/60 uppercase tracking-widest text-right">مصدر الصوت</p>
                    <div className="flex flex-col gap-2 max-h-40 overflow-y-auto pr-1 thin-scrollbar">
                      {availableDevices.map((device) => (
                        <button 
                          key={device.deviceId}
                          onClick={() => setSelectedDeviceId(device.deviceId)}
                          className={cn(
                            "w-full px-4 py-3 rounded-2xl text-[11px] font-bold transition-all flex items-center justify-between gap-3 text-right border",
                            selectedDeviceId === device.deviceId 
                              ? "bg-accent/10 border-accent/50 text-accent" 
                              : "bg-white/5 border-white/5 text-white/70 hover:bg-white/10 hover:border-white/10"
                          )}
                        >
                          <div className="flex items-center gap-3">
                            {device.label.toLowerCase().includes('stereo mix') || device.label.toLowerCase().includes('mixage stéréo') ? (
                              <ThreeDIcon icon={Music} size={14} color={selectedDeviceId === device.deviceId ? "accent" : "white"} />
                            ) : (
                              <ThreeDIcon icon={Mic} size={14} color={selectedDeviceId === device.deviceId ? "accent" : "white"} />
                            )}
                          </div>
                          <span className="truncate flex-1">{device.label || `جهاز ${device.deviceId.slice(0, 5)}`}</span>
                          {selectedDeviceId === device.deviceId && <ThreeDIcon icon={Check} size={14} color="accent" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Output Device Selection */}
                  <div className="flex flex-col gap-4 pt-2">
                    <p className="text-[11px] font-black text-white/60 uppercase tracking-widest text-right">مخرج الصوت</p>
                    <div className="flex flex-col gap-2 max-h-40 overflow-y-auto pr-1 thin-scrollbar">
                      {availableOutputDevices.map((device) => (
                        <button 
                          key={device.deviceId}
                          onClick={() => setSelectedOutputDeviceId(device.deviceId)}
                          className={cn(
                            "w-full px-4 py-3 rounded-2xl text-[11px] font-bold transition-all flex items-center justify-between gap-3 text-right border",
                            selectedOutputDeviceId === device.deviceId 
                              ? "bg-accent/10 border-accent/50 text-accent" 
                              : "bg-white/5 border-white/5 text-white/70 hover:bg-white/10 hover:border-white/10"
                          )}
                        >
                          <span className="truncate flex-1">{device.label || `مخرج ${device.deviceId.slice(0, 5)}`}</span>
                          {selectedOutputDeviceId === device.deviceId && <ThreeDIcon icon={Check} size={14} color="accent" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsRoomMuted(!isRoomMuted)}
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center text-white transition-all shadow-lg",
                isRoomMuted ? "bg-red-500" : "bg-white/20 hover:bg-white/40"
              )}
              title={isRoomMuted ? "إلغاء كتم الغرفة" : "كتم الغرفة"}
            >
              <ThreeDIcon icon={isRoomMuted ? VolumeX : Volume2} size={24} color={isRoomMuted ? "error" : "white"} />
            </button>
            <button 
              onClick={() => {
                const newState = !showAudioSettings;
                setShowAudioSettings(newState);
                if (newState) {
                  getDevices();
                }
                setShowBackgroundSettings(false);
                setShowStyleSettings(false);
                setShowEmojis(false);
              }}
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center text-white transition-all shadow-lg",
                showAudioSettings ? "bg-accent text-primary" : "bg-white/20 hover:bg-white/40"
              )}
              title="إعدادات الصوت"
            >
              <ThreeDIcon icon={Settings} size={24} color={showAudioSettings ? "accent" : "white"} />
            </button>
            <button 
              onClick={() => {
                setShowLanguageSettings(!showLanguageSettings);
                setShowBackgroundSettings(false);
                setShowStyleSettings(false);
                setShowEmojis(false);
                setShowAudioSettings(false);
              }}
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center text-white transition-all shadow-lg",
                showLanguageSettings ? "bg-accent" : "bg-white/20 hover:bg-white/40"
              )}
              title="تغيير اللغة"
            >
              <ThreeDIcon icon={Globe} size={24} color={showLanguageSettings ? "white" : "white"} />
            </button>
            <button 
              onClick={() => {
                setShowBackgroundSettings(!showBackgroundSettings);
                setShowStyleSettings(false);
                setShowEmojis(false);
                setShowAudioSettings(false);
                setShowLanguageSettings(false);
              }}
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center text-white transition-all shadow-lg",
                showBackgroundSettings ? "bg-accent" : "bg-white/20 hover:bg-white/40"
              )}
            >
              <ThreeDIcon icon={ImageIcon} size={24} color={showBackgroundSettings ? "accent" : "white"} />
            </button>
            <button 
              onClick={() => {
                setShowStyleSettings(!showStyleSettings);
                setShowBackgroundSettings(false);
                setShowEmojis(false);
                setShowAudioSettings(false);
              }}
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center text-white transition-all shadow-lg",
                showStyleSettings ? "bg-accent" : "bg-white/20 hover:bg-white/40"
              )}
            >
              <ThreeDIcon icon={Type} size={24} color={showStyleSettings ? "accent" : "white"} />
            </button>
            <button 
              onClick={() => {
                const newRaisedState = !isHandRaised;
                setIsHandRaised(newRaisedState);
                emitToggleHand(newRaisedState);
              }}
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center text-white transition-all shadow-lg relative overflow-hidden",
                isHandRaised ? "bg-accent text-primary" : "bg-white/20 hover:bg-white/40"
              )}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={isHandRaised ? 'raised' : 'lowered'}
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  exit={{ scale: 0, rotate: 180 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <ThreeDIcon icon={Hand} size={24} color={isHandRaised ? "accent" : "white"} />
                </motion.div>
              </AnimatePresence>
            </button>
            <button 
              onClick={() => setIsMicOn(!isMicOn)}
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center text-white transition-all shadow-lg relative overflow-hidden",
                isMicOn ? "bg-accent" : "bg-white/20 hover:bg-white/40"
              )}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={isMicOn ? 'on' : 'off'}
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  exit={{ scale: 0, rotate: 180 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <ThreeDIcon icon={Mic} size={24} color={isMicOn ? "accent" : "white"} />
                </motion.div>
              </AnimatePresence>
              {isMicOn && (
                <motion.div 
                  animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0, 0.3] }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="absolute inset-0 bg-white rounded-full"
                />
              )}
            </button>
            <button 
              onClick={() => {
                setSelectedRecipient(null);
                setShowGifts(true);
              }}
              className="w-10 h-10 bg-white/20 hover:bg-white/40 rounded-full flex items-center justify-center text-white transition-all"
            >
              <ThreeDIcon icon={Gift} size={24} color="accent" />
            </button>
            <button 
              onClick={() => setShowGames(true)}
              className="w-10 h-10 bg-accent hover:bg-yellow-500 rounded-full flex items-center justify-center text-primary transition-all shadow-lg shadow-accent/20"
            >
              <ThreeDIcon icon={Gamepad2} size={24} color="accent" />
            </button>
          </div>

          {/* Moderation Quick Toolbar */}
          {(hasPermission(myRoomRole, Permission.CLEAR_CHAT) || hasPermission(myRoomRole, Permission.BROADCAST)) && (
            <div className="flex gap-2 mb-2">
              {hasPermission(myRoomRole, Permission.CLEAR_CHAT) && (
                <button 
                  onClick={handleClearChat}
                  className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-500 py-2 rounded-xl flex items-center justify-center gap-2 border border-red-500/20 transition-all text-[10px] font-black"
                >
                  <ThreeDIcon icon={Trash2} size={14} color="error" />
                  <span>مسح الدردشة</span>
                </button>
              )}
              {hasPermission(myRoomRole, Permission.BROADCAST) && (
                <button 
                  onClick={handleBroadcast}
                  className="flex-1 bg-accent/10 hover:bg-accent/20 text-accent py-2 rounded-xl flex items-center justify-center gap-2 border border-accent/20 transition-all text-[10px] font-black"
                >
                  <ThreeDIcon icon={Megaphone} size={14} color="accent" />
                  <span>رسالة عامة</span>
                </button>
              )}
            </div>
          )}

          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <input 
                type="text" 
                value={message}
                onChange={(e) => handleTyping(e.target.value, false)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="اكتب رسالة..."
                className="w-full bg-white rounded-xl py-3 pl-20 pr-4 text-right text-sm text-black font-bold focus:outline-none shadow-inner"
              />
              <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-3">
                <button 
                  onClick={() => {
                    setShowEmojis(!showEmojis);
                    setShowStyleSettings(false);
                    setShowBackgroundSettings(false);
                  }}
                  className="text-gray-400 hover:text-accent transition-colors"
                >
                  <ThreeDIcon icon={Smile} size={20} color="accent" />
                </button>
                <button 
                  onClick={() => {
                    setSelectedRecipient(null);
                    setShowGifts(true);
                  }}
                  className="text-gray-400 hover:text-accent transition-colors"
                >
                  <ThreeDIcon icon={Gift} size={20} color="accent" />
                </button>
              </div>
            </div>

            <button 
              onClick={handleSendMessage}
              className="w-10 h-10 bg-gradient-to-br from-accent to-blue-600 hover:opacity-90 rounded-full flex items-center justify-center text-white shadow-lg transition-all active:scale-90"
            >
              {sendIcon === 'Send' && <ThreeDIcon icon={Send} size={20} color="white" />}
              {sendIcon === 'MessageSquare' && <ThreeDIcon icon={MessageSquare} size={20} color="white" />}
              {sendIcon === 'ArrowRight' && <ThreeDIcon icon={ArrowRight} size={20} color="white" />}
              {sendIcon === 'Zap' && <ThreeDIcon icon={Zap} size={20} color="white" />}
            </button>
          </div>
        </footer>

        {/* Private Chat Notification */}
        <AnimatePresence>
          {privateChatNotification && (
            <motion.div 
              initial={{ opacity: 0, y: -50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -50, scale: 0.9 }}
              onClick={() => {
                // Find the member to open chat
                const member = allMembers.find(m => m.id === privateChatNotification.fromId);
                if (member) {
                  setPrivateChatTarget(member);
                  setPrivateChatNotification(null);
                }
              }}
              className="absolute top-20 inset-x-4 z-[110] cursor-pointer"
            >
              <div className="bg-white/90 backdrop-blur-md rounded-2xl p-4 shadow-2xl border-2 border-accent flex items-center gap-4">
                <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center text-primary shrink-0 shadow-lg">
                  <ThreeDIcon icon={Send} size={24} color="accent" />
                </div>
                <div className="flex-1 text-right">
                  <p className="text-xs font-black text-accent">رسالة خاصة جديدة</p>
                  <p className="text-sm font-bold text-black truncate">{privateChatNotification.fromName}: {privateChatNotification.text}</p>
                </div>
                <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                  <ThreeDIcon icon={ChevronLeft} size={16} color="white" />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {privateChatTarget && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setPrivateChatTarget(null)}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm z-[90]"
              />
              <motion.div 
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                className="absolute bottom-0 inset-x-0 bg-white rounded-t-[2.5rem] h-[80%] flex flex-col z-[100] shadow-2xl"
              >
                <header className={cn(
                  "p-4 border-b flex items-center justify-between rounded-t-[2.5rem] relative overflow-hidden",
                  privateChatTarget.isVip ? "bg-gradient-to-r from-yellow-500/20 via-yellow-400/10 to-transparent border-yellow-500/30" : "bg-gray-50"
                )}>
                  {privateChatTarget.isVip && (
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20 mix-blend-overlay pointer-events-none" />
                  )}
                  <div className="flex items-center gap-3 relative z-10">
                    <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-accent">
                      <img src={privateChatTarget.avatar || undefined} alt={privateChatTarget.name} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <h3 className="font-black text-black text-sm">{privateChatTarget.name}</h3>
                      <p className="text-[10px] text-green-500 font-bold">متصل الآن</p>
                    </div>
                  </div>
                <div className="flex items-center gap-2 relative z-10">
                  <button 
                    onClick={() => handleStartCall('voice')}
                    className="p-2 hover:bg-accent/10 rounded-full text-accent transition-colors"
                  >
                    <ThreeDIcon icon={Phone} size={20} color="accent" />
                  </button>
                  <button 
                    onClick={() => handleStartCall('video')}
                    className="p-2 hover:bg-accent/10 rounded-full text-accent transition-colors"
                  >
                    <ThreeDIcon icon={Video} size={20} color="accent" />
                  </button>
                  <button onClick={() => setPrivateChatTarget(null)} className="p-2 bg-white rounded-full shadow-sm">
                    <ThreeDIcon icon={X} size={20} color="white" />
                  </button>
                </div>
                </header>

                <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 bg-gray-50/50">
                  {filteredPrivateMessages.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400 gap-2">
                      <ThreeDIcon icon={Send} size={40} color="white" className="opacity-20" />
                      <p className="text-xs font-bold">ابدأ المحادثة الآن</p>
                    </div>
                  ) : (
                    filteredPrivateMessages.map((msg) => (
                      <div 
                        key={msg.id} 
                        className={cn(
                          "max-w-[80%] p-3 rounded-2xl text-sm font-bold shadow-sm",
                          msg.fromId === profile?.uid 
                            ? "bg-accent text-primary self-end rounded-tr-none" 
                            : "bg-white text-black self-start rounded-tl-none"
                        )}
                      >
                        <p>{msg.text}</p>
                        <p className="text-[8px] opacity-50 mt-1 text-left">{msg.time}</p>
                      </div>
                    ))
                  )}
                  {privateTyping && (
                    <div className="self-start bg-white/50 px-4 py-2 rounded-2xl text-[10px] text-gray-400 italic animate-pulse">
                      جاري الكتابة...
                    </div>
                  )}
                </div>

                <footer className="p-4 bg-white border-t flex items-center gap-2">
                  <button 
                    onClick={() => handleSendGiftToMember(privateChatTarget)}
                    className="w-10 h-10 bg-yellow-500 rounded-full flex items-center justify-center text-white shadow-lg"
                  >
                    <ThreeDIcon icon={Gift} size={20} color="accent" />
                  </button>
                  <input 
                    type="text" 
                    value={privateMessage}
                    onChange={(e) => handleTyping(e.target.value, true)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendPrivateMessage()}
                    placeholder="اكتب رسالة خاصة..."
                    className="flex-1 bg-gray-100 rounded-xl py-3 px-4 text-right text-sm text-black font-bold focus:outline-none"
                  />
                  <button 
                    onClick={handleSendPrivateMessage}
                    className="w-10 h-10 bg-gradient-to-br from-accent to-blue-600 hover:opacity-90 rounded-full flex items-center justify-center text-white shadow-lg"
                  >
                    <ThreeDIcon icon={Send} size={20} color="white" />
                  </button>
                </footer>
              </motion.div>
            </>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {showGifts && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowGifts(false)}
                className="absolute inset-0 bg-black/40 z-[110] backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                className="absolute bottom-0 inset-x-0 bg-white rounded-t-[2.5rem] p-6 z-[120] shadow-2xl"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-yellow-500 rounded-xl flex items-center justify-center text-white">
                      <ThreeDIcon icon={Gift} size={20} color="accent" />
                    </div>
                    <div>
                      <h3 className="font-black text-black">إرسال هدية</h3>
                      <p className="text-[10px] text-gray-400">إلى: <span className="text-accent font-bold">{selectedRecipient?.name || 'الجميع'}</span></p>
                    </div>
                  </div>
                  <button onClick={() => setShowGifts(false)} className="p-2 bg-gray-100 rounded-full">
                    <ThreeDIcon icon={X} size={20} color="accent" />
                  </button>
                </div>
                
                <div className="grid grid-cols-4 gap-4">
                  {gifts.map((gift) => (
                    <button 
                      key={gift.id}
                      onClick={() => handleSendGift(gift)}
                      className="flex flex-col items-center gap-2 p-3 rounded-2xl hover:bg-gray-50 transition-all active:scale-90"
                    >
                      <span className="text-3xl">{gift.icon}</span>
                      <span className="text-[10px] font-bold text-gray-800">{gift.name}</span>
                      <div className="flex items-center gap-1 text-[8px] text-accent font-bold">
                        <span>{gift.price}</span>
                        <ThreeDIcon icon={Star} size={8} color="accent" />
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-8 flex items-center justify-between bg-gray-50 p-4 rounded-2xl">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-accent/20 rounded-full flex items-center justify-center">
                      <ThreeDIcon icon={Star} size={16} color="accent" />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] text-gray-400">رصيدك</span>
                      <span className="text-sm font-bold text-black">1,240</span>
                    </div>
                  </div>
                  <button className="bg-accent text-white px-6 py-2 rounded-full text-xs font-bold shadow-lg shadow-accent/30">
                    شحن
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Games Modal */}
        <GamesModal 
          isOpen={showGames} 
          onClose={() => setShowGames(false)} 
          allMembers={allMembers}
          socket={socket}
        />

        {/* Call UI Overlay */}
        <AnimatePresence>
          {callStatus !== 'idle' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[200] bg-primary/95 backdrop-blur-xl flex flex-col items-center justify-center p-8 text-center"
            >
              <div className="relative mb-8">
                <div className="w-32 h-32 rounded-full bg-accent/20 flex items-center justify-center animate-pulse">
                  <div className="w-24 h-24 rounded-full bg-accent/40 flex items-center justify-center">
                    {callType === 'voice' ? <ThreeDIcon icon={Phone} size={48} color="accent" /> : <ThreeDIcon icon={Video} size={48} color="accent" />}
                  </div>
                </div>
                {callStatus === 'ringing' && (
                  <motion.div 
                    animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="absolute inset-0 border-4 border-accent rounded-full"
                  />
                )}
              </div>

              <h2 className="text-2xl font-black text-white mb-2">
                {callStatus === 'calling' && 'جاري الاتصال...'}
                {callStatus === 'ringing' && `مكالمة ${callType === 'voice' ? 'صوتية' : 'فيديو'} واردة`}
                {callStatus === 'connected' && 'متصل الآن'}
              </h2>
              <p className="text-white/60 mb-12">
                {callStatus === 'ringing' ? incomingCall?.fromName : (privateChatTarget?.name || 'زائر')}
              </p>

              {callStatus === 'connected' && callType === 'video' && (
                <div className="w-full max-w-sm aspect-video bg-black rounded-3xl mb-12 overflow-hidden border-2 border-accent/20">
                  <div className="w-full h-full flex items-center justify-center text-white/20">
                    <ThreeDIcon icon={Video} size={48} color="white" />
                  </div>
                </div>
              )}

              <div className="flex items-center gap-8">
                {callStatus === 'ringing' ? (
                  <>
                    <button 
                      onClick={handleRejectCall}
                      className="w-16 h-16 bg-red-500 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform"
                    >
                      <ThreeDIcon icon={PhoneOff} size={32} color="white" />
                    </button>
                    <button 
                      onClick={handleAcceptCall}
                      className="w-16 h-16 bg-green-500 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform"
                    >
                      <ThreeDIcon icon={Phone} size={32} color="white" />
                    </button>
                  </>
                ) : (
                  <button 
                    onClick={handleEndCall}
                    className="w-20 h-20 bg-red-500 text-white rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform"
                  >
                    <ThreeDIcon icon={PhoneOff} size={40} color="white" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Language Settings Modal */}
        <AnimatePresence>
          {showLanguageSettings && (
            <>
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowLanguageSettings(false)}
                className="absolute inset-0 bg-black/40 z-[110] backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                className="absolute bottom-0 inset-x-0 bg-white rounded-t-[2.5rem] p-6 z-[120] shadow-2xl"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-black text-black">تغيير اللغة</h3>
                  <button onClick={() => setShowLanguageSettings(false)} className="p-2 bg-gray-100 rounded-full">
                    <ThreeDIcon icon={X} size={20} color="accent" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {languages.map((lang) => (
                    <button 
                      key={lang.code}
                      onClick={() => {
                        setLanguage(lang.code);
                        setShowLanguageSettings(false);
                      }}
                      className={cn(
                        "p-4 rounded-2xl font-bold text-sm transition-all",
                        language === lang.code ? "bg-accent text-white" : "bg-gray-100 text-black hover:bg-gray-200"
                      )}
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Room Settings Modal */}
        <RoomSettingsModal 
          isOpen={isManagementModalOpen}
          onClose={() => setIsManagementModalOpen(false)}
          roomData={roomData || room}
          onUpdate={handleUpdateRoomSettings}
        />

        {/* Custom Modals & Notifications */}
        <AnimatePresence>
          {notification && (
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className={cn(
                "fixed bottom-24 left-1/2 -translate-x-1/2 px-6 py-3 rounded-2xl shadow-2xl z-[200] font-bold text-white",
                notification.type === 'success' ? "bg-green-500" : notification.type === 'error' ? "bg-red-500" : "bg-accent"
              )}
            >
              {notification.message}
            </motion.div>
          )}

          {confirmModal && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4" dir={document.documentElement.dir}>
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white rounded-[2.5rem] p-8 max-w-sm w-full shadow-2xl border border-gray-100"
              >
                <h3 className="text-xl font-black text-gray-900 mb-2">{confirmModal.title}</h3>
                <p className="text-gray-500 text-sm mb-8">{confirmModal.message}</p>
                <div className="flex gap-3">
                  <button 
                    onClick={confirmModal.onConfirm}
                    className="flex-1 bg-red-500 text-white py-4 rounded-2xl font-black shadow-lg shadow-red-500/20 active:scale-95 transition-all"
                  >
                    تأكيد
                  </button>
                  <button 
                    onClick={() => setConfirmModal(null)}
                    className="flex-1 bg-gray-50 text-gray-500 py-4 rounded-2xl font-black border border-gray-100 active:scale-95 transition-all"
                  >
                    إلغاء
                  </button>
                </div>
              </motion.div>
            </div>
          )}

          {promptModal && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[200] flex items-center justify-center p-4" dir={document.documentElement.dir}>
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="bg-white rounded-[2.5rem] p-8 max-w-sm w-full shadow-2xl border border-gray-100"
              >
                <h3 className="text-xl font-black text-gray-900 mb-6">{promptModal.title}</h3>
                <textarea 
                  value={promptValue}
                  onChange={(e) => setPromptValue(e.target.value)}
                  placeholder={promptModal.placeholder}
                  className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-6 text-sm focus:outline-none focus:border-accent/50 transition-all h-32 resize-none mb-6"
                />
                <div className="flex gap-3">
                  <button 
                    onClick={() => promptModal.onConfirm(promptValue)}
                    className="flex-1 bg-accent text-white py-4 rounded-2xl font-black shadow-lg shadow-accent/20 active:scale-95 transition-all"
                  >
                    إرسال
                  </button>
                  <button 
                    onClick={() => {
                      setPromptModal(null);
                      setPromptValue('');
                    }}
                    className="flex-1 bg-gray-50 text-gray-500 py-4 rounded-2xl font-black border border-gray-100 active:scale-95 transition-all"
                  >
                    إلغاء
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Members Drawer */}
        <MembersDrawer 
          isOpen={isMembersOpen} 
          onClose={() => setIsMembersOpen(false)} 
          isMeSpeaking={isMicOn}
          isHandRaised={isHandRaised}
          onMoveToMeeting={handleMoveToMeeting}
          onSendGift={handleSendGiftToMember}
          onModeration={handleModerationAction}
          onSetRole={handleSetRoleAction}
          onPrivateChat={(member) => {
            setPrivateChatTarget(member);
            setIsMembersOpen(false);
          }}
          peers={peers}
          guestName={guestName}
          isOwner={canManageRoom}
          onOpenManagement={() => setIsManagementModalOpen(true)}
          assignedRoles={assignedRoles}
        />
      </motion.div>
    </div>
  );
}

const AudioStream: React.FC<{ stream?: MediaStream, volume: number, outputDeviceId?: string, isMuted: boolean }> = ({ stream, volume, outputDeviceId, isMuted }) => {
  const audioRef = React.useRef<HTMLAudioElement>(null);

  React.useEffect(() => {
    if (audioRef.current && stream) {
      audioRef.current.srcObject = stream;
      audioRef.current.volume = isMuted ? 0 : volume / 100;
    }
  }, [stream, volume, isMuted]);

  React.useEffect(() => {
    if (audioRef.current && (audioRef.current as any).setSinkId && outputDeviceId) {
      (audioRef.current as any).setSinkId(outputDeviceId);
    }
  }, [outputDeviceId]);

  if (!stream) return null;

  return <audio ref={audioRef} autoPlay playsInline />;
};

const ChatMessage = React.memo(({ user, subUser, text, time, borderColor, roomRole, icon, font = 'font-sans', color = 'text-black', nameStyle, isVip: isVipProp, vipFrame, vipBackground }: { user: string, subUser?: string, text: string, time: string, borderColor: string, roomRole?: RoomRole, icon?: React.ReactNode, font?: string, color?: string, nameStyle?: string, isVip?: boolean, vipFrame?: string, vipBackground?: string }) => {
  const isVip = isVipProp || roomRole === RoomRole.VIP;
  const frameClass = VIP_FRAMES.find(f => f.id === vipFrame)?.class || '';
  const bgClass = VIP_BACKGROUNDS.find(b => b.id === vipBackground)?.class || (isVip ? "bg-gradient-to-l from-yellow-500/20 via-yellow-400/5 to-transparent border-yellow-500" : "bg-gray-50/80");

  return (
    <div className={cn(
      "flex flex-col border-l-4 p-2 relative overflow-hidden rounded-r-lg", 
      bgClass,
      frameClass,
      !isVip && !vipFrame && borderColor
    )}>
      {(isVip || vipBackground === 'galaxy') && (
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-30 mix-blend-overlay pointer-events-none" />
      )}
      <div className="flex items-center justify-between mb-1 relative z-10">
        <span className="text-[10px] text-gray-400">{time}</span>
        <div className="flex items-center gap-1">
          {roomRole && (
            <span className={cn("text-[8px] font-black px-1 rounded bg-black/5", ROLE_COLORS[roomRole])}>
              {ROLE_ICONS[roomRole]} {roomRole}
            </span>
          )}
          {!roomRole && <ThreeDIcon icon={Crown} size={12} color="accent" />}
          <div className="flex flex-col items-end">
            <span className={cn("text-xs font-black text-black font-serif italic", nameStyle)}>{user}</span>
            {subUser && <span className="text-[8px] text-gray-500 font-bold">{subUser}</span>}
          </div>
          {icon}
        </div>
      </div>
      <div className="text-right relative z-10">
        <span className={cn("text-sm font-medium", font, color)}>{text}</span>
      </div>
    </div>
  );
});

function ButterflyIcon({ color = "text-purple-400" }: { color?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("w-4 h-4 fill-current", color)}>
      <path d="M12,16C12,16 9,13 9,10C9,7 11,5 12,5C13,5 15,7 15,10C15,13 12,16 12,16M12,18C12,18 16,14 16,10C16,6 14,3 12,3C10,3 8,6 8,10C8,14 12,18 12,18M12,20C12,20 18,15 18,10C18,5 15,1 12,1C9,1 6,5 6,10C6,15 12,20 12,20Z" />
    </svg>
  );
}
