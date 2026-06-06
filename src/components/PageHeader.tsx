import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  backTo?: string;
  onBack?: () => void;
  children?: React.ReactNode;
}

const getLogicalBackPath = (pathname: string): string => {
  if (pathname.startsWith('/story/')) return '/limudiyot';
  if (pathname.startsWith('/test/')) return '/limudiyot';
  if (pathname.startsWith('/navigation/run/')) return '/navigation';
  
  if (pathname.startsWith('/admin/edit-')) return '/admin/manage-content';
  if (pathname === '/admin/users') return '/admin';
  if (pathname === '/admin/companies') return '/admin';
  if (pathname === '/admin/manage-content') return '/admin';
  if (pathname === '/admin/export-grades') return '/admin';
  if (pathname === '/admin') return '/';
  
  if (pathname === '/limudiyot') return '/';
  if (pathname === '/progress') return '/';
  if (pathname === '/explanation') return '/';
  if (pathname === '/profile') return '/';
  if (pathname === '/navigation') return '/';
  if (pathname === '/select-company') return '/';
  
  return '/';
};

const PageHeader: React.FC<PageHeaderProps> = ({ title, backTo, onBack, children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (backTo) {
      navigate(backTo);
    } else {
      const fallback = getLogicalBackPath(location.pathname);
      navigate(fallback);
    }
  };

  return (
    <div style={{ 
      display: 'flex', 
      alignItems: 'center', 
      justifyContent: 'space-between', 
      marginBottom: '8px',
      width: '100%'
    }}>
      <button 
        onClick={handleBack} 
        style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '12px', 
          fontWeight: 800, 
          fontSize: '1.5rem', 
          color: '#1C1C1E',
          background: 'none',
          border: 'none',
          padding: 0
        }}
      >
        <ArrowRight size={28} />
        {title}
      </button>
      {children}
    </div>
  );
};

export default PageHeader;
