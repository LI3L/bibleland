import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, CheckCircle2 } from 'lucide-react';

const NavigationRun: React.FC = () => {
  const navigate = useNavigate();

  const waypoints = [
    { id: 1, name: 'נ"צ 101 - עמק האלה', status: 'completed' },
    { id: 2, name: 'נ"צ 105 - תל עזקה', status: 'current' },
    { id: 3, name: 'נ"צ 110 - בית שמש', status: 'pending' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <button 
        onClick={() => navigate('/')} 
        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '1.25rem' }}
      >
        <ArrowRight size={24} />
        ריצת ניווט
      </button>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: 700 }}>תחנות בדרך</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {waypoints.map((wp) => (
            <div key={wp.id} style={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              padding: '16px',
              borderRadius: 'var(--radius-md)',
              backgroundColor: wp.status === 'current' ? '#F5F3FF' : 'white',
              border: wp.status === 'current' ? '2px solid #7C3AED' : '1px solid var(--border-color)',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ 
                  color: wp.status === 'completed' ? '#059669' : (wp.status === 'current' ? '#7C3AED' : '#D1D1D6')
                }}>
                  {wp.status === 'completed' ? <CheckCircle2 size={24} /> : <MapPin size={24} />}
                </div>
                <span style={{ 
                  fontWeight: wp.status === 'current' ? 700 : 500,
                  color: wp.status === 'pending' ? 'var(--text-secondary)' : 'var(--text-main)'
                }}>
                  {wp.name}
                </span>
              </div>
              {wp.status === 'current' && (
                <button 
                  style={{ 
                    backgroundColor: '#7C3AED', 
                    color: 'white', 
                    padding: '8px 16px', 
                    borderRadius: '8px',
                    fontSize: '0.875rem',
                    fontWeight: 600
                  }}
                  onClick={() => navigate(`/navigation/question/${wp.id}`)}
                >
                  ענה לשאלה
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NavigationRun;
