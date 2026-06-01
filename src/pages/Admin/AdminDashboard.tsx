import React from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { Users, Database, ChevronLeft, FileSpreadsheet, Wrench } from 'lucide-react';
import { doc, getDocs, setDoc, updateDoc, collection } from 'firebase/firestore';
import { db } from '../../firebase';

const AdminDashboard: React.FC = () => {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const [fixing, setFixing] = React.useState(false);

  const fixAffiliations = async () => {
    setFixing(true);
    try {
      // 1. Find or create "גדוד אלון"
      const batSnap = await getDocs(collection(db, 'battalions'));
      let alonId = '';
      batSnap.forEach(d => {
        if (d.data().name === 'אלון') alonId = d.id;
      });
      if (!alonId) {
        const newBat = doc(collection(db, 'battalions'));
        await setDoc(newBat, { name: 'אלון', isDeleted: false });
        alonId = newBat.id;
      }

      // 2. Find or create "פלוגה ה'" under אלון
      const compSnap = await getDocs(collection(db, 'companies'));
      let hehId = '';
      compSnap.forEach(d => {
        if (d.data().battalionId === alonId && d.data().name === "ה'") hehId = d.id;
      });
      if (!hehId) {
        const newComp = doc(collection(db, 'companies'));
        await setDoc(newComp, { name: "ה'", battalionId: alonId, isDeleted: false });
        hehId = newComp.id;
      }

      const fullCompanyName = "גדוד אלון פלוגה ה'";

      // 3. Update users missing companyId OR missing battalionId
      const userSnap = await getDocs(collection(db, 'users'));
      for (const d of userSnap.docs) {
        const data = d.data();
        if (!data.companyId || !data.battalionId) {
          await updateDoc(doc(db, 'users', d.id), {
            battalionId: alonId,
            companyId: hehId,
            companyName: fullCompanyName
          });
        }
      }

      // 4. Update testSubmissions missing companyId or where companyName doesn't include "גדוד"
      const testSnap = await getDocs(collection(db, 'testSubmissions'));
      for (const d of testSnap.docs) {
        const data = d.data();
        if (!data.companyId || !data.companyName || !data.companyName.includes('גדוד')) {
          await updateDoc(doc(db, 'testSubmissions', d.id), {
            companyId: hehId,
            companyName: fullCompanyName
          });
        }
      }

      alert('התיקון בוצע בהצלחה במסד הנתונים! אפשר לחזור ללוח המובילים.');
    } catch (error) {
      console.error(error);
      alert('שגיאה בתיקון הנתונים.');
    }
    setFixing(false);
  };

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

      {isAdmin && (
        <div style={{ marginTop: '40px', padding: '20px', border: '2px dashed #EF4444', borderRadius: '16px', textAlign: 'center' }}>
          <h3 style={{ color: '#EF4444', marginTop: 0 }}>פעולת תחזוקה (זמני)</h3>
          <p style={{ fontSize: '0.875rem', color: '#6B7280' }}>
            כפתור זה נועד לתקן משתמשים והגשות מבחנים ישנים שחסר להם גדוד, ולהעביר אותם ל"גדוד אלון פלוגה ה'".
          </p>
          <button 
            onClick={fixAffiliations} 
            disabled={fixing} 
            style={{ 
              backgroundColor: '#EF4444', 
              color: 'white', 
              padding: '12px 24px',
              borderRadius: '12px',
              border: 'none',
              fontWeight: 'bold',
              cursor: fixing ? 'not-allowed' : 'pointer'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center' }}>
              <Wrench size={20} />
              {fixing ? 'מתקן נתונים במסד הנתונים...' : 'תקן נתוני משתמשים במסד הנתונים (אלון ה\')'}
            </div>
          </button>
        </div>
      )}

    </div>
  );
};

export default AdminDashboard;
