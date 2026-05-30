import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, addDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { Plus, Trash2, Edit2, Check, X, Users } from 'lucide-react';
import PageHeader from '../../components/PageHeader';

interface Company {
  id: string;
  name: string;
  rank?: number;
  averageScore?: number;
  completionRate?: number;
  fillingsCount?: number;
  successRate?: number;
}

const CompanyManager: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'companies'), orderBy('name', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Company));
      setCompanies(data);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAdd = async () => {
    if (!newName) return;
    try {
      await addDoc(collection(db, 'companies'), {
        name: newName,
        rank: companies.length + 1,
        averageScore: 0,
        completionRate: 0,
        fillingsCount: 0,
        successRate: 0
      });
      setNewName('');
      setIsAdding(false);
    } catch (error) {
      console.error("Add failed:", error);
    }
  };

  const handleUpdate = async (id: string) => {
    if (!editName) return;
    try {
      await updateDoc(doc(db, 'companies', id), { name: editName });
      setEditingId(null);
    } catch (error) {
      console.error("Update failed:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('האם אתה בטוח שברצונך למחוק פלוגה זו?')) return;
    try {
      await deleteDoc(doc(db, 'companies', id));
    } catch (error) {
      console.error("Delete failed:", error);
    }
  };

  return (
    <div className="page-container">
      <PageHeader title="ניהול פלוגות" />
      
      <div className="card" style={{ marginBottom: '24px' }}>
        {!isAdding ? (
          <button 
            onClick={() => setIsAdding(true)}
            className="btn-primary" 
            style={{ width: '100%', backgroundColor: 'var(--primary)', color: 'white', margin: 0 }}
          >
            <Plus size={20} />
            הוסף פלוגה חדשה
          </button>
        ) : (
          <div style={{ display: 'flex', gap: '12px' }}>
            <input 
              type="text" 
              value={newName} 
              onChange={(e) => setNewName(e.target.value)}
              placeholder="שם הפלוגה..."
              style={{ flex: 1, padding: '12px', borderRadius: '12px', border: '1px solid #E5E5EA' }}
              autoFocus
            />
            <button onClick={handleAdd} style={{ padding: '12px', backgroundColor: '#059669', color: 'white', borderRadius: '12px', border: 'none' }}>
              <Check size={20} />
            </button>
            <button onClick={() => setIsAdding(false)} style={{ padding: '12px', backgroundColor: '#F2F2F7', color: '#8E8E93', borderRadius: '12px', border: 'none' }}>
              <X size={20} />
            </button>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {companies.map(company => (
          <div key={company.id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px' }}>
            {editingId === company.id ? (
              <div style={{ display: 'flex', gap: '8px', flex: 1 }}>
                <input 
                  type="text" 
                  value={editName} 
                  onChange={(e) => setEditName(e.target.value)} 
                  style={{ flex: 1, padding: '8px', borderRadius: '8px', border: '1px solid #C16200' }}
                />
                <button onClick={() => handleUpdate(company.id)} style={{ color: '#059669', background: 'none', border: 'none' }}><Check size={20} /></button>
                <button onClick={() => setEditingId(null)} style={{ color: '#8E8E93', background: 'none', border: 'none' }}><X size={20} /></button>
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                  <div style={{ backgroundColor: '#FFF4E5', color: '#C16200', padding: '10px', borderRadius: '12px' }}>
                    <Users size={20} />
                  </div>
                  <span style={{ fontWeight: 800, fontSize: '1.1rem' }}>{company.name}</span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button 
                    onClick={() => { setEditingId(company.id); setEditName(company.name); }}
                    style={{ padding: '8px', color: '#8E8E93', background: 'none', border: 'none' }}
                  >
                    <Edit2 size={18} />
                  </button>
                  <button 
                    onClick={() => handleDelete(company.id)}
                    style={{ padding: '8px', color: '#DC2626', background: 'none', border: 'none' }}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
        {companies.length === 0 && !loading && (
          <div style={{ textAlign: 'center', padding: '40px', color: '#8E8E93' }}>אין פלוגות רשומות</div>
        )}
      </div>
    </div>
  );
};

export default CompanyManager;
