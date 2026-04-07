import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronLeft, Image as ImageIcon, Info, Megaphone, 
  MessageSquare, Lock, Mic, Ban, History, Save,
  Unlock
} from 'lucide-react';
import { cn } from '@/src/core/utils/cn';
import { ThreeDIcon } from './ui/ThreeDIcon';

interface SettingItemProps {
  icon: React.ReactNode;
  label: string;
  value?: string;
  onClick?: () => void;
  image?: string;
}

const SettingItem: React.FC<SettingItemProps> = ({ icon, label, value, onClick, image }) => (
  <button 
    onClick={onClick}
    className="w-full flex items-center justify-between p-4 hover:bg-gray-50 transition-all group active:scale-[0.98]"
  >
    <div className="flex items-center gap-3">
      <ThreeDIcon icon={ChevronLeft} size={18} color="white" className="opacity-30 group-hover:opacity-60 transition-opacity" />
      {value && <span className="text-xs text-gray-400 font-bold truncate max-w-[150px]">{value}</span>}
      {image && (
        <div className="w-10 h-10 rounded-xl overflow-hidden border border-gray-100 shadow-sm">
          <img src={image || undefined} alt="" className="w-full h-full object-cover" />
        </div>
      )}
    </div>
    <div className="flex items-center gap-4">
      <span className="text-sm font-black text-gray-700">{label}</span>
      <div className="w-10 h-10 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-400 group-hover:text-accent transition-colors">
        {icon}
      </div>
    </div>
  </button>
);

interface RoomSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomData: any;
  onUpdate?: (data: any) => Promise<void>;
}

type View = 'main' | 'info' | 'announcement' | 'welcome' | 'permissions' | 'banned';

export default function RoomSettingsModal({ isOpen, onClose, roomData, onUpdate }: RoomSettingsModalProps) {
  const [currentView, setCurrentView] = React.useState<View>('main');
  const [loading, setLoading] = React.useState(false);
  const [formData, setFormData] = React.useState({
    title: roomData?.title || '',
    description: roomData?.description || '',
    announcement: roomData?.announcement || '',
    welcomeMessage: roomData?.welcomeMessage || '',
    isLocked: roomData?.isLocked || false,
    isPrivate: roomData?.isPrivate || false,
    bannedUsers: roomData?.bannedUsers || [],
    permissions: roomData?.permissions || {
      canTalk: 'all',
      canPrivateMessage: 'members',
      canUseCamera: 'none'
    }
  });

  React.useEffect(() => {
    if (roomData) {
      setFormData({
        title: roomData.title || '',
        description: roomData.description || '',
        announcement: roomData.announcement || '',
        welcomeMessage: roomData.welcomeMessage || '',
        isLocked: roomData.isLocked || false,
        isPrivate: roomData.isPrivate || false,
        bannedUsers: roomData.bannedUsers || [],
        permissions: roomData.permissions || {
          canTalk: 'all',
          canPrivateMessage: 'members',
          canUseCamera: 'none'
        }
      });
    }
  }, [roomData]);

  const handleSave = async (updates: Partial<typeof formData>) => {
    if (!onUpdate) return;
    setLoading(true);
    try {
      await onUpdate(updates);
      setFormData(prev => ({ ...prev, ...updates }));
      setCurrentView('main');
    } catch (error) {
      console.error('Failed to update settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderMainView = () => (
    <div className="space-y-4">
      {/* Section 1: Basic Info */}
      <div className="bg-white rounded-[2.5rem] overflow-hidden shadow-sm border border-gray-100">
        <SettingItem 
          icon={<ThreeDIcon icon={ImageIcon} size={20} color="accent" />} 
          label="صورة الغرفة" 
          image={roomData.image || "https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?q=80&w=1974&auto=format&fit=crop"}
        />
        <div className="h-px bg-gray-50 mx-4" />
        <SettingItem 
          icon={<ThreeDIcon icon={Info} size={20} color="accent" />} 
          label="معلومات الغرفة" 
          value={formData.title}
          onClick={() => setCurrentView('info')}
        />
        <div className="h-px bg-gray-50 mx-4" />
        <SettingItem 
          icon={<ThreeDIcon icon={Megaphone} size={20} color="accent" />} 
          label="إشعار الغرفة" 
          value={formData.announcement || "لا يوجد إشعار"}
          onClick={() => setCurrentView('announcement')}
        />
        <div className="h-px bg-gray-50 mx-4" />
        <SettingItem 
          icon={<ThreeDIcon icon={MessageSquare} size={20} color="accent" />} 
          label="رسالة الترحيب" 
          value={formData.welcomeMessage || "لا توجد رسالة"}
          onClick={() => setCurrentView('welcome')}
        />
        <div className="h-px bg-gray-50 mx-4" />
        <SettingItem 
          icon={<ThreeDIcon icon={formData.isLocked ? Lock : Unlock} size={20} color="accent" />} 
          label="قفل الغرفة" 
          value={formData.isLocked ? "مغلق" : "مفتوح"}
          onClick={() => handleSave({ isLocked: !formData.isLocked })}
        />
        <div className="h-px bg-gray-50 mx-4" />
        <SettingItem 
          icon={<ThreeDIcon icon={Lock} size={20} color={formData.isPrivate ? "error" : "white"} />} 
          label="غرفة خاصة" 
          value={formData.isPrivate ? "نعم" : "لا"}
          onClick={() => handleSave({ isPrivate: !formData.isPrivate })}
        />
      </div>

      {/* Section 2: Permissions */}
      <div className="bg-white rounded-[2.5rem] overflow-hidden shadow-sm border border-gray-100">
        <SettingItem 
          icon={<ThreeDIcon icon={Mic} size={20} color="accent" />} 
          label="صلاحيات التحدث" 
          value={formData.permissions.canTalk === 'all' ? 'الجميع' : 'المشرفين فقط'}
          onClick={() => setCurrentView('permissions')}
        />
      </div>

      {/* Section 4: Moderation Logs */}
      <div className="bg-white rounded-[2.5rem] overflow-hidden shadow-sm border border-gray-100">
        <SettingItem 
          icon={<ThreeDIcon icon={Ban} size={20} color="accent" />} 
          label="المحظورين" 
          value={formData.bannedUsers?.length > 0 ? `${formData.bannedUsers.length} محظور` : "لا يوجد"}
          onClick={() => setCurrentView('banned')} 
        />
        <div className="h-px bg-gray-50 mx-4" />
        <SettingItem icon={<ThreeDIcon icon={History} size={20} color="accent" />} label="سجل الغرفة" />
      </div>
    </div>
  );

  const renderInfoView = () => (
    <div className="bg-white rounded-[2.5rem] p-6 space-y-4 shadow-sm border border-gray-100">
      <div>
        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 mr-2">اسم الغرفة</label>
        <input 
          type="text"
          value={formData.title}
          onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
          className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-6 text-sm focus:outline-none focus:border-accent/50 transition-all"
        />
      </div>
      <div>
        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 mr-2">وصف الغرفة</label>
        <textarea 
          value={formData.description}
          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
          className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-6 text-sm focus:outline-none focus:border-accent/50 transition-all h-32 resize-none"
        />
      </div>
      <button 
        onClick={() => handleSave({ title: formData.title, description: formData.description })}
        disabled={loading}
        className="w-full bg-accent text-white py-4 rounded-2xl font-black shadow-lg shadow-accent/20 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
      >
        <ThreeDIcon icon={Save} size={20} color="white" />
        حفظ التغييرات
      </button>
    </div>
  );

  const renderAnnouncementView = () => (
    <div className="bg-white rounded-[2.5rem] p-6 space-y-4 shadow-sm border border-gray-100">
      <div>
        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 mr-2">إشعار الغرفة</label>
        <textarea 
          value={formData.announcement}
          onChange={(e) => setFormData(prev => ({ ...prev, announcement: e.target.value }))}
          placeholder="اكتب إشعار الغرفة هنا..."
          className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-6 text-sm focus:outline-none focus:border-accent/50 transition-all h-48 resize-none"
        />
      </div>
      <button 
        onClick={() => handleSave({ announcement: formData.announcement })}
        disabled={loading}
        className="w-full bg-accent text-white py-4 rounded-2xl font-black shadow-lg shadow-accent/20 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
      >
        <ThreeDIcon icon={Save} size={20} color="white" />
        تحديث الإشعار
      </button>
    </div>
  );

  const renderWelcomeView = () => (
    <div className="bg-white rounded-[2.5rem] p-6 space-y-4 shadow-sm border border-gray-100">
      <div>
        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 mr-2">رسالة الترحيب</label>
        <textarea 
          value={formData.welcomeMessage}
          onChange={(e) => setFormData(prev => ({ ...prev, welcomeMessage: e.target.value }))}
          placeholder="استخدم %NAME% لذكر اسم العضو..."
          className="w-full bg-gray-50 border border-gray-100 rounded-2xl py-4 px-6 text-sm focus:outline-none focus:border-accent/50 transition-all h-48 resize-none"
        />
      </div>
      <button 
        onClick={() => handleSave({ welcomeMessage: formData.welcomeMessage })}
        disabled={loading}
        className="w-full bg-accent text-white py-4 rounded-2xl font-black shadow-lg shadow-accent/20 flex items-center justify-center gap-2 active:scale-95 transition-all disabled:opacity-50"
      >
        <ThreeDIcon icon={Save} size={20} color="white" />
        حفظ الرسالة
      </button>
    </div>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100]"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 right-0 w-full max-w-md bg-[#F8F9FA] z-[101] shadow-2xl flex flex-col rtl"
          >
            {/* Header */}
            <header className="bg-white p-6 flex items-center justify-between border-b border-gray-100">
              <button 
                onClick={() => currentView === 'main' ? onClose() : setCurrentView('main')} 
                className="p-2 hover:bg-gray-50 rounded-full transition-colors"
              >
                <ThreeDIcon icon={ChevronLeft} size={24} color="primary" />
              </button>
              <h2 className="text-xl font-black text-gray-900">
                {currentView === 'main' && 'إعدادات الغرفة'}
                {currentView === 'info' && 'معلومات الغرفة'}
                {currentView === 'announcement' && 'إشعار الغرفة'}
                {currentView === 'welcome' && 'رسالة الترحيب'}
                {currentView === 'permissions' && 'الصلاحيات'}
                {currentView === 'banned' && 'المحظورين'}
              </h2>
              <div className="w-10" />
            </header>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
              {currentView === 'main' && renderMainView()}
              {currentView === 'info' && renderInfoView()}
              {currentView === 'announcement' && renderAnnouncementView()}
              {currentView === 'welcome' && renderWelcomeView()}
              {currentView === 'permissions' && (
                <div className="bg-white rounded-[2.5rem] overflow-hidden shadow-sm border border-gray-100">
                  <div className="p-6 space-y-6">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 mr-2">من يمكنه التحدث؟</label>
                      <div className="grid grid-cols-2 gap-2">
                        {['all', 'admins'].map((opt) => (
                          <button
                            key={opt}
                            onClick={() => handleSave({ permissions: { ...formData.permissions, canTalk: opt } })}
                            className={cn(
                              "py-3 rounded-2xl text-sm font-bold transition-all border",
                              formData.permissions.canTalk === opt 
                                ? "bg-accent border-accent text-white shadow-lg shadow-accent/20" 
                                : "bg-gray-50 border-gray-100 text-gray-500 hover:bg-gray-100"
                            )}
                          >
                            {opt === 'all' ? 'الجميع' : 'المشرفين'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 mr-2">الرسائل الخاصة</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['all', 'members', 'none'].map((opt) => (
                          <button
                            key={opt}
                            onClick={() => handleSave({ permissions: { ...formData.permissions, canPrivateMessage: opt } })}
                            className={cn(
                              "py-3 rounded-2xl text-sm font-bold transition-all border",
                              formData.permissions.canPrivateMessage === opt 
                                ? "bg-accent border-accent text-white shadow-lg shadow-accent/20" 
                                : "bg-gray-50 border-gray-100 text-gray-500 hover:bg-gray-100"
                            )}
                          >
                            {opt === 'all' ? 'الجميع' : opt === 'members' ? 'الأعضاء' : 'لا أحد'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-4 mr-2">استخدام الكاميرا</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['all', 'admins', 'none'].map((opt) => (
                          <button
                            key={opt}
                            onClick={() => handleSave({ permissions: { ...formData.permissions, canUseCamera: opt } })}
                            className={cn(
                              "py-3 rounded-2xl text-sm font-bold transition-all border",
                              formData.permissions.canUseCamera === opt 
                                ? "bg-accent border-accent text-white shadow-lg shadow-accent/20" 
                                : "bg-gray-50 border-gray-100 text-gray-500 hover:bg-gray-100"
                            )}
                          >
                            {opt === 'all' ? 'الجميع' : opt === 'admins' ? 'المشرفين' : 'لا أحد'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
              {currentView === 'banned' && (
                <div className="bg-white rounded-[2.5rem] overflow-hidden shadow-sm border border-gray-100">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-black text-gray-900">قائمة المحظورين</h3>
                      {formData.bannedUsers && formData.bannedUsers.length > 0 && (
                        <button 
                          onClick={() => handleSave({ bannedUsers: [] })}
                          className="bg-accent text-primary px-4 py-2 rounded-xl text-xs font-black hover:scale-105 transition-all shadow-lg shadow-accent/20"
                        >
                          فك الحظر عن الجميع
                        </button>
                      )}
                    </div>
                    {formData.bannedUsers && formData.bannedUsers.length > 0 ? (
                      <div className="space-y-3">
                        {formData.bannedUsers.map((userId: string) => (
                          <div key={userId} className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl border border-gray-100">
                            <button 
                              onClick={() => {
                                const newBanned = formData.bannedUsers.filter((id: string) => id !== userId);
                                handleSave({ bannedUsers: newBanned });
                              }}
                              className="text-xs font-bold text-red-500 hover:text-red-600 transition-colors"
                            >
                              إلغاء الحظر
                            </button>
                            <span className="text-sm font-bold text-gray-700">{userId}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="py-12 text-center">
                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
                          <ThreeDIcon icon={Ban} size={32} color="white" />
                        </div>
                        <p className="text-sm text-gray-400 font-bold">لا يوجد أعضاء محظورين</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="h-8" />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
