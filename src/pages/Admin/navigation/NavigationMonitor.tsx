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

  const [selectedBattalionId, setSelectedBattalionId] = useState<string>('all');
  const [selectedCompany, setSelectedCompany] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'running' | 'finished'>('all');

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

  // Reset company filter when battalion changes
  useEffect(() => {
    setSelectedCompany('all');
  }, [selectedBattalionId]);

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

  // Apply filters
  const filteredGroups = groups.filter(group => {
    const matchesBattalion = selectedBattalionId === 'all' || group.battalionId === selectedBattalionId;
    const matchesCompany = selectedCompany === 'all' || group.companyName === selectedCompany;
    const matchesStatus = statusFilter === 'all' || group.status === statusFilter;
    return matchesBattalion && matchesCompany && matchesStatus;
  });

  // Extract unique companies for current battalion to fill company filter dropdown
  const uniqueCompanies = Array.from(new Set(
    groups
      .filter(g => selectedBattalionId === 'all' || g.battalionId === selectedBattalionId)
      .map(g => g.companyName)
      .filter((name): name is string => !!name)
  )).sort();

  const groupedGroups = filteredGroups.reduce((acc, group) => {
    const batName = group.battalionId ? (battalions[group.battalionId] ? `גדוד ${battalions[group.battalionId]}` : 'גדוד לא ידוע') : 'ללא גדוד';
    const compName = group.companyName || 'ללא פלוגה';
    const complexKey = accNameKey(group.battalionId, batName);
    
    if (!acc[complexKey]) acc[complexKey] = {};
    if (!acc[complexKey][compName]) acc[complexKey][compName] = [];
    
    acc[complexKey][compName].push(group);
    return acc;
  }, {} as Record<string, Record<string, NavigationGroup[]>>);

  // Helper to ensure sort order or unique keys if names overlap
  function accNameKey(batId: string | undefined, batName: string) {
    return batId ? `${batId}__${batName}` : `none__${batName}`;
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'inherit' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 'bold' }}>ניטור חי - קבוצות פעילות</h2>
      </div>

      {/* Filters Section (Highly Responsive & Mobile Friendly) */}
      <div style={{ 
        backgroundColor: '#F1F5F9', 
        padding: '16px', 
        borderRadius: '12px', 
        marginBottom: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        border: '1px solid #E2E8F0'
      }}>
        <div style={{ fontWeight: 'bold', fontSize: '0.9rem', color: '#475569' }}>סינון קבוצות:</div>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', 
          gap: '12px' 
        }}>
          {/* Battalion Filter */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>גדוד</label>
            <select 
              value={selectedBattalionId} 
              onChange={e => setSelectedBattalionId(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', backgroundColor: 'white', outline: 'none' }}
            >
              <option value="all">כל הגדודים</option>
              {Object.entries(battalions).map(([id, name]) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
          </div>

          {/* Company Filter */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>פלוגה</label>
            <select 
              value={selectedCompany} 
              onChange={e => setSelectedCompany(e.target.value)}
              style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.9rem', backgroundColor: 'white', outline: 'none' }}
            >
              <option value="all">כל הפלוגות</option>
              {uniqueCompanies.map(comp => (
                <option key={comp} value={comp}>{comp}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: '600' }}>סטטוס ריצה</label>
            <div style={{ display: 'flex', gap: '4px', height: '100%', alignItems: 'center' }}>
              <button 
                onClick={() => setStatusFilter('all')}
                style={{ flex: 1, padding: '8px 4px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer', backgroundColor: statusFilter === 'all' ? '#3B82F6' : 'white', color: statusFilter === 'all' ? 'white' : '#475569', transition: 'all 0.2s' }}
              >
                הכל
              </button>
              <button 
                onClick={() => setStatusFilter('running')}
                style={{ flex: 1, padding: '8px 4px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer', backgroundColor: statusFilter === 'running' ? '#3B82F6' : 'white', color: statusFilter === 'running' ? 'white' : '#475569', transition: 'all 0.2s' }}
              >
                רצים
              </button>
              <button 
                onClick={() => setStatusFilter('finished')}
                style={{ flex: 1, padding: '8px 4px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer', backgroundColor: statusFilter === 'finished' ? '#3B82F6' : 'white', color: statusFilter === 'finished' ? 'white' : '#475569', transition: 'all 0.2s' }}
              >
                סיימו
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        {filteredGroups.length === 0 ? (
          <p style={{ textAlign: 'center', color: '#64748B', padding: '20px 0' }}>לא נמצאו קבוצות התואמות את הסינון.</p>
        ) : (
          Object.entries(groupedGroups).map(([complexKey, comps]) => {
            const batName = complexKey.split('__')[1];
            return (
              <div key={complexKey} style={{ backgroundColor: '#F8FAFC', padding: '16px', borderRadius: '16px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)' }}>
                <h3 style={{ margin: '0 0 16px 0', borderBottom: '2px solid #CBD5E1', paddingBottom: '12px', color: '#0F172A', fontSize: '1.35rem', fontWeight: 'bold' }}>{batName}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {Object.entries(comps).map(([compName, compGroups]) => (
                    <div key={compName} style={{ backgroundColor: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)' }}>
                      {compName !== batName && (
                        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
                          <div style={{ width: '4px', height: '20px', backgroundColor: '#3B82F6', borderRadius: '4px', marginLeft: '8px' }}></div>
                          <h4 style={{ margin: 0, color: '#334155', fontSize: '1.1rem', fontWeight: 'bold' }}>{compName}</h4>
                        </div>
                      )}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: '16px', boxSizing: 'border-box' }}>
                        {compGroups.map(group => (
                          <div key={group.id} style={{ 
                            padding: '16px', 
                            borderRadius: '12px', 
                            border: `2px solid ${group.status === 'running' ? '#3B82F6' : '#10B981'}`,
                            backgroundColor: group.status === 'running' ? '#EFF6FF' : '#F0FDF4',
                            boxSizing: 'border-box',
                            boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                            display: 'flex',
                            flexDirection: 'column'
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                              <div>
                                <h3 style={{ margin: '0 0 4px 0', fontSize: '1.15rem', fontWeight: 'bold' }}>קבוצה {group.groupNumber}</h3>
                                <p style={{ margin: 0, color: '#6B7280', fontSize: '0.85rem' }}>נציג: {group.representativeName}</p>
                              </div>
                              <div style={{ 
                                padding: '4px 8px', 
                                borderRadius: '12px', 
                                fontSize: '0.7rem',
                                fontWeight: 'bold',
                                backgroundColor: `${group.routeColor}20`,
                                color: group.routeColor
                              }}>
                                מסלול {group.routeName}
                              </div>
                            </div>
  
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px', fontSize: '1.35rem', fontWeight: 'bold' }}>
                              {group.status === 'running' ? (
                                <>
                                  <Clock size={20} color="#3B82F6" />
                                  <span style={{ color: '#3B82F6', fontVariantNumeric: 'tabular-nums' }}>
                                    {getLiveTime(group.startTime)}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 size={20} color="#10B981" />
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
                                <div style={{ fontSize: '0.85rem', marginBottom: '12px' }}>
                                  <p style={{ margin: '0 0 4px 0' }}>
                                    נקודה נוכחית: {' '}
                                    <strong>
                                      {finishedAll ? (
                                        <span style={{ color: '#E11D48', fontWeight: 900 }}>
                                          בדרך חזרה! (סיימו) 🏃‍♂️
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
                                  cursor: 'pointer',
                                  fontSize: '0.85rem'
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
            );
          })
        )}
      </div>
    </div>
  );
};

export default NavigationMonitor;
