import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

interface PageHeaderProps {
  title: string;
  backTo?: string;
  children?: React.ReactNode;
}

const PageHeader: React.FC<PageHeaderProps> = ({ title, backTo, children }) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (backTo) {
      navigate(backTo);
    } else {
      navigate(-1);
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
