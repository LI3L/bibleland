import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, Lock, CheckCircle2, Play, Users } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import NavigationRunningBar from '../components/NavigationRunningBar';
import { useNavigationEvent } from '../hooks/useNavigationEvent';
import { useNavigationGroup } from '../hooks/useNavigationGroup';
import { useAuth } from '../context/AuthContext';
import { db } from '../firebase';
import { doc, getDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import type { NavigationWaypoint, NavigationGroup } from '../types';

const NavigationRun: React.FC = () => {
  const navigate = useNavigate();
  const { activeEvents, loading: eventLoading } = useNavigationEvent();
  const { profile } = useAuth();

  const [selectedEventId, setSelectedEventId] = useState<string>(() => {
    return localStorage.getItem('nav_selectedEventId') || '';
  });

  const activeEvent = activeEvents.find(e => e.id === selectedEventId);
  
  // Persist group number in local storage for this session
  const [groupNumberInput, setGroupNumberInput] = useState(() => {
    return localStorage.getItem('nav_groupNumber') || '';
  });
  const [groupNumber, setGroupNumber] = useState<number | null>(() => {
    const saved = localStorage.getItem('nav_groupNumber');
    return saved ? parseInt(saved) : null;
  });

  const { group, loading: groupLoading } = useNavigationGroup(selectedEventId || undefined, groupNumber);
  
  const [runningGroups, setRunningGroups] = useState<NavigationGroup[]>([]);

  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [currentWaypoint, setCurrentWaypoint] = useState<NavigationWaypoint | null>(null);
  const [battalionName, setBattalionName] = useState<string>('');
  const [liveNow, setLiveNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setLiveNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch running groups and perform auto-selection
  useEffect(() => {
    if (!activeEvent || groupNumber !== null) return;

    const q = query(
      collection(db, 'navigationGroups'),
      where('eventId', '==', activeEvent.id),
      where('status', '==', 'running')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const groupsList = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as NavigationGroup));
      setRunningGroups(groupsList);
    }, (err) => {
      console.error("Error listening to running groups:", err);
    });

    return () => unsubscribe();
  }, [activeEvent, groupNumber, profile]);

  const handleSetGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (groupNumberInput) {
      const num = parseInt(groupNumberInput);
      setGroupNumber(num);
      localStorage.setItem('nav_groupNumber', num.toString());
    }
  };

  const handleSetGroupDirect = (num: number) => {
    setGroupNumber(num);
    localStorage.setItem('nav_groupNumber', num.toString());
  };

  const handleLogout = () => {
    localStorage.removeItem('nav_groupNumber');
    setGroupNumber(null);
    setGroupNumberInput('');
  };

  const handleSelectEvent = (eventId: string) => {
    setSelectedEventId(eventId);
    localStorage.setItem('nav_selectedEventId', eventId);
    localStorage.removeItem('nav_groupNumber');
    setGroupNumber(null);
    setGroupNumberInput('');
  };

  const handleClearEvent = () => {
    setSelectedEventId('');
    localStorage.removeItem('nav_selectedEventId');
    localStorage.removeItem('nav_groupNumber');
    setGroupNumber(null);
    setGroupNumberInput('');
  };

  useEffect(() => {
    // If we have an active group that is running, fetch the current waypoint details
    const fetchWaypoint = async () => {
      if (activeEvent && group && group.status === 'running') {
        const routeObj = activeEvent.routes.find(r => r.id === group.routeId);
        if (routeObj) {
          const wpId = routeObj.waypointIds[group.currentWaypointIndex];
          if (wpId) {
            const wpDoc = await getDoc(doc(db, 'navigationWaypoints', wpId));
            if (wpDoc.exists()) {
              setCurrentWaypoint({ id: wpDoc.id, ...wpDoc.data() } as NavigationWaypoint);
            }
          }
        }
      }
    };
    
    const fetchBattalion = async () => {
      if (group?.battalionId) {
        const bDoc = await getDoc(doc(db, 'battalions', group.battalionId));
        if (bDoc.exists()) {
          setBattalionName(bDoc.data().name);
        }
      }
    };

    fetchWaypoint();
    fetchBattalion();
  }, [activeEvent, group]);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (!currentWaypoint) return;
    
    if (passwordInput.trim() === currentWaypoint.password) {
      // Correct password! Navigate to question
      setPasswordInput('');
      navigate(`/navigation/question/${group?.id}/${currentWaypoint.id}`);
    } else {
      setPasswordError('סיסמה שגויה, נסה שוב.');
    }
  };

  if (eventLoading) return <div>טוען אירוע...</div>;

  // 1. Event Selection Step
  if (!activeEvent) {
    return (
      <div className="page-container">
        <PageHeader title="בחירת אירוע ניווט" backTo="/" />
        <div className="card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 900, color: '#1F2937', textAlign: 'center', marginBottom: '8px' }}>
            בחר אירוע ניווט פעיל כדי להתחיל:
          </h2>
          {activeEvents.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#8E8E93', padding: '20px 0' }}>
              אין אירועי ניווט פעילים כרגע.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {activeEvents.map(event => (
                <button
                  key={event.id}
                  onClick={() => handleSelectEvent(event.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '20px',
                    backgroundColor: '#F3F4F6',
                    border: '2px solid #E5E7EB',
                    borderRadius: '16px',
                    cursor: 'pointer',
                    textAlign: 'right',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.backgroundColor = '#EFF6FF';
                    e.currentTarget.style.borderColor = '#3B82F6';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.backgroundColor = '#F3F4F6';
                    e.currentTarget.style.borderColor = '#E5E7EB';
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 900, color: '#1F2937', fontSize: '1.15rem' }}>{event.name}</div>
                    <div style={{ fontSize: '0.85rem', color: '#6B7280', marginTop: '4px' }}>
                      {event.routes ? event.routes.length : 0} מסלולים מוגדרים
                    </div>
                  </div>
                  <Play size={22} color="#3B82F6" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 2. Enter Group Number Step
  if (groupNumber === null || (!groupLoading && !group)) {
    const companyGroups = runningGroups.filter(g => g.companyId === profile?.companyId);
    const otherGroups = runningGroups.filter(g => g.companyId !== profile?.companyId);

    return (
      <div className="page-container">
        <PageHeader title={`כניסה לניווט — ${activeEvent.name}`} onBack={handleClearEvent} />
        <div className="card" style={{ padding: '24px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Quick Auto-Selection list */}
          {runningGroups.length > 0 && (
            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#374151', margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users size={20} color="#7C3AED" />
                בחירה מהירה (קבוצות פעילות כעת):
              </h3>
              
              {/* User's company groups */}
              {companyGroups.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.85rem', color: '#6B7280', fontWeight: 'bold' }}>בפלוגה שלכם ({profile?.companyName}):</span>
                  {companyGroups.map(g => (
                    <button
                      key={g.id}
                      onClick={() => handleSetGroupDirect(g.groupNumber)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '16px',
                        backgroundColor: '#EFF6FF',
                        border: '2px solid #BFDBFE',
                        borderRadius: '12px',
                        cursor: 'pointer',
                        textAlign: 'right',
                        transition: 'transform 0.15s ease'
                      }}
                      onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.01)'; }}
                      onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
                    >
                      <div>
                        <div style={{ fontWeight: 'bold', color: '#1E40AF', fontSize: '1.05rem' }}>קבוצה {g.groupNumber}</div>
                        <div style={{ fontSize: '0.85rem', color: '#60A5FA', marginTop: '2px' }}>נציג: {g.representativeName} • מסלול {g.routeName}</div>
                      </div>
                      <Play size={18} color="#1E40AF" />
                    </button>
                  ))}
                </div>
              )}

              {/* Other groups running */}
              {otherGroups.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <span style={{ fontSize: '0.85rem', color: '#6B7280', fontWeight: 'bold' }}>קבוצות פלוגות אחרות:</span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {otherGroups.map(g => (
                      <button
                        key={g.id}
                        onClick={() => handleSetGroupDirect(g.groupNumber)}
                        style={{
                          padding: '12px',
                          backgroundColor: '#F9FAFB',
                          border: '1px solid #E5E7EB',
                          borderRadius: '10px',
                          cursor: 'pointer',
                          textAlign: 'right',
                          fontSize: '0.85rem'
                        }}
                      >
                        <div style={{ fontWeight: 'bold', color: '#374151' }}>קבוצה {g.groupNumber} ({g.companyName})</div>
                        <div style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>נציג: {g.representativeName}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <div style={{ borderTop: runningGroups.length > 0 ? '1px solid #E5E7EB' : 'none', paddingTop: runningGroups.length > 0 ? '20px' : '0' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#374151', marginBottom: '12px' }}>
              {runningGroups.length > 0 ? 'או הכנס מספר קבוצה ידנית:' : 'הכנס מספר קבוצה ידנית:'}
            </h3>
            <form onSubmit={handleSetGroup} style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '300px', margin: '0 auto' }}>
              <input 
                type="number"
                value={groupNumberInput}
                onChange={e => setGroupNumberInput(e.target.value)}
                placeholder="לדוגמה: 1"
                style={{ padding: '12px', borderRadius: '8px', border: '2px solid #E5E7EB', fontSize: '1.2rem', textAlign: 'center' }}
                required
              />
              <button type="submit" style={{ padding: '12px', backgroundColor: '#7C3AED', color: 'white', borderRadius: '8px', fontSize: '1.1rem', fontWeight: 'bold', border: 'none', cursor: 'pointer' }}>
                היכנס לניווט
              </button>
              
              {(!groupLoading && !group && groupNumber !== null) && (
                <div style={{ color: 'red', marginTop: '10px' }}>קבוצה לא קיימת או לא הוזנקה עדיין.</div>
              )}
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (groupLoading) return <div>טוען קבוצה...</div>;
  if (!group) return <div>שגיאה בטעינת קבוצה.</div>;

  // 2. Finished Step (By Manager) or Completed all points
  const routeObj = activeEvent.routes.find(r => r.id === group.routeId);
  const totalWaypoints = routeObj ? routeObj.waypointIds.length : 0;
  const isLast = group.currentWaypointIndex >= totalWaypoints;

  if (group.status === 'finished' || isLast) {
    const routeColor = group.routeColor || '#7C3AED';
    const routeName = group.routeName || 'שלכם';
    
    // Calculate the real score from the answers array
    const correctAnswersCount = group.answers ? group.answers.filter(a => a.isCorrect).length : 0;
    const totalQuestionsCount = group.answers ? group.answers.length : 0;
    const score = totalQuestionsCount > 0 ? (correctAnswersCount / totalQuestionsCount) * 100 : 0;
    
    // Calculate display time (live if not finished)
    let displayTime = '00:00';
    if (group.status === 'finished' && group.elapsedSeconds) {
      const m = Math.floor(group.elapsedSeconds / 60).toString().padStart(2, '0');
      const s = (group.elapsedSeconds % 60).toString().padStart(2, '0');
      displayTime = `${m}:${s}`;
    } else if (group.startTime) {
      const startMillis = group.startTime.toMillis ? group.startTime.toMillis() : (group.startTime.seconds || 0) * 1000;
      const diff = Math.max(0, Math.floor((liveNow - startMillis) / 1000));
      const m = Math.floor(diff / 60).toString().padStart(2, '0');
      const s = (diff % 60).toString().padStart(2, '0');
      displayTime = `${m}:${s}`;
    }

    return (
      <div style={{ 
        minHeight: '100vh', 
        width: '100%', 
        backgroundColor: routeColor, 
        color: 'white', 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center',
        padding: '20px',
        textAlign: 'center',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <style>
          {`
            @keyframes bounce {
              0%, 100% { transform: translateY(0); }
              50% { transform: translateY(-15px); }
            }
            @keyframes pulse-glow {
              0% { box-shadow: 0 0 0 0 rgba(255,255,255, 0.4); }
              70% { box-shadow: 0 0 0 20px rgba(255,255,255, 0); }
              100% { box-shadow: 0 0 0 0 rgba(255,255,255, 0); }
            }
            @keyframes slide-up {
              from { transform: translateY(30px); opacity: 0; }
              to { transform: translateY(0); opacity: 1; }
            }
          `}
        </style>
        
        {/* Animated Trophy */}
        <div style={{ 
          animation: 'bounce 2s infinite ease-in-out, pulse-glow 2s infinite',
          backgroundColor: 'rgba(255,255,255,0.2)',
          borderRadius: '50%',
          padding: '24px',
          marginBottom: '24px'
        }}>
          <Trophy size={80} color="white" />
        </div>

        <h1 style={{ fontSize: '3rem', fontWeight: 900, marginBottom: '8px', textShadow: '0 4px 12px rgba(0,0,0,0.2)', animation: 'slide-up 0.6s ease-out' }}>כל הכבוד!</h1>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '32px', opacity: 0.9, animation: 'slide-up 0.8s ease-out' }}>סיימתם את הנקודות במסלול {routeName}</h2>

        {/* Details Card */}
        <div style={{ 
          backgroundColor: 'white', 
          color: '#1C1C1E', 
          borderRadius: '24px', 
          padding: '24px', 
          width: '100%', 
          maxWidth: '400px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
          marginBottom: '32px',
          animation: 'slide-up 1s ease-out'
        }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 16px 0', borderBottom: '2px solid #F3F4F6', paddingBottom: '12px' }}>
            קבוצה {group.groupNumber} • גדוד {battalionName || 'לא ידוע'} • {group.companyName || 'ללא פלוגה'}
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div style={{ backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '16px', border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: '0.875rem', color: '#6B7280', fontWeight: 600, marginBottom: '4px' }}>ציון סופי</div>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: routeColor }}>{Math.round(score)}</div>
            </div>
            <div style={{ backgroundColor: '#FFF1F2', padding: '16px', borderRadius: '16px', border: '1px solid #FECDD3', position: 'relative', overflow: 'hidden' }}>
              {group.status !== 'finished' && (
                <div style={{ position: 'absolute', top: 0, left: 0, width: '4px', height: '100%', backgroundColor: '#E11D48', animation: 'pulse-glow 1s infinite' }}></div>
              )}
              <div style={{ fontSize: '0.875rem', color: '#BE123C', fontWeight: 600, marginBottom: '4px' }}>זמן ריצה {group.status !== 'finished' ? '(חי)' : ''}</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#9F1239', marginTop: '4px', fontFamily: 'monospace' }}>{displayTime}</div>
            </div>
          </div>
        </div>

        {group.status !== 'finished' ? (
          <div style={{ 
            backgroundColor: '#DC2626', 
            padding: '24px', 
            borderRadius: '24px', 
            boxShadow: '0 8px 32px rgba(220, 38, 38, 0.4)',
            animation: 'slide-up 1.2s ease-out, pulse-glow 2s infinite',
            border: '2px solid white'
          }}>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 900, margin: '0 0 8px 0' }}>🏃‍♂️ רוצו חזרה לאחראי!</h2>
            <p style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, opacity: 0.9 }}>
              השעון שלכם עדיין מתקתק!<br/>גשו לאחראי כדי לעצור את הזמן.
            </p>
          </div>
        ) : (
          <p style={{ fontSize: '1.25rem', fontWeight: 600, backgroundColor: 'rgba(0,0,0,0.3)', padding: '16px 24px', borderRadius: '100px', animation: 'slide-up 1.2s ease-out' }}>
            <CheckCircle2 size={24} style={{ display: 'inline', verticalAlign: 'middle', marginLeft: '8px' }} />
            הזמן נרשם בהצלחה
          </p>
        )}

        <button 
          onClick={handleLogout}
          style={{ 
            marginTop: '40px',
            backgroundColor: 'transparent', 
            color: 'rgba(255,255,255,0.8)', 
            padding: '10px 20px', 
            borderRadius: '100px',
            border: '1px solid rgba(255,255,255,0.4)',
            fontSize: '1rem',
            cursor: 'pointer',
            transition: 'all 0.2s',
            animation: 'slide-up 1.4s ease-out'
          }}
          onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.1)'; }}
          onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
        >
          התנתק / החלף קבוצה
        </button>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ paddingBottom: '80px' }}>
      <PageHeader title={`ניווט — קבוצה ${group.groupNumber}`} backTo="/" />

      {group && group.status === 'running' && (
        <NavigationRunningBar group={group} totalWaypoints={totalWaypoints} />
      )}

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginTop: '16px' }}>
        <div style={{ textAlign: 'center', padding: '16px', backgroundColor: '#F3F4F6', borderRadius: '12px' }}>
          <span style={{ fontSize: '0.875rem', color: '#6B7280' }}>היעד הבא שלכם:</span>
          <h2 style={{ fontSize: '2rem', fontWeight: 900, color: '#7C3AED', margin: '8px 0 0 0' }}>
            נ"צ {currentWaypoint ? currentWaypoint.number : '...'}
          </h2>
          <p style={{ margin: '8px 0 0 0', fontWeight: 'bold' }}>
            נקודה {group.currentWaypointIndex + 1} מתוך {totalWaypoints}
          </p>
        </div>

        <div style={{ padding: '24px', border: '2px solid #E5E7EB', borderRadius: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
            <Lock size={24} color="#4B5563" />
            <h3 style={{ margin: 0, fontSize: '1.25rem' }}>הגעתם לנקודה?</h3>
          </div>
          
          <p style={{ color: '#4B5563', marginBottom: '16px' }}>הזינו את הסיסמה המופיעה בשלט בנקודה כדי לקבל את השאלה:</p>
          
          <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <input 
              type="text" 
              value={passwordInput}
              onChange={e => setPasswordInput(e.target.value)}
              placeholder="הכנס סיסמה כאן..."
              style={{ 
                padding: '16px', 
                borderRadius: '12px', 
                border: `2px solid ${passwordError ? '#DC2626' : '#D1D5DB'}`,
                fontSize: '1.25rem',
                textAlign: 'center'
              }}
            />
            {passwordError && <span style={{ color: '#DC2626', fontWeight: 'bold' }}>{passwordError}</span>}
            
            <button 
              type="submit"
              disabled={!passwordInput || !currentWaypoint}
              style={{
                backgroundColor: '#7C3AED',
                color: 'white',
                padding: '16px',
                borderRadius: '12px',
                border: 'none',
                fontSize: '1.1rem',
                fontWeight: 'bold',
                cursor: passwordInput && currentWaypoint ? 'pointer' : 'not-allowed',
                opacity: passwordInput && currentWaypoint ? 1 : 0.6
              }}
            >
              המשך לשאלה
            </button>
          </form>
        </div>

        <div style={{ textAlign: 'center', marginTop: '10px' }}>
          <button 
            onClick={handleLogout}
            style={{ 
              background: 'none', 
              border: 'none', 
              color: '#6B7280', 
              textDecoration: 'underline',
              cursor: 'pointer',
              fontSize: '0.875rem'
            }}
          >
            לא קבוצה {group.groupNumber}? לחץ כאן להחלפה
          </button>
        </div>
      </div>
    </div>
  );
};

export default NavigationRun;
