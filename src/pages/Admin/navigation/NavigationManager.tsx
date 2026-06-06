import React, { useState, useEffect } from 'react';
import PageHeader from '../../../components/PageHeader';
import NavigationSetup from './NavigationSetup';
import NavigationLaunch from './NavigationLaunch';
import NavigationMonitor from './NavigationMonitor';
import NavigationResults from './NavigationResults';
import { db } from '../../../firebase';
import { collection, addDoc, serverTimestamp, query, doc, updateDoc, orderBy, onSnapshot, deleteDoc } from 'firebase/firestore';
import type { NavigationEvent } from '../../../types';
import LoadingScreen from '../../../components/LoadingScreen';
import { Clock, Play, Trash2, Plus, RotateCcw } from 'lucide-react';

const NavigationManager: React.FC = () => {
  const [allEvents, setAllEvents] = useState<NavigationEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<NavigationEvent | null>(null);
  const [activeTab, setActiveTab] = useState<'setup' | 'launch' | 'monitor' | 'results'>('setup');
  const [isCreating, setIsCreating] = useState(false);
  const [newEventName, setNewEventName] = useState('');

  // Listen to all events in real-time
  useEffect(() => {
    const q = query(collection(db, 'navigationEvents'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as NavigationEvent));
      setAllEvents(list);
      setLoading(false);

      // Keep selected event data synchronized
      if (selectedEvent) {
        const updated = list.find(e => e.id === selectedEvent.id);
        if (updated) {
          setSelectedEvent(updated);
        }
      }
    }, (err) => {
      console.error("Error listening to events:", err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [selectedEvent?.id]);

  const createEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventName || !newEventName.trim()) return;

    try {
      await addDoc(collection(db, 'navigationEvents'), {
        name: newEventName.trim(),
        status: 'setup',
        createdAt: serverTimestamp(),
        routes: [],
        waypointIds: [],
        questionIds: []
      });
      setNewEventName('');
      setIsCreating(false);
    } catch (e) {
      console.error(e);
      alert('שגיאה ביצירת אירוע ניווט');
    }
  };

  const startEvent = async (id: string) => {
    // Check if another event is already running
    const active = allEvents.find(e => e.status === 'active');
    if (active) {
      const confirmStop = window.confirm(`שים לב: האירוע "${active.name || 'ללא שם'}" פעיל כעת. לא ניתן להריץ שני אירועים במקביל. האם ברצונך לסיים אותו ולהתחיל את האירוע הנוכחי?`);
      if (!confirmStop) return;

      // Stop old active event
      await updateDoc(doc(db, 'navigationEvents', active.id), {
        status: 'finished',
        finishedAt: serverTimestamp()
      });
    }

    try {
      await updateDoc(doc(db, 'navigationEvents', id), {
        status: 'active'
      });
      alert('האירוע הופעל בהצלחה! רצים יכולים כעת להתחבר אליו.');
    } catch (e) {
      console.error(e);
      alert('שגיאה בהפעלת האירוע');
    }
  };


  const restartEvent = async (id: string) => {
    const confirmRestart = window.confirm('האם אתה בטוח שברצונך להפעיל מחדש את האירוע ולהחזירו למצב עריכה/הגדרה?');
    if (!confirmRestart) return;

    try {
      await updateDoc(doc(db, 'navigationEvents', id), {
        status: 'setup'
      });
      alert('האירוע הוחזר למצב הגדרה (Setup).');
    } catch (e) {
      console.error(e);
      alert('שגיאה בהפעלת האירוע מחדש');
    }
  };

  const deleteEvent = async (id: string, name: string) => {
    const confirmDelete = window.confirm(`האם אתה בטוח שברצונך למחוק לחלוטין את האירוע "${name || 'ללא שם'}"? כל ההגדרות והתוצאות שלו יימחקו ולא ניתן יהיה לשחזרן.`);
    if (!confirmDelete) return;

    try {
      await deleteDoc(doc(db, 'navigationEvents', id));
    } catch (e) {
      console.error(e);
      alert('שגיאה במחיקת האירוע');
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <div className="page-container" style={{ direction: 'rtl' }}>
      <PageHeader 
        title="ניהול ריצת ניווט" 
        backTo={selectedEvent ? undefined : "/admin"} 
        onBack={selectedEvent ? () => setSelectedEvent(null) : undefined}
      />

      {!selectedEvent ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', marginTop: '16px' }}>
          {/* Create Event Banner */}
          <div className="card admin-banner-card" style={{ padding: '24px' }}>
            {!isCreating ? (
              <>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 900 }}>ניהול אירועי ניווט</h2>
                  <p style={{ margin: '6px 0 0 0', color: '#6B7280', fontSize: '0.9rem' }}>צור והפעל אירועי ניווט שונים, הגדר מסלולים וצפה בתוצאות בזמן אמת.</p>
                </div>
                <button 
                  onClick={() => setIsCreating(true)}
                  style={{ 
                    backgroundColor: '#7C3AED', 
                    color: 'white', 
                    padding: '10px 16px', 
                    borderRadius: '10px',
                    border: 'none',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    fontSize: '0.9rem'
                  }}
                >
                  <Plus size={18} />
                  צור ניווט חדש
                </button>
              </>
            ) : (
              <form onSubmit={createEvent} style={{ display: 'flex', width: '100%', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <label htmlFor="eventName" style={{ display: 'block', fontSize: '0.85rem', fontWeight: 'bold', color: '#4B5563', marginBottom: '6px' }}>שם אירוע הניווט החדש:</label>
                  <input
                    id="eventName"
                    type="text"
                    value={newEventName}
                    onChange={(e) => setNewEventName(e.target.value)}
                    placeholder="לדוגמה: ניווט פלוגה א..."
                    autoFocus
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      border: '1.5px solid #CBD5E1',
                      fontSize: '0.95rem'
                    }}
                    required
                  />
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'nowrap', alignSelf: 'flex-end' }}>
                  <button
                    type="submit"
                    style={{
                      backgroundColor: '#7C3AED',
                      color: 'white',
                      padding: '10px 16px',
                      borderRadius: '8px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      border: 'none'
                    }}
                  >
                    צור אירוע
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreating(false);
                      setNewEventName('');
                    }}
                    style={{
                      backgroundColor: '#E2E8F0',
                      color: '#475569',
                      padding: '10px 16px',
                      borderRadius: '8px',
                      fontWeight: 'bold',
                      cursor: 'pointer',
                      fontSize: '0.9rem',
                      border: 'none'
                    }}
                  >
                    ביטול
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* List of events */}
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '1.2rem', fontWeight: 800, borderBottom: '1px solid #F3F4F6', paddingBottom: '12px' }}>
              כלל הניווטים במערכת
            </h3>

            {allEvents.length === 0 ? (
              <p style={{ color: '#6B7280', textAlign: 'center', padding: '20px' }}>אין אירועי ניווט פעילים או שמורים במערכת כרגע.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {allEvents.map(ev => {
                  const dateStr = ev.createdAt?.toDate ? ev.createdAt.toDate().toLocaleDateString('he-IL') : 'תאריך לא ידוע';
                  
                  return (
                    <div 
                      key={ev.id} 
                      className="admin-event-row"
                      onClick={() => {
                        setSelectedEvent(ev);
                        // Set initial active tab based on status
                        if (ev.status === 'setup') setActiveTab('setup');
                        else if (ev.status === 'active') setActiveTab('monitor');
                        else setActiveTab('results');
                      }}
                      style={{ 
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        padding: '16px', 
                        backgroundColor: ev.status === 'active' ? '#ECFDF5' : '#F9FAFB', 
                        borderRadius: '16px', 
                        border: `1px solid ${ev.status === 'active' ? '#10B981' : '#E5E7EB'}`,
                        cursor: 'pointer',
                        alignItems: 'stretch',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.06)';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      {/* Top Level: Title and Status Badge */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', width: '100%' }}>
                        <span style={{ fontWeight: 900, fontSize: '1.05rem', color: '#111827', textAlign: 'right' }}>
                          {ev.name || 'ניווט ללא שם'}
                        </span>
                        
                        {/* Status Badge */}
                        <span style={{ 
                          fontSize: '0.75rem', 
                          padding: '4px 10px', 
                          borderRadius: '100px', 
                          fontWeight: 'bold',
                          backgroundColor: ev.status === 'active' ? '#D1FAE5' : ev.status === 'setup' ? '#FEF3C7' : '#E5E7EB',
                          color: ev.status === 'active' ? '#065F46' : ev.status === 'setup' ? '#92400E' : '#374151',
                          whiteSpace: 'nowrap'
                        }}>
                          {ev.status === 'active' ? 'פעיל' : ev.status === 'setup' ? 'עריכה' : 'הסתיים'}
                        </span>
                      </div>

                      {/* Bottom Level: Date and Actions */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', borderTop: '1px solid #F3F4F6', paddingTop: '10px', width: '100%' }}>
                        <div style={{ fontSize: '0.8rem', color: '#6B7280', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Clock size={14} />
                          נוצר ב- {dateStr}
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteEvent(ev.id, ev.name || '');
                          }}
                          style={{
                            backgroundColor: '#FEF2F2',
                            color: '#EF4444',
                            border: 'none',
                            padding: '6px 10px',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transition: 'background-color 0.2s'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FEE2E2'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FEF2F2'; }}
                          title="מחק אירוע"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Event management tab screen */
        <div style={{ marginTop: '16px' }}>
          
          {/* Active Event control banner */}
          <div className="admin-control-banner" style={{ 
            backgroundColor: '#F8FAFC', 
            padding: '12px 16px', 
            borderRadius: '12px', 
            marginBottom: '16px',
            border: '1px solid #E2E8F0',
          }}>
            <div>
              <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 'bold' }}>מנהל ניווט</span>
              <h2 style={{ margin: '0', fontSize: '1.15rem', fontWeight: 900, color: '#0F172A', lineHeight: '1.2' }}>
                {selectedEvent.name || 'ניווט ללא שם'}
              </h2>
              <div style={{ marginTop: '3px', fontSize: '0.8rem', color: '#64748B' }}>
                <span>מצב: </span>
                <strong style={{ 
                  whiteSpace: 'nowrap',
                  color: selectedEvent.status === 'active' ? '#10B981' : selectedEvent.status === 'setup' ? '#F59E0B' : '#64748B' 
                }}>
                  {selectedEvent.status === 'active' ? '● פעיל' : selectedEvent.status === 'setup' ? '● בעריכה' : '● הסתיים'}
                </strong>
              </div>
            </div>

            <div className="admin-control-buttons" style={{ display: 'flex', gap: '8px' }}>
              {selectedEvent.status === 'setup' && (
                <button
                  onClick={() => startEvent(selectedEvent.id)}
                  style={{ 
                    backgroundColor: '#10B981', 
                    color: 'white', 
                    border: 'none', 
                    padding: '8px 14px', 
                    borderRadius: '8px', 
                    fontWeight: 'bold', 
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.85rem'
                  }}
                >
                  <Play size={14} />
                  הפעל
                </button>
              )}




              {selectedEvent.status === 'finished' && (
                <button
                  onClick={() => restartEvent(selectedEvent.id)}
                  style={{ 
                    backgroundColor: '#F59E0B', 
                    color: 'white', 
                    border: 'none', 
                    padding: '8px 14px', 
                    borderRadius: '8px', 
                    fontWeight: 'bold', 
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.85rem'
                  }}
                >
                  <RotateCcw size={14} />
                  הפעל מחדש
                </button>
              )}

            </div>
          </div>

          {/* Segmented Control Tabs */}
          <div style={{ 
            display: 'flex', 
            gap: '4px', 
            marginBottom: '20px', 
            backgroundColor: '#E2E8F0', 
            padding: '4px', 
            borderRadius: '14px',
            width: '100%',
            maxWidth: '480px',
            boxSizing: 'border-box'
          }}>
            <TabButton active={activeTab === 'setup'} onClick={() => setActiveTab('setup')}>הגדרה</TabButton>
            <TabButton active={activeTab === 'launch'} onClick={() => setActiveTab('launch')}>הזנקה</TabButton>
            <TabButton active={activeTab === 'monitor'} onClick={() => setActiveTab('monitor')}>ניטור חי</TabButton>
            <TabButton active={activeTab === 'results'} onClick={() => setActiveTab('results')}>תוצאות</TabButton>
          </div>

          {/* Active Tab Card Component */}
          <div className="card">
            {activeTab === 'setup' && <NavigationSetup eventId={selectedEvent.id} />}
            {activeTab === 'launch' && <NavigationLaunch eventId={selectedEvent.id} />}
            {activeTab === 'monitor' && <NavigationMonitor eventId={selectedEvent.id} />}
            {activeTab === 'results' && <NavigationResults eventId={selectedEvent.id} eventStatus={selectedEvent.status} />}
          </div>
        </div>
      )}
    </div>
  );
};

const TabButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
  <button 
    onClick={onClick}
    style={{
      flex: 1,
      padding: '10px 12px',
      borderRadius: '10px',
      border: 'none',
      backgroundColor: active ? '#FFFFFF' : 'transparent',
      color: active ? '#7C3AED' : '#475569',
      fontWeight: 800,
      fontSize: '0.95rem',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      transition: 'all 0.15s ease-in-out',
      boxShadow: active ? '0 2px 6px rgba(0, 0, 0, 0.08)' : 'none',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }}
  >
    {children}
  </button>
);

export default NavigationManager;
