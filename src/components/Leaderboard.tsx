import React from 'react';
import { Trophy, Timer, Award } from 'lucide-react';
import type { LeaderboardEntry } from '../types';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
}

const Leaderboard: React.FC<LeaderboardProps> = ({ entries }) => {
  return (
    <div className="card" style={{ padding: '24px' }}>
      <h3 style={{ fontSize: '1.25rem', fontWeight: 900, marginBottom: '24px', textAlign: 'right', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
        מובילי השבוע
        <Trophy size={20} color="#FFD700" />
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {entries.map((entry, index) => (
          <div key={index} style={{
            display: 'flex',
            alignItems: 'center',
            padding: '16px',
            backgroundColor: index === 0 ? '#FFF9E6' : index === 1 ? '#F7F7F7' : index === 2 ? '#FFF5F2' : '#fff',
            borderRadius: '16px',
            border: index < 3 ? '2px solid' : '1px solid #F2F2F7',
            borderColor: index === 0 ? '#FFE082' : index === 1 ? '#E5E5EA' : index === 2 ? '#FFD0BC' : '#F2F2F7',
            gap: '16px'
          }}>
            {/* Rank */}
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 900,
              fontSize: '1rem',
              backgroundColor: index === 0 ? '#FFD700' : index === 1 ? '#C0C0C0' : index === 2 ? '#CD7F32' : 'transparent',
              color: index < 3 ? '#fff' : '#8E8E93',
            }}>
              {index < 3 ? '' : index + 1}
              {index === 0 && <Award size={20} />}
              {index === 1 && <Award size={20} />}
              {index === 2 && <Award size={20} />}
            </div>

            {/* Name and Info */}
            <div style={{ flex: 1, textAlign: 'right' }}>
              <div style={{ fontWeight: 900, fontSize: '1rem', color: '#1C1C1E' }}>{entry.name}</div>
              <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#8E8E93' }}>{entry.companyName || `פלוגה ${entry.companyId}`}</div>
            </div>

            {/* Score and Time */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
              <div style={{ fontWeight: 900, fontSize: '1.25rem', color: '#58CC02' }}>{entry.score}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', fontWeight: 700, color: '#8E8E93' }}>
                {entry.time}
                <Timer size={12} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Leaderboard;
