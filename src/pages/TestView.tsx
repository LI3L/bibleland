import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, CheckCircle2, AlertCircle, ChevronRight, ChevronLeft, Send } from 'lucide-react';
import { doc, getDoc, addDoc, setDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useUserProgressContext } from '../context/UserProgressContext';
import type { Test, TestSubmission } from '../types';
import PageHeader from '../components/PageHeader';

const TestView: React.FC = () => {
  const { id: testId } = useParams<{ id: string }>();
  const { user, profile } = useAuth();
  const { completedTests, testScores } = useUserProgressContext();
  const navigate = useNavigate();

  const [test, setTest] = useState<Test | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [timeLeft, setTimeLeft] = useState<number>(0); // in seconds
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    if (testId) {
      if (completedTests.has(testId)) {
        setIsCompleted(true);
        setScore(testScores[testId] || 0);
        setLoading(false);
        return;
      }

      const fetchTest = async () => {
        const docSnap = await getDoc(doc(db, 'tests', testId));
        if (docSnap.exists()) {
          const testData = docSnap.data() as Test;
          setTest(testData);
          setTimeLeft(testData.timeLimit * 60);
        }
        setLoading(false);
      };
      fetchTest();
    }
  }, [testId, completedTests, testScores]);

  const handleSubmit = useCallback(async () => {
    if (!test || !user || isSubmitting || isCompleted) return;

    setIsSubmitting(true);
    let correctCount = 0;
    const submissionAnswers = test.questions.map(q => {
      const selectedIndex = answers[q.id] ?? -1;
      const isCorrect = selectedIndex === q.correctOptionIndex;
      if (isCorrect) correctCount++;
      return {
        questionId: q.id,
        selectedOptionIndex: selectedIndex,
        isCorrect
      };
    });

    const finalScore = Math.round((correctCount / test.questions.length) * 100);
    const timeTaken = test.timeLimit * 60 - timeLeft;

    const submission: TestSubmission = {
      userId: user.uid,
      userEmail: user.email || '',
      userName: user.displayName || '',
      companyId: profile?.companyId || '',
      companyName: profile?.companyName || '',
      ...(typeof profile?.machzor === 'number' ? { machzor: profile.machzor } : {}),
      testId: test.id,
      limudiyaId: test.limudiyaId,
      score: finalScore,
      timeTaken,
      answers: submissionAnswers,
      timestamp: serverTimestamp()
    };

    try {
      await addDoc(collection(db, 'testSubmissions'), submission);
      
      const progressRef = doc(db, 'userProgress', user.uid);
      await setDoc(progressRef, {
        testScores: { [test.id]: finalScore },
        lastUpdated: serverTimestamp()
      }, { merge: true });

      setScore(finalScore);
      setIsCompleted(true);
    } catch (error) {
      console.error("Submission failed:", error);
      alert("שגיאה בשליחת המבחן. נסה שוב.");
    } finally {
      setIsSubmitting(false);
    }
  }, [test, user, answers, timeLeft, isSubmitting, isCompleted, profile]);

  useEffect(() => {
    if (!test || isCompleted) return;

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [test, isCompleted, handleSubmit]);

  if (loading) return <div className="page-container">טוען מבחן...</div>;
  if (!test) return <div className="page-container">מבחן לא נמצא</div>;

  if (isCompleted) {
    return (
      <div className="page-container">
        <PageHeader title="המבחן הושלם!" />
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ marginBottom: '20px', color: score >= 60 ? '#10B981' : '#EF4444' }}>
            <CheckCircle2 size={80} style={{ margin: '0 auto' }} />
          </div>
          <h2 style={{ fontSize: '2rem', marginBottom: '10px' }}>הציון שלך: {score}</h2>
          <p style={{ color: '#6B7280', marginBottom: '30px' }}>
            כל הכבוד על סיום המבחן! התוצאות נשמרו במערכת.
          </p>
          <button className="btn-primary" onClick={() => navigate('/limudiyot')} style={{ width: '200px' }}>
            חזרה לרשימה
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = test.questions[currentQuestionIndex];
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return (
    <div className="page-container">
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '20px',
        padding: '12px 20px',
        backgroundColor: 'white',
        borderRadius: '16px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
        position: 'sticky',
        top: '12px',
        zIndex: 10
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: timeLeft < 60 ? '#EF4444' : '#E67E22' }}>
          <Clock size={20} />
          <span style={{ fontWeight: 800, fontSize: '1.2rem' }}>
            {minutes}:{seconds.toString().padStart(2, '0')}
          </span>
        </div>
        <div style={{ fontWeight: 700, color: '#6B7280' }}>
          שאלה {currentQuestionIndex + 1} מתוך {test.questions.length}
        </div>
      </div>

      <div className="card" style={{ marginBottom: '24px', minHeight: '300px' }}>
        <h3 style={{ fontSize: '1.4rem', marginBottom: '24px', lineHeight: 1.4 }}>
          {currentQuestion.text}
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {currentQuestion.options.map((option, index) => (
            <button
              key={index}
              onClick={() => setAnswers({ ...answers, [currentQuestion.id]: index })}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '16px 20px',
                borderRadius: '12px',
                border: answers[currentQuestion.id] === index 
                  ? '2px solid var(--primary)' 
                  : '1px solid #E5E7EB',
                backgroundColor: answers[currentQuestion.id] === index 
                  ? '#FFF7ED' 
                  : 'white',
                textAlign: 'right',
                fontSize: '1.1rem',
                fontWeight: answers[currentQuestion.id] === index ? 700 : 500,
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                color: 'inherit'
              }}
            >
              <div style={{ 
                width: '24px', 
                height: '24px', 
                borderRadius: '50%', 
                border: '2px solid var(--primary)',
                marginLeft: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: answers[currentQuestion.id] === index ? 'var(--primary)' : 'transparent'
              }}>
                {answers[currentQuestion.id] === index && <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'white' }} />}
              </div>
              {option}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}>
        <button
          onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
          disabled={currentQuestionIndex === 0}
          style={{ ...navButtonStyle, opacity: currentQuestionIndex === 0 ? 0.5 : 1 }}
        >
          <ChevronRight size={24} /> שאלה קודמת
        </button>
        
        {currentQuestionIndex === test.questions.length - 1 ? (
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            style={{ ...navButtonStyle, backgroundColor: 'var(--primary)', color: 'white' }}
          >
            {isSubmitting ? 'שולח...' : 'סיום והגשה'} <Send size={20} />
          </button>
        ) : (
          <button
            onClick={() => setCurrentQuestionIndex(prev => Math.min(test.questions.length - 1, prev + 1))}
            style={navButtonStyle}
          >
            שאלה הבאה <ChevronLeft size={24} />
          </button>
        )}
      </div>

      {timeLeft < 30 && !isCompleted && (
        <div style={{ 
          marginTop: '20px', 
          padding: '12px', 
          backgroundColor: '#FEF2F2', 
          color: '#DC2626', 
          borderRadius: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontWeight: 700
        }}>
          <AlertCircle size={20} /> שימו לב! הזמן עומד להיגמר
        </div>
      )}
    </div>
  );
};

const navButtonStyle: React.CSSProperties = {
  flex: 1,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: '14px 20px',
  borderRadius: '12px',
  border: 'none',
  backgroundColor: 'white',
  fontWeight: 700,
  fontSize: '1rem',
  cursor: 'pointer',
  boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
  gap: '8px'
};

export default TestView;
