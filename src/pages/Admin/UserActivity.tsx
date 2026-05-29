import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { ArrowRight, Clock, MapPin, BookOpen, LogIn, Eye } from 'lucide-react';

interface Activity {
  id: string;
  type: string;
  timestamp: any;
  metadata: any;
}

const UserActivity: React.FC = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [userProfile, setUserProfile] = useState<any>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;

    // Fetch user profile
    getDoc(doc(db, 'users', userId)).then(doc => {
      setUserProfile(doc.data());
    });

    // Fetch activities
    const q = query(
      collection(db, 'activities'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const activityData = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as Activity[];
      setActivities(activityData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [userId]);

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'PAGE_VIEW': return <Eye size={18} color="#8E8E93" />;
      case 'CONTENT_READ': return <BookOpen size={18} color="#2563EB" />;
      case 'NAV_STATION_COMPLETE': return <MapPin size={18} color="#7C3AED" />;
      case 'LOGIN': return <LogIn size={18} color="#059669" />;
      default: return <Clock size={18} />;
    }
  };

  const getActivityLabel = (activity: Activity) => {
    switch (activity.type) {
      case 'PAGE_VIEW': return `צפה בדף: ${activity.metadata?.path}`;
      case 'CONTENT_READ': return `קרא את הסיפור: ${activity.metadata?.storyTitle || activity.metadata?.storyId}`;
      case 'NAV_STATION_COMPLETE': return `השלים תחנת ניווט: ${activity.metadata?.stationName}`;
      case 'LOGIN': return 'התחבר למערכת';
      default: return activity.type;
    }
  };

  if (loading) return <div style={{ padding: '20px', textAlign: 'center' }}>טוען...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', paddingBottom: '40px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <button onClick={() => navigate('/admin')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1C1C1E' }}>
          <ArrowRight size={24} />
        </button>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 900 }}>פעילות משתמש</h1>
      </div>

      {userProfile && (
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '20px' }}>
          <img src={userProfile.photoURL} alt="" style={{ width: '64px', height: '64px', borderRadius: '50%' }} />
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>{userProfile.fullName}</h2>
            <p style={{ color: '#8E8E93', margin: '4px 0 0 0' }}>{userProfile.email}</p>
          </div>
        </div>
      )}

      <div>
        <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '16px' }}>ציר זמן פעילות</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {activities.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#8E8E93', padding: '20px' }}>אין פעילות מוקלטת למשתמש זה</p>
          ) : (
            activities.map((activity) => (
              <div key={activity.id} style={{ 
                display: 'flex', 
                gap: '16px', 
                padding: '16px',
                borderRadius: '16px',
                backgroundColor: 'white',
                border: '1px solid #E5E5EA'
              }}>
                <div style={{ 
                  width: '36px', height: '36px', borderRadius: '10px', backgroundColor: '#F2F2F7',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  {getActivityIcon(activity.type)}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{getActivityLabel(activity)}</div>
                  <div style={{ color: '#8E8E93', fontSize: '0.75rem', marginTop: '4px' }}>
                    {activity.timestamp?.toDate().toLocaleString('he-IL')}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default UserActivity;
