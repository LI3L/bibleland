import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Save, Trash2, CheckCircle2, Clock, Calendar, Eye, EyeOff, Plus } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { doc, getDoc, setDoc, deleteDoc, collection } from 'firebase/firestore';
import { db } from '../../firebase';
import type { Test, Question } from '../../types';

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
  
  const [test, setTest] = useState<Test>({
    id: id || '',
    limudiyaId: id || '',
    title: '',
    description: '',
    timeLimit: 15,
    releaseDate: '',
    isPublished: false,
    questions: []
  });

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!isNew && id) {
      const fetchData = async () => {
        const docSnap = await getDoc(doc(db, 'limudiyot', id));
        if (docSnap.exists()) {
          const data = docSnap.data();
          setTitle(data.title || '');
          setDescription(data.description || '');
          setIsLocked(data.isLocked || false);
          setShowDate(data.showDate || '');
          setUnlockDate(data.unlockDate || '');
          setOrder(data.order || 0);

          const testSnap = await getDoc(doc(db, 'tests', id));
          if (testSnap.exists()) {
            setTest(testSnap.data() as Test);
          } else {
            setTest(prev => ({ ...prev, title: `מבחן: ${data.title}` }));
          }
        }
        setLoading(false);
      };
      fetchData();
    }
  }, [id, isNew]);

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
      
      const testData = { ...test, id: docRef.id, limudiyaId: docRef.id };
      await setDoc(doc(db, 'tests', docRef.id), testData);
      
      setSaved(true);
      setSaving(false);
      
      if (isNew) {
        setTimeout(() => navigate(`/admin/edit-limudiya/${docRef.id}`), 500);
      } else {
        setTimeout(() => setSaved(false), 2000);
      }
    } catch (error) {
      console.error("Save failed:", error);
      alert("שגיאה בשמירה. נסה שוב.");
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!id || isNew) return;
    if (!window.confirm('האם אתה בטוח שברצונך למחוק לימודית זו ואת המבחן שלה?')) return;

    try {
      await deleteDoc(doc(db, 'limudiyot', id));
      await deleteDoc(doc(db, 'tests', id));
      navigate('/admin/manage-content');
    } catch (error) {
      console.error("Delete failed:", error);
      alert("שגיאה במחיקה.");
    }
  };

  const addQuestion = () => {
    const newQuestion: Question = {
      id: Math.random().toString(36).substr(2, 9),
      text: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0
    };
    setTest({ ...test, questions: [...test.questions, newQuestion] });
  };

  const updateQuestion = (index: number, updates: Partial<Question>) => {
    const newQuestions = [...test.questions];
    newQuestions[index] = { ...newQuestions[index], ...updates };
    setTest({ ...test, questions: newQuestions });
  };

  const deleteQuestion = (index: number) => {
    const newQuestions = test.questions.filter((_, i) => i !== index);
    setTest({ ...test, questions: newQuestions });
  };

  if (loading) return <div className="page-container"><PageHeader title="טוען..." /></div>;

  return (
    <div className="page-container">
      <PageHeader title={isNew ? 'יצירת לימודית' : 'עריכת לימודית'} />

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '24px' }}>
        <h3 style={{ borderBottom: '1px solid #EEE', paddingBottom: '8px' }}>הגדרות לימודית</h3>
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
      </div>

      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 style={{ borderBottom: '1px solid #EEE', paddingBottom: '8px', marginBottom: '16px' }}>הגדרות מבחן</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
          <div>
            <label style={labelStyle}>כותרת המבחן</label>
            <input 
              type="text" 
              value={test.title} 
              onChange={e => setTest({...test, title: e.target.value})} 
              style={inputStyle} 
            />
          </div>
          <div>
            <label style={labelStyle}>מגבלת זמן (דקות)</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Clock size={16} />
              <input 
                type="number" 
                value={test.timeLimit} 
                onChange={e => setTest({...test, timeLimit: parseInt(e.target.value)})} 
                style={inputStyle} 
              />
            </div>
          </div>
          <div>
            <label style={labelStyle}>תאריך שחרור מבחן</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={16} />
              <input 
                type="date" 
                value={test.releaseDate} 
                onChange={e => setTest({...test, releaseDate: e.target.value})} 
                style={inputStyle} 
              />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button 
              onClick={() => setTest({...test, isPublished: !test.isPublished})}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
                backgroundColor: test.isPublished ? '#10B981' : '#6B7280',
                color: 'white',
                width: '100%',
                justifyContent: 'center'
              }}
            >
              {test.isPublished ? <><Eye size={18} /> מפורסם</> : <><EyeOff size={18} /> טיוטה</>}
            </button>
          </div>
        </div>
        <div>
          <label style={labelStyle}>תיאור המבחן</label>
          <textarea 
            value={test.description} 
            onChange={e => setTest({...test, description: e.target.value})} 
            style={{ ...inputStyle, minHeight: '60px' }} 
          />
        </div>
      </div>

      <div style={{ marginBottom: '80px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0 }}>שאלות ({test.questions.length})</h3>
          <button className="btn-primary" onClick={addQuestion} style={{ display: 'flex', alignItems: 'center', gap: '8px', width: 'auto', padding: '10px 20px' }}>
            <Plus size={18} /> הוסף שאלה
          </button>
        </div>

        {test.questions.map((q, qIndex) => (
          <div key={q.id} className="card" style={{ marginBottom: '16px', position: 'relative' }}>
            <button 
              onClick={() => deleteQuestion(qIndex)}
              style={{ position: 'absolute', left: '16px', top: '16px', color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer' }}
            >
              <Trash2 size={18} />
            </button>
            <div style={{ marginBottom: '12px', paddingLeft: '40px' }}>
              <label style={labelStyle}>שאלה {qIndex + 1}</label>
              <input 
                type="text" 
                value={q.text} 
                onChange={e => updateQuestion(qIndex, { text: e.target.value })} 
                placeholder="הכנס את השאלה כאן..."
                style={inputStyle} 
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {q.options.map((opt, oIndex) => (
                <div key={oIndex} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input 
                    type="radio" 
                    name={`q-${q.id}`} 
                    checked={q.correctOptionIndex === oIndex} 
                    onChange={() => updateQuestion(qIndex, { correctOptionIndex: oIndex })}
                  />
                  <input 
                    type="text" 
                    value={opt} 
                    onChange={e => {
                      const newOptions = [...q.options];
                      newOptions[oIndex] = e.target.value;
                      updateQuestion(qIndex, { options: newOptions });
                    }} 
                    placeholder={`אופציה ${oIndex + 1}`}
                    style={{ ...inputStyle, flex: 1 }} 
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div style={{ 
        position: 'fixed', 
        bottom: '0', 
        left: '0', 
        right: '0', 
        backgroundColor: 'white', 
        padding: '20px', 
        boxShadow: '0 -4px 20px rgba(0,0,0,0.1)',
        display: 'flex',
        gap: '12px',
        zIndex: 100
      }}>
        <button 
          className="btn-primary" 
          onClick={handleSave} 
          disabled={saving || saved}
          style={{ 
            flex: 1, 
            backgroundColor: saved ? '#059669' : 'var(--primary)', 
            color: 'white', 
            margin: 0,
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
              שמור שינויים (לימודית + מבחן)
            </>
          )}
        </button>
        {!isNew && (
          <button 
              onClick={handleDelete}
              disabled={saving}
              style={{ 
                  padding: '12px', 
                  borderRadius: '16px', 
                  backgroundColor: '#FEE2E2', 
                  color: '#DC2626',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
              }}
          >
              <Trash2 size={24} />
          </button>
        )}
        <button 
          onClick={() => navigate('/admin/manage-content')} 
          style={{ 
            padding: '12px 24px', 
            borderRadius: '16px', 
            backgroundColor: '#F2F2F7', 
            color: '#3A3A3C',
            border: 'none',
            fontWeight: 700
          }}
        >
          ביטול
        </button>
      </div>
    </div>
  );
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  marginBottom: '4px',
  fontWeight: 700,
  fontSize: '0.9rem',
  color: '#4B5563'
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

