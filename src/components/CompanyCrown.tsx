import React from 'react';
import { Crown } from 'lucide-react';
import type { Company } from '../types';
import type { BattalionStats } from '../hooks/useStatistics';

interface CompanyCrownProps {
  company: Company | BattalionStats;
  title?: string;
}

const CompanyCrown: React.FC<CompanyCrownProps> = ({ company, title = "הפלוגה המובילה" }) => {
  return (
    <div className="card" style={{
      background: 'linear-gradient(135deg, #FFD700 0%, #FFA500 100%)',
      color: '#fff',
      padding: '32px 24px',
      position: 'relative',
      overflow: 'hidden',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '12px',
      boxShadow: '0 10px 25px -5px rgba(255, 165, 0, 0.4)',
      transform: 'scale(1.02)',
      marginBottom: '24px'
    }}>
      {/* Decorative Elements */}
      <div style={{
        position: 'absolute',
        top: '-20px',
        right: '-20px',
        opacity: 0.2,
        transform: 'rotate(15deg)'
      }}>
        <Crown size={120} />
      </div>

      <div style={{
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: '50%',
        padding: '16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <Crown size={48} fill="white" />
      </div>

      <div style={{ textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 900, textShadow: '0 2px 4px rgba(0,0,0,0.2)' }}>
          {title}
        </h2>
        <p style={{ fontSize: '2.5rem', fontWeight: 900, margin: '8px 0' }}>
          {company.name}
        </p>
        <div style={{ 
          backgroundColor: '#fff', 
          color: '#FFA500', 
          padding: '4px 16px', 
          borderRadius: '100px', 
          fontWeight: 900,
          fontSize: '1rem',
          display: 'inline-block'
        }}>
          {company.averageScore} נקודות
        </div>
      </div>

      {/* Stats row */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        gap: '24px', 
        marginTop: '12px',
        width: '100%',
        borderTop: '1px solid rgba(255,255,255,0.2)',
        paddingTop: '16px'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.9 }}>מילויים</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 900 }}>{company.fillingsCount}</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, opacity: 0.9 }}>הצלחה</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 900 }}>{company.successRate}%</div>
        </div>
      </div>
    </div>
  );
};

export default CompanyCrown;
