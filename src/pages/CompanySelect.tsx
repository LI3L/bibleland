import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { Battalion, Company } from '../types';
import Dropdown from '../components/Dropdown';

const CompanySelect: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [battalions, setBattalions] = useState<Battalion[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedBattalionId, setSelectedBattalionId] = useState<string | null>(null);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [machzorInput, setMachzorInput] = useState('');
  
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

  const handleSave = async () => {
    if (!user || !selectedBattalionId) return;

    const machzorValue = Number(machzorInput);
    if (!machzorInput || !Number.isInteger(machzorValue) || machzorValue < 1) return;
    
    const battalion = battalions.find(b => b.id === selectedBattalionId);
    if (!battalion) return;

    const isMifkada = battalion.name === 'מפקדה';
    if (!isMifkada && !selectedCompanyId) return;

    let fullCompanyName = 'מפקדה';
    if (!isMifkada) {
      const company = companies.find(c => c.id === selectedCompanyId);
      if (company) {
        fullCompanyName = `גדוד ${battalion.name} פלוגה ${company.name}`;
      }
    }

    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        battalionId: selectedBattalionId,
        companyId: isMifkada ? '' : selectedCompanyId,
        companyName: fullCompanyName,
        machzor: machzorValue
      });
      await refreshProfile();
      navigate('/');
    } catch (error) {
      console.error("Failed to update company:", error);
      alert("שגיאה בעדכון השיוך. נסה שוב.");
    }
  };

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FEF9F3' }}>
        <div style={{ fontWeight: 800, color: '#E67E22' }}>טוען נתונים...</div>
      </div>
    );
  }

  const battalionOptions = battalions.map(b => ({ value: b.id, label: `גדוד ${b.name}` }));
  const companyOptions = companies
    .filter(c => c.battalionId === selectedBattalionId)
    .map(c => ({ value: c.id, label: `פלוגה ${c.name}` }));

  const selectedBattalion = battalions.find(b => b.id === selectedBattalionId);
  const isMifkada = selectedBattalion?.name === 'מפקדה';
  const parsedMachzor = Number(machzorInput);
  const isMachzorValid = machzorInput.length > 0 && Number.isInteger(parsedMachzor) && parsedMachzor >= 1;
  const isSaveDisabled = !selectedBattalionId || (!isMifkada && !selectedCompanyId) || !isMachzorValid;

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
      <div style={{ textAlign: 'center', marginTop: '40px' }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px' }}>
          <div style={{ backgroundColor: '#FFF4E5', color: '#C16200', padding: '16px', borderRadius: '20px' }}>
            <Shield size={32} />
          </div>
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#451A03', marginBottom: '12px' }}>בחירת שיוך יחידתי</h1>
        <p style={{ color: '#8E8E93', fontWeight: 600 }}>כדי להמשיך למערכת, בחר את הגדוד והפלוגה שלך</p>
      </div>

      <div className="card" style={{ width: '100%', maxWidth: '400px', padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <Dropdown 
            label="גדוד"
            options={battalionOptions}
            value={selectedBattalionId || ''}
            onChange={(val) => {
              setSelectedBattalionId(val);
              setSelectedCompanyId(null);
            }}
            placeholder="בחר גדוד..."
          />

          {!isMifkada && (
            <Dropdown 
              label="פלוגה"
              options={companyOptions}
              value={selectedCompanyId || ''}
              onChange={(val) => setSelectedCompanyId(val)}
              placeholder={selectedBattalionId ? "בחר פלוגה..." : "קודם בחר גדוד"}
              disabled={!selectedBattalionId}
            />
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#8E8E93', textAlign: 'right' }}>
              מחזור
            </label>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="הזן מספר מחזור (לדוגמה: 6)"
              value={machzorInput}
              onChange={(e) => setMachzorInput(e.target.value.replace(/\D/g, ''))}
              style={{
                width: '100%',
                padding: '14px 16px',
                borderRadius: '14px',
                border: '1px solid #E5E5EA',
                fontSize: '1rem',
                fontWeight: 700,
                backgroundColor: '#FFFFFF',
                color: '#1C1C1E',
                outline: 'none',
                boxSizing: 'border-box',
                textAlign: 'right'
              }}
            />
          </div>
        </div>

        <button 
          onClick={handleSave}
          disabled={isSaveDisabled}
          style={{
            backgroundColor: isSaveDisabled ? '#E5E5EA' : '#C16200',
            color: 'white',
            padding: '16px',
            borderRadius: '16px',
            fontWeight: 800,
            fontSize: '1.1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            marginTop: '16px',
            border: 'none',
            cursor: isSaveDisabled ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          המשך לאפליקציה <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
};

export default CompanySelect;
