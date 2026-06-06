import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import NavigationRunningBar from '../components/NavigationRunningBar';
import { db } from '../firebase';
import { doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import type { NavigationQuestion as NavQuestionType, NavigationWaypoint, NavigationGroup } from '../types';

const NavigationQuestion: React.FC = () => {
  const navigate = useNavigate();
  const { groupId, waypointId } = useParams<{ groupId: string, waypointId: string }>();
  
  const [question, setQuestion] = useState<NavQuestionType | null>(null);
  const [waypoint, setWaypoint] = useState<NavigationWaypoint | null>(null);
  const [group, setGroup] = useState<NavigationGroup | null>(null);
  const [totalWaypoints, setTotalWaypoints] = useState(0);
  
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!groupId || !waypointId) return;

    // 1. Listen to the Group doc in real-time
    const groupRef = doc(db, 'navigationGroups', groupId);
    const unsubscribeGroup = onSnapshot(groupRef, async (groupSnap) => {
      try {
        if (groupSnap.exists()) {
          const groupData = { id: groupSnap.id, ...groupSnap.data() } as NavigationGroup;
          setGroup(groupData);

          // 2. Fetch the Event to get total waypoints and the current question
          const eventDoc = await getDoc(doc(db, 'navigationEvents', groupData.eventId));
          if (eventDoc.exists()) {
            const eventData = eventDoc.data();
            
            // Calculate total waypoints
            const routeObj = eventData.routes?.find((r: any) => r.id === groupData.routeId);
            if (routeObj) {
              setTotalWaypoints(routeObj.waypointIds.length);
            }

            // Get Question for current station index
            const qId = eventData.questionIds?.[groupData.currentWaypointIndex];
            if (qId) {
              const qDoc = await getDoc(doc(db, 'navigationQuestions', qId));
              if (qDoc.exists()) {
                setQuestion({ id: qDoc.id, ...qDoc.data() } as NavQuestionType);
              }
            }
          }
        }
      } catch (err) {
        console.error("Error in group onSnapshot listener:", err);
      } finally {
        setLoading(false);
      }
    }, (err) => {
      console.error(err);
      setLoading(false);
    });

    // 3. Fetch Waypoint
    const fetchWaypoint = async () => {
      try {
        const wpDoc = await getDoc(doc(db, 'navigationWaypoints', waypointId));
        if (wpDoc.exists()) {
          setWaypoint({ id: wpDoc.id, ...wpDoc.data() } as NavigationWaypoint);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchWaypoint();

    return () => {
      unsubscribeGroup();
    };
  }, [groupId, waypointId]);

  const handleAnswer = async (index: number) => {
    if (selectedAnswer !== null || !question || !groupId || !waypointId || !group) return;
    
    setSelectedAnswer(index);
    const correct = index === question.correctOptionIndex;
    setIsCorrect(correct);
    
    try {
      const groupRef = doc(db, 'navigationGroups', groupId);
      
      const updatedAnswers = [
        ...group.answers,
        {
          waypointId,
          questionId: question.id,
          selectedOptionIndex: index,
          isCorrect: correct
        }
      ];
      
      const correctAnswersCount = updatedAnswers.filter(a => a.isCorrect).length;
      const totalQuestionsCount = updatedAnswers.length;
      const scorePercent = totalQuestionsCount > 0 ? (correctAnswersCount / totalQuestionsCount) * 100 : 0;

      await updateDoc(groupRef, {
        answers: updatedAnswers,
        currentWaypointIndex: group.currentWaypointIndex + 1,
        correctAnswers: correctAnswersCount,
        totalQuestions: totalQuestionsCount,
        scorePercent: scorePercent
      });
    } catch (e) {
      console.error(e);
      alert('שגיאה בשמירת התשובה');
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <PageHeader title="שאלה בניווט" />
        <style>
          {`
            @keyframes shimmer {
              0% { background-position: -200% 0; }
              100% { background-position: 200% 0; }
            }
            .skeleton {
              background: linear-gradient(90deg, #F3F4F6 25%, #E5E7EB 50%, #F3F4F6 75%);
              background-size: 200% 100%;
              animation: shimmer 1.5s infinite ease-in-out;
              border-radius: 12px;
            }
          `}
        </style>
        <div className="card" style={{ padding: '30px 20px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="skeleton" style={{ height: '32px', width: '40%', margin: '0 auto 10px auto' }}></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '20px' }}>
            <div className="skeleton" style={{ height: '20px', width: '90%', margin: '0 auto' }}></div>
            <div className="skeleton" style={{ height: '20px', width: '85%', margin: '0 auto' }}></div>
            <div className="skeleton" style={{ height: '20px', width: '60%', margin: '0 auto' }}></div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="skeleton" style={{ height: '64px', width: '100%' }}></div>
            <div className="skeleton" style={{ height: '64px', width: '100%' }}></div>
            <div className="skeleton" style={{ height: '64px', width: '100%' }}></div>
            <div className="skeleton" style={{ height: '64px', width: '100%' }}></div>
          </div>
        </div>
      </div>
    );
  }

  if (!waypoint) return <div className="page-container"><PageHeader title="שגיאה" /><div>שגיאה בטעינת נקודה.</div></div>;
  if (!question) return <div className="page-container"><PageHeader title="שגיאה" /><div>שגיאה: לא מוגדרת שאלה לתחנה זו במאגר השאלות.</div></div>;

  return (
    <div className="page-container" style={{ paddingBottom: '80px' }}>
      <PageHeader title="שאלה בניווט" />
      
      {group && (
        <NavigationRunningBar group={group} totalWaypoints={totalWaypoints} />
      )}

      <div className="card" style={{ padding: '30px 20px', textAlign: 'center', marginTop: '16px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '16px', color: '#7C3AED' }}>
          שאלה בנ"צ {waypoint.number}
        </h2>
        <p style={{ fontSize: '1.125rem', lineHeight: '1.6', marginBottom: '30px' }}>{question.text}</p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {question.options.map((option, index) => (
            <button
              key={index}
              onClick={() => isCorrect === null && handleAnswer(index)}
              disabled={isCorrect !== null}
              style={{
                padding: '20px',
                borderRadius: '16px',
                border: '2px solid',
                borderColor: selectedAnswer === index 
                  ? (isCorrect ? '#059669' : '#DC2626') 
                  : '#E5E7EB',
                backgroundColor: selectedAnswer === index 
                  ? (isCorrect ? '#F0FDF4' : '#FEF2F2') 
                  : 'white',
                fontSize: '1rem',
                fontWeight: 700,
                textAlign: 'right',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                cursor: isCorrect === null ? 'pointer' : 'default',
                transition: 'all 0.2s ease',
                opacity: isCorrect !== null && selectedAnswer !== index ? 0.6 : 1
              }}
            >
              {option}
              {selectedAnswer === index && (
                isCorrect ? <CheckCircle2 color="#059669" /> : <XCircle color="#DC2626" />
              )}
            </button>
          ))}
        </div>

        {isCorrect !== null && (
          <div style={{ marginTop: '32px' }}>
            {isCorrect ? (
              <div style={{ color: '#059669', fontWeight: 800, fontSize: '1.25rem', marginBottom: '20px' }}>
                מעולה! התשובה נכונה.
              </div>
            ) : (
              <div style={{ color: '#DC2626', fontWeight: 800, fontSize: '1.25rem', marginBottom: '20px' }}>
                תשובה שגויה.
              </div>
            )}
            
            <button 
              onClick={() => navigate('/navigation')}
              style={{ 
                backgroundColor: '#7C3AED', 
                color: 'white', 
                padding: '16px 32px', 
                borderRadius: '12px',
                border: 'none',
                fontSize: '1.2rem',
                fontWeight: 'bold',
                cursor: 'pointer',
                width: '100%'
              }}
            >
              המשך למסלול
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default NavigationQuestion;
