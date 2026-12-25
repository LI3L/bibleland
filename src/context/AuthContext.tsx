import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut, 
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, googleProvider, db } from '../firebase';

export interface UserProfile {
  uid: string;
  fullName: string | null;
  email: string | null;
  photoURL: string | null;
  role: 'user' | 'admin' | 'editor';
  companyId?: string;
  companyName?: string;
  battalionId?: string;
  machzor?: number;
  lastLogin?: any;
  firstLogin?: any;
}

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isEditor: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const ADMIN_EMAILS = [
  'ohadlanger1@gmail.com',
  'lielvanunu03@gmail.com',
  'elishasalab100@gmail.com',
];

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isEditor, setIsEditor] = useState(false);

  const syncProfile = async (user: User) => {
    try {
      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);
      
      const basicData = {
        uid: user.uid,
        fullName: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        googleId: user.providerData[0]?.uid,
        lastLogin: serverTimestamp(),
      };

      const isDefaultAdmin = Boolean(user.email && ADMIN_EMAILS.includes(user.email.toLowerCase()));

      if (!userSnap.exists()) {
        const initialProfile: UserProfile = {
          uid: user.uid,
          fullName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
          role: isDefaultAdmin ? 'admin' : 'user'
        };
        await setDoc(userRef, {
          ...basicData,
          ...initialProfile,
          firstLogin: serverTimestamp(),
        });
        setProfile(initialProfile);
        setIsAdmin(initialProfile.role === 'admin');
        setIsEditor(initialProfile.role === 'admin' || initialProfile.role === 'editor');
      } else {
        // For existing users, we still might want to force the initial admin role 
        // if they haven't been promoted yet.
        const existingData = userSnap.data() as UserProfile;
        let role = existingData.role;
        
        if (isDefaultAdmin && role !== 'admin') {
          role = 'admin';
          await setDoc(userRef, { role }, { merge: true });
        }

        await setDoc(userRef, basicData, { merge: true });
        setProfile({ ...existingData, ...basicData, role });
        setIsAdmin(role === 'admin');
        setIsEditor(role === 'admin' || role === 'editor');
      }
    } catch (error) {
      console.error("Profile sync failed:", error);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setLoading(true);
      try {
        if (currentUser) {
          setUser(currentUser);
          await syncProfile(currentUser);
        } else {
          setUser(null);
          setProfile(null);
          setIsAdmin(false);
          setIsEditor(false);
        }
      } catch (error) {
        console.error("Auth state change error:", error);
        // Still set user so the app isn't stuck, even if profile sync failed
        if (currentUser) setUser(currentUser);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const refreshProfile = async () => {
    if (!user) return;
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      setProfile(userSnap.data() as UserProfile);
    }
  };

  const login = async () => {
    try {
      console.log("Initiating signInWithPopup...");
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Login failed with error code:", error.code);
      console.error("Full error message:", error.message);
      
      if (error.code === 'auth/unauthorized-domain') {
        alert("Domain Not Authorized: Please make sure 'localhost' and '127.0.0.1' are in your Firebase Console > Authentication > Settings > Authorized Domains.");
      } else if (error.code === 'auth/popup-blocked') {
        alert("Popup Blocked: Please allow popups for this site in your browser settings.");
      } else {
        alert(`Login Error: ${error.message}`);
      }
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, isEditor, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
