import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Check, Shield, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { Battalion, Company } from '../types';

const CompanySelect: React.FC = () => {
  const { user, profile, refreshProfile } = useAuth();
  const [battalions, setBattalions] = useState<Battalion[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedBattalionId, setSelectedBattalionId] = useState<string | null>(null);
  
  const navigate = useNavigate();

  useEffect(() => {
    const qB = query(collection(db, 'battalions'), orderBy('name', 'asc'));
    const unB = onSnapshot(qB, (snapshot) => {
      const bData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Battalion)).filter(b => !b.isDeleted);
      setBattalions(bData);
    });

    const qC = query(collection(db, 'companies'), orderBy('name', 'asc'));
    const unC = onSnapshot(qC, (snapshot) => {
      const cData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Company)).filter(c => !c.isDeleted);
      setCompanies(cData);
      setLoading(false);
    });

    return () => { unB(); unC(); };
  }, []);

  const handleSelectCompany = async (companyId: string, companyName: string) => {
    if (!user || !selectedBattalionId) return;
    
    const battalion = battalions.find(b => b.id === selectedBattalionId);
    if (!battalion) return;

    const fullCompanyName = `גדוד ${battalion.name} פלוגה ${companyName}`;

    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        companyId,
        battalionId: selectedBattalionId,
        companyName: fullCompanyName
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

  const selectedBattalionCompanies = companies.filter(c => c.battalionId === selectedBattalionId);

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
        <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#451A03', marginBottom: '12px' }}>בחירת שיוך</h1>
        <p style={{ color: '#8E8E93', fontWeight: 600 }}>כדי להמשיך, בחר את הגדוד והפלוגה שלך</p>
      </div>

      {!selectedBattalionId ? (
        <div style={{ width: '100%', maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h2 style={{ textAlign: 'center', fontSize: '1.25rem', fontWeight: 800, color: '#C16200' }}>שלב 1: בחר גדוד</h2>
          {battalions.map((bat) => (
            <div 
              key={bat.id}
              onClick={() => setSelectedBattalionId(bat.id)}
              style={{
                backgroundColor: 'white',
                borderRadius: '16px',
                padding: '20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                border: '1px solid #E5E5EA',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                transition: 'all 0.2s ease',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={{ backgroundColor: '#FFF4E5', color: '#C16200', padding: '12px', borderRadius: '12px' }}>
                  <Shield size={24} />
                </div>
                <span style={{ fontWeight: 800, fontSize: '1.2rem', color: '#1C1C1E' }}>גדוד {bat.name}</span>
              </div>
              <ChevronRight size={24} color="#C16200" />
            </div>
          ))}
        </div>
      ) : (
        <div style={{ width: '100%', maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <button 
            onClick={() => setSelectedBattalionId(null)}
            style={{ alignSelf: 'flex-start', background: 'none', border: 'none', color: '#8E8E93', display: 'flex', alignItems: 'center', gap: '4px', fontWeight: 600, padding: 0 }}
          >
            <ChevronRight size={16} /> חזור לבחירת גדוד
          </button>
          
          <h2 style={{ textAlign: 'center', fontSize: '1.25rem', fontWeight: 800, color: '#C16200', margin: '8px 0' }}>שלב 2: בחר פלוגה בגדוד {battalions.find(b => b.id === selectedBattalionId)?.name}</h2>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {selectedBattalionCompanies.map((company) => (
              <div 
                key={company.id}
                onClick={() => handleSelectCompany(company.id, company.name)}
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
                <div style={{ backgroundColor: '#FFF4E5', color: '#C16200', padding: '12px', borderRadius: '16px' }}>
                  <Users size={24} />
                </div>
                <span style={{ fontWeight: 800, fontSize: '1.1rem', color: '#1C1C1E' }}>פלוגה {company.name}</span>
              </div>
            ))}
            {selectedBattalionCompanies.length === 0 && (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: '#8E8E93', padding: '20px' }}>
                אין פלוגות בגדוד זה
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CompanySelect;
