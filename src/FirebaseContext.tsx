import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, onSnapshot, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  balance: number;
  level: number;
  role: string;
  has3DName: boolean;
  nameStyle?: string;
  bio?: string;
  isBanned?: boolean;
  isOnline?: boolean;
  lastSeen?: any;
  createdAt: any;
  purchasedFrames?: string[];
  purchasedEntrances?: string[];
  activeFrame?: string;
  activeEntrance?: string;
  isVip?: boolean;
  vipFrame?: string;
  vipBackground?: string;
  roomRole?: string;
  status?: 'online' | 'busy' | 'sleeping';
}

interface FirebaseContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthReady: boolean;
  updateStatus: (status: 'online' | 'busy' | 'sleeping') => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextType>({
  user: null,
  profile: null,
  loading: true,
  isAuthReady: false,
  updateStatus: async () => {},
});

export const useFirebase = () => useContext(FirebaseContext);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);

  const updateStatus = async (status: 'online' | 'busy' | 'sleeping') => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid), { status }, { merge: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
      
      if (currentUser) {
        const userDocRef = doc(db, 'users', currentUser.uid);
        
        // Update online status
        const updateOnlineStatus = async (online: boolean) => {
          try {
            await setDoc(userDocRef, {
              isOnline: online,
              lastSeen: serverTimestamp()
            }, { merge: true });
          } catch (error) {
            // Ignore errors for status updates to avoid disrupting the app
          }
        };

        updateOnlineStatus(true);

        const handleVisibilityChange = () => {
          updateOnlineStatus(document.visibilityState === 'visible');
        };

        window.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('beforeunload', () => updateOnlineStatus(false));

        // Check if user profile exists, if not create it
        try {
          const userDoc = await getDoc(userDocRef);
          if (!userDoc.exists()) {
            const newProfile = {
              uid: currentUser.uid,
              displayName: currentUser.displayName,
              email: currentUser.email,
              photoURL: currentUser.photoURL || `https://i.pravatar.cc/300?u=${currentUser.uid}`,
              balance: 1000, // Initial balance
              level: 1,
              role: currentUser.email === 'ahmedbenhadine1@gmail.com' ? 'admin' : 'user',
              has3DName: false,
              status: 'online',
              createdAt: serverTimestamp(),
            };
            await setDoc(userDocRef, newProfile);
          }
        } catch (error) {
          console.error('Error checking/creating user profile:', error);
        }

        // Listen for profile changes
        const unsubscribeProfile = onSnapshot(userDocRef, (doc) => {
          if (doc.exists()) {
            const data = doc.data() as UserProfile;
            if (data.email === 'ahmedbenhadine1@gmail.com') {
              data.role = 'admin';
            }
            setProfile(data);
          }
          setLoading(false);
        }, (error) => {
          handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}`);
          setLoading(false);
        });

        return () => {
          unsubscribeProfile();
          window.removeEventListener('visibilitychange', handleVisibilityChange);
          window.removeEventListener('beforeunload', () => updateOnlineStatus(false));
          updateOnlineStatus(false);
        };
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  return (
    <FirebaseContext.Provider value={{ user, profile, loading, isAuthReady, updateStatus }}>
      {children}
    </FirebaseContext.Provider>
  );
};

export const ErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hasError, setHasError] = useState(false);
  const [errorDetails, setErrorDetails] = useState<string | null>(null);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      try {
        const parsed = JSON.parse(event.error.message);
        if (parsed.error && parsed.operationType) {
          setHasError(true);
          setErrorDetails(`حدث خطأ في قاعدة البيانات: ${parsed.operationType} على المسار ${parsed.path}`);
        }
      } catch (e) {
        // Not a FirestoreErrorInfo JSON
      }
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  if (hasError) {
    return (
      <div className="fixed inset-0 z-[200] bg-black/90 flex flex-col items-center justify-center p-8 text-center rtl">
        <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mb-6">
          <span className="text-red-500 text-4xl">⚠️</span>
        </div>
        <h2 className="text-2xl font-black text-white mb-4">عذراً، حدث خطأ تقني</h2>
        <p className="text-white/60 mb-8 max-w-md">{errorDetails || "يرجى التحقق من اتصالك بالإنترنت والمحاولة مرة أخرى."}</p>
        <button 
          onClick={() => window.location.reload()}
          className="bg-accent text-primary px-10 py-4 rounded-2xl font-black shadow-xl shadow-accent/20"
        >
          إعادة تحميل التطبيق
        </button>
      </div>
    );
  }

  return <>{children}</>;
};
