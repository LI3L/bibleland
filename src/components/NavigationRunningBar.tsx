import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle2 } from 'lucide-react';
import type { NavigationGroup } from '../types';

interface NavigationRunningBarProps {
  group: NavigationGroup;
  totalWaypoints: number;
}

const NavigationRunningBar: React.FC<NavigationRunningBarProps> = ({ group, totalWaypoints }) => {
  const [liveNow, setLiveNow] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setLiveNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!group || group.status !== 'running') return null;

  // Calculate elapsed time
  let displayTime = '00:00';
  if (group.startTime) {
    const startMillis = group.startTime.toMillis ? group.startTime.toMillis() : (group.startTime.seconds || 0) * 1000;
    const diff = Math.max(0, Math.floor((liveNow - startMillis) / 1000));
    const m = Math.floor(diff / 60).toString().padStart(2, '0');
    const s = (diff % 60).toString().padStart(2, '0');
    displayTime = `${m}:${s}`;
  }

  const finishedAll = group.currentWaypointIndex >= totalWaypoints;

  return (
    <div style={{
      position: 'sticky',
      top: '56px', // Right under the sticky Page Header
      left: 0,
      right: 0,
      zIndex: 90,
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: 'blur(8px)',
      WebkitBackdropFilter: 'blur(8px)',
      color: '#1C1C1E',
      padding: '12px 16px',
      boxShadow: '0 4px 16px rgba(0, 0, 0, 0.06)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '12px',
      borderBottom: `3px solid ${group.routeColor || '#7C3AED'}`,
      direction: 'rtl'
    }}>
      {/* Right side: Group and Route info */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <div style={{ fontSize: '0.85rem', color: '#6B7280', fontWeight: 600 }}>
          קבוצה {group.groupNumber} • מסלול {group.routeName}
        </div>
        <div style={{ fontSize: '0.95rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '6px', color: '#1C1C1E' }}>
          {finishedAll ? (
            <span style={{ color: '#059669', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <CheckCircle2 size={16} />
              הושלמו כל השאלות! 🏃‍♂️
            </span>
          ) : (
            <span>
              שאלה הבאה: {group.currentWaypointIndex + 1} מתוך {totalWaypoints}
            </span>
          )}
        </div>
      </div>

      {/* Left side: Live Timer */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        backgroundColor: finishedAll ? '#059669' : (group.routeColor || '#7C3AED'),
        padding: '8px 14px',
        borderRadius: '100px',
        boxShadow: `0 4px 12px ${finishedAll ? 'rgba(5, 150, 105, 0.25)' : 'rgba(124, 58, 237, 0.25)'}`,
        transition: 'all 0.3s ease'
      }}>
        <Clock size={16} style={{ color: '#FFFFFF' }} />
        <span style={{
          fontSize: '1.25rem',
          fontWeight: 900,
          fontFamily: 'monospace',
          color: '#FFFFFF',
          letterSpacing: '1px',
          lineHeight: 1
        }}>
          {displayTime}
        </span>
      </div>
    </div>
  );
};

export default NavigationRunningBar;
