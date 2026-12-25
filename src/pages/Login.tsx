import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEffect } from 'react';
import InstallAppButton from '../components/InstallAppButton';

const Login: React.FC = () => {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    console.log("Login page useEffect. Current user:", user ? user.email : "none");
    if (user) {
      console.log("Authenticated user detected on Login page. Navigating to /...");
      navigate('/');
    }
  }, [user, navigate]);

  return (
    <div style={{ 
      height: '100vh', 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'center',
      padding: '20px',
      textAlign: 'center',
      backgroundColor: '#FEF9F3'
    }}>
      <div style={{ 
        width: '120px', 
        height: '120px', 
        backgroundColor: '#E67E22', 
        borderRadius: '30px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: '32px',
        boxShadow: '0 20px 40px rgba(230, 126, 34, 0.2)'
      }}>
        {/* Placeholder for App Logo */}
        <span style={{ fontSize: '3rem' }}>📜</span>
      </div>

      <h1 style={{ fontSize: '2.5rem', fontWeight: 900, marginBottom: '12px', color: '#1C1C1E' }}>ארץ התנ״ך</h1>
      <p style={{ fontSize: '1.125rem', color: '#8E8E93', marginBottom: '48px', maxWidth: '300px' }}>
        בית הספר לקצונה של צה״ל - בה״ד 1
        <br />
        פותח ע״י צוות היזמות של גדוד אלון
      </p>

      <button
        onClick={login}
        style={{
          width: '100%',
          maxWidth: '320px',
          padding: '16px 24px',
          borderRadius: '16px',
          backgroundColor: 'white',
          border: '1px solid #E5E5EA',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          fontSize: '1.125rem',
          fontWeight: 700,
          color: '#1C1C1E',
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
          transition: 'transform 0.2s ease'
        }}
        onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
        onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
      >
        <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" width="24" height="24" />
        התחברות באמצעות Google
      </button>

      <InstallAppButton variant="button" />

      <div style={{ marginTop: 'auto', paddingBottom: '20px', fontSize: '0.875rem', color: '#C7C7CC' }}>
        v1.0.0 | © 2024 Eretz HaTanach
      </div>
    </div>
  );
};

export default Login;
