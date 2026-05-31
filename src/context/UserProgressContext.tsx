import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { doc, onSnapshot, setDoc, updateDoc, arrayUnion, arrayRemove, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from './AuthContext';

interface UserProgressContextType {
  completedStories: Set<string>;
  completedTests: Set<string>;
  testScores: Record<string, number>;
  isStoryCompleted: (storyId: string) => boolean;
  toggleStoryCompletion: (storyId: string) => Promise<void>;
  loading: boolean;
}

const UserProgressContext = createContext<UserProgressContextType | undefined>(undefined);

export const UserProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [completedStories, setCompletedStories] = useState<Set<string>>(new Set());
  const [completedTests, setCompletedTests] = useState<Set<string>>(new Set());
  const [testScores, setTestScores] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setCompletedStories(new Set());
      setCompletedTests(new Set());
      setTestScores({});
      setLoading(false);
      return;
    }

    setLoading(true);
    const progressRef = doc(db, 'userProgress', user.uid);
    
    const unsubscribe = onSnapshot(progressRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setCompletedStories(new Set(data.completedStories || []));
        const scores = data.testScores || {};
        setTestScores(scores);
        setCompletedTests(new Set(Object.keys(scores)));
      } else {
        setCompletedStories(new Set());
        setCompletedTests(new Set());
        setTestScores({});
      }
      setLoading(false);
    }, (error) => {
      console.error("Error listening to user progress:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const toggleStoryCompletion = useCallback(async (storyId: string) => {
    if (!user) return;

    const progressRef = doc(db, 'userProgress', user.uid);
    const isCompleted = completedStories.has(storyId);

    // Optimistic UI update
    setCompletedStories(prev => {
      const next = new Set(prev);
      if (isCompleted) {
        next.delete(storyId);
      } else {
        next.add(storyId);
      }
      return next;
    });

    try {
      if (isCompleted) {
        await updateDoc(progressRef, {
          completedStories: arrayRemove(storyId),
          lastUpdated: serverTimestamp()
        });
      } else {
        await updateDoc(progressRef, {
          completedStories: arrayUnion(storyId),
          lastUpdated: serverTimestamp()
        }).catch(async (error) => {
          if (error.code === 'not-found') {
            await setDoc(progressRef, {
              userId: user.uid,
              completedStories: [storyId],
              completedStages: [],
              testScores: {},
              lastUpdated: serverTimestamp()
            });
          } else {
            throw error;
          }
        });
      }
    } catch (error) {
      console.error("Error toggling story completion:", error);
      // Revert on error
      setCompletedStories(prev => {
        const next = new Set(prev);
        if (isCompleted) {
          next.add(storyId);
        } else {
          next.delete(storyId);
        }
        return next;
      });
    }
  }, [user, completedStories]);

  const isStoryCompleted = useCallback((storyId: string) => {
    return completedStories.has(storyId);
  }, [completedStories]);

  return (
    <UserProgressContext.Provider value={{ completedStories, completedTests, testScores, isStoryCompleted, toggleStoryCompletion, loading }}>
      {children}
    </UserProgressContext.Provider>
  );
};

export const useUserProgressContext = () => {
  const context = useContext(UserProgressContext);
  if (context === undefined) {
    throw new Error('useUserProgressContext must be used within a UserProgressProvider');
  }
  return context;
};
