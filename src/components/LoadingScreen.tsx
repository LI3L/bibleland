import React from 'react';

const LoadingScreen: React.FC = () => {
  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      width: '100%',
      backgroundColor: '#FEF9F3',
      flexDirection: 'column',
      gap: '20px'
    }}>
      <svg width="300" height="150" viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Ground Line */}
        <line x1="10" y1="80" x2="190" y2="80" stroke="#C16200" strokeWidth="1" strokeDasharray="4 4" opacity="0.5" />
        
        {/* Pyramid */}
        <polygon points="30,40 30,80 10,80" fill="#C16200" />
        <polygon points="30,40 50,80 30,80" fill="#C16200" opacity="0.6" />
        
        {/* Star of David */}
        <polygon points="170,50 183,72.5 157,72.5" stroke="#C16200" strokeWidth="2" fill="none" />
        <polygon points="170,80 183,57.5 157,57.5" stroke="#C16200" strokeWidth="2" fill="none" />

        {/* Walking Israelites */}
        {[0, 0.6, 1.2, 1.8].map((delay, i) => (
          <g key={i}>
            <circle cx="50" cy="76" r="3" fill="#C16200" opacity="0">
              <animate attributeName="cx" values="50;150" dur="2.4s" begin={`${delay}s`} repeatCount="indefinite" />
              <animate attributeName="cy" values="76;73;76" dur="0.4s" begin={`${delay}s`} repeatCount="indefinite" />
              <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.1;0.9;1" dur="2.4s" begin={`${delay}s`} repeatCount="indefinite" />
            </circle>
          </g>
        ))}
      </svg>
      <div style={{ color: '#C16200', fontWeight: 600, fontSize: '1.2rem', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
        בדרך לארץ המובטחת...
      </div>
    </div>
  );
};

export default LoadingScreen;
