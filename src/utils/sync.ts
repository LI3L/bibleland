import { collection, getDocs, query, where, orderBy, doc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Synchronizes the embedded 'stories' array within a limudiya document
 * by fetching all its child stories and sorting them by order.
 */
export const syncLimudiyaStories = async (limudiyaId: string) => {
  if (!limudiyaId) return;

  try {
    const q = query(
      collection(db, 'stories'), 
      where('limudiyaId', '==', limudiyaId), 
      orderBy('order', 'asc')
    );
    
    const snapshot = await getDocs(q);
    const storiesArray = snapshot.docs.map(doc => ({
      id: doc.id,
      title: doc.data().title || '',
      reference: doc.data().reference || '',
      order: doc.data().order || 0
    }));

    await setDoc(doc(db, 'limudiyot', limudiyaId), {
      stories: storiesArray
    }, { merge: true });
    
    console.log(`Synced stories for limudiya: ${limudiyaId}`);
  } catch (error) {
    console.error(`Failed to sync stories for limudiya ${limudiyaId}:`, error);
    throw error;
  }
};
