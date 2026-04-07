export enum RoomRole {
  WONER = 'Woner',
  CHATMASTER = 'Chatmaster',
  SUPERADMIN = 'Superadmin',
  COADMIN = 'Coadmin',
  ADMIN = 'Admin',
  MODERATOR = 'Moderator',
  OPERATEUR = 'Opérateur',
  VIP = 'VIP',
  SPEAKER = 'Speaker',
  USER = 'User'
}

export const ROLE_HIERARCHY: Record<RoomRole, number> = {
  [RoomRole.WONER]: 100,
  [RoomRole.CHATMASTER]: 90,
  [RoomRole.SUPERADMIN]: 80,
  [RoomRole.COADMIN]: 70,
  [RoomRole.ADMIN]: 60,
  [RoomRole.MODERATOR]: 55,
  [RoomRole.OPERATEUR]: 50,
  [RoomRole.VIP]: 40,
  [RoomRole.SPEAKER]: 30,
  [RoomRole.USER]: 0
};

export const ROLE_COLORS: Record<RoomRole, string> = {
  [RoomRole.WONER]: 'text-red-500',
  [RoomRole.CHATMASTER]: 'text-pink-500',
  [RoomRole.SUPERADMIN]: 'text-purple-500',
  [RoomRole.COADMIN]: 'text-blue-500',
  [RoomRole.ADMIN]: 'text-green-500',
  [RoomRole.MODERATOR]: 'text-teal-500',
  [RoomRole.OPERATEUR]: 'text-cyan-500',
  [RoomRole.VIP]: 'text-yellow-400',
  [RoomRole.SPEAKER]: 'text-orange-400',
  [RoomRole.USER]: 'text-white/60'
};

export const ROLE_ICONS: Record<RoomRole, string> = {
  [RoomRole.WONER]: '👑',
  [RoomRole.CHATMASTER]: '💎',
  [RoomRole.SUPERADMIN]: '🛡️',
  [RoomRole.COADMIN]: '⚔️',
  [RoomRole.ADMIN]: '👮',
  [RoomRole.MODERATOR]: '👁️',
  [RoomRole.OPERATEUR]: '⚙️',
  [RoomRole.VIP]: '🌟',
  [RoomRole.SPEAKER]: '🎙️',
  [RoomRole.USER]: '👤'
};

export enum Permission {
  DEVICE_BAN = 'DEVICE_BAN',
  MUTE = 'MUTE',
  BAN = 'BAN',
  BAN_IP = 'BAN_IP',
  BAN_PERMANENT = 'BAN_PERMANENT',
  KICK = 'KICK',
  MIC_TURN = 'MIC_TURN',
  CLEAR_CHAT = 'CLEAR_CHAT',
  BROADCAST = 'BROADCAST',
  UNBAN = 'UNBAN',
  LOGOUT_LOG = 'LOGOUT_LOG',
  ACCOUNT_MGMT = 'ACCOUNT_MGMT',
  MEMBER_MGMT = 'MEMBER_MGMT',
  ADMIN_MGMT = 'ADMIN_MGMT',
  SUPERADMIN_MGMT = 'SUPERADMIN_MGMT',
  MASTER_MGMT = 'MASTER_MGMT',
  ROOM_SETTINGS = 'ROOM_SETTINGS',
  MOD_REPORTS = 'MOD_REPORTS'
}

export const ROLE_PERMISSIONS: Record<RoomRole, Permission[]> = {
  [RoomRole.WONER]: Object.values(Permission),
  [RoomRole.CHATMASTER]: [
    Permission.MUTE, Permission.BAN, Permission.BAN_IP, Permission.BAN_PERMANENT, Permission.KICK, Permission.MIC_TURN, Permission.CLEAR_CHAT, 
    Permission.BROADCAST, Permission.MEMBER_MGMT, Permission.ADMIN_MGMT, 
    Permission.SUPERADMIN_MGMT, Permission.MOD_REPORTS, Permission.ROOM_SETTINGS
  ],
  [RoomRole.SUPERADMIN]: [
    Permission.MUTE, Permission.BAN, Permission.BAN_IP, Permission.BAN_PERMANENT, Permission.KICK, Permission.MIC_TURN, Permission.CLEAR_CHAT, 
    Permission.BROADCAST, Permission.MEMBER_MGMT, Permission.ADMIN_MGMT, Permission.MOD_REPORTS, Permission.ROOM_SETTINGS
  ],
  [RoomRole.COADMIN]: [
    Permission.MUTE, Permission.BAN, Permission.BAN_IP, Permission.BAN_PERMANENT, Permission.KICK, Permission.MIC_TURN, Permission.CLEAR_CHAT, 
    Permission.BROADCAST, Permission.MEMBER_MGMT, Permission.MOD_REPORTS
  ],
  [RoomRole.ADMIN]: [
    Permission.MUTE, Permission.BAN, Permission.BAN_IP, Permission.BAN_PERMANENT, Permission.KICK, Permission.MIC_TURN, Permission.CLEAR_CHAT, 
    Permission.MEMBER_MGMT
  ],
  [RoomRole.MODERATOR]: [
    Permission.MUTE, Permission.KICK, Permission.MIC_TURN, Permission.CLEAR_CHAT
  ],
  [RoomRole.OPERATEUR]: [
    Permission.MUTE, Permission.MIC_TURN, Permission.CLEAR_CHAT
  ],
  [RoomRole.VIP]: [
    Permission.MIC_TURN
  ],
  [RoomRole.SPEAKER]: [
    Permission.MIC_TURN
  ],
  [RoomRole.USER]: []
};

export const hasPermission = (role: RoomRole, permission: Permission): boolean => {
  return ROLE_PERMISSIONS[role]?.includes(permission) || false;
};

export interface Member {
  id: string;
  name: string;
  avatar: string;
  level: number;
  quote: string;
  isVip: boolean;
  roomRole: RoomRole;
  isSpeaking?: boolean;
  hasHandRaised?: boolean;
  bgImage?: string;
  nameColor?: string;
  nameStyle?: string;
  has3DName?: boolean;
  isBot?: boolean;
  subName?: string;
  vipFrame?: string;
  vipBackground?: string;
  status?: 'online' | 'busy' | 'sleeping';
}

export const NAME_STYLES = [
  { id: 'default', name: 'افتراضي', class: 'text-white' },
  { id: 'gold', name: 'ذهبي ملكي', class: 'text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-yellow-200 to-yellow-500 font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]' },
  { id: 'neon', name: 'نيون متوهج', class: 'text-accent drop-shadow-[0_0_8px_rgba(251,191,36,0.8)] font-black' },
  { id: 'rainbow', name: 'قوس قزح', class: 'text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-green-500 to-blue-500 font-black animate-pulse' },
  { id: 'fire', name: 'لهب مشتعل', class: 'text-transparent bg-clip-text bg-gradient-to-t from-red-600 via-orange-500 to-yellow-400 font-black italic' },
  { id: '3d-gold', name: '3D ذهبي', class: 'text-transparent bg-clip-text bg-gradient-to-b from-yellow-200 via-yellow-500 to-yellow-700 font-black drop-shadow-[1px_1px_0px_#b8860b,2px_2px_0px_#b8860b,3px_3px_0px_#b8860b] transform hover:scale-105 transition-transform' },
  { id: '3d-silver', name: '3D فضي', class: 'text-transparent bg-clip-text bg-gradient-to-b from-gray-100 via-gray-400 to-gray-600 font-black drop-shadow-[1px_1px_0px_#4a4a4a,2px_2px_0px_#4a4a4a,3px_3px_0px_#4a4a4a] transform hover:scale-105 transition-transform' },
  { id: '3d-neon', name: '3D نيون', class: 'text-transparent bg-clip-text bg-gradient-to-b from-cyan-300 via-cyan-500 to-blue-600 font-black drop-shadow-[0_0_10px_rgba(34,211,238,0.8),2px_2px_0px_rgba(0,0,0,0.5)]' },
];

export const VIP_FRAMES = [
  { id: 'none', name: 'بدون إطار', class: '' },
  { id: 'royal-gold', name: 'إطار ذهبي ملكي', class: 'border-4 border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.5)] rounded-2xl' },
  { id: 'neon-blue', name: 'إطار نيون أزرق', class: 'border-4 border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.5)] rounded-2xl' },
  { id: 'magic-purple', name: 'إطار سحري بنفسجي', class: 'border-4 border-purple-500 shadow-[0_0_15px_rgba(168,85,247,0.5)] rounded-2xl' },
];

export const VIP_BACKGROUNDS = [
  { id: 'none', name: 'بدون خلفية', class: '' },
  { id: 'galaxy', name: 'خلفية المجرة', class: 'bg-[url("https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=2022&auto=format&fit=crop")] bg-cover bg-center' },
  { id: 'luxury-gold', name: 'ذهبي فاخر', class: 'bg-gradient-to-br from-yellow-600 via-yellow-400 to-yellow-700' },
  { id: 'deep-ocean', name: 'محيط عميق', class: 'bg-gradient-to-br from-blue-900 via-blue-700 to-cyan-900' },
];

export const MEMBERS: Member[] = [];
