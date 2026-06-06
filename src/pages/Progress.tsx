import React, { useState } from 'react';
import PageHeader from '../components/PageHeader';
import CompanyCrown from '../components/CompanyCrown';
import ProgressGraph from '../components/ProgressGraph';
import Leaderboard from '../components/Leaderboard';
import { useStatistics } from '../hooks/useStatistics';


const Progress: React.FC = () => {
  const { companies, battalions, leaderboard, loading, error } = useStatistics();
  const [viewMode, setViewMode] = useState<'companies' | 'battalions'>('companies');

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

  const activeList = viewMode === 'companies' ? companies : battalions;
  const leader = activeList[0];

  return (
    <div className="page-container" style={{ paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <PageHeader title="לוח הישגים" />

      {/* View Mode Toggle */}
      <div style={{ display: 'flex', gap: '8px', backgroundColor: '#F2F2F7', padding: '4px', borderRadius: '12px' }}>
        <button
          onClick={() => setViewMode('companies')}
          style={{
            flex: 1, padding: '12px', border: 'none', borderRadius: '8px',
            backgroundColor: viewMode === 'companies' ? '#FFFFFF' : 'transparent',
            boxShadow: viewMode === 'companies' ? 'var(--shadow-subtle)' : 'none',
            color: viewMode === 'companies' ? '#1C1C1E' : '#8E8E93',
            fontWeight: viewMode === 'companies' ? 800 : 700,
            cursor: 'pointer', transition: 'all 0.2s'
          }}
        >
          תחרות פלוגות
        </button>
        <button
          onClick={() => setViewMode('battalions')}
          style={{
            flex: 1, padding: '12px', border: 'none', borderRadius: '8px',
            backgroundColor: viewMode === 'battalions' ? '#FFFFFF' : 'transparent',
            boxShadow: viewMode === 'battalions' ? 'var(--shadow-subtle)' : 'none',
            color: viewMode === 'battalions' ? '#1C1C1E' : '#8E8E93',
            fontWeight: viewMode === 'battalions' ? 800 : 700,
            cursor: 'pointer', transition: 'all 0.2s'
          }}
        >
          תחרות גדודים
        </button>
      </div>

      {/* Top Section: The Crown */}
      {leader ? (
        <CompanyCrown company={leader} title={viewMode === 'companies' ? "הפלוגה המובילה" : "הגדוד המוביל"} />
      ) : (
        <div className="card" style={{ padding: '32px', textAlign: 'center', color: '#8E8E93' }}>
          <p style={{ fontWeight: 700 }}>עדיין אין נתונים. היו הראשונים לסיים מבחן!</p>
        </div>
      )}

      {/* Progress Graph */}
      <ProgressGraph companies={activeList as any} />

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
