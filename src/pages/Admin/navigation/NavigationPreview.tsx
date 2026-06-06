import React, { useState, useEffect } from 'react';
import { Trophy, Lock, X, ArrowRight, RotateCcw } from 'lucide-react';
import type { NavigationRoute, NavigationWaypoint, NavigationQuestion } from '../../../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  route: NavigationRoute;
  waypoints: NavigationWaypoint[];
  questions: NavigationQuestion[];
}

const NavigationPreview: React.FC<Props> = ({ isOpen, onClose, route, waypoints, questions }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [previewState, setPreviewState] = useState<'waypoint' | 'question' | 'finished'>('waypoint');
  const [passwordInput, setPasswordInput] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [answers, setAnswers] = useState<{ isCorrect: boolean }[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answerChecked, setAnswerChecked] = useState(false);

  // Reset state when opening a new preview
  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0);
      setPreviewState('waypoint');
      setPasswordInput('');
      setPasswordError('');
      setAnswers([]);
      setSelectedOption(null);
      setAnswerChecked(false);
    }
  }, [isOpen, route.id]);

  if (!isOpen) return null;

  const totalWaypoints = route.waypointIds.length;
  const currentWpId = route.waypointIds[currentStep];
  const currentWp = waypoints.find(w => w.id === currentWpId);
  const currentQuestion = questions[currentStep];

  const handlePasswordSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!currentWp) return;

    if (passwordInput.trim() === currentWp.password) {
      setPasswordError('');
      setPasswordInput('');
      setPreviewState('question');
    } else {
      setPasswordError('סיסמה שגויה, נסה שוב.');
    }
  };

  const handleAutoFillAndSubmit = () => {
    if (!currentWp) return;
    setPasswordInput(currentWp.password);
    setPasswordError('');
    setPreviewState('question');
  };

  const handleAnswerSelect = (optIdx: number) => {
    if (answerChecked) return;
    setSelectedOption(optIdx);
  };

  const handleCheckAnswer = () => {
    if (selectedOption === null || !currentQuestion) return;
    const isCorrect = selectedOption === currentQuestion.correctOptionIndex;
    setAnswers([...answers, { isCorrect }]);
    setAnswerChecked(true);
  };

  const handleNextStep = () => {
    // If no question was defined, count it as completed but no answer recorded
    if (!currentQuestion) {
      setAnswers([...answers, { isCorrect: false }]);
    }
    
    setSelectedOption(null);
    setAnswerChecked(false);

    if (currentStep + 1 >= totalWaypoints) {
      setPreviewState('finished');
    } else {
      setCurrentStep(prev => prev + 1);
      setPreviewState('waypoint');
    }
  };

  const handleRestart = () => {
    setCurrentStep(0);
    setPreviewState('waypoint');
    setPasswordInput('');
    setPasswordError('');
    setAnswers([]);
    setSelectedOption(null);
    setAnswerChecked(false);
  };

  const correctAnswersCount = answers.filter(a => a.isCorrect).length;
  const score = totalWaypoints > 0 ? (correctAnswersCount / totalWaypoints) * 100 : 0;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px',
      direction: 'rtl'
    }}>
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '24px',
        width: '100%',
        maxWidth: '430px', // Emulate mobile frame size
        maxHeight: '90vh',
        overflowY: 'auto',
        position: 'relative',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        border: '3px solid #7C3AED'
      }}>
        {/* Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid #F3F4F6',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#EDE9FE',
          borderTopLeftRadius: '20px',
          borderTopRightRadius: '20px'
        }}>
          <div>
            <span style={{ fontSize: '0.8rem', color: '#7C3AED', fontWeight: 'bold' }}>סימולציית ריצה (תצוגה מקדימה)</span>
            <h3 style={{ margin: 0, fontSize: '1rem', color: '#1F2937' }}>מסלול {route.colorLabel}</h3>
          </div>
          <button 
            onClick={onClose}
            style={{
              padding: '6px',
              borderRadius: '50%',
              backgroundColor: 'white',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
            }}
          >
            <X size={18} color="#4B5563" />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {previewState === 'waypoint' && currentWp && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ textAlign: 'center', padding: '16px', backgroundColor: '#F3F4F6', borderRadius: '12px' }}>
                <span style={{ fontSize: '0.875rem', color: '#6B7280' }}>היעד הבא בסימולציה:</span>
                <h2 style={{ fontSize: '2rem', fontWeight: 900, color: route.color, margin: '8px 0 0 0' }}>
                  נ"צ {currentWp.number}
                </h2>
                <p style={{ margin: '8px 0 0 0', fontWeight: 'bold', fontSize: '0.9rem' }}>
                  תחנה {currentStep + 1} מתוך {totalWaypoints}
                </p>
              </div>

              {/* Password simulation card */}
              <div style={{ padding: '20px', border: '2px solid #E5E7EB', borderRadius: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                  <Lock size={20} color="#4B5563" />
                  <h3 style={{ margin: 0, fontSize: '1.1rem' }}>הגעתם לנקודה?</h3>
                </div>
                <p style={{ color: '#4B5563', fontSize: '0.9rem', marginBottom: '16px' }}>
                  הקלד את סיסמת התחנה כדי לפתוח את השאלה.
                </p>

                {/* Developer help block */}
                <div style={{ backgroundColor: '#FEF3C7', padding: '10px 14px', borderRadius: '8px', marginBottom: '16px', fontSize: '0.85rem', color: '#92400E', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>סיסמת הנקודה: <strong>{currentWp.password}</strong></span>
                  <button 
                    onClick={handleAutoFillAndSubmit}
                    style={{ backgroundColor: '#D97706', color: 'white', border: 'none', padding: '4px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 'bold', cursor: 'pointer' }}
                  >
                    מעבר מהיר ⚡
                  </button>
                </div>

                <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <input 
                    type="text" 
                    value={passwordInput}
                    onChange={e => setPasswordInput(e.target.value)}
                    placeholder="הזן סיסמה כאן..."
                    style={{ 
                      padding: '12px', 
                      borderRadius: '10px', 
                      border: `2px solid ${passwordError ? '#DC2626' : '#D1D5DB'}`,
                      fontSize: '1.1rem',
                      textAlign: 'center'
                    }}
                  />
                  {passwordError && <span style={{ color: '#DC2626', fontWeight: 'bold', fontSize: '0.85rem', textAlign: 'center' }}>{passwordError}</span>}
                  
                  <button 
                    type="submit"
                    disabled={!passwordInput}
                    style={{
                      backgroundColor: route.color,
                      color: 'white',
                      padding: '12px',
                      borderRadius: '10px',
                      border: 'none',
                      fontSize: '1rem',
                      fontWeight: 'bold',
                      cursor: passwordInput ? 'pointer' : 'not-allowed',
                      opacity: passwordInput ? 1 : 0.6
                    }}
                  >
                    המשך לשאלה
                  </button>
                </form>
              </div>
            </div>
          )}

          {previewState === 'question' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ textAlign: 'center', padding: '12px', backgroundColor: '#F3F4F6', borderRadius: '12px' }}>
                <span style={{ fontSize: '0.8rem', color: '#6B7280' }}>שאלה לתחנה {currentStep + 1} (נ"צ {currentWp?.number}):</span>
              </div>

              {!currentQuestion ? (
                <div style={{ padding: '24px', textAlign: 'center', border: '1px dashed #EF4444', borderRadius: '16px' }}>
                  <p style={{ color: '#EF4444', fontWeight: 'bold', marginBottom: '16px' }}>
                    ⚠ לא הוגדרה שאלה לשלב זה!
                  </p>
                  <button 
                    onClick={handleNextStep}
                    style={{ backgroundColor: '#4B5563', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                  >
                    המשך לתחנה הבאה
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1F2937', lineHeight: '1.4' }}>
                    {currentQuestion.text}
                  </h3>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {currentQuestion.options.map((option, idx) => {
                      let btnBg = '#F3F4F6';
                      let btnBorder = '1px solid #E5E7EB';
                      let btnColor = '#1F2937';

                      if (answerChecked) {
                        if (idx === currentQuestion.correctOptionIndex) {
                          btnBg = '#D1FAE5'; // Green for correct option
                          btnBorder = '2px solid #10B981';
                          btnColor = '#065F46';
                        } else if (idx === selectedOption) {
                          btnBg = '#FEE2E2'; // Red for selected wrong option
                          btnBorder = '2px solid #EF4444';
                          btnColor = '#991B1B';
                        }
                      } else if (idx === selectedOption) {
                        btnBg = '#EDE9FE';
                        btnBorder = `2px solid ${route.color}`;
                        btnColor = route.color;
                      }

                      return (
                        <button
                          key={idx}
                          onClick={() => handleAnswerSelect(idx)}
                          disabled={answerChecked}
                          style={{
                            padding: '14px 16px',
                            borderRadius: '12px',
                            border: btnBorder,
                            backgroundColor: btnBg,
                            color: btnColor,
                            textAlign: 'right',
                            fontSize: '0.95rem',
                            fontWeight: idx === selectedOption || (answerChecked && idx === currentQuestion.correctOptionIndex) ? 'bold' : 'normal',
                            cursor: answerChecked ? 'default' : 'pointer',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <span>{option}</span>
                          {answerChecked && idx === currentQuestion.correctOptionIndex && (
                            <span style={{ fontSize: '1.1rem' }}>✓</span>
                          )}
                          {answerChecked && idx === selectedOption && idx !== currentQuestion.correctOptionIndex && (
                            <span style={{ fontSize: '1.1rem' }}>✗</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ marginTop: '16px' }}>
                    {!answerChecked ? (
                      <button
                        onClick={handleCheckAnswer}
                        disabled={selectedOption === null}
                        style={{
                          width: '100%',
                          backgroundColor: selectedOption !== null ? route.color : '#D1D5DB',
                          color: 'white',
                          padding: '14px',
                          borderRadius: '12px',
                          border: 'none',
                          fontSize: '1rem',
                          fontWeight: 'bold',
                          cursor: selectedOption !== null ? 'pointer' : 'not-allowed',
                        }}
                      >
                        בדוק תשובה
                      </button>
                    ) : (
                      <button
                        onClick={handleNextStep}
                        style={{
                          width: '100%',
                          backgroundColor: '#10B981',
                          color: 'white',
                          padding: '14px',
                          borderRadius: '12px',
                          border: 'none',
                          fontSize: '1rem',
                          fontWeight: 'bold',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px'
                        }}
                      >
                        המשך
                        <ArrowRight size={18} style={{ transform: 'rotate(180deg)' }} />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {previewState === 'finished' && (
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              padding: '20px 0'
            }}>
              <div style={{
                backgroundColor: 'rgba(124, 58, 237, 0.1)',
                borderRadius: '50%',
                padding: '20px',
                marginBottom: '16px',
                animation: 'bounce 2s infinite ease-in-out'
              }}>
                <Trophy size={60} color="#7C3AED" />
              </div>

              <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#1F2937', marginBottom: '8px' }}>סוף הסימולציה!</h2>
              <p style={{ color: '#4B5563', fontSize: '0.95rem', marginBottom: '24px' }}>
                סיימת את מסלול <strong>{route.colorLabel}</strong> בהצלחה.
              </p>

              {/* Score Card */}
              <div style={{
                backgroundColor: '#F9FAFB',
                border: '1px solid #E5E7EB',
                borderRadius: '16px',
                padding: '16px 24px',
                width: '100%',
                marginBottom: '24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.85rem', color: '#6B7280' }}>תשובות נכונות:</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#1F2937' }}>
                    {correctAnswersCount} מתוך {totalWaypoints}
                  </div>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ fontSize: '0.85rem', color: '#6B7280' }}>ציון סופי:</div>
                  <div style={{ fontSize: '2rem', fontWeight: 900, color: '#10B981' }}>
                    {Math.round(score)}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', width: '100%', gap: '10px' }}>
                <button
                  onClick={handleRestart}
                  style={{
                    flex: 1,
                    backgroundColor: '#FFFFFF',
                    color: '#4B5563',
                    border: '1px solid #D1D5DB',
                    padding: '12px',
                    borderRadius: '10px',
                    fontWeight: 'bold',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <RotateCcw size={16} />
                  התחל מחדש
                </button>
                <button
                  onClick={onClose}
                  style={{
                    flex: 1,
                    backgroundColor: '#7C3AED',
                    color: 'white',
                    border: 'none',
                    padding: '12px',
                    borderRadius: '10px',
                    fontWeight: 'bold',
                    cursor: 'pointer'
                  }}
                >
                  סגור סימולטור
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default NavigationPreview;
