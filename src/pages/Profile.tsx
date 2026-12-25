import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { User as UserIcon, Mail, Shield, Save, LogOut, Edit2 } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { Battalion, Company } from '../types';
import Dropdown from '../components/Dropdown';
import InstallAppButton from '../components/InstallAppButton';

const Profile: React.FC = () => {
  const { user, profile, refreshProfile, logout } = useAuth();
  const [battalions, setBattalions] = useState<Battalion[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  
  const [selectedBattalionId, setSelectedBattalionId] = useState('');
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [machzorInput, setMachzorInput] = useState('');
  const [fullName, setFullName] = useState('');
  const [isEditingName, setIsEditingName] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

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
    });

    return () => { unB(); unC(); };
  }, []);

  useEffect(() => {
    if (profile?.companyId && companies.length > 0) {
      const company = companies.find(c => c.id === profile.companyId);
      if (company) {
        setSelectedBattalionId(company.battalionId);
        setSelectedCompanyId(company.id);
      }
    } else if (profile?.battalionId) {
      setSelectedBattalionId(profile.battalionId);
    }
    if (typeof profile?.machzor === 'number' && Number.isInteger(profile.machzor)) {
      setMachzorInput(String(profile.machzor));
    }
    if (profile?.fullName) {
      setFullName(profile.fullName);
    }
  }, [profile, companies]);

  const handleSave = async () => {
    if (!user || !selectedBattalionId) return;

    const parsedMachzor = Number(machzorInput);
    if (!machzorInput || !Number.isInteger(parsedMachzor) || parsedMachzor < 1) return;
    
    setIsSaving(true);
    try {
      const battalion = battalions.find(b => b.id === selectedBattalionId);
      if (!battalion) throw new Error("Invalid selection");

      const isMifkada = battalion.name === 'מפקדה';
      if (!isMifkada && !selectedCompanyId) throw new Error("Invalid selection");

      let companyNameStr = 'מפקדה';
      if (!isMifkada) {
        const company = companies.find(c => c.id === selectedCompanyId);
        if (!company) throw new Error("Invalid selection");
        companyNameStr = `גדוד ${battalion.name} פלוגה ${company.name}`;
      }

      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        battalionId: selectedBattalionId,
        companyId: isMifkada ? '' : selectedCompanyId,
        companyName: companyNameStr,
        machzor: parsedMachzor,
        fullName
      });
      setIsEditingName(false);
      await refreshProfile();
      alert("הפרופיל עודכן בהצלחה!");
    } catch (error) {
      console.error("Failed to update profile:", error);
      alert("שגיאה בעדכון הפרופיל.");
    } finally {
      setIsSaving(false);
    }
  };

  if (!profile) return null;

  const battalionOptions = battalions.map(b => ({ value: b.id, label: `גדוד ${b.name}` }));
  const companyOptions = companies
    .filter(c => c.battalionId === selectedBattalionId)
    .map(c => ({ value: c.id, label: `פלוגה ${c.name}` }));

  const selectedBattalion = battalions.find(b => b.id === selectedBattalionId);
  const isMifkada = selectedBattalion?.name === 'מפקדה';

  const parsedMachzor = Number(machzorInput);
  const isMachzorValid = machzorInput.length > 0 && Number.isInteger(parsedMachzor) && parsedMachzor >= 1;

  // Check if anything actually changed
  const hasChanged =
    selectedCompanyId !== profile.companyId ||
    fullName !== profile.fullName ||
    selectedBattalionId !== profile.battalionId ||
    (isMachzorValid && parsedMachzor !== profile.machzor);
  const isSaveDisabled = isSaving || !selectedBattalionId || (!isMifkada && !selectedCompanyId) || !isMachzorValid || !hasChanged || !fullName.trim();

  return (
    <div className="page-container">
      <PageHeader title="פרופיל אישי" />

      <InstallAppButton variant="card" />

      <div className="card" style={{ padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Profile Image */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ position: 'relative' }}>
            <img 
              src={profile.photoURL || 'https://via.placeholder.com/100'} 
              alt={profile.fullName || ''} 
              referrerPolicy="no-referrer"
              style={{ width: '100px', height: '100px', borderRadius: '50%', border: '4px solid #FEF9F3' }}
            />
            <div style={{ 
              position: 'absolute', 
              bottom: 0, 
              right: 0, 
              backgroundColor: '#C16200', 
              color: 'white', 
              padding: '6px', 
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <UserIcon size={16} />
            </div>
          </div>
        </div>

        {/* Info Fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#8E8E93', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <UserIcon size={14} /> שם מלא
              </label>
              {!isEditingName && (
                <button 
                  onClick={() => setIsEditingName(true)}
                  style={{ color: '#C16200', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', fontWeight: 600 }}
                >
                  <Edit2 size={12} /> עריכה
                </button>
              )}
            </div>
            <input 
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              readOnly={!isEditingName}
              style={{ 
                padding: '12px 16px', 
                borderRadius: '12px', 
                border: isEditingName ? '2px solid #C16200' : '1px solid #E5E5EA', 
                backgroundColor: isEditingName ? '#FFFFFF' : '#F2F2F7',
                color: '#2C2C2E',
                fontWeight: 600,
                fontSize: '1rem',
                outline: 'none',
                transition: 'all 0.2s'
              }} 
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#8E8E93', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Mail size={14} /> אימייל
            </label>
            <input 
              value={profile.email || ''} 
              readOnly 
              style={{ 
                padding: '12px 16px', 
                borderRadius: '12px', 
                border: '1px solid #E5E5EA', 
                backgroundColor: '#F2F2F7',
                color: '#636366',
                fontWeight: 600,
                fontSize: '1rem',
                outline: 'none'
              }} 
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '8px' }}>
            <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#8E8E93', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Shield size={14} /> שיוך יחידתי
            </div>
            
            <Dropdown 
              label="גדוד"
              options={battalionOptions}
              value={selectedBattalionId}
              onChange={(val) => {
                setSelectedBattalionId(val);
                setSelectedCompanyId(''); // Reset company when battalion changes
              }}
              placeholder="בחר גדוד..."
            />

            {!isMifkada && (
              <Dropdown 
                label="פלוגה"
                options={companyOptions}
                value={selectedCompanyId}
                onChange={setSelectedCompanyId}
                placeholder={selectedBattalionId ? "בחר פלוגה..." : "קודם בחר גדוד"}
                disabled={!selectedBattalionId}
              />
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#8E8E93' }}>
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
                  padding: '12px 16px',
                  borderRadius: '12px',
                  border: '1px solid #E5E5EA',
                  backgroundColor: '#FFFFFF',
                  color: '#2C2C2E',
                  fontWeight: 600,
                  fontSize: '1rem',
                  outline: 'none',
                  textAlign: 'right'
                }}
              />
            </div>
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
            marginTop: '12px',
            border: 'none',
            cursor: isSaveDisabled ? 'not-allowed' : 'pointer'
          }}
        >
          <Save size={20} />
          {isSaving ? 'שומר...' : 'שמירת שינויים'}
        </button>

        <div style={{ height: '1px', backgroundColor: '#F2F2F7', margin: '4px 0' }} />

        <button 
          onClick={logout}
          style={{
            backgroundColor: 'transparent',
            color: '#DC2626',
            padding: '16px',
            borderRadius: '16px',
            fontWeight: 700,
            fontSize: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            border: '2px solid #FEE2E2',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FFF5F5')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          <LogOut size={20} />
          <span>התנתקות מהמערכת</span>
        </button>
      </div>
    </div>
  );
};

export default Profile;
