import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { 
  BarChart3, 
  Map as MapIcon, 
  BookOpen, 
  Info,
  ChevronLeft,
} from 'lucide-react';
import {
  DEFAULT_HOME_VISIBILITY,
  HOME_SETTINGS_COLLECTION,
  HOME_SETTINGS_DOC_ID,
  type HomeItemId,
  type HomeVisibility,
} from '../utils/homeSettings';
import InstallAppButton from '../components/InstallAppButton';

const Home: React.FC = () => {
  const navigate = useNavigate();
  const [visibility, setVisibility] = useState<HomeVisibility>(DEFAULT_HOME_VISIBILITY);

  useEffect(() => {
    const settingsRef = doc(db, HOME_SETTINGS_COLLECTION, HOME_SETTINGS_DOC_ID);
    const unsubscribe = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setVisibility({
            explanation: data.explanation !== false,
            progress: data.progress !== false,
            limudiyot: data.limudiyot !== false,
            navigation: data.navigation !== false,
          });
        } else {
          setVisibility(DEFAULT_HOME_VISIBILITY);
        }
      },
      (err) => {
        console.error('Failed to load home visibility settings:', err);
        setVisibility(DEFAULT_HOME_VISIBILITY);
      }
    );

    return () => unsubscribe();
  }, []);

  const menuItems: {
    id: HomeItemId;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    color: string;
    bgColor: string;
    path: string;
  }[] = [
    { 
      id: 'explanation', 
      title: 'הסבר כללי', 
      subtitle: 'על התחרות, הכללים ולוח הזמנים', 
      icon: <Info size={24} />, 
      color: '#D97706',
      bgColor: '#FFFBEB',
      path: '/explanation'
    },
    { 
      id: 'progress', 
      title: 'לוח הישגים', 
      subtitle: 'דירוג הפלוגות ומעקב למידה', 
      icon: <BarChart3 size={24} />, 
      color: '#059669',
      bgColor: '#F0FDF4',
      path: '/progress'
    },
    { 
      id: 'limudiyot', 
      title: 'לימודיות', 
      subtitle: 'סיפורים תנ״כיים, בחנים ומיקרו-לימוד', 
      icon: <BookOpen size={24} />, 
      color: '#2563EB',
      bgColor: '#EFF6FF',
      path: '/limudiyot'
    },
    { 
      id: 'navigation', 
      title: 'ריצת ניווט', 
      subtitle: 'יציאה לשטח, פתרון חידות וצבירת נקודות', 
      icon: <MapIcon size={24} />, 
      color: '#7C3AED',
      bgColor: '#EDE9FE',
      path: '/navigation'
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', paddingBottom: '40px', width: '100%' }}>
      {/* Banner Section */}
      <div style={{ 
        padding: '60px 20px', 
        background: '#F5EBE0', 
        textAlign: 'center',
        margin: '0',
        width: '100%',
        borderBottom: '8px solid #78350F', 
        position: 'relative'
      }}>
        <div style={{ 
          display: 'inline-flex', 
          backgroundColor: '#78350F', 
          color: 'white', 
          padding: '6px 24px', 
          borderRadius: '100px',
          fontSize: '0.875rem',
          fontWeight: 700,
          marginBottom: '20px'
        }}>
          בה״ד 1
        </div>
        
        <h1 style={{ 
          fontSize: '3.5rem', 
          fontWeight: 900, 
          color: '#451A03', 
          margin: '0 0 10px 0',
          fontFamily: "'Assistant', serif",
          letterSpacing: '4px'
        }}>
          אֶרֶץ הַתַּנָּ״ךְ
        </h1>
        
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          gap: '12px',
          marginBottom: '20px'
        }}>
          <div style={{ height: '1px', backgroundColor: '#A8A29E', width: '50px' }}></div>
          <span style={{ fontSize: '1.25rem', color: '#451A03', fontWeight: 600 }}>חִידּוֹן הַתַּנָּ״ךְ</span>
          <div style={{ height: '1px', backgroundColor: '#A8A29E', width: '50px' }}></div>
        </div>

        <div style={{ fontSize: '2rem', display: 'flex', justifyContent: 'center', gap: '16px' }}>
          <span>🗺️</span>
          <span>⚔️</span>
          <span>🏹</span>
        </div>

        <div style={{ fontSize: '0.875rem', color: '#78350F', opacity: 0.8, marginTop: '24px', fontWeight: 600 }}>
          פותח ע״י צוות היזמות של גדוד אלון
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '12px' }}>
          <img 
            src="/gdud-alon-logo.jpg" 
            alt="לוגו גדוד אלון" 
            style={{ 
              height: '28px', 
              width: '28px', 
              objectFit: 'contain',
              borderRadius: '50%'
            }} 
          />
        </div>
      </div>

      {/* Install App Banner (shown when installable or on iOS) */}
      <InstallAppButton variant="banner" />

      {/* Navigation Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '0 20px', width: '100%', maxWidth: '720px', margin: '0 auto' }}>
        {menuItems.filter((item) => visibility[item.id] !== false).map((item) => (
          <div 
            key={item.id} 
            className="card" 
            onClick={() => navigate(item.path)}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between', 
              padding: '24px 20px',
              cursor: 'pointer',
              opacity: 1,
              border: `1px solid ${item.color}20`,
              backgroundColor: 'white',
              borderRadius: '24px',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
            }}
          >
            <div style={{ color: '#D1D1D6' }}>
              <ChevronLeft size={20} />
            </div>

            <div style={{ flex: 1, textAlign: 'right', paddingRight: '12px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0 0 4px 0', color: '#1C1C1E' }}>{item.title}</h3>
              <p style={{ fontSize: '0.875rem', color: '#8E8E93', margin: 0 }}>{item.subtitle}</p>
            </div>

            <div style={{ 
              backgroundColor: item.bgColor, 
              color: item.color,
              padding: '12px',
              borderRadius: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {item.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Branding */}
      <div style={{ textAlign: 'center', marginTop: '20px', padding: '0 20px', opacity: 0.5, fontSize: '0.75rem' }}>
        © 2026 פותח ע״י צוות היזמות של גדוד אלון • בה״ד 1
      </div>
    </div>
  );
};

export default Home;
