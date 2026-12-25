import React from 'react';
import type { Company } from '../types';
import type { BattalionStats } from '../hooks/useStatistics';

interface ProgressGraphProps {
  companies: (Company | BattalionStats)[];
  isFiltered?: boolean;
}

const ProgressGraph: React.FC<ProgressGraphProps> = ({ companies, isFiltered = false }) => {
  const maxSubmits = companies.length > 0 ? Math.max(...companies.map(c => c.fillingsCount), 1) : 1;

  if (companies.length === 0) {
    return (
      <div className="card" style={{ padding: '24px', textAlign: 'center', color: '#8E8E93' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 900, marginBottom: '12px', textAlign: 'right' }}>מפת התקדמות — מילויים</h3>
        <p style={{ fontWeight: 700 }}>{isFiltered ? 'לא נמצאו תוצאות לחיפוש' : 'אין נתונים עדיין'}</p>
      </div>
    );
  }

  return (
    <div className="card" style={{ padding: '24px' }}>
      <h3 style={{ fontSize: '1.25rem', fontWeight: 900, marginBottom: '24px', textAlign: 'right' }}>
        מפת התקדמות — מילויים
      </h3>
      
      <div style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        gap: '20px'
      }}>
        {companies.map((company) => {
          const percentage = (company.fillingsCount / maxSubmits) * 100;
          return (
            <div key={company.id} style={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: '12px' }}>
              <div style={{ 
                width: '120px', 
                fontWeight: 800, 
                fontSize: '0.9rem', 
                textAlign: 'right',
                color: '#1C1C1E',
                flexShrink: 0
              }}>
                {company.name}
              </div>
              
              <div style={{ flex: 1, minWidth: '100px', height: '28px', backgroundColor: '#F2F2F7', borderRadius: '8px', overflow: 'hidden', position: 'relative' }}>
                <div style={{ 
                  width: `${percentage}%`, 
                  height: '100%', 
                  backgroundColor: '#58CC02', /* Duolingo Green */
                  borderBottom: '4px solid #46A302',
                  transition: 'width 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
                  borderRadius: '8px'
                }} />
                <span style={{ 
                  position: 'absolute', 
                  right: '12px', 
                  top: '50%', 
                  transform: 'translateY(-50%)', 
                  fontSize: '0.8125rem', 
                  fontWeight: 900, 
                  color: percentage > 15 ? '#fff' : '#8E8E93'
                }}>
                  {company.fillingsCount} הגשות
                </span>
              </div>

              {/* Average Grade at the side */}
              <div style={{
                width: '50px',
                fontWeight: 900,
                fontSize: '1rem',
                textAlign: 'left',
                color: '#58CC02'
              }}>
                {company.averageScore}%
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProgressGraph;
