import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { Users, ChevronLeft, FileSpreadsheet, BarChart3, Map, BookOpen, Activity, LayoutGrid } from 'lucide-react';
import { db } from '../../firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';

const AdminDashboard: React.FC = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  const [activeEventsCount, setActiveEventsCount] = useState(0);
  const [runningGroupsCount, setRunningGroupsCount] = useState(0);

  useEffect(() => {
    const eventsQ = query(collection(db, 'navigationEvents'), where('status', '==', 'active'));
    const unsubEvents = onSnapshot(eventsQ, snap => {
      setActiveEventsCount(snap.size);
      // For each active event, count running groups
      if (snap.empty) {
        setRunningGroupsCount(0);
      }
    });

    const groupsQ = query(collection(db, 'navigationGroups'), where('status', '==', 'running'));
    const unsubGroups = onSnapshot(groupsQ, snap => {
      setRunningGroupsCount(snap.size);
    });

    return () => {
      unsubEvents();
      unsubGroups();
    };
  }, []);


  return (
    <div className="page-container">
      <PageHeader title="מרכז ניהול" />
      <p style={{ color: '#8E8E93', marginBottom: '24px' }}>בחר את תחום הניהול הרצוי</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* 1. פלוגות */}
        <div 
          onClick={() => navigate('/admin/companies')}
          className="card"
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '16px', 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: '1px solid #F2F2F7',
            backgroundColor: '#FFFFFF',
            boxShadow: 'var(--shadow-subtle)'
          }}
        >
          <div style={{ 
            backgroundColor: '#FEF2F2', 
            color: '#DC2626', 
            padding: '10px', 
            borderRadius: '12px', 
            display: 'flex'
          }}>
            <Users size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>ניהול פלוגות</h2>
          </div>
          <ChevronLeft size={20} color="#D1D1D6" />
        </div>

        {/* 2. משתמשים */}
        {isAdmin && (
          <div 
            onClick={() => navigate('/admin/users')}
            className="card"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '16px', 
              padding: '16px 20px', 
              cursor: 'pointer',
              border: '1px solid #F2F2F7',
              backgroundColor: '#FFFFFF',
              boxShadow: 'var(--shadow-subtle)'
            }}
          >
            <div style={{ 
              backgroundColor: '#FFFBEB', 
              color: '#D97706', 
              padding: '10px', 
              borderRadius: '12px',
              display: 'flex'
            }}>
              <Users size={24} />
            </div>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>ניהול משתמשים</h2>
            </div>
            <ChevronLeft size={20} color="#D1D1D6" />
          </div>
        )}

        {/* 3. תכנים */}
        <div 
          onClick={() => navigate('/admin/manage-content')}
          className="card"
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '16px', 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: '1px solid #F2F2F7',
            backgroundColor: '#FFFFFF',
            boxShadow: 'var(--shadow-subtle)'
          }}
        >
          <div style={{ 
            backgroundColor: '#EFF6FF', 
            color: '#2563EB', 
            padding: '10px', 
            borderRadius: '12px', 
            display: 'flex'
          }}>
            <BookOpen size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>ניהול תכנים</h2>
          </div>
          <ChevronLeft size={20} color="#D1D1D6" />
        </div>

        {/* 4. ניווט */}
        <div 
          onClick={() => navigate('/admin/navigation')}
          className="card"
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '16px', 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: activeEventsCount > 0 ? '1px solid #C4B5FD' : '1px solid #F2F2F7',
            backgroundColor: activeEventsCount > 0 ? '#F5F3FF' : '#FFFFFF',
            boxShadow: 'var(--shadow-subtle)'
          }}
        >
          <div style={{ 
            backgroundColor: '#EDE9FE', 
            color: '#7C3AED', 
            padding: '10px', 
            borderRadius: '12px', 
            display: 'flex'
          }}>
            <Map size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>ניהול ריצת ניווט</h2>
            {activeEventsCount > 0 ? (
              <p style={{ fontSize: '0.85rem', color: '#7C3AED', margin: '2px 0 0 0', fontWeight: 600 }}>
                <Activity size={12} style={{ display: 'inline', verticalAlign: 'middle', marginLeft: '4px' }} />
                {activeEventsCount} {activeEventsCount === 1 ? 'אירוע פעיל' : 'אירועים פעילים'} • {runningGroupsCount} קבוצות בריצה
              </p>
            ) : (
              <p style={{ fontSize: '0.85rem', color: '#8E8E93', margin: '2px 0 0 0' }}>
                אין אירועים פעילים כרגע
              </p>
            )}
          </div>
          <ChevronLeft size={20} color="#D1D1D6" />
        </div>

        {/* 5. דשבורד */}
        <div 
          onClick={() => navigate('/admin/commanders')}
          className="card"
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '16px', 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: '1px solid #F2F2F7',
            backgroundColor: '#FFFFFF',
            boxShadow: 'var(--shadow-subtle)'
          }}
        >
          <div style={{ 
            backgroundColor: '#FDF2F8', 
            color: '#DB2777', 
            padding: '10px', 
            borderRadius: '12px', 
            display: 'flex'
          }}>
            <BarChart3 size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>דשבורד מפקדים</h2>
            <p style={{ fontSize: '0.85rem', color: '#8E8E93', margin: 0 }}>מעקב ביצועים וציונים לפי יחידות</p>
          </div>
          <ChevronLeft size={20} color="#D1D1D6" />
        </div>

        {/* 6. ניהול מסך מרכזי */}
        {isAdmin && (
          <div 
            onClick={() => navigate('/admin/home-settings')}
            className="card"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '16px', 
              padding: '16px 20px', 
              cursor: 'pointer',
              border: '1px solid #F2F2F7',
              backgroundColor: '#FFFFFF',
              boxShadow: 'var(--shadow-subtle)'
            }}
          >
            <div style={{ 
              backgroundColor: '#ECFEFF', 
              color: '#0891B2', 
              padding: '10px', 
              borderRadius: '12px',
              display: 'flex'
            }}>
              <LayoutGrid size={24} />
            </div>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>ניהול מסך מרכזי</h2>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#8E8E93' }}>הצגה או הסתרה של כפתורי מסך הבית</p>
            </div>
            <ChevronLeft size={20} color="#D1D1D6" />
          </div>
        )}

        {/* 7. אקסל */}
        {isAdmin && (
          <div 
            onClick={() => navigate('/admin/export-grades')}
            className="card"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '16px', 
              padding: '16px 20px', 
              cursor: 'pointer',
              border: '1px solid #F0FDF4',
              backgroundColor: '#FFFFFF',
              boxShadow: 'var(--shadow-subtle)'
            }}
          >
            <div style={{ 
              backgroundColor: '#F0FDF4', 
              color: '#059669', 
              padding: '10px', 
              borderRadius: '12px',
              display: 'flex'
            }}>
              <FileSpreadsheet size={24} />
            </div>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>ייצוא ציונים לאקסל</h2>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#8E8E93' }}>הורד דוח ציונים לפי לימודית</p>
            </div>
            <ChevronLeft size={20} color="#D1D1D6" />
          </div>
        )}
      </div>

    </div>
  );
};

export default AdminDashboard;
