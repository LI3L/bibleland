import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  signOut, 
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, googleProvider, db } from '../firebase';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    console.log("AuthProvider initialized...");

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log("onAuthStateChanged triggered. User:", user ? user.email : "none");
      try {
        if (user) {
          setUser(user);
          // Sync user profile to Firestore
          console.log("Syncing profile to Firestore for UID:", user.uid);
          const userRef = doc(db, 'users', user.uid);
          const userSnap = await getDoc(userRef);
          
          const userData = {
            uid: user.uid,
            fullName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            googleId: user.providerData[0]?.uid,
            lastLogin: serverTimestamp(),
          };

          if (!userSnap.exists()) {
            // First login
            await setDoc(userRef, {
              ...userData,
              firstLogin: serverTimestamp(),
              role: 'user'
            });
            setIsAdmin(false);
          } else {
            // Update last login
            await setDoc(userRef, userData, { merge: true });
            setIsAdmin(userSnap.data()?.role === 'admin');
          }
          console.log("Profile sync complete. Admin status:", userSnap.data()?.role === 'admin');
        } else {
          setUser(null);
          setIsAdmin(false);
        }
      } catch (error) {
        console.error("Auth state change processing failed:", error);
      } finally {
        console.log("AuthProvider loading set to false.");
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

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
    <AuthContext.Provider value={{ user, loading, isAdmin, login, logout }}>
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
