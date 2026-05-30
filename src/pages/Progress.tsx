import React from 'react';
import PageHeader from '../components/PageHeader';
import CompanyCrown from '../components/CompanyCrown';
import ProgressGraph from '../components/ProgressGraph';
import Leaderboard from '../components/Leaderboard';
import { useStatistics } from '../hooks/useStatistics';

const Progress: React.FC = () => {
  const { companies, leaderboard, loading, error } = useStatistics();

  if (loading) {
    return (
      <div className="page-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '16px' }}>
        <div style={{ 
          width: '48px', height: '48px', borderRadius: '50%',
          border: '4px solid #F2F2F7', borderTopColor: '#FFD700',
          animation: 'spin 0.8s linear infinite'
        }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        <p style={{ fontWeight: 700, color: '#8E8E93' }}>טוען נתונים...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <div className="card" style={{ textAlign: 'center', padding: '40px', color: '#DC2626' }}>
          <p style={{ fontWeight: 700 }}>{error}</p>
        </div>
      </div>
    );
  }

  const leader = companies[0];

  return (
    <div className="page-container" style={{ paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <PageHeader title="לוח הישגים" />

      {/* Top Section: The Crown */}
      {leader ? (
        <CompanyCrown company={leader} />
      ) : (
        <div className="card" style={{ padding: '32px', textAlign: 'center', color: '#8E8E93' }}>
          <p style={{ fontWeight: 700 }}>עדיין אין נתונים. היו הראשונים לסיים מבחן!</p>
        </div>
      )}

      {/* Progress Graph: All Companies Submits */}
      <ProgressGraph companies={companies} />

      {/* Leaderboard: Top 10 Users */}
      <Leaderboard entries={leaderboard} />

      {/* Motivational message */}
      {companies.length > 0 && (
        <div style={{
          textAlign: 'center',
          padding: '24px',
          backgroundColor: '#E5F7FF',
          borderRadius: '24px',
          border: '2px solid #84D8FF',
          color: '#1CB0F6',
          fontWeight: 900,
          fontSize: '1.25rem'
        }}>
          כל הכבוד! אתם בדרך לניצחון! 🚀
        </div>
      )}
    </div>
  );
};

export default Progress;
