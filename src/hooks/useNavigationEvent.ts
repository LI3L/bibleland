import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import type { NavigationEvent } from '../types';

export const useNavigationEvent = () => {
  const [activeEvents, setActiveEvents] = useState<NavigationEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, 'navigationEvents'),
      where('status', '==', 'active')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as NavigationEvent));
      setActiveEvents(list);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching navigation events:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { activeEvents, loading };
};
