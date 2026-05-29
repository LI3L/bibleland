import React from 'react';
import { Menu, Book, LogOut, Settings } from 'lucide-react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Header: React.FC = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  return (
    <header style={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between', 
      padding: '12px 20px', 
      backgroundColor: 'white',
      borderBottom: '1px solid #F2F2F7',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      direction: 'ltr' /* Use ltr to place Book on Left and Menu on Right easily */
    }}>
      {/* Book Icon on the Left */}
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

      {/* Centered Title */}
      <div style={{ textAlign: 'center', flex: 1, direction: 'rtl', display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#1C1C1E', letterSpacing: '2px' }}>ארץ התנ״ך</h1>
        <div style={{ fontSize: '0.75rem', color: '#8E8E93', fontWeight: 600 }}>גדוד אלון 4 • בה״ד 1</div>
      </div>
      
      {/* Menu Icon on the Right */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        {isAdmin && (
          <Link to="/admin" style={{ color: '#8E8E93', display: 'flex', alignItems: 'center' }}>
            <Settings size={28} />
          </Link>
        )}
        {user ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Link to="/profile" style={{ display: 'flex', alignItems: 'center' }}>
              <img 
                src={user.photoURL || ''} 
                alt="Profile" 
                style={{ 
                  width: '32px', 
                  height: '32px', 
                  borderRadius: '50%', 
                  border: '2px solid #FEF9F3',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                }} 
              />
            </Link>
            <div onClick={logout} style={{ color: '#8E8E93', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
              <LogOut size={28} />
            </div>
          </div>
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
