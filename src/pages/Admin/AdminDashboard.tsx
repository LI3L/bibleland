import React from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { Users, Database, ChevronLeft, FileSpreadsheet, BarChart3 } from 'lucide-react';

const AdminDashboard: React.FC = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();


  return (
    <div className="page-container">
      <PageHeader title="מרכז ניהול" />
      <p style={{ color: '#8E8E93', marginBottom: '24px' }}>בחר את תחום הניהול הרצוי</p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div 
          onClick={() => navigate('/admin/companies')}
          className="card"
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '16px', 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: '1px solid #F2F2F7',
            backgroundColor: '#FFFFFF',
            boxShadow: 'var(--shadow-subtle)'
          }}
        >
          <div style={{ 
            backgroundColor: '#EFF6FF', 
            color: '#2563EB', 
            padding: '10px', 
            borderRadius: '12px', 
            display: 'flex'
          }}>
            <Users size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>ניהול פלוגות</h2>
          </div>
          <ChevronLeft size={20} color="#D1D1D6" />
        </div>

        <div 
          onClick={() => navigate('/admin/commanders')}
          className="card"
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '16px', 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: '1px solid #F2F2F7',
            backgroundColor: '#FFFFFF',
            boxShadow: 'var(--shadow-subtle)'
          }}
        >
          <div style={{ 
            backgroundColor: '#F3E8FF', 
            color: '#A855F7', 
            padding: '10px', 
            borderRadius: '12px', 
            display: 'flex'
          }}>
            <BarChart3 size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>דשבורד מפקדים</h2>
            <p style={{ fontSize: '0.85rem', color: '#8E8E93', margin: 0 }}>מעקב ביצועים וציונים לפי יחידות</p>
          </div>
          <ChevronLeft size={20} color="#D1D1D6" />
        </div>

        <div 
          onClick={() => navigate('/admin/manage-content')}
          className="card"
          style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '16px', 
            padding: '16px 20px', 
            cursor: 'pointer',
            border: '1px solid #F2F2F7',
            backgroundColor: '#FFFFFF',
            boxShadow: 'var(--shadow-subtle)'
          }}
        >
          <div style={{ 
            backgroundColor: '#F0FDF4', 
            color: '#059669', 
            padding: '10px', 
            borderRadius: '12px', 
            display: 'flex'
          }}>
            <Database size={24} />
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>ניהול תכנים</h2>
          </div>
          <ChevronLeft size={20} color="#D1D1D6" />
        </div>

        {isAdmin && (
          <div 
            onClick={() => navigate('/admin/users')}
            className="card"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '16px', 
              padding: '16px 20px', 
              cursor: 'pointer',
              border: '1px solid #F2F2F7',
              backgroundColor: '#FFFFFF',
              boxShadow: 'var(--shadow-subtle)'
            }}
          >
            <div style={{ 
              backgroundColor: '#FFFBEB', 
              color: '#D97706', 
              padding: '10px', 
              borderRadius: '12px',
              display: 'flex'
            }}>
              <Users size={24} />
            </div>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>ניהול משתמשים</h2>
            </div>
            <ChevronLeft size={20} color="#D1D1D6" />
          </div>
        )}

        {isAdmin && (
          <div 
            onClick={() => navigate('/admin/export-grades')}
            className="card"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '16px', 
              padding: '16px 20px', 
              cursor: 'pointer',
              border: '1px solid #F0FDF4',
              backgroundColor: '#FFFFFF',
              boxShadow: 'var(--shadow-subtle)'
            }}
          >
            <div style={{ 
              backgroundColor: '#F0FDF4', 
              color: '#059669', 
              padding: '10px', 
              borderRadius: '12px',
              display: 'flex'
            }}>
              <FileSpreadsheet size={24} />
            </div>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>ייצוא ציונים לאקסל</h2>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#8E8E93' }}>הורד דוח ציונים לפי לימודית</p>
            </div>
            <ChevronLeft size={20} color="#D1D1D6" />
          </div>
        )}
      </div>

    </div>
  );
};

export default AdminDashboard;
