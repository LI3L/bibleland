import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Book, Lock, ChevronLeft, CheckCircle2, Plus, Edit2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { mockLimudiyot } from '../data/mockData';

const LimudiyotList: React.FC = () => {
  const navigate = useNavigate();
  const { isEditor } = useAuth();
  const [completedStories, setCompletedStories] = useState<Record<string, boolean>>({});

  useEffect(() => {
    refreshCompletionStatus();
  }, []);

  const refreshCompletionStatus = () => {
    const status: Record<string, boolean> = {};
    mockLimudiyot.forEach(limudiyot => {
      limudiyot.stories.forEach(story => {
        const saved = localStorage.getItem(`story_${story.id}_completed`);
        if (saved === 'true') {
          status[story.id] = true;
        }
      });
    });
    setCompletedStories(status);
  };

  const toggleCompletion = (e: React.MouseEvent, storyId: string) => {
    e.stopPropagation(); // Prevent navigating to the story
    const currentState = !!completedStories[storyId];
    const newState = !currentState;
    
    // Update local state and localStorage
    setCompletedStories(prev => ({ ...prev, [storyId]: newState }));
    localStorage.setItem(`story_${storyId}_completed`, String(newState));
  };

  const totalStories = mockLimudiyot.reduce((acc, curr) => acc + curr.stories.length, 0);
  const completedCount = Object.values(completedStories).filter(Boolean).length;
  const progressPercentage = Math.round((completedCount / totalStories) * 100);

  return (
    <div className="page-container">
      <PageHeader title="לימודיות">
        {isEditor && (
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

      {mockLimudiyot.map((item) => (
        <div key={item.id} className="card" style={{ 
          opacity: item.isLocked ? 0.7 : 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          border: 'none',
          backgroundColor: '#FDFBFA'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>{item.title}</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{item.description}</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {isEditor && (
                <button 
                  onClick={(e) => { e.stopPropagation(); navigate(`/admin/edit-limudiya/${item.id}`); }}
                  style={{ 
                    width: '40px', height: '40px', borderRadius: '12px', 
                    backgroundColor: '#F2F2F7', color: '#8E8E93',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}
                >
                  <Edit2 size={18} />
                </button>
              )}
              <div className="icon-box" style={{ backgroundColor: '#FFF4E5', color: '#C16200', borderRadius: '16px' }}>
                {item.isLocked ? <Lock size={24} /> : <Book size={24} />}
              </div>
            </div>
          </div>

          {!item.isLocked && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {item.stories.map((story) => (
                 <div 
                   key={story.id} 
                   onClick={() => navigate(`/story/${story.id}`)}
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
                         color: completedStories[story.id] ? '#059669' : '#D1D1D1',
                         transition: 'transform 0.2s ease',
                         cursor: 'pointer'
                       }}
                       onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.9)'}
                       onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
                     >
                       {completedStories[story.id] ? <CheckCircle2 size={32} /> : <div style={{ width: '32px', height: '32px', borderRadius: '50%', border: '2px solid #D1D1D1' }} />}
                     </div>
                     <div style={{ display: 'flex', flexDirection: 'column' }}>
                       <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{story.reference}</span>
                       <span style={{ fontWeight: 800, fontSize: '1.125rem' }}>{story.title}</span>
                       <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>לחצו על העיגול לסימון השלמה</span>
                     </div>
                   </div>
                   <ChevronLeft size={20} color="#D1D1D6" />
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
                  backgroundColor: 'var(--primary)'
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (item.stories.length > 0) navigate(`/story/${item.stories[0].id}`);
                }}
              >
                כניסה ללימודית
                <ChevronLeft size={20} />
              </button>
            </div>
          )}

          {item.isLocked && (
            <div style={{ 
              backgroundColor: '#F2F2F7', 
              padding: '16px', 
              borderRadius: '16px',
              textAlign: 'center',
              fontSize: '0.875rem',
              color: 'var(--text-secondary)',
              fontWeight: 700
            }}>
              ייפתח במועד מאוחר יותר
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default LimudiyotList;
