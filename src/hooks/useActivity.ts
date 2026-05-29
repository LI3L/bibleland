import { addDoc, collection, doc, serverTimestamp, updateDoc, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';

export type ActivityType = 
  | 'PAGE_VIEW' 
  | 'CONTENT_READ' 
  | 'TEST_SUBMIT' 
  | 'STAGE_COMPLETE' 
  | 'NAV_STATION_COMPLETE'
  | 'LOGIN';

export const useActivity = () => {
  const { user } = useAuth();

  const logActivity = async (type: ActivityType, metadata: any = {}) => {
    if (!user) return;

    try {
      // 1. Log to generic activity collection
      await addDoc(collection(db, 'activities'), {
        userId: user.uid,
        userName: user.displayName,
        userEmail: user.email,
        type,
        metadata,
        timestamp: serverTimestamp(),
      });

      // 2. Update user summary progress
      const progressRef = doc(db, 'userProgress', user.uid);
      
      if (type === 'CONTENT_READ' && metadata.storyId) {
        await updateDoc(progressRef, {
          completedStories: arrayUnion(metadata.storyId),
          lastUpdated: serverTimestamp()
        }).catch(async () => {
          // If doc doesn't exist, create it
          const { setDoc } = await import('firebase/firestore');
          await setDoc(progressRef, {
            userId: user.uid,
            completedStories: [metadata.storyId],
            completedStages: [],
            testScores: {},
            lastUpdated: serverTimestamp()
          });
        });
      }
    } catch (error) {
      console.error("Error logging activity:", error);
    }
  };

  return { logActivity };
};
