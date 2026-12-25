import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { BarChart3, BookOpen, CheckCircle2, Info, Map as MapIcon } from 'lucide-react';
import { db } from '../../firebase';
import PageHeader from '../../components/PageHeader';
import {
  DEFAULT_HOME_VISIBILITY,
  HOME_SETTINGS_COLLECTION,
  HOME_SETTINGS_DOC_ID,
  type HomeItemId,
  type HomeVisibility,
} from '../../utils/homeSettings';

interface MenuItemConfig {
  id: HomeItemId;
  title: string;
  subtitle: string;
  color: string;
  bgColor: string;
  icon: React.ReactNode;
}

const MENU_ITEMS: MenuItemConfig[] = [
  {
    id: 'explanation',
    title: 'הסבר כללי',
    subtitle: 'על התחרות, הכללים ולוח הזמנים',
    color: '#D97706',
    bgColor: '#FFFBEB',
    icon: <Info size={22} />,
  },
  {
    id: 'progress',
    title: 'לוח הישגים',
    subtitle: 'דירוג הפלוגות ומעקב למידה',
    color: '#059669',
    bgColor: '#F0FDF4',
    icon: <BarChart3 size={22} />,
  },
  {
    id: 'limudiyot',
    title: 'לימודיות',
    subtitle: 'סיפורים תנ״כיים, בחנים ומיקרו-לימוד',
    color: '#2563EB',
    bgColor: '#EFF6FF',
    icon: <BookOpen size={22} />,
  },
  {
    id: 'navigation',
    title: 'ריצת ניווט',
    subtitle: 'יציאה לשטח, פתרון חידות וצבירת נקודות',
    color: '#7C3AED',
    bgColor: '#EDE9FE',
    icon: <MapIcon size={22} />,
  },
];

const HomeSettingsManager: React.FC = () => {
  const [visibility, setVisibility] = useState<HomeVisibility>(DEFAULT_HOME_VISIBILITY);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<HomeItemId | null>(null);
  const [savedId, setSavedId] = useState<HomeItemId | null>(null);
  const [error, setError] = useState<string | null>(null);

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
        setLoading(false);
      },
      (err) => {
        console.error('Failed to load home settings:', err);
        setError('שגיאה בטעינת ההגדרות. ודא שחוקי ה-Firestore מעודכנים.');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleToggle = async (id: HomeItemId) => {
    const nextValue = !visibility[id];
    const nextVisibility: HomeVisibility = { ...visibility, [id]: nextValue };

    setVisibility(nextVisibility);
    setSavingId(id);
    setSavedId(null);
    setError(null);

    try {
      await setDoc(
        doc(db, HOME_SETTINGS_COLLECTION, HOME_SETTINGS_DOC_ID),
        { [id]: nextValue },
        { merge: true }
      );
      setSavedId(id);
      setTimeout(() => {
        setSavedId((prev) => (prev === id ? null : prev));
      }, 1500);
    } catch (err) {
      console.error('Failed to save home settings:', err);
      setVisibility(visibility);
      setError('שגיאה בשמירת השינוי. ודא שיש לך הרשאת מנהל ושחוקי ה-Firestore מעודכנים.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="page-container">
      <PageHeader title="ניהול מסך מרכזי" />
      <p style={{ color: '#8E8E93', marginBottom: '20px', fontWeight: 600 }}>
        הפעל או הסתר את הכפתורים המוצגים למשתמשים במסך הבית. השינוי מתעדכן מיד לכל המשתמשים.
      </p>

      {error && (
        <div
          className="card"
          style={{
            marginBottom: '16px',
            padding: '14px 16px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#DC2626',
            fontWeight: 700,
            fontSize: '0.9rem',
          }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: '#8E8E93', fontWeight: 700 }}>
          טוען הגדרות...
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {MENU_ITEMS.map((item) => {
            const isVisible = visibility[item.id];
            const isSaving = savingId === item.id;
            const isSaved = savedId === item.id;

            return (
              <div
                key={item.id}
                className="card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '14px',
                  padding: '16px 18px',
                  border: '1px solid #F2F2F7',
                  backgroundColor: isVisible ? '#FFFFFF' : '#F8F9FA',
                  opacity: isVisible ? 1 : 0.78,
                  transition: 'all 0.2s ease',
                }}
              >
                <div
                  style={{
                    backgroundColor: item.bgColor,
                    color: item.color,
                    padding: '10px',
                    borderRadius: '12px',
                    display: 'flex',
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h2 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0, color: '#1C1C1E' }}>
                      {item.title}
                    </h2>
                    {isSaved && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: '#059669',
                        }}
                      >
                        <CheckCircle2 size={14} /> נשמר
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#8E8E93', margin: '2px 0 0 0' }}>
                    {item.subtitle}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                  <span
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      color: isVisible ? '#059669' : '#8E8E93',
                      minWidth: '40px',
                      textAlign: 'left',
                    }}
                  >
                    {isVisible ? 'גלוי' : 'מוסתר'}
                  </span>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={isVisible}
                    aria-label={`${item.title} ${isVisible ? 'גלוי' : 'מוסתר'}`}
                    disabled={isSaving}
                    onClick={() => handleToggle(item.id)}
                    style={{
                      width: '52px',
                      height: '30px',
                      borderRadius: '999px',
                      border: 'none',
                      padding: '3px',
                      backgroundColor: isVisible ? '#34C759' : '#D1D1D6',
                      cursor: isSaving ? 'wait' : 'pointer',
                      position: 'relative',
                      transition: 'background-color 0.2s ease',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    <span
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        backgroundColor: '#FFFFFF',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                        transform: isVisible ? 'translateX(-22px)' : 'translateX(0)',
                        transition: 'transform 0.2s ease',
                        display: 'block',
                      }}
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default HomeSettingsManager;
