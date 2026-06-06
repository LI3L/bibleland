import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import type { NavigationGroup } from '../types';

export const useNavigationGroup = (eventId: string | undefined, groupNumber: number | null) => {
  const [group, setGroup] = useState<NavigationGroup | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!eventId || groupNumber === null) {
      setGroup(null);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'navigationGroups'),
      where('eventId', '==', eventId),
      where('groupNumber', '==', groupNumber)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const doc = snapshot.docs[0];
        setGroup({ id: doc.id, ...doc.data() } as NavigationGroup);
      } else {
        setGroup(null);
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching group:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [eventId, groupNumber]);

  return { group, loading };
};
