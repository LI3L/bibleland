import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';

interface Company {
  id: string;
  name: string;
}

const CompanySelect: React.FC = () => {
  const { user, profile, refreshProfile } = useAuth();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const q = query(collection(db, 'companies'), orderBy('name', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const companiesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Company));
      setCompanies(companiesData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSelect = async (companyId: string, companyName: string) => {
    if (!user) return;
    
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        companyId,
        companyName
      });
      await refreshProfile();
      navigate('/');
    } catch (error) {
      console.error("Failed to update company:", error);
      alert("שגיאה בעדכון הפלוגה. נסה שוב.");
    }
  };

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FEF9F3' }}>
        <div style={{ fontWeight: 800, color: '#E67E22' }}>טוען פלוגות...</div>
      </div>
    );
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      backgroundColor: '#FEF9F3', 
      padding: '40px 20px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '32px'
    }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#451A03', marginBottom: '12px' }}>בחירת פלוגה</h1>
        <p style={{ color: '#8E8E93', fontWeight: 600 }}>כדי להמשיך, בחר את הפלוגה אליה אתה שייך</p>
      </div>

      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: '1fr 1fr', 
        gap: '16px', 
        width: '100%', 
        maxWidth: '400px' 
      }}>
        {companies.map((company) => (
          <div 
            key={company.id}
            onClick={() => handleSelect(company.id, company.name)}
            style={{
              backgroundColor: 'white',
              borderRadius: '24px',
              padding: '24px 16px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '12px',
              cursor: 'pointer',
              border: profile?.companyId === company.id ? '2px solid #C16200' : '1px solid #E5E5EA',
              boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
              transition: 'all 0.2s ease',
              position: 'relative'
            }}
          >
            {profile?.companyId === company.id && (
              <div style={{
                position: 'absolute',
                top: '12px',
                right: '12px',
                backgroundColor: '#C16200',
                color: 'white',
                borderRadius: '50%',
                width: '20px',
                height: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Check size={12} strokeWidth={4} />
              </div>
            )}
            <div style={{
              backgroundColor: '#FFF4E5',
              color: '#C16200',
              padding: '12px',
              borderRadius: '16px'
            }}>
              <Users size={24} />
            </div>
            <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#1C1C1E' }}>{company.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CompanySelect;
