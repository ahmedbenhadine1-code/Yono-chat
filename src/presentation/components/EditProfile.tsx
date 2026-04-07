import React, { useState, useEffect } from 'react';
import { ChevronLeft, Camera, Save, User, FileText } from 'lucide-react';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { useFirebase } from '../../FirebaseContext';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { updateProfile } from 'firebase/auth';

export default function EditProfile({ onBack }: { onBack: () => void }) {
  const { profile, user } = useFirebase();
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [status, setStatus] = useState<'online' | 'busy' | 'sleeping'>('online');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setBio(profile.bio || '');
      setPhotoURL(profile.photoURL || `https://i.pravatar.cc/300?u=${profile.uid}`);
      setStatus(profile.status || 'online');
    }
  }, [profile]);

  const handleSave = async () => {
    if (!user || !profile) return;
    
    setIsSaving(true);
    setMessage(null);

    try {
      // Update Auth Profile
      await updateProfile(user, {
        displayName: displayName,
        photoURL: photoURL
      });

      // Update Firestore Profile
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        displayName: displayName,
        photoURL: photoURL,
        bio: bio,
        status: status
      });

      setMessage({ type: 'success', text: 'تم تحديث الملف الشخصي بنجاح!' });
      setTimeout(() => {
        onBack();
      }, 1500);
    } catch (error) {
      console.error('Error updating profile:', error);
      setMessage({ type: 'error', text: 'حدث خطأ أثناء تحديث الملف الشخصي.' });
    } finally {
      setIsSaving(false);
    }
  };

  const predefinedAvatars = [
    `https://i.pravatar.cc/300?u=${profile?.uid}`,
    `https://i.pravatar.cc/300?u=${profile?.uid}1`,
    `https://i.pravatar.cc/300?u=${profile?.uid}2`,
    `https://i.pravatar.cc/300?u=${profile?.uid}3`,
    `https://i.pravatar.cc/300?u=${profile?.uid}4`,
    `https://i.pravatar.cc/300?u=${profile?.uid}5`,
  ];

  return (
    <div className="h-full bg-[#0F0F1A] text-white font-sans rtl flex flex-col">
      <header className="px-6 py-6 flex items-center justify-between z-10 border-b border-white/5">
        <button onClick={onBack} className="p-2 hover:bg-white/5 rounded-full transition-colors">
          <ThreeDIcon icon={ChevronLeft} size={24} color="white" className="rotate-180" />
        </button>
        <h1 className="text-xl font-black text-white flex-1 text-center">تعديل الملف الشخصي</h1>
        <div className="w-10" />
      </header>

      <div className="flex-1 overflow-y-auto p-6 space-y-8">
        {message && (
          <div className={`p-4 rounded-2xl text-center font-bold text-sm ${message.type === 'success' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
            {message.text}
          </div>
        )}

        {/* Avatar Selection */}
        <div className="space-y-4">
          <h3 className="text-lg font-black flex items-center gap-2">
            <ThreeDIcon icon={Camera} size={20} color="accent" />
            الصورة الشخصية
          </h3>
          <div className="flex flex-col items-center gap-6">
            <div className="w-32 h-32 rounded-[2.5rem] border-4 border-accent p-1 shadow-lg relative">
              <img src={photoURL || undefined} alt="Avatar Preview" className="w-full h-full object-cover rounded-[2rem]" />
            </div>
            
            <div className="w-full">
              <p className="text-sm text-white/50 mb-3">اختر صورة شخصية:</p>
              <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide">
                {predefinedAvatars.map((avatar, idx) => (
                  <button
                    key={idx}
                    onClick={() => setPhotoURL(avatar)}
                    className={`flex-shrink-0 w-16 h-16 rounded-2xl border-2 p-0.5 transition-all ${photoURL === avatar ? 'border-accent scale-110' : 'border-white/10 hover:border-white/30'}`}
                  >
                    <img src={avatar} alt={`Avatar ${idx}`} className="w-full h-full object-cover rounded-xl" />
                  </button>
                ))}
              </div>
            </div>
            
            <div className="w-full">
              <p className="text-sm text-white/50 mb-2">أو أدخل رابط صورة مخصصة:</p>
              <input
                type="text"
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                placeholder="https://example.com/image.jpg"
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-accent transition-colors text-left dir-ltr"
              />
            </div>
          </div>
        </div>

        {/* Display Name */}
        <div className="space-y-4">
          <h3 className="text-lg font-black flex items-center gap-2">
            <ThreeDIcon icon={User} size={20} color="accent" />
            الاسم
          </h3>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="أدخل اسمك"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-accent transition-colors"
          />
        </div>

        {/* Bio */}
        <div className="space-y-4">
          <h3 className="text-lg font-black flex items-center gap-2">
            <ThreeDIcon icon={FileText} size={20} color="accent" />
            النبذة التعريفية (Bio)
          </h3>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="اكتب شيئاً عن نفسك..."
            rows={4}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-accent transition-colors resize-none"
          />
        </div>

        {/* Status */}
        <div className="space-y-4">
          <h3 className="text-lg font-black flex items-center gap-2">
            <ThreeDIcon icon={User} size={20} color="accent" />
            الحالة
          </h3>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'online', label: 'متصل', color: 'bg-green-500' },
              { id: 'busy', label: 'مشغول', color: 'bg-red-500' },
              { id: 'sleeping', label: 'نائم', color: 'bg-blue-500' }
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => setStatus(s.id as any)}
                className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${status === s.id ? 'border-accent bg-accent/10' : 'border-white/5 bg-white/5 hover:border-white/20'}`}
              >
                <div className={`w-3 h-3 rounded-full ${s.color} shadow-lg shadow-${s.id === 'online' ? 'green' : s.id === 'busy' ? 'red' : 'blue'}-500/50`} />
                <span className="text-xs font-bold">{s.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-6 border-t border-white/5 bg-[#0F0F1A]">
        <button
          onClick={handleSave}
          disabled={isSaving}
          className="w-full bg-accent text-primary py-4 rounded-2xl font-black shadow-xl shadow-accent/20 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSaving ? (
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <ThreeDIcon icon={Save} size={20} color="primary" />
              حفظ التغييرات
            </>
          )}
        </button>
      </div>
    </div>
  );
}
