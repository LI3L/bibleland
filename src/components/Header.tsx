import React from 'react';
import { Menu, Book, Settings } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Header: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  return (
    <header style={{ 
      display: 'grid',
      gridTemplateColumns: 'minmax(40px, 1fr) auto minmax(40px, 1fr)',
      alignItems: 'center',
      padding: '12px max(20px, calc((100% - 960px) / 2))', 
      width: '100%',
      backgroundColor: 'white',
      borderBottom: '1px solid #F2F2F7',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      direction: 'ltr'
    }}>
      {/* Icons on the Left */}
      <div style={{ justifySelf: 'start', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div 
          onClick={() => navigate('/explanation')}
          style={{ 
            backgroundColor: '#D97706', 
            color: 'white', 
            padding: '8px', 
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer'
          }}
        >
          <Book size={24} />
        </div>
        
        {isAdmin && (
          <Link to="/admin" style={{ color: '#8E8E93', display: 'flex', alignItems: 'center' }}>
            <Settings size={28} />
          </Link>
        )}
      </div>

      {/* Centered Clickable Title */}
      <div 
        onClick={() => navigate('/')}
        style={{ 
          textAlign: 'center', 
          direction: 'rtl', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '2px', 
          cursor: 'pointer',
          padding: '4px 12px'
        }}
      >
        <h1 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#1C1C1E', letterSpacing: '2px' }}>ארץ התנ״ך</h1>
        <div style={{ fontSize: '0.75rem', color: '#8E8E93', fontWeight: 600 }}>בה״ד 1</div>
      </div>
      
      {/* Menu Icon on the Right */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifySelf: 'end' }}>
        <img src="/logo.png" alt="Logo" style={{ width: '28px', height: '28px', objectFit: 'contain' }} />
        {user ? (
            <Link to="/profile" style={{ display: 'flex', alignItems: 'center' }}>
              <img 
                src={user.photoURL || ''} 
                alt="Profile" 
                referrerPolicy="no-referrer"
                style={{ 
                  width: '32px', 
                  height: '32px', 
                  borderRadius: '50%', 
                  border: '2px solid #FEF9F3',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }} 
              />
            </Link>
        ) : (
          <div style={{ color: '#1C1C1E' }}>
            <Menu size={28} />
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
