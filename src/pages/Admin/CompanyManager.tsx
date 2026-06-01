import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, addDoc, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { Plus, Trash2, Edit2, Check, X, Shield, Users, AlertTriangle } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import type { Battalion, Company } from '../../types';

const CompanyManager: React.FC = () => {
  const [battalions, setBattalions] = useState<Battalion[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedBattalionId, setSelectedBattalionId] = useState<string | null>(null);
  
  const [editingBattalionId, setEditingBattalionId] = useState<string | null>(null);
  const [editBattalionName, setEditBattalionName] = useState('');
  const [isAddingBattalion, setIsAddingBattalion] = useState(false);
  const [newBattalionName, setNewBattalionName] = useState('');

  const [editingCompanyId, setEditingCompanyId] = useState<string | null>(null);
  const [editCompanyName, setEditCompanyName] = useState('');
  const [isAddingCompany, setIsAddingCompany] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');



  useEffect(() => {
    const qB = query(collection(db, 'battalions'), orderBy('name', 'asc'));
    const unB = onSnapshot(qB, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Battalion));
      setBattalions(data.filter(b => !b.isDeleted));
    });

    const qC = query(collection(db, 'companies'), orderBy('name', 'asc'));
    const unC = onSnapshot(qC, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Company));
      setCompanies(data.filter(c => !c.isDeleted));
      setLoading(false);
    });

    return () => { unB(); unC(); };
  }, []);

  const handleAddBattalion = async () => {
    if (!newBattalionName) return;
    try {
      await addDoc(collection(db, 'battalions'), {
        name: newBattalionName,
        isDeleted: false
      });
      setNewBattalionName('');
      setIsAddingBattalion(false);
    } catch (error) {
      console.error("Add battalion failed:", error);
    }
  };

  const handleUpdateBattalion = async (id: string) => {
    if (!editBattalionName) return;
    try {
      await updateDoc(doc(db, 'battalions', id), { name: editBattalionName });
      setEditingBattalionId(null);
    } catch (error) {
      console.error("Update battalion failed:", error);
    }
  };

  const handleDeleteBattalion = async (id: string) => {
    if (!window.confirm('האם אתה בטוח? מחיקת גדוד תמחק אוטומטית גם את כל הפלוגות שתחתיו! המידע לא יימחק פיזית ממסד הנתונים אלא יוסתר בלבד.')) return;
    try {
      await updateDoc(doc(db, 'battalions', id), { isDeleted: true });
      // Soft delete all companies under it
      const relatedCompanies = companies.filter(c => c.battalionId === id);
      for (const comp of relatedCompanies) {
        await updateDoc(doc(db, 'companies', comp.id), { isDeleted: true });
      }
      if (selectedBattalionId === id) setSelectedBattalionId(null);
    } catch (error) {
      console.error("Delete battalion failed:", error);
    }
  };

  const handleAddCompany = async () => {
    if (!newCompanyName || !selectedBattalionId) return;
    try {
      await addDoc(collection(db, 'companies'), {
        name: newCompanyName,
        battalionId: selectedBattalionId,
        rank: companies.length + 1,
        averageScore: 0,
        completionRate: 0,
        fillingsCount: 0,
        successRate: 0,
        isDeleted: false
      });
      setNewCompanyName('');
      setIsAddingCompany(false);
    } catch (error) {
      console.error("Add company failed:", error);
    }
  };

  const handleUpdateCompany = async (id: string) => {
    if (!editCompanyName) return;
    try {
      await updateDoc(doc(db, 'companies', id), { name: editCompanyName });
      setEditingCompanyId(null);
    } catch (error) {
      console.error("Update company failed:", error);
    }
  };

  const handleDeleteCompany = async (id: string) => {
    if (!window.confirm('האם אתה בטוח שברצונך למחוק פלוגה זו? (המידע יוסתר ולא יימחק פיזית)')) return;
    try {
      await updateDoc(doc(db, 'companies', id), { isDeleted: true });
    } catch (error) {
      console.error("Delete company failed:", error);
    }
  };



  const selectedBattalionCompanies = companies.filter(c => c.battalionId === selectedBattalionId);

  return (
    <div className="page-container">
      <PageHeader title="ניהול גדודים ופלוגות" />
      


      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        
        {/* Battalions Column */}
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#451A03', marginBottom: '16px' }}>גדודים</h2>
          <div className="card" style={{ marginBottom: '16px', padding: '12px' }}>
            {!isAddingBattalion ? (
              <button onClick={() => setIsAddingBattalion(true)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#C16200', background: 'none', border: 'none', fontWeight: 600 }}>
                <Plus size={20} /> הוסף גדוד חדש
              </button>
            ) : (
              <div style={{ display: 'flex', gap: '8px' }}>
                <input type="text" value={newBattalionName} onChange={(e) => setNewBattalionName(e.target.value)} placeholder="שם הגדוד..." style={{ flex: 1, padding: '8px', borderRadius: '8px', border: '1px solid #E5E5EA' }} autoFocus />
                <button onClick={handleAddBattalion} style={{ padding: '8px', backgroundColor: '#059669', color: 'white', borderRadius: '8px', border: 'none' }}><Check size={20} /></button>
                <button onClick={() => setIsAddingBattalion(false)} style={{ padding: '8px', backgroundColor: '#F2F2F7', color: '#8E8E93', borderRadius: '8px', border: 'none' }}><X size={20} /></button>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {battalions.map(bat => (
              <div 
                key={bat.id} 
                onClick={() => setSelectedBattalionId(bat.id)}
                className="card" 
                style={{ 
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px',
                  border: selectedBattalionId === bat.id ? '2px solid #C16200' : '2px solid transparent',
                  cursor: 'pointer'
                }}
              >
                {editingBattalionId === bat.id ? (
                  <div style={{ display: 'flex', gap: '8px', flex: 1 }} onClick={e => e.stopPropagation()}>
                    <input type="text" value={editBattalionName} onChange={(e) => setEditBattalionName(e.target.value)} style={{ flex: 1, padding: '4px', borderRadius: '4px', border: '1px solid #C16200' }} />
                    <button onClick={() => handleUpdateBattalion(bat.id)} style={{ color: '#059669', background: 'none', border: 'none' }}><Check size={18} /></button>
                    <button onClick={() => setEditingBattalionId(null)} style={{ color: '#8E8E93', background: 'none', border: 'none' }}><X size={18} /></button>
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <Shield size={18} color="#C16200" />
                      <span style={{ fontWeight: 700 }}>{bat.name}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }} onClick={e => e.stopPropagation()}>
                      <button onClick={() => { setEditingBattalionId(bat.id); setEditBattalionName(bat.name); }} style={{ padding: '4px', color: '#8E8E93', background: 'none', border: 'none' }}><Edit2 size={16} /></button>
                      <button onClick={() => handleDeleteBattalion(bat.id)} style={{ padding: '4px', color: '#DC2626', background: 'none', border: 'none' }}><Trash2 size={16} /></button>
                    </div>
                  </>
                )}
              </div>
            ))}
            {battalions.length === 0 && !loading && <div style={{ textAlign: 'center', color: '#8E8E93' }}>אין גדודים</div>}
          </div>
        </div>

        {/* Companies Column */}
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#451A03', marginBottom: '16px' }}>פלוגות {selectedBattalionId && battalions.find(b => b.id === selectedBattalionId)?.name ? `(גדוד ${battalions.find(b => b.id === selectedBattalionId)?.name})` : ''}</h2>
          
          {!selectedBattalionId ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#8E8E93', backgroundColor: 'white', borderRadius: '24px', border: '1px dashed #D1D1D6' }}>
              בחר גדוד כדי לנהל את הפלוגות שלו
            </div>
          ) : (
            <>
              <div className="card" style={{ marginBottom: '16px', padding: '12px' }}>
                {!isAddingCompany ? (
                  <button onClick={() => setIsAddingCompany(true)} style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', color: '#C16200', background: 'none', border: 'none', fontWeight: 600 }}>
                    <Plus size={20} /> הוסף פלוגה חדשה
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input type="text" value={newCompanyName} onChange={(e) => setNewCompanyName(e.target.value)} placeholder="שם הפלוגה..." style={{ flex: 1, padding: '8px', borderRadius: '8px', border: '1px solid #E5E5EA' }} autoFocus />
                    <button onClick={handleAddCompany} style={{ padding: '8px', backgroundColor: '#059669', color: 'white', borderRadius: '8px', border: 'none' }}><Check size={20} /></button>
                    <button onClick={() => setIsAddingCompany(false)} style={{ padding: '8px', backgroundColor: '#F2F2F7', color: '#8E8E93', borderRadius: '8px', border: 'none' }}><X size={20} /></button>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {selectedBattalionCompanies.map(comp => (
                  <div key={comp.id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px' }}>
                    {editingCompanyId === comp.id ? (
                      <div style={{ display: 'flex', gap: '8px', flex: 1 }}>
                        <input type="text" value={editCompanyName} onChange={(e) => setEditCompanyName(e.target.value)} style={{ flex: 1, padding: '4px', borderRadius: '4px', border: '1px solid #C16200' }} />
                        <button onClick={() => handleUpdateCompany(comp.id)} style={{ color: '#059669', background: 'none', border: 'none' }}><Check size={18} /></button>
                        <button onClick={() => setEditingCompanyId(null)} style={{ color: '#8E8E93', background: 'none', border: 'none' }}><X size={18} /></button>
                      </div>
                    ) : (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                          <Users size={18} color="#C16200" />
                          <span style={{ fontWeight: 700 }}>{comp.name}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button onClick={() => { setEditingCompanyId(comp.id); setEditCompanyName(comp.name); }} style={{ padding: '4px', color: '#8E8E93', background: 'none', border: 'none' }}><Edit2 size={16} /></button>
                          <button onClick={() => handleDeleteCompany(comp.id)} style={{ padding: '4px', color: '#DC2626', background: 'none', border: 'none' }}><Trash2 size={16} /></button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
                {selectedBattalionCompanies.length === 0 && <div style={{ textAlign: 'center', color: '#8E8E93' }}>אין פלוגות בגדוד זה</div>}
              </div>
            </>
          )}
        </div>

      </div>
    </div>
  );
};

export default CompanyManager;
