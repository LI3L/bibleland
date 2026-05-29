import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react';
import { useActivity } from '../hooks/useActivity';

const NavigationQuestion: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { logActivity } = useActivity();
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  const question = {
    id: id,
    title: 'שאלה בנ"צ 105',
    text: 'מה היה תפקידו של יהושע בן נון לפני שהפך למנהיג העם?',
    options: [
      'כהן גדול',
      'משרת משה',
      'מלך ישראל',
      'היסטוריון'
    ],
    correctIndex: 1
  };

  const handleAnswer = (index: number) => {
    setSelectedAnswer(index);
    const correct = index === question.correctIndex;
    setIsCorrect(correct);
    
    if (correct) {
      logActivity('NAV_STATION_COMPLETE', { stationId: id, stationName: question.title });
      setTimeout(() => {
        navigate('/navigation');
      }, 1500);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <button 
        onClick={() => navigate('/navigation')} 
        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '1.25rem' }}
      >
        <ArrowRight size={24} />
        חזרה לניווט
      </button>

      <div className="card" style={{ padding: '30px 20px', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '16px' }}>{question.title}</h2>
        <p style={{ fontSize: '1.125rem', lineHeight: '1.6', marginBottom: '30px' }}>{question.text}</p>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {question.options.map((option, index) => (
            <button
              key={index}
              onClick={() => isCorrect === null && handleAnswer(index)}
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
                transition: 'all 0.2s ease'
              }}
            >
              {option}
              {selectedAnswer === index && (
                isCorrect ? <CheckCircle2 color="#059669" /> : <XCircle color="#DC2626" />
              )}
            </button>
          ))}
        </div>

        {isCorrect === true && (
          <div style={{ 
            marginTop: '20px', 
            color: '#059669', 
            fontWeight: 800,
            animation: 'bounce 0.5s infinite' 
          }}>
            מעולה! התשובה נכונה. חוזרים למפה...
          </div>
        )}
        
        {isCorrect === false && (
          <div style={{ marginTop: '20px', color: '#DC2626', fontWeight: 700 }}>
            תשובה לא נכונה, נסה שוב.
          </div>
        )}
      </div>
    </div>
  );
};

export default NavigationQuestion;
