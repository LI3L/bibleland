import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BarChart3, Users } from 'lucide-react';
import { mockCompanies } from '../data/mockData';

const Progress: React.FC = () => {
  const navigate = useNavigate();

  const sortedCompanies = [...mockCompanies].sort((a, b) => b.averageScore - a.averageScore);
  const leader = sortedCompanies[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', paddingBottom: '40px' }}>
      <button 
        onClick={() => navigate('/')} 
        style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '1.25rem', color: '#1C1C1E' }}
      >
        <ArrowLeft size={24} />
        גרף התקדמות
      </button>

      {/* Main Stats Card */}
      <div className="card" style={{ padding: '30px 24px' }}>
        <h3 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '32px', textAlign: 'center' }}>סטטיסטיקת פלוגות</h3>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
          {sortedCompanies.map((company) => (
            <div key={company.id} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {/* Score on the Left */}
                <span style={{ fontWeight: 900, color: '#D97706', fontSize: '2rem' }}>{company.averageScore}</span>
                
                {/* Info in the Middle/Right */}
                <div style={{ textAlign: 'right', flex: 1, paddingRight: '20px' }}>
                  <div style={{ fontWeight: 900, fontSize: '1.25rem', marginBottom: '8px', color: '#1C1C1E' }}>{company.name}</div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '16px', fontSize: '0.8125rem', color: '#8E8E93', fontWeight: 600 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {company.successRate}% הצלחה
                      <BarChart3 size={14} />
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {company.fillingsCount} מילויים
                      <Users size={14} />
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Progress Bar */}
              <div style={{ 
                width: '100%', 
                height: '10px', 
                backgroundColor: '#F2F2F7', 
                borderRadius: '100px',
                overflow: 'hidden'
              }}>
                <div style={{ 
                  width: `${company.averageScore}%`, 
                  height: '100%', 
                  backgroundColor: company.id === leader.id ? '#D97706' : '#C7C7CC',
                  borderRadius: '100px'
                }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Detailed Leaderboard Table Card */}
      <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ padding: '24px', textAlign: 'center', fontWeight: 900, fontSize: '1.25rem', color: '#1C1C1E' }}>
          טבלת מובילים מפורטת
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
          <thead style={{ backgroundColor: '#F9FAFB', fontSize: '0.8125rem', color: '#8E8E93', borderTop: '1px solid #F2F2F7' }}>
            <tr>
              <th style={{ padding: '16px 20px', textAlign: 'center' }}>ציון</th>
              <th style={{ padding: '16px 20px' }}>מילויים</th>
              <th style={{ padding: '16px 20px', textAlign: 'right' }}>פלוגה</th>
            </tr>
          </thead>
          <tbody>
            {sortedCompanies.map((company, index) => (
              <tr key={company.id} style={{ borderTop: '1px solid #F2F2F7' }}>
                 <td style={{ padding: '18px 20px', fontWeight: 900, color: company.id === leader.id ? '#D97706' : '#1C1C1E', textAlign: 'center' }}>
                  {company.averageScore}
                </td>
                <td style={{ padding: '18px 20px', fontWeight: 600, color: '#3A3A3C' }}>{company.fillingsCount}</td>
                <td style={{ padding: '18px 20px', fontWeight: 700, color: '#1C1C1E' }}>
                  <span style={{ color: '#8E8E93', marginLeft: '8px' }}>. {index + 1}</span>
                  {company.name}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Progress;
