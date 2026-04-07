import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Hand, Crown, X, Search, Users, ShieldCheck, ChevronLeft, Gift, UserMinus, Shield, Settings, Mic, MicOff, Ban, Send, Check } from 'lucide-react';
import { cn } from '@/src/core/utils/cn';
import { RoomRole, ROLE_HIERARCHY, ROLE_COLORS, ROLE_ICONS, Permission, hasPermission, ROLE_PERMISSIONS, Member, MEMBERS, VIP_FRAMES, VIP_BACKGROUNDS } from '@/src/types';
import { ThreeDIcon } from './ui/ThreeDIcon';
import RolePermissionsManager from './RolePermissionsManager';

import { useFirebase } from '../../FirebaseContext';

interface MembersDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isMeSpeaking?: boolean;
  isHandRaised?: boolean;
  onMoveToMeeting?: (member: Member) => void;
  onSendGift?: (member: Member) => void;
  onModeration?: (member: Member, action: string) => void;
  onSetRole?: (member: Member, role: RoomRole) => void;
  onPrivateChat?: (member: Member) => void;
  peers?: any[];
  isOwner?: boolean;
  onOpenManagement?: () => void;
  assignedRoles?: Record<string, RoomRole>;
  guestName?: string | null;
}

export default function MembersDrawer({ 
  isOpen, 
  onClose, 
  isMeSpeaking, 
  isHandRaised,
  onMoveToMeeting, 
  onSendGift, 
  onModeration, 
  onSetRole, 
  onPrivateChat, 
  peers = [],
  isOwner,
  onOpenManagement,
  assignedRoles = {},
  guestName
}: MembersDrawerProps) {
  const { profile } = useFirebase();
  const [selectedMember, setSelectedMember] = React.useState<Member | null>(null);
  const [showRoleMenu, setShowRoleMenu] = React.useState(false);
  const [showPermissions, setShowPermissions] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedRole, setSelectedRole] = React.useState<RoomRole | null>(null);
  const [customPermissions, setCustomPermissions] = React.useState<Permission[]>([]);
  const [showPermissionSelection, setShowPermissionSelection] = React.useState(false);
  const [showRolePermissionsManager, setShowRolePermissionsManager] = React.useState(false);

  const myRoomRole = React.useMemo(() => {
    if (!profile) return RoomRole.USER;
    if (profile.email === 'ahmedbenhadine1@gmail.com') return RoomRole.WONER;
    return (profile.role === 'admin' ? RoomRole.ADMIN : RoomRole.USER) as RoomRole;
  }, [profile]);

  const PERMISSION_LABELS: Record<Permission, string> = {
    [Permission.DEVICE_BAN]: 'حظر جهاز',
    [Permission.MUTE]: 'ايقاف',
    [Permission.KICK]: 'طرد',
    [Permission.MIC_TURN]: 'دور المايك',
    [Permission.CLEAR_CHAT]: 'مسح النص للجميع',
    [Permission.BROADCAST]: 'رسالة عامة',
    [Permission.UNBAN]: 'الغاء الحظر',
    [Permission.LOGOUT_LOG]: 'سجل الخروج',
    [Permission.ACCOUNT_MGMT]: 'ادارة الحسابات',
    [Permission.MEMBER_MGMT]: 'ادارة ممبر',
    [Permission.ADMIN_MGMT]: 'ادارة ادمن',
    [Permission.SUPERADMIN_MGMT]: 'ادارة سوبر ادمن',
    [Permission.MASTER_MGMT]: 'ادارة ماستر',
    [Permission.ROOM_SETTINGS]: 'اعدادات الغرفة',
    [Permission.MOD_REPORTS]: 'تقارير المشرفين',
    [Permission.BAN]: 'حظر',
    [Permission.BAN_IP]: 'حظر IP',
    [Permission.BAN_PERMANENT]: 'حظر دائم'
  };

  const handleModeration = (member: Member, action: string) => {
    if (onModeration) {
      onModeration(member, action);
    } else {
      console.log(`Moderation action ${action} on ${member.name}`);
    }
    setSelectedMember(null);
  };

  const handleSetRole = (member: Member, role: RoomRole) => {
    setSelectedRole(role);
    setCustomPermissions(ROLE_PERMISSIONS[role] || []);
    setShowPermissionSelection(true);
    setShowRoleMenu(false);
  };

  const handleConfirmRoleAndPermissions = () => {
    if (selectedMember && selectedRole) {
      if (onSetRole) {
        onSetRole(selectedMember, selectedRole);
        // In a real app, we would also save customPermissions to Firestore
      } else {
        console.log(`Role ${selectedRole} set for ${selectedMember.name} with ${customPermissions.length} permissions`);
      }
    }
    setShowPermissionSelection(false);
    setSelectedMember(null);
    setSelectedRole(null);
  };

  const togglePermission = (perm: Permission) => {
    setCustomPermissions(prev => 
      prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]
    );
  };

  const handleSendGift = (member: Member) => {
    if (onSendGift) {
      onSendGift(member);
    }
    setSelectedMember(null);
  };

  const handlePrivateChat = (member: Member) => {
    if (onPrivateChat) {
      onPrivateChat(member);
    }
    setSelectedMember(null);
  };

  const handleMoveToMeeting = (member: Member) => {
    if (onMoveToMeeting) {
      onMoveToMeeting(member);
    } else {
      console.log(`Moving ${member.name} to meeting room`);
    }
    setSelectedMember(null);
  };

  // Create a combined list with the current user at the top
  const allMembers = React.useMemo(() => {
    let me: Member;
    if (profile) {
      const isSystemAdmin = profile.email === 'ahmedbenhadine1@gmail.com';
      const displayName = isSystemAdmin ? 'الدعم الفني' : (guestName || profile.displayName || 'أنت');
      const subName = isSystemAdmin ? (profile.displayName || 'Ahmed benhadine') : undefined;
      const nameStyle = isSystemAdmin ? 'animate-pulse text-red-500 font-black drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]' : profile.nameStyle;

      me = {
        id: profile.uid,
        name: displayName,
        subName,
        avatar: profile.photoURL || `https://i.pravatar.cc/300?u=${profile.uid}`,
        level: profile.level,
        quote: 'متصل الآن',
        isVip: profile.role === 'admin' || isSystemAdmin || assignedRoles[profile.uid] === RoomRole.VIP,
        roomRole: myRoomRole,
        isSpeaking: isMeSpeaking,
        hasHandRaised: isHandRaised,
        has3DName: profile.has3DName,
        nameColor: profile.has3DName ? 'text-accent' : 'text-primary',
        nameStyle: cn(nameStyle, profile.has3DName && 'name-3d'),
        vipFrame: profile.vipFrame,
        vipBackground: profile.vipBackground,
        status: profile.status || 'online'
      };
    } else {
      me = {
        id: 'guest',
        name: guestName || 'ضيف',
        avatar: `https://i.pravatar.cc/300?u=guest`,
        level: 1,
        quote: 'متصل الآن',
        isVip: false,
        roomRole: RoomRole.USER,
        isSpeaking: isMeSpeaking,
        hasHandRaised: isHandRaised,
        nameColor: 'text-primary'
      };
    }

    // Map peers to members
    const peerMembers: Member[] = peers.map(p => ({
      id: p.peerId,
      name: `عضو ${p.peerId.slice(0, 4)}`,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${p.peerId}`,
      level: 1,
      quote: 'في الغرفة',
      isVip: assignedRoles[p.peerId] === RoomRole.VIP,
      roomRole: assignedRoles[p.peerId] || RoomRole.USER,
      isSpeaking: p.isSpeaking,
      hasHandRaised: p.hasHandRaised,
      status: p.status || 'online'
    }));

    const mappedMembers = MEMBERS.map(m => ({
      ...m,
      roomRole: assignedRoles[m.id] || m.roomRole,
      isVip: assignedRoles[m.id] === RoomRole.VIP || m.isVip
    }));

    const others = [...peerMembers, ...mappedMembers].sort((a, b) => 
      ROLE_HIERARCHY[b.roomRole] - ROLE_HIERARCHY[a.roomRole]
    );

    return [me, ...others];
  }, [profile, isMeSpeaking, isHandRaised, peers, myRoomRole, assignedRoles, guestName]);

  const filteredMembers = React.useMemo(() => {
    return allMembers.filter(m => 
      m.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [allMembers, searchQuery]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex justify-end rtl">
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />

          {/* Drawer Content */}
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-[340px] h-full bg-white shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <header className="p-6 bg-white text-gray-900 space-y-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-accent/10 flex items-center justify-center text-accent">
                    <ThreeDIcon icon={Users} size={20} color="accent" />
                  </div>
                  <div>
                    <h2 className="font-black text-lg">أعضاء الغرفة</h2>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{allMembers.length} متصل الآن</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {isOwner && onOpenManagement && (
                    <button 
                      onClick={onOpenManagement}
                      className="p-2.5 bg-accent/10 hover:bg-accent/20 rounded-xl transition-all text-accent border border-accent/10"
                      title="إدارة الغرفة"
                    >
                      <ThreeDIcon icon={Settings} size={20} color="accent" />
                    </button>
                  )}
                  <button 
                    onClick={() => setShowPermissions(true)}
                    className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-xl transition-all text-accent border border-gray-100"
                    title="صلاحيات الرتب"
                  >
                    <ThreeDIcon icon={Shield} size={20} color="accent" />
                  </button>
                  {isOwner && (
                    <button 
                      onClick={() => setShowRolePermissionsManager(true)}
                      className="p-2.5 bg-accent/10 hover:bg-accent/20 rounded-xl transition-all text-accent border border-accent/10"
                      title="تخصيص صلاحيات الرتب"
                    >
                      <ThreeDIcon icon={ShieldCheck} size={20} color="accent" />
                    </button>
                  )}
                  <button 
                    onClick={onClose} 
                    className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-xl transition-all border border-gray-100"
                  >
                    <ThreeDIcon icon={X} size={20} color="white" />
                  </button>
                </div>
              </div>

              {showRolePermissionsManager && <RolePermissionsManager onClose={() => setShowRolePermissionsManager(false)} />}

              {/* Search Bar */}
              <div className="relative group">
                <ThreeDIcon icon={Search} size={18} color="white" className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-accent transition-colors" />
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث عن عضو..."
                  className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-3.5 pr-12 pl-4 text-sm focus:outline-none focus:border-accent/50 focus:bg-white transition-all placeholder:text-gray-300"
                />
              </div>
            </header>

            {/* Members List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar bg-gray-50/30">
              <AnimatePresence mode="popLayout">
                {filteredMembers.map((member, index) => (
                  <motion.div 
                    key={member.id}
                    layout
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    onClick={() => setSelectedMember(member)}
                    className="relative group cursor-pointer"
                  >
                    <div className={cn(
                      "relative flex items-center p-3 rounded-[2rem] border transition-all duration-500 overflow-hidden",
                      member.isSpeaking ? "bg-green-50 border-green-200" : 
                      VIP_BACKGROUNDS.find(b => b.id === member.vipBackground)?.class || (member.isVip ? "bg-gradient-to-r from-yellow-500/10 via-yellow-400/5 to-transparent border-yellow-500/30 hover:border-yellow-500/50" : "bg-white border-gray-100 hover:border-accent/30 hover:shadow-lg hover:shadow-accent/5"),
                      VIP_FRAMES.find(f => f.id === member.vipFrame)?.class
                    )}>
                      {(member.isVip || member.vipBackground === 'galaxy') && (
                        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20 mix-blend-overlay pointer-events-none" />
                      )}
                      {/* Member Background (if any) */}
                      {member.bgImage && (
                        <div className="absolute inset-0 opacity-10 group-hover:opacity-20 transition-opacity">
                          <img src={member.bgImage || undefined} alt="" className="w-full h-full object-cover" />
                        </div>
                      )}

                      {/* Avatar Section */}
                      <div className="relative z-10">
                        <div className={cn(
                          "w-14 h-14 rounded-2xl border-2 overflow-hidden transition-all duration-500",
                          member.isSpeaking ? "border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.2)]" : "border-gray-100"
                        )}>
                          <img src={member.avatar || undefined} alt={member.name} className="w-full h-full object-cover" />
                        </div>
                        
                        {/* Status Indicator */}
                        <div className={cn(
                          "absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-white shadow-sm z-20",
                          member.status === 'online' ? "bg-green-500" : 
                          member.status === 'busy' ? "bg-red-500" : 
                          "bg-blue-500"
                        )} />

                        {/* Level Badge */}
                        <div className="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.5 bg-accent rounded-lg border-2 border-white shadow-lg">
                          <span className="text-[8px] font-black text-primary">Lv.{member.level}</span>
                        </div>

                        {/* Speaking Indicator */}
                        {member.isSpeaking && (
                          <div className="absolute -top-1 -left-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white flex items-center justify-center">
                            <div className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
                          </div>
                        )}
                      </div>

                      {/* Info Section */}
                      <div className="flex-1 px-4 text-right z-10">
                        <div className="flex items-center justify-end gap-2 mb-1">
                          {(member.has3DName || member.roomRole === RoomRole.WONER || member.roomRole === RoomRole.CHATMASTER || member.roomRole === RoomRole.SUPERADMIN) && (
                            <div className="flex items-center gap-1 bg-accent/10 px-1.5 py-0.5 rounded-md border border-accent/20">
                              <ThreeDIcon icon={Crown} size={10} color="accent" />
                              <span className="text-[8px] font-black text-accent uppercase tracking-tighter">VIP</span>
                            </div>
                          )}
                          {member.hasHandRaised && (
                            <motion.div animate={{ y: [0, -2, 0] }} transition={{ repeat: Infinity }}>
                              <ThreeDIcon icon={Hand} size={12} color="accent" />
                            </motion.div>
                          )}
                          <div className="flex flex-col items-end">
                            <span className={cn(
                              "font-black text-sm transition-colors",
                              member.nameColor || "text-gray-900",
                              member.isSpeaking && "text-green-600",
                              member.nameStyle
                            )}>
                              {member.name}
                            </span>
                            {member.subName && (
                              <span className="text-[10px] text-gray-400 font-bold -mt-1">{member.subName}</span>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-end gap-2">
                          <p className="text-[10px] text-gray-400 font-bold truncate max-w-[120px]">
                            {member.isSpeaking ? "يتحدث الآن..." : member.quote}
                          </p>
                          <div className={cn(
                            "px-2 py-0.5 rounded-md text-[8px] font-black uppercase tracking-tighter border",
                            ROLE_COLORS[member.roomRole],
                            "bg-gray-50 border-gray-100"
                          )}>
                            {ROLE_ICONS[member.roomRole]} {member.roomRole}
                          </div>
                        </div>
                      </div>

                      {/* VIP Crown */}
                      {member.isVip && (
                        <div className="absolute top-3 left-3 opacity-40 group-hover:opacity-100 transition-opacity">
                          <ThreeDIcon icon={Crown} size={14} color="accent" />
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Member Action Modal */}
            <AnimatePresence>
              {selectedMember && (
                <>
                  <motion.div 
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    onClick={() => setSelectedMember(null)}
                    className="absolute inset-0 bg-black/60 backdrop-blur-sm z-20"
                  />
                  <motion.div 
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    className="absolute bottom-0 inset-x-0 bg-white rounded-t-[3rem] p-8 z-30 shadow-2xl border-t border-gray-100"
                  >
                    <div className="flex items-center gap-6 mb-8">
                      <div className="relative">
                        <div className="w-20 h-20 rounded-3xl overflow-hidden border-2 border-accent shadow-lg shadow-accent/10">
                          <img src={selectedMember.avatar || undefined} alt={selectedMember.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="absolute -bottom-2 -right-2 bg-accent px-2 py-1 rounded-lg text-[10px] font-black text-primary border-2 border-white">
                          Lv.{selectedMember.level}
                        </div>
                      </div>
                      <div className="text-right">
                        <h3 className="font-black text-2xl text-gray-900 mb-1">{selectedMember.name}</h3>
                        <div className="flex items-center justify-end gap-2">
                          <span className={cn("text-xs font-bold", ROLE_COLORS[selectedMember.roomRole])}>
                            {ROLE_ICONS[selectedMember.roomRole]} {selectedMember.roomRole}
                          </span>
                          <span className="w-1 h-1 bg-gray-200 rounded-full" />
                          <span className="text-[10px] text-gray-400 font-bold">ID: {selectedMember.id.slice(0, 8)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Moderation Actions */}
                      {ROLE_HIERARCHY[myRoomRole] > ROLE_HIERARCHY[selectedMember.roomRole] && selectedMember.id !== profile?.uid && (
                        <>
                          {hasPermission(myRoomRole, Permission.MUTE) && (
                            <div className="flex flex-col gap-2">
                              <button 
                                onClick={() => handleModeration(selectedMember, 'Mute')}
                                className="flex flex-col items-center gap-2 p-4 bg-gray-50 hover:bg-gray-100 rounded-3xl transition-all border border-gray-100 group w-full"
                              >
                                <ThreeDIcon icon={MicOff} size={24} color="white" />
                                <span className="text-xs font-black text-gray-700">كتم الصوت</span>
                              </button>
                              <button 
                                onClick={() => handleModeration(selectedMember, 'Unmute')}
                                className="flex flex-col items-center gap-2 p-4 bg-green-50 hover:bg-green-100 rounded-3xl transition-all border border-green-100 group w-full"
                              >
                                <ThreeDIcon icon={Mic} size={24} color="success" />
                                <span className="text-xs font-black text-gray-700">إلغاء الكتم</span>
                              </button>
                            </div>
                          )}
                          {(hasPermission(myRoomRole, Permission.BAN) || hasPermission(myRoomRole, Permission.BAN_PERMANENT)) && (
                            <button 
                              onClick={() => handleModeration(selectedMember, 'Ban')}
                              className="flex flex-col items-center gap-2 p-4 bg-red-50 hover:bg-red-100 rounded-3xl transition-all border border-red-100 group"
                            >
                              <ThreeDIcon icon={Ban} size={24} color="error" />
                              <span className="text-xs font-black text-gray-700">حظر</span>
                            </button>
                          )}
                          {hasPermission(myRoomRole, Permission.BAN_IP) && (
                            <button 
                              onClick={() => handleModeration(selectedMember, 'Ban IP')}
                              className="flex flex-col items-center gap-2 p-4 bg-red-50 hover:bg-red-100 rounded-3xl transition-all border border-red-100 group"
                            >
                              <ThreeDIcon icon={Ban} size={24} color="error" />
                              <span className="text-xs font-black text-gray-700">حظر IP</span>
                            </button>
                          )}
                          {hasPermission(myRoomRole, Permission.KICK) && (
                            <button 
                              onClick={() => handleModeration(selectedMember, 'Kick')}
                              className="flex flex-col items-center gap-2 p-4 bg-red-50 hover:bg-red-100 rounded-3xl transition-all border border-red-100 group"
                            >
                              <ThreeDIcon icon={UserMinus} size={24} color="error" />
                              <span className="text-xs font-black text-gray-700">طرد</span>
                            </button>
                          )}
                        </>
                      )}

                      {/* General Actions */}
                      {selectedMember.id !== profile?.uid && (
                        <>
                          <button 
                            onClick={() => handleSendGift(selectedMember)}
                            className="flex flex-col items-center gap-2 p-4 bg-accent/5 hover:bg-accent/10 rounded-3xl transition-all border border-accent/10 group"
                          >
                            <ThreeDIcon icon={Gift} size={24} color="accent" />
                            <span className="text-xs font-black text-gray-700">إرسال هدية</span>
                          </button>
                          <button 
                            onClick={() => handlePrivateChat(selectedMember)}
                            className="flex flex-col items-center gap-2 p-4 bg-blue-50 hover:bg-blue-100 rounded-3xl transition-all border border-blue-100 group"
                          >
                            <ThreeDIcon icon={Send} size={24} color="info" />
                            <span className="text-xs font-black text-gray-700">دردشة خاصة</span>
                          </button>
                        </>
                      )}
                    </div>

                    {/* Advanced Actions */}
                    <div className="space-y-3 mt-3">
                      {ROLE_HIERARCHY[myRoomRole] > ROLE_HIERARCHY[selectedMember.roomRole] && selectedMember.id !== profile?.uid && (
                        <button 
                          onClick={() => handleMoveToMeeting(selectedMember)}
                          className="w-full flex items-center justify-between p-5 bg-gray-50 hover:bg-gray-100 rounded-3xl transition-all border border-gray-100 group"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-accent/10 rounded-2xl flex items-center justify-center text-accent">
                              <ThreeDIcon icon={Users} size={24} color="accent" />
                            </div>
                            <div className="text-right">
                              <p className="font-black text-gray-900">سحب إلى الاجتماع</p>
                              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Move to Meeting</p>
                            </div>
                          </div>
                          <ThreeDIcon icon={ChevronLeft} size={20} color="white" className="group-hover:-translate-x-1 transition-all" />
                        </button>
                      )}

                      {ROLE_HIERARCHY[myRoomRole] >= ROLE_HIERARCHY[RoomRole.SUPERADMIN] && selectedMember.id !== profile?.uid && (
                        <button 
                          onClick={() => setShowRoleMenu(true)}
                          className="w-full flex items-center justify-between p-5 bg-gray-50 hover:bg-gray-100 rounded-3xl transition-all border border-gray-100 group"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-gray-100 rounded-2xl flex items-center justify-center text-gray-400 group-hover:text-gray-600 transition-colors">
                              <ThreeDIcon icon={ShieldCheck} size={24} color="white" />
                            </div>
                            <div className="text-right">
                              <p className="font-black text-gray-900">تعديل الرتبة</p>
                              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Manage Room Role</p>
                            </div>
                          </div>
                          <ThreeDIcon icon={ChevronLeft} size={20} color="white" className="group-hover:-translate-x-1 transition-all" />
                        </button>
                      )}
                    </div>
                  </motion.div>

                  {/* Permissions Info Modal */}
                  <AnimatePresence>
                    {showPermissions && (
                      <>
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => setShowPermissions(false)}
                          className="absolute inset-0 bg-black/60 backdrop-blur-sm z-[60]"
                        />
                        <motion.div 
                          initial={{ scale: 0.9, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0.9, opacity: 0 }}
                          className="absolute inset-4 bg-white rounded-[2.5rem] overflow-hidden z-[70] shadow-2xl flex flex-col border border-gray-100"
                        >
                          <header className="p-6 bg-white border-b border-gray-100 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-accent/10 flex items-center justify-center text-accent">
                                <ThreeDIcon icon={Shield} size={20} color="accent" />
                              </div>
                              <h3 className="font-black text-gray-900">جدول صلاحيات الرتب</h3>
                            </div>
                            <button onClick={() => setShowPermissions(false)} className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-xl transition-all">
                              <ThreeDIcon icon={X} size={20} color="white" />
                            </button>
                          </header>

                          <div className="flex-1 overflow-x-auto overflow-y-auto p-6 bg-gray-50/30">
                            <table className="w-full text-right border-collapse">
                              <thead>
                                <tr className="border-b-2 border-gray-100">
                                  <th className="p-4 text-xs font-black text-gray-400 uppercase tracking-widest">الصلاحية</th>
                                  {Object.values(RoomRole).filter(r => r !== RoomRole.USER).map(role => (
                                    <th key={role} className="p-4 text-center">
                                      <div className="flex flex-col items-center gap-2">
                                        <span className="text-2xl filter drop-shadow-sm">{ROLE_ICONS[role]}</span>
                                        <span className={cn("text-[10px] font-black uppercase tracking-tighter", ROLE_COLORS[role])}>{role}</span>
                                      </div>
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {Object.values(Permission).map(permission => (
                                  <tr key={permission} className="hover:bg-white transition-colors group">
                                    <td className="p-4 text-xs font-bold text-gray-600 group-hover:text-gray-900">{PERMISSION_LABELS[permission]}</td>
                                    {Object.values(RoomRole).filter(r => r !== RoomRole.USER).map(role => (
                                      <td key={role} className="p-4 text-center">
                                        <div className="flex justify-center">
                                          {hasPermission(role, permission) ? (
                                            <div className="w-6 h-6 bg-accent rounded-lg flex items-center justify-center text-primary shadow-sm shadow-accent/20">
                                            <ThreeDIcon icon={Check} size={14} color="primary" />
                                            </div>
                                          ) : (
                                            <div className="w-6 h-6 bg-gray-100 rounded-lg" />
                                          )}
                                        </div>
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          
                          <footer className="p-6 bg-white border-t border-gray-100 text-center">
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-[0.2em]">نظام إدارة الصلاحيات المتقدم © 2026</p>
                          </footer>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                  <AnimatePresence>
                    {showRoleMenu && (
                      <>
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => setShowRoleMenu(false)}
                          className="absolute inset-0 bg-black/40 backdrop-blur-sm z-[40]"
                        />
                        <motion.div 
                          initial={{ y: '100%' }}
                          animate={{ y: 0 }}
                          exit={{ y: '100%' }}
                          className="absolute bottom-0 inset-x-0 bg-white rounded-t-[3rem] p-8 z-[50] shadow-2xl border-t border-gray-100"
                        >
                          <div className="w-12 h-1.5 bg-gray-100 rounded-full mx-auto mb-8" />
                          
                          <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-400">
                                <ThreeDIcon icon={ShieldCheck} size={20} color="accent" />
                              </div>
                              <h3 className="font-black text-xl text-gray-900">اختر الرتبة الجديدة</h3>
                            </div>
                            <button onClick={() => setShowRoleMenu(false)} className="p-2.5 bg-gray-50 hover:bg-gray-100 rounded-full transition-all">
                              <ThreeDIcon icon={X} size={20} color="white" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                            {Object.values(RoomRole).filter(r => ROLE_HIERARCHY[r] < ROLE_HIERARCHY[myRoomRole]).map((role) => (
                              <button
                                key={role}
                                onClick={() => handleSetRole(selectedMember!, role)}
                                className="w-full flex items-center justify-between p-5 bg-gray-50 hover:bg-gray-100 rounded-3xl transition-all border border-gray-100 group"
                              >
                                <div className="flex items-center gap-4">
                                  <span className="text-2xl filter drop-shadow-lg">{ROLE_ICONS[role]}</span>
                                  <div className="text-right">
                                    <p className={cn("font-black text-lg", ROLE_COLORS[role])}>{role}</p>
                                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">رتبة إشرافية معتمدة</p>
                                  </div>
                                </div>
                                <div className={cn("w-10 h-10 rounded-2xl bg-white flex items-center justify-center transition-all group-hover:scale-110 shadow-sm", ROLE_COLORS[role])}>
                                  <ThreeDIcon icon={Shield} size={20} color="accent" />
                                </div>
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>

                  {/* Permission Selection Modal */}
                  <AnimatePresence>
                    {showPermissionSelection && (
                      <>
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => setShowPermissionSelection(false)}
                          className="absolute inset-0 bg-black/40 backdrop-blur-sm z-[80]"
                        />
                        <motion.div 
                          initial={{ y: '100%' }}
                          animate={{ y: 0 }}
                          exit={{ y: '100%' }}
                          className="absolute bottom-0 inset-x-0 bg-white rounded-t-[3rem] p-8 z-[90] shadow-2xl border-t border-gray-100 flex flex-col max-h-[80vh]"
                        >
                          <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-accent/10 flex items-center justify-center text-accent">
                                <ThreeDIcon icon={ShieldCheck} size={20} color="accent" />
                              </div>
                              <div>
                                <h3 className="font-black text-xl text-gray-900">تخصيص الصلاحيات</h3>
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">رتبة: {selectedRole}</p>
                              </div>
                            </div>
                            <button onClick={() => setShowPermissionSelection(false)} className="p-2 bg-gray-50 hover:bg-gray-100 rounded-full transition-all">
                              <ThreeDIcon icon={X} size={20} color="white" />
                            </button>
                          </div>

                          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-2">
                            {Object.values(Permission).map((perm) => (
                              <button
                                key={perm}
                                onClick={() => togglePermission(perm)}
                                className={cn(
                                  "w-full flex items-center justify-between p-4 rounded-2xl transition-all border",
                                  customPermissions.includes(perm) 
                                    ? "bg-accent/5 border-accent/20 text-accent" 
                                    : "bg-gray-50 border-gray-100 text-gray-400"
                                )}
                              >
                                <span className="font-bold text-sm">{PERMISSION_LABELS[perm]}</span>
                                <div className={cn(
                                  "w-6 h-6 rounded-lg flex items-center justify-center transition-all",
                                  customPermissions.includes(perm) ? "bg-accent text-primary" : "bg-gray-200"
                                )}>
                                  {customPermissions.includes(perm) && <ThreeDIcon icon={Check} size={14} color="primary" />}
                                </div>
                              </button>
                            ))}
                          </div>

                          <button 
                            onClick={handleConfirmRoleAndPermissions}
                            className="w-full bg-accent text-primary font-black py-4 rounded-2xl mt-6 hover:scale-[1.02] transition-all active:scale-95 shadow-lg shadow-accent/20"
                          >
                            تأكيد وتعيين
                          </button>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
