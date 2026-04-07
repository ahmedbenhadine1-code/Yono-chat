import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  Check, 
  X, 
  Search, 
  MessageCircle, 
  UserMinus,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ThreeDIcon } from './ui/ThreeDIcon';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocs, 
  serverTimestamp,
  orderBy,
  limit
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import { useFirebase } from '../../FirebaseContext';
import { cn } from '../../core/utils/cn';

interface FriendsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Friend {
  friendId: string;
  friendName: string;
  friendPhoto: string;
  isOnline?: boolean;
}

interface FriendRequest {
  id: string;
  fromId: string;
  fromName: string;
  fromPhoto: string;
  status: string;
}

export default function FriendsDrawer({ isOpen, onClose }: FriendsDrawerProps) {
  const { profile } = useFirebase();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'friends' | 'requests' | 'search'>('friends');
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  useEffect(() => {
    if (!profile?.uid || !isOpen) return;

    // Listen for friends
    const friendsRef = collection(db, 'users', profile.uid, 'friends');
    const unsubscribeFriends = onSnapshot(friendsRef, async (snapshot) => {
      const friendsList = snapshot.docs.map(doc => doc.data() as Friend);
      
      // Fetch online status for each friend
      const friendsWithStatus = await Promise.all(friendsList.map(async (friend) => {
        const userDoc = await getDocs(query(collection(db, 'users'), where('uid', '==', friend.friendId)));
        if (!userDoc.empty) {
          const userData = userDoc.docs[0].data();
          return { ...friend, isOnline: userData.isOnline };
        }
        return friend;
      }));
      
      setFriends(friendsWithStatus);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${profile.uid}/friends`);
    });

    // Listen for incoming requests
    const requestsRef = collection(db, 'friend_requests');
    const q = query(requestsRef, where('toId', '==', profile.uid), where('status', '==', 'pending'));
    const unsubscribeRequests = onSnapshot(q, (snapshot) => {
      setRequests(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FriendRequest)));
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'friend_requests');
    });

    return () => {
      unsubscribeFriends();
      unsubscribeRequests();
    };
  }, [profile?.uid, isOpen]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    try {
      const usersRef = collection(db, 'users');
      const q = query(
        usersRef, 
        where('displayName', '>=', searchQuery), 
        where('displayName', '<=', searchQuery + '\uf8ff'),
        limit(10)
      );
      const snapshot = await getDocs(q);
      setSearchResults(snapshot.docs
        .map(doc => doc.data())
        .filter(user => user.uid !== profile?.uid)
      );
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const sendFriendRequest = async (targetUser: any) => {
    if (!profile) return;
    try {
      const requestId = `${profile.uid}_${targetUser.uid}`;
      await setDoc(doc(db, 'friend_requests', requestId), {
        fromId: profile.uid,
        fromName: profile.displayName,
        fromPhoto: profile.photoURL,
        toId: targetUser.uid,
        status: 'pending',
        createdAt: serverTimestamp()
      });
      setNotification('تم إرسال طلب الصداقة');
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'friend_requests');
    }
  };

  const acceptRequest = async (request: FriendRequest) => {
    if (!profile) return;
    try {
      // 1. Update request status
      await setDoc(doc(db, 'friend_requests', request.id), { status: 'accepted' }, { merge: true });
      
      // 2. Add to my friends
      await setDoc(doc(db, 'users', profile.uid, 'friends', request.fromId), {
        friendId: request.fromId,
        friendName: request.fromName,
        friendPhoto: request.fromPhoto,
        addedAt: serverTimestamp()
      });

      // 3. Add to their friends
      await setDoc(doc(db, 'users', request.fromId, 'friends', profile.uid), {
        friendId: profile.uid,
        friendName: profile.displayName,
        friendPhoto: profile.photoURL,
        addedAt: serverTimestamp()
      });
      setNotification('تم قبول طلب الصداقة');
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      console.error('Error accepting request:', error);
    }
  };

  const rejectRequest = async (requestId: string) => {
    try {
      await setDoc(doc(db, 'friend_requests', requestId), { status: 'rejected' }, { merge: true });
    } catch (error) {
      console.error('Error rejecting request:', error);
    }
  };

  const handleRemoveFriend = async (friendId: string) => {
    if (!profile) return;
    try {
      await deleteDoc(doc(db, 'users', profile.uid, 'friends', friendId));
      await deleteDoc(doc(db, 'users', friendId, 'friends', profile.uid));
      setConfirmDelete(null);
      setNotification('تم حذف الصديق');
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      console.error('Error removing friend:', error);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            className="fixed inset-y-0 right-0 w-full max-w-xs bg-white z-[110] shadow-2xl flex flex-col rtl"
          >
            {/* Notification */}
            <AnimatePresence>
              {notification && (
                <motion.div 
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="absolute top-20 left-4 right-4 bg-accent text-primary px-4 py-2 rounded-xl font-bold text-xs text-center shadow-lg z-[120]"
                >
                  {notification}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Confirm Delete Modal */}
            <AnimatePresence>
              {confirmDelete && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-[130] flex items-center justify-center p-4">
                  <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="bg-white rounded-3xl p-6 w-full shadow-2xl border border-gray-100"
                  >
                    <h3 className="text-lg font-black text-gray-900 mb-2">حذف صديق</h3>
                    <p className="text-gray-500 text-xs mb-6">هل أنت متأكد من حذف هذا الصديق؟</p>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleRemoveFriend(confirmDelete)}
                        className="flex-1 bg-red-500 text-white py-3 rounded-xl font-bold text-xs"
                      >
                        حذف
                      </button>
                      <button 
                        onClick={() => setConfirmDelete(null)}
                        className="flex-1 bg-gray-100 text-gray-500 py-3 rounded-xl font-bold text-xs"
                      >
                        إلغاء
                      </button>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Header */}
            <div className="p-6 bg-accent text-primary flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3">
                <ThreeDIcon icon={Users} size={24} color="primary" />
                <h2 className="text-xl font-black">الأصدقاء</h2>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full transition-colors">
                <ThreeDIcon icon={X} size={24} color="primary" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-100">
              <button 
                onClick={() => setActiveTab('friends')}
                className={cn(
                  "flex-1 py-4 text-sm font-bold transition-colors relative",
                  activeTab === 'friends' ? "text-accent" : "text-gray-400"
                )}
              >
                أصدقائي ({friends.length})
                {activeTab === 'friends' && <motion.div layoutId="tab" className="absolute bottom-0 inset-x-0 h-1 bg-accent" />}
              </button>
              <button 
                onClick={() => setActiveTab('requests')}
                className={cn(
                  "flex-1 py-4 text-sm font-bold transition-colors relative",
                  activeTab === 'requests' ? "text-accent" : "text-gray-400"
                )}
              >
                الطلبات ({requests.length})
                {requests.length > 0 && (
                  <span className="absolute top-2 right-4 w-4 h-4 bg-red-500 text-white text-[10px] rounded-full flex items-center justify-center">
                    {requests.length}
                  </span>
                )}
                {activeTab === 'requests' && <motion.div layoutId="tab" className="absolute bottom-0 inset-x-0 h-1 bg-accent" />}
              </button>
              <button 
                onClick={() => setActiveTab('search')}
                className={cn(
                  "flex-1 py-4 text-sm font-bold transition-colors relative",
                  activeTab === 'search' ? "text-accent" : "text-gray-400"
                )}
              >
                بحث
                {activeTab === 'search' && <motion.div layoutId="tab" className="absolute bottom-0 inset-x-0 h-1 bg-accent" />}
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4">
              {activeTab === 'friends' && (
                <div className="space-y-3">
                  {friends.length === 0 ? (
                    <div className="text-center py-12 text-gray-400">
                      <ThreeDIcon icon={Users} size={48} color="white" className="mx-auto mb-4 opacity-20" />
                      <p>ليس لديك أصدقاء بعد</p>
                    </div>
                  ) : (
                    friends.map((friend) => (
                      <div key={friend.friendId} className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl border border-gray-100">
                        <div className="flex items-center gap-3">
                          <div className="relative">
                            <img 
                              src={friend.friendPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${friend.friendId}`} 
                              alt={friend.friendName}
                              className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
                            />
                            <div className={cn(
                              "absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white",
                              friend.isOnline ? "bg-green-500" : "bg-gray-300"
                            )} />
                          </div>
                          <div>
                            <h4 className="font-bold text-black text-sm">{friend.friendName}</h4>
                            <p className="text-[10px] text-gray-400">
                              {friend.isOnline ? 'متصل الآن' : 'غير متصل'}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button className="p-2 text-accent hover:bg-accent/10 rounded-full transition-colors">
                            <ThreeDIcon icon={MessageCircle} size={18} color="accent" />
                          </button>
                          <button 
                            onClick={() => setConfirmDelete(friend.friendId)}
                            className="p-2 text-red-400 hover:bg-red-50 rounded-full transition-colors"
                          >
                            <ThreeDIcon icon={UserMinus} size={18} color="error" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'requests' && (
                <div className="space-y-3">
                  {requests.length === 0 ? (
                    <div className="text-center py-12 text-gray-400">
                      <ThreeDIcon icon={Clock} size={48} color="white" className="mx-auto mb-4 opacity-20" />
                      <p>لا توجد طلبات معلقة</p>
                    </div>
                  ) : (
                    requests.map((req) => (
                      <div key={req.id} className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                        <div className="flex items-center gap-3 mb-4">
                          <img 
                            src={req.fromPhoto || `https://api.dicebear.com/7.x/avataaars/svg?seed=${req.fromId}`} 
                            alt={req.fromName}
                            className="w-12 h-12 rounded-full object-cover border-2 border-white shadow-sm"
                          />
                          <div>
                            <h4 className="font-bold text-black text-sm">{req.fromName}</h4>
                            <p className="text-[10px] text-gray-400">يريد أن يكون صديقك</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => acceptRequest(req)}
                            className="flex-1 bg-accent text-primary py-2 rounded-xl text-xs font-black flex items-center justify-center gap-2"
                          >
                            <ThreeDIcon icon={Check} size={14} color="primary" />
                            قبول
                          </button>
                          <button 
                            onClick={() => rejectRequest(req.id)}
                            className="flex-1 bg-gray-200 text-gray-600 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-2"
                          >
                            <ThreeDIcon icon={X} size={14} color="white" />
                            رفض
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'search' && (
                <div className="space-y-4">
                  <div className="relative">
                    <input 
                      type="text" 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                      placeholder="ابحث عن اسم المستخدم..."
                      className="w-full bg-gray-100 rounded-xl py-3 px-4 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-accent/20"
                    />
                    <button 
                      onClick={handleSearch}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-accent"
                    >
                      <ThreeDIcon icon={Search} size={20} color="accent" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {loading ? (
                      <div className="flex justify-center py-8">
                        <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" />
                      </div>
                    ) : searchResults.length === 0 && searchQuery ? (
                      <p className="text-center text-gray-400 text-xs py-8">لا توجد نتائج</p>
                    ) : (
                      searchResults.map((user) => (
                        <div key={user.uid} className="flex items-center justify-between p-3 bg-gray-50 rounded-2xl border border-gray-100">
                          <div className="flex items-center gap-3">
                            <img 
                              src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.uid}`} 
                              alt={user.displayName}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                            <div>
                              <h4 className="font-bold text-black text-sm">{user.displayName}</h4>
                              <p className="text-[10px] text-gray-400">مستوى {user.level}</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => sendFriendRequest(user)}
                            className="p-2 bg-accent text-primary rounded-full hover:scale-110 transition-transform"
                          >
                            <ThreeDIcon icon={UserPlus} size={18} color="primary" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
