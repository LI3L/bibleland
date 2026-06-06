import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp, getDocs, getDoc } from 'firebase/firestore';
import type { NavigationGroup } from '../../../types';
import { CheckCircle2, Clock } from 'lucide-react';

interface Props {
  eventId: string;
  eventStatus?: string;
}

const NavigationMonitor: React.FC<Props> = ({ eventId }) => {
  const [groups, setGroups] = useState<NavigationGroup[]>([]);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [battalions, setBattalions] = useState<Record<string, string>>({});
  const [eventData, setEventData] = useState<any>(null);

  useEffect(() => {
    // Update current time every second for active timers
    const timer = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchBatsAndEvent = async () => {
      try {
        const bSnap = await getDocs(query(collection(db, 'battalions')));
        const bMap: Record<string, string> = {};
        bSnap.forEach(doc => {
          bMap[doc.id] = doc.data().name;
        });
        setBattalions(bMap);

        const eDoc = await getDoc(doc(db, 'navigationEvents', eventId));
        if (eDoc.exists()) {
          setEventData(eDoc.data());
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchBatsAndEvent();
  }, [eventId]);

  useEffect(() => {
    const q = query(collection(db, 'navigationGroups'), where('eventId', '==', eventId));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedGroups = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as NavigationGroup));
      setGroups(fetchedGroups.sort((a, b) => a.groupNumber - b.groupNumber));
    });
    return () => unsubscribe();
  }, [eventId]);

  const handleStopTimer = async (group: NavigationGroup) => {
    if (!window.confirm(`האם אתה בטוח שברצונך לעצור את הטיימר של קבוצה ${group.groupNumber}?`)) return;
    
    try {
      const groupRef = doc(db, 'navigationGroups', group.id);
      
      let elapsedSeconds = 0;
      if (group.startTime) {
        // Calculate seconds
        const startMillis = group.startTime.toMillis();
        elapsedSeconds = Math.floor((Date.now() - startMillis) / 1000);
      }
      
      const totalQuestions = group.answers.length; // Number of answered questions as total
      const correctAnswers = group.answers.filter(a => a.isCorrect).length;
      const scorePercent = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;

      await updateDoc(groupRef, {
        status: 'finished',
        endTime: serverTimestamp(),
        elapsedSeconds,
        correctAnswers,
        totalQuestions,
        scorePercent
      });
    } catch (error) {
      console.error(error);
      let errMsg = '';
      if (error instanceof Error) errMsg = error.message;
      alert(`שגיאה בעצירת הקבוצה: ${errMsg}`);
    }
  };

  // Finish event logic moved to NavigationResults

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const getLiveTime = (startTime: any) => {
    if (!startTime) return '00:00';
    const startMillis = startTime.toMillis ? startTime.toMillis() : startTime.seconds * 1000;
    const diff = Math.max(0, Math.floor((currentTime - startMillis) / 1000));
    return formatTime(diff);
  };

  const groupedGroups = groups.reduce((acc, group) => {
    const batName = group.battalionId ? (battalions[group.battalionId] ? `גדוד ${battalions[group.battalionId]}` : 'גדוד לא ידוע') : 'ללא גדוד';
    const compName = group.companyName || 'ללא פלוגה';
    
    if (!acc[batName]) acc[batName] = {};
    if (!acc[batName][compName]) acc[batName][compName] = [];
    
    acc[batName][compName].push(group);
    return acc;
  }, {} as Record<string, Record<string, NavigationGroup[]>>);

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2>ניטור חי - קבוצות פעילות</h2>
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        {groups.length === 0 ? (
          <p>אין קבוצות רשומות עדיין.</p>
        ) : (
          Object.entries(groupedGroups).map(([batName, comps]) => (
            <div key={batName} style={{ backgroundColor: '#F8FAFC', padding: '24px', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
              <h3 style={{ margin: '0 0 20px 0', borderBottom: '2px solid #CBD5E1', paddingBottom: '12px', color: '#0F172A', fontSize: '1.5rem', fontWeight: 'bold' }}>{batName}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
                {Object.entries(comps).map(([compName, compGroups]) => (
                  <div key={compName} style={{ backgroundColor: 'white', padding: '20px', borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)' }}>
                    {compName !== batName && (
                      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
                        <div style={{ width: '4px', height: '24px', backgroundColor: '#3B82F6', borderRadius: '4px', marginLeft: '12px' }}></div>
                        <h4 style={{ margin: 0, color: '#334155', fontSize: '1.25rem', fontWeight: 'bold' }}>{compName}</h4>
                      </div>
                    )}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '16px', boxSizing: 'border-box' }}>
                      {compGroups.map(group => (
                        <div key={group.id} style={{ 
                          padding: '20px', 
                          borderRadius: '12px', 
                          border: `2px solid ${group.status === 'running' ? '#3B82F6' : '#10B981'}`,
                          backgroundColor: group.status === 'running' ? '#EFF6FF' : '#F0FDF4',
                          boxSizing: 'border-box',
                          boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                          display: 'flex',
                          flexDirection: 'column'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                            <div>
                              <h3 style={{ margin: '0 0 4px 0', fontSize: '1.25rem' }}>קבוצה {group.groupNumber}</h3>
                              <p style={{ margin: 0, color: '#6B7280', fontSize: '0.875rem' }}>נציג: {group.representativeName}</p>
                            </div>
                            <div style={{ 
                              padding: '4px 8px', 
                              borderRadius: '12px', 
                              fontSize: '0.75rem',
                              fontWeight: 'bold',
                              backgroundColor: `${group.routeColor}20`,
                              color: group.routeColor
                            }}>
                              מסלול {group.routeName}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px', fontSize: '1.5rem', fontWeight: 'bold' }}>
                            {group.status === 'running' ? (
                              <>
                                <Clock size={24} color="#3B82F6" />
                                <span style={{ color: '#3B82F6', fontVariantNumeric: 'tabular-nums' }}>
                                  {getLiveTime(group.startTime)}
                                </span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 size={24} color="#10B981" />
                                <span style={{ color: '#10B981' }}>
                                  {formatTime(group.elapsedSeconds || 0)}
                                </span>
                              </>
                            )}
                          </div>

                          {(() => {
                            const routeObj = eventData?.routes?.find((r: any) => r.id === group.routeId);
                            const totalWaypoints = routeObj ? routeObj.waypointIds.length : 0;
                            const finishedAll = group.currentWaypointIndex >= totalWaypoints && totalWaypoints > 0;

                            return (
                              <div style={{ fontSize: '0.875rem', marginBottom: '16px' }}>
                                <p style={{ margin: '0 0 4px 0' }}>
                                  נקודה נוכחית: {' '}
                                  <strong>
                                    {finishedAll ? (
                                      <span style={{ color: '#E11D48', fontWeight: 900 }}>
                                        בדרך חזרה! (סיימו את כל הנקודות) 🏃‍♂️
                                      </span>
                                    ) : (
                                      `${group.currentWaypointIndex + 1} מתוך ${totalWaypoints}`
                                    )}
                                  </strong>
                                </p>
                                <p style={{ margin: 0 }}>תשובות שענו: <strong>{group.answers.length}</strong> ({group.answers.filter(a => a.isCorrect).length} נכונות)</p>
                              </div>
                            );
                          })()}

                          {group.status === 'running' && (
                            <button 
                              onClick={() => handleStopTimer(group)}
                              style={{ 
                                width: '100%',
                                backgroundColor: 'white', 
                                color: '#DC2626', 
                                padding: '8px', 
                                borderRadius: '6px',
                                border: '1px solid #DC2626',
                                fontWeight: 'bold',
                                cursor: 'pointer'
                              }}
                            >
                              עצור זמן (הגיעו ליעד)
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NavigationMonitor;
