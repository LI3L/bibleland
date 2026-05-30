import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Trash2, Plus, Clock, Calendar, Eye, EyeOff } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import type { Test, Question } from '../../types';

const TestEditor: React.FC = () => {
  const { id: limudiyaId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [test, setTest] = useState<Test>({
    id: limudiyaId!,
    limudiyaId: limudiyaId!,
    title: '',
    description: '',
    timeLimit: 15,
    releaseDate: '',
    isPublished: false,
    questions: []
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (limudiyaId) {
      const fetchTest = async () => {
        try {
          const docSnap = await getDoc(doc(db, 'tests', limudiyaId));
          if (docSnap.exists()) {
            setTest(docSnap.data() as Test);
          } else {
            // Fetch limudiya title if test doesn't exist
            const limudiyaSnap = await getDoc(doc(db, 'limudiyot', limudiyaId));
            if (limudiyaSnap.exists()) {
              setTest(prev => ({ ...prev, title: `מבחן: ${limudiyaSnap.data().title}` }));
            }
          }
        } catch (error) {
          console.error("Fetch failed:", error);
        } finally {
          setLoading(false);
        }
      };
      fetchTest();
    }
  }, [limudiyaId]);

  const handleSave = async () => {
    if (test.questions.length === 0) {
      alert('יש להוסיף לפחות שאלה אחת');
      return;
    }

    setSaving(true);
    try {
      await setDoc(doc(db, 'tests', limudiyaId!), test);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (error: any) {
      console.error("Save failed:", error);
      alert("שגיאה בשמירה: " + (error.message || error.toString()));
    } finally {
      setSaving(false);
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

  if (loading) return <div className="page-container">טוען...</div>;

  return (
    <div className="page-container">
      <PageHeader title="ניהול מבחן" />

      <div className="card" style={{ marginBottom: '24px' }}>
        <h3 style={{ marginBottom: '16px' }}>הגדרות מבחן</h3>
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
            <label style={labelStyle}>תאריך שחרור</label>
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
                ...buttonStyle,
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

      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h3 style={{ margin: 0 }}>שאלות ({test.questions.length})</h3>
          <button className="btn-primary" onClick={addQuestion} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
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
                    name={`q-${qIndex}`} 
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

      <div style={{ position: 'sticky', bottom: '24px', display: 'flex', gap: '12px' }}>
        <button 
          className="btn-primary" 
          onClick={handleSave} 
          disabled={saving}
          style={{ flex: 1, height: '48px', fontSize: '1.1rem' }}
        >
          {saving ? 'שומר...' : saved ? 'נשמר!' : 'שמור מבחן'}
        </button>
        <button 
          onClick={() => navigate('/admin/manage-content')}
          style={{ ...buttonStyle, backgroundColor: '#E5E7EB', color: '#374151' }}
        >
          חזור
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
  width: '100%',
  padding: '10px 12px',
  borderRadius: '8px',
  border: '1px solid #D1D5DB',
  fontSize: '1rem',
  boxSizing: 'border-box'
};

const buttonStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '10px 16px',
  borderRadius: '8px',
  border: 'none',
  cursor: 'pointer',
  fontWeight: 600
};

export default TestEditor;
