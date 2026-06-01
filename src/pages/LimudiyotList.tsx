import React, { useState, useEffect } from 'react';
import type { Limudiyit } from '../types';
import { useNavigate } from 'react-router-dom';
import { Book, Lock, ChevronLeft, CheckCircle2, Plus, Edit2, ClipboardCheck, Trash2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useUserProgress } from '../hooks/useUserProgress';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { syncLimudiyaStories } from '../utils/sync';

interface Props {
  isAdminMode?: boolean;
}

const LimudiyotList: React.FC<Props> = ({ isAdminMode = false }) => {
  const navigate = useNavigate();
  const { isEditor } = useAuth();
  const { isStoryCompleted, toggleStoryCompletion, completedTests, loading: progressLoading } = useUserProgress();
  const [limudiyot, setLimudiyot] = useState<Limudiyit[]>([]);
  const [tests, setTests] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Listen to Limudiyot (now contains embedded story summaries)
    const qLimudiyot = query(collection(db, 'limudiyot'), orderBy('order', 'asc'));
    const unsubscribeLimudiyot = onSnapshot(qLimudiyot, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        stories: doc.data().stories || []
      } as Limudiyit));
      
      setLimudiyot(data);
      setLoading(false);
    }, (error) => {
      console.error("Error listening to limudiyot:", error);
      setLoading(false);
    });

    const qTests = query(collection(db, 'tests'));
    const unsubscribeTests = onSnapshot(qTests, (snapshot) => {
      const testData: Record<string, any> = {};
      snapshot.forEach(doc => {
        testData[doc.id] = doc.data();
      });
      setTests(testData);
    }, (error) => {
      console.error("Error listening to tests:", error);
    });

    return () => {
      unsubscribeLimudiyot();
      unsubscribeTests();
    };
  }, []);

  const toggleCompletion = (e: React.MouseEvent, storyId: string) => {
    e.stopPropagation(); 
    toggleStoryCompletion(storyId);
  };

  const handleDeleteLimudiya = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('האם אתה בטוח שברצונך למחוק לימודית זו ואת כל המידע שקשור אליה? (פעולה זו אינה הפיכה)')) {
      try {
        await deleteDoc(doc(db, 'limudiyot', id));
        await deleteDoc(doc(db, 'tests', id));
      } catch (error) {
        console.error("Delete failed:", error);
        alert("שגיאה במחיקה.");
      }
    }
  };

  const handleDeleteStory = async (e: React.MouseEvent, storyId: string, limudiyaId: string) => {
    e.stopPropagation();
    if (window.confirm('האם אתה בטוח שברצונך למחוק סיפור זה? (פעולה זו אינה הפיכה)')) {
      try {
        await deleteDoc(doc(db, 'stories', storyId));
        await syncLimudiyaStories(limudiyaId);
      } catch (error) {
        console.error("Delete failed:", error);
        alert("שגיאה במחיקה.");
      }
    }
  };

  const now = new Date();
  const visibleLimudiyot = limudiyot.filter(l => {
    if (isEditor) return true;
    if (!l.showDate) return true;
    return new Date(l.showDate) <= now;
  });

  const totalStories = limudiyot.reduce((acc, curr) => acc + curr.stories.length, 0);
  const completedCount = limudiyot.reduce((acc, currentLim) => {
    return acc + currentLim.stories.filter(s => isStoryCompleted(s.id)).length;
  }, 0);
  const progressPercentage = totalStories > 0 ? Math.round((completedCount / totalStories) * 100) : 0;

  if (loading || progressLoading) {
    return (
      <div className="page-container">
        <PageHeader title="לימודיות" />
        <div style={{ textAlign: 'center', padding: '40px' }}>טוען לימודיות...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <PageHeader title={isAdminMode ? "ניהול תכנים" : "לימודיות"}>
        {isAdminMode && isEditor && (
          <button 
            onClick={() => navigate('/admin/edit-limudiya/new')}
            style={{ 
              backgroundColor: 'var(--primary)', 
              color: 'white', 
              width: '40px', 
              height: '40px', 
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(193, 98, 0, 0.3)'
            }}
          >
            <Plus size={24} />
          </button>
        )}
      </PageHeader>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ 
          backgroundColor: '#F3F4F6', 
          padding: '12px 16px', 
          borderRadius: '12px', 
          fontSize: '0.875rem',
          color: '#4B5563',
          fontWeight: 600,
          textAlign: 'center'
        }}>
          שלב הנוכחי: מוקדמות א'
        </div>

        {/* Progress Bar Section */}
        <div style={{ 
          padding: '20px', 
          backgroundColor: '#FFFFFF', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '12px',
          borderRadius: '24px'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>התקדמות כללית</span>
            <span style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--primary)' }}>{completedCount} / {totalStories}</span>
          </div>
          
          <div style={{ 
            height: '10px', 
            width: '100%', 
            backgroundColor: '#F2F2F7', 
            borderRadius: '10px',
            overflow: 'hidden'
          }}>
            <div style={{ 
              height: '100%', 
              width: `${progressPercentage}%`, 
              backgroundColor: 'var(--primary)',
              borderRadius: '10px',
              transition: 'width 0.5s ease-out'
            }} />
          </div>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center', margin: 0 }}>
            {progressPercentage}% מהסיפורים הושלמו
          </p>
        </div>
      </div>

      {visibleLimudiyot.map((item) => {
        const isTimeLocked = item.unlockDate ? new Date(item.unlockDate) > now : false;
        const effectiveIsLocked = item.isLocked || (isTimeLocked && !isEditor);
        
        return (
        <div 
          key={item.id} 
          className="card" 
          onClick={() => {
            if (!effectiveIsLocked && item.stories.length > 0) {
              navigate(isAdminMode ? `/admin/edit-limudiya/${item.id}` : `/story/${item.stories[0].id}`);
            }
          }}
          style={{ 
            opacity: effectiveIsLocked ? 0.7 : 1,
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            border: 'none',
            backgroundColor: '#FDFBFA',
            cursor: effectiveIsLocked ? 'default' : 'pointer'
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{item.title}</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{item.description}</p>
              {isEditor && item.showDate && (
                <span style={{ fontSize: '0.7rem', color: '#8E8E93' }}>יוצג ב: {new Date(item.showDate).toLocaleDateString('he-IL')}</span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {isAdminMode && isEditor && (
                <>
                  <button 
                    onClick={(e) => handleDeleteLimudiya(e, item.id)}
                    style={{ 
                      width: '40px', height: '40px', borderRadius: '12px', 
                      backgroundColor: '#FEE2E2', color: '#DC2626',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                    title="מחק לימודית"
                  >
                    <Trash2 size={18} />
                  </button>
                  <button 
                    onClick={(e) => { e.stopPropagation(); navigate(`/admin/edit-limudiya/${item.id}`); }}
                    style={{ 
                      width: '40px', height: '40px', borderRadius: '12px', 
                      backgroundColor: '#F2F2F7', color: '#8E8E93',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                    title="ערוך לימודית"
                  >
                    <Edit2 size={18} />
                  </button>
                </>
              )}
              <div className="icon-box" style={{ backgroundColor: '#FFF4E5', color: '#C16200', borderRadius: '16px' }}>
                {effectiveIsLocked ? <Lock size={24} /> : <Book size={24} />}
              </div>
            </div>
          </div>

          {!effectiveIsLocked && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {item.stories.map((story) => (
                 <div 
                   key={story.id} 
                   onClick={(e) => {
                     e.stopPropagation();
                     navigate(isAdminMode ? `/admin/edit-story/${story.id}` : `/story/${story.id}`);
                   }}
                   style={{ 
                     display: 'flex', 
                     alignItems: 'center', 
                     justifyContent: 'space-between',
                     padding: '20px',
                     borderRadius: '20px',
                     backgroundColor: 'white',
                     boxShadow: 'var(--shadow-subtle)',
                     cursor: 'pointer',
                     border: '1px solid var(--border-color)'
                   }}
                 >
                   <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                      <div 
                        onClick={(e) => toggleCompletion(e, story.id)}
                        style={{ 
                          color: isStoryCompleted(story.id) ? '#059669' : '#D1D1D1',
                          transition: 'transform 0.2s ease',
                          cursor: 'pointer'
                        }}
                        onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                        onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                      >
                        {isStoryCompleted(story.id) ? <CheckCircle2 size={32} /> : <div style={{ width: '32px', height: '32px', borderRadius: '50%', border: '2px solid #D1D1D1' }} />}
                      </div>
                     <div style={{ display: 'flex', flexDirection: 'column' }}>
                       <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{story.reference}</span>
                       <span style={{ fontWeight: 800, fontSize: '1.125rem' }}>{story.title}</span>
                       <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>לחצו על העיגול לסימון השלמה</span>
                     </div>
                   </div>
                   <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                     {isAdminMode && isEditor && (
                        <button 
                          onClick={(e) => handleDeleteStory(e, story.id, item.id)}
                          style={{ 
                            width: '36px', height: '36px', borderRadius: '10px', 
                            backgroundColor: '#FEE2E2', color: '#DC2626',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            border: 'none', cursor: 'pointer'
                          }}
                          title="מחק סיפור"
                        >
                          <Trash2 size={16} />
                        </button>
                     )}
                     <ChevronLeft size={20} color="#D1D1D6" />
                   </div>
                 </div>
              ))}
              
              <button 
                className="btn-primary" 
                style={{ 
                  marginTop: '12px',
                  width: '100%', 
                  padding: '18px', 
                  fontSize: '1rem',
                  borderRadius: '16px',
                  backgroundColor: item.stories.length > 0 ? 'var(--primary)' : '#E5E5EA',
                  color: item.stories.length > 0 ? 'white' : '#8E8E93',
                  cursor: item.stories.length > 0 ? 'pointer' : 'not-allowed',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (item.stories.length > 0) navigate(`/story/${item.stories[0].id}`);
                }}
                disabled={item.stories.length === 0}
              >
                {item.stories.length > 0 ? 'כניסה ללימודית' : 'אין סיפורים זמינים'}
                <ChevronLeft size={20} />
              </button>

              {/* Test Section */}
              {!isAdminMode && tests[item.id] && (() => {
                const isCompleted = completedTests.has(item.id);
                const releaseDate = tests[item.id].releaseDate?.toDate ? tests[item.id].releaseDate.toDate() : (tests[item.id].releaseDate ? new Date(tests[item.id].releaseDate) : null);
                const isPublished = tests[item.id].isPublished;
                const isAvailable = isPublished && (!releaseDate || releaseDate <= now);

                let bgColor = '#F9FAFB';
                let textColor = '#9CA3AF';
                let cursor = 'not-allowed';
                let Icon = Lock;
                let text = 'מבחן נעול (טרם פורסם)';

                if (isCompleted) {
                  bgColor = '#ECFDF5';
                  textColor = '#059669';
                  cursor = 'default';
                  Icon = CheckCircle2;
                  text = 'מבחן הושלם';
                } else if (isAvailable) {
                  bgColor = '#EFF6FF';
                  textColor = '#1E40AF';
                  cursor = 'pointer';
                  Icon = ClipboardCheck;
                  text = 'כניסה למבחן';
                } else if (isPublished && releaseDate && releaseDate > now) {
                  text = `מבחן ייפתח ב-${releaseDate.toLocaleDateString('he-IL')}`;
                }

                return (
                  <button 
                    className="btn-secondary"
                    style={{ 
                      marginTop: '4px',
                      width: '100%', 
                      padding: '18px', 
                      fontSize: '1rem',
                      borderRadius: '16px',
                      backgroundColor: bgColor,
                      color: textColor,
                      border: '1px solid currentColor',
                      cursor: cursor,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      fontWeight: 700
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isAvailable && !isCompleted) {
                        navigate(`/test/${item.id}`);
                      }
                    }}
                    disabled={!isAvailable || isCompleted}
                  >
                    <Icon size={20} />
                    {text}
                  </button>
                );
              })()}

              {isAdminMode && isEditor && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '8px' }}>
                  <button 
                    className="card"
                    style={{ 
                      width: '100%', 
                      padding: '12px', 
                      borderRadius: '16px',
                      border: '2px dashed #D1D1D6',
                      backgroundColor: 'transparent',
                      color: '#8E8E93',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/admin/edit-story/new?limudiyaId=${item.id}`);
                    }}
                  >
                    <Plus size={18} />
                    הוסף סיפור חדש
                  </button>

                  <button
                    style={{
                      width: '100%',
                      padding: '14px',
                      borderRadius: '16px',
                      border: `2px solid ${tests[item.id]?.isPublished ? '#10B981' : '#E67E22'}`,
                      backgroundColor: tests[item.id]?.isPublished ? '#ECFDF5' : '#FFF7ED',
                      color: tests[item.id]?.isPublished ? '#065F46' : '#92400E',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      fontWeight: 700,
                      fontSize: '0.95rem',
                      cursor: 'pointer'
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/admin/edit-limudiya/${item.id}`);
                    }}
                  >
                    <ClipboardCheck size={18} />
                    {tests[item.id]
                      ? tests[item.id].isPublished
                        ? `ניהול מבחן (מפורסם — ${tests[item.id].questions?.length ?? 0} שאלות)`
                        : 'ניהול מבחן (טיוטה)'
                      : 'צור מבחן ללימודית'}
                  </button>
                </div>
              )}
            </div>
          )}

          {effectiveIsLocked && (
            <div style={{ 
              backgroundColor: '#F2F2F7', 
              padding: '16px', 
              borderRadius: '16px',
              textAlign: 'center',
              fontSize: '0.875rem',
              color: 'var(--text-secondary)',
              fontWeight: 700,
              display: 'flex',
              flexDirection: 'column',
              gap: '4px'
            }}>
              <span>ייפתח במועד מאוחר יותר</span>
              {isEditor && item.unlockDate && (
                 <span style={{ fontSize: '0.7rem' }}>מתוכנן ל: {new Date(item.unlockDate).toLocaleDateString('he-IL')}</span>
              )}
            </div>
          )}
        </div>
        );
      })}
    </div>
  );
};

export default LimudiyotList;
