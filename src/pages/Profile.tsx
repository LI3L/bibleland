import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { User as UserIcon, Mail, Users, Save, LogOut } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import { collection, query, orderBy, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { Company } from '../types';

const Profile: React.FC = () => {
  const { user, profile, refreshProfile, logout } = useAuth();
  const [selectedCompanyId, setSelectedCompanyId] = useState(profile?.companyId || '');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const q = query(collection(db, 'companies'), orderBy('name', 'asc'));
        const querySnapshot = await getDocs(q);
        const companiesData = querySnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        } as Company));
        setCompanies(companiesData);
      } catch (error) {
        console.error("Failed to fetch companies:", error);
      }
    };
    fetchCompanies();
  }, []);

  useEffect(() => {
    if (profile?.companyId) {
      setSelectedCompanyId(profile.companyId);
    }
  }, [profile?.companyId]);

  const handleSave = async () => {
    if (!user || !selectedCompanyId) return;
    
    setIsSaving(true);
    try {
      const companyName = companies.find(c => c.id === selectedCompanyId)?.name || '';
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        companyId: selectedCompanyId,
        companyName
      });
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

  return (
    <div className="page-container">
      <PageHeader title="פרופיל אישי" />

      <div className="card" style={{ padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Profile Image */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{ position: 'relative' }}>
            <img 
              src={profile.photoURL || 'https://via.placeholder.com/100'} 
              alt={profile.fullName || ''} 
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
            <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#8E8E93', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <UserIcon size={14} /> שם מלא
            </label>
            <input 
              value={profile.fullName || ''} 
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontSize: '0.875rem', fontWeight: 700, color: '#8E8E93', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Users size={14} /> פלוגה
            </label>
            <select 
              value={selectedCompanyId} 
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              style={{ 
                padding: '12px 16px', 
                borderRadius: '12px', 
                border: '1px solid #C16200', 
                backgroundColor: 'white',
                fontWeight: 700,
                fontSize: '1rem',
                outline: 'none',
                appearance: 'none',
                cursor: 'pointer'
              }}
            >
              <option value="" disabled>בחר פלוגה</option>
              {companies.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <button 
          onClick={handleSave}
          disabled={isSaving || !selectedCompanyId || selectedCompanyId === profile.companyId}
          style={{
            backgroundColor: (isSaving || !selectedCompanyId || selectedCompanyId === profile.companyId) ? '#E5E5EA' : '#C16200',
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
            cursor: (isSaving || !selectedCompanyId || selectedCompanyId === profile.companyId) ? 'not-allowed' : 'pointer'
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
