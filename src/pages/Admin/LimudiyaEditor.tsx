import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, Trash2, CheckCircle2, ListChecks } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { doc, getDoc, setDoc, deleteDoc, collection } from 'firebase/firestore';
import { db } from '../../firebase';

const LimudiyaEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isNew = id === 'new';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [showDate, setShowDate] = useState('');
  const [unlockDate, setUnlockDate] = useState('');
  const [order, setOrder] = useState(0);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isNew && id) {
      const fetchLimudiya = async () => {
        const docSnap = await getDoc(doc(db, 'limudiyot', id));
        if (docSnap.exists()) {
          const data = docSnap.data();
          setTitle(data.title || '');
          setDescription(data.description || '');
          setIsLocked(data.isLocked || false);
          setShowDate(data.showDate || '');
          setUnlockDate(data.unlockDate || '');
          setOrder(data.order || 0);
        }
        setLoading(false);
      };
      fetchLimudiya();
    }
  }, [id, isNew]);

  // Handle auto-redirect when saved
  useEffect(() => {
    if (saved) {
      const timer = setTimeout(() => {
        navigate('/admin/manage-content');
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [saved, navigate]);

  const handleSave = async () => {
    if (!title) {
        alert('יש להזין כותרת');
        return;
    }
    
    setSaving(true);
    setSaved(false);

    try {
      const limudiyaData = {
        title,
        description,
        isLocked,
        showDate,
        unlockDate,
        order: Number(order)
      };

      const docRef = isNew ? doc(collection(db, 'limudiyot')) : doc(db, 'limudiyot', id!);
      await setDoc(docRef, limudiyaData, { merge: true });
      
      setSaved(true);
      setSaving(false);
    } catch (error) {
      console.error("Save failed:", error);
      alert("שגיאה בשמירה. נסה שוב.");
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || isNew) return;
    if (!window.confirm('האם אתה בטוח שברצונך למחוק לימודית זו? כל הסיפורים המשויכים אליה יישארו ללא שיוך.')) return;

    try {
      await deleteDoc(doc(db, 'limudiyot', id));
      navigate('/limudiyot');
    } catch (error) {
      console.error("Delete failed:", error);
      alert("שגיאה במחיקה.");
    }
  };

  if (loading) return <div className="page-container"><PageHeader title="טוען..." /></div>;

  return (
    <div className="page-container">
      <PageHeader title={isNew ? 'יצירת לימודית' : 'עריכת לימודית'} />

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 800, color: 'var(--text-main)' }}>כותרת הלימודית</label>
          <input 
            type="text" 
            value={title} 
            onChange={(e) => setTitle(e.target.value)}
            placeholder="למשל: מיקרו-לימודית ראשונה"
            style={inputStyle}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <label style={{ fontWeight: 800, color: 'var(--text-main)' }}>תיאור קצר</label>
          <textarea 
            value={description} 
            onChange={(e) => setDescription(e.target.value)}
            placeholder="תיאור הלימודית המופיע ברשימה..."
            style={{
              ...inputStyle,
              minHeight: '80px',
              resize: 'vertical'
            }}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontWeight: 800, color: 'var(--text-main)' }}>תאריך הצגה (Release)</label>
            <input 
              type="date" 
              value={showDate} 
              onChange={(e) => setShowDate(e.target.value)}
              style={inputStyle}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <label style={{ fontWeight: 800, color: 'var(--text-main)' }}>תאריך פתיחה (Unlock)</label>
            <input 
              type="date" 
              value={unlockDate} 
              onChange={(e) => setUnlockDate(e.target.value)}
              style={inputStyle}
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <input 
              type="checkbox" 
              id="isLocked" 
              checked={isLocked} 
              onChange={(e) => setIsLocked(e.target.checked)} 
              style={{ width: '20px', height: '20px' }}
            />
            <label htmlFor="isLocked" style={{ fontWeight: 700 }}>לימודית נעולה ידנית (לא תהיה גישה למשתמשים)</label>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '100px' }}>
          <label style={{ fontWeight: 800, color: 'var(--text-main)' }}>סדר (Order)</label>
          <input 
            type="number" 
            value={order} 
            onChange={(e) => setOrder(Number(e.target.value))}
            style={inputStyle}
          />
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
          <button 
            className="btn-primary" 
            onClick={handleSave} 
            disabled={saving || saved}
            style={{ 
              flex: 1, 
              backgroundColor: saved ? '#059669' : 'var(--primary)', 
              color: 'white',
              transition: 'all 0.3s ease'
            }}
          >
            {saved ? (
              <>
                <CheckCircle2 size={20} />
                נשמר בהצלחה
              </>
            ) : saving ? (
              'שומר...'
            ) : (
              <>
                <Save size={20} />
                שמור
              </>
            )}
          </button>
          {!isNew && (
            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                onClick={() => navigate(`/admin/edit-test/${id}`)}
                className="btn-secondary"
                style={{ 
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  borderRadius: '12px',
                  border: '1px solid var(--primary)',
                  color: 'var(--primary)',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  fontWeight: 700
                }}
              >
                <ListChecks size={20} />
                ניהול מבחן
              </button>
              <button 
                  onClick={handleDelete}
                  style={{ 
                      padding: '12px', 
                      borderRadius: '12px', 
                      backgroundColor: '#FEE2E2', 
                      color: '#DC2626',
                      border: 'none',
                      cursor: 'pointer'
                  }}
              >
                  <Trash2 size={24} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const inputStyle: React.CSSProperties = {
  padding: '12px 16px',
  borderRadius: '12px',
  border: '1px solid var(--border-color)',
  fontSize: '1rem',
  outline: 'none',
  width: '100%',
  boxSizing: 'border-box'
};

export default LimudiyaEditor;
