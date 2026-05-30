import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Save, Plus, X, List, MapPin, AlignRight, HelpCircle, CheckCircle2, Trash2 } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import { doc, getDoc, setDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { syncLimudiyaStories } from '../../utils/sync';

interface GlossaryItem {
  word: string;
  meaning: string;
}

interface Question {
  text: string;
  options: string[];
  correctAnswer: number;
}

const StoryEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isNew = id === 'new';
  const defaultLimudiyaId = searchParams.get('limudiyaId') || '';

  const [title, setTitle] = useState('');
  const [reference, setReference] = useState('');
  const [text, setText] = useState('');
  const [summary, setSummary] = useState('');
  const [background, setBackground] = useState('');
  const [extensions, setExtensions] = useState('');
  const [limudiyaId, setLimudiyaId] = useState(defaultLimudiyaId);
  const [order, setOrder] = useState(0);
  const [glossary, setGlossary] = useState<GlossaryItem[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [mapLocation, setMapLocation] = useState({ lat: 31.5, lng: 35.0, name: '' });
  
  const [limudiyot, setLimudiyot] = useState<{id: string, title: string}[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [initialLimudiyaId, setInitialLimudiyaId] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      // 1. Fetch available limudiyot for the dropdown
      const lSnap = await getDocs(collection(db, 'limudiyot'));
      setLimudiyot(lSnap.docs.map(doc => ({ id: doc.id, title: doc.data().title })));

      // 2. Fetch story data if editing
      if (!isNew && id) {
        const sSnap = await getDoc(doc(db, 'stories', id));
        if (sSnap.exists()) {
          const data = sSnap.data();
          setTitle(data.title || '');
          setReference(data.reference || '');
          setText(data.text || '');
          setSummary(data.summary || '');
          setBackground(data.background || '');
          setExtensions(data.extensions || '');
          setLimudiyaId(data.limudiyaId || '');
          setInitialLimudiyaId(data.limudiyaId || '');
          setOrder(data.order || 0);
          setGlossary(data.glossary || []);
          setQuestions(data.questions || []);
          setMapLocation(data.mapLocation || { lat: 31.5, lng: 35.0, name: '' });
        }
      }
      setLoading(false);
    };
    fetchData();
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
    if (!title || !limudiyaId) {
      alert('יש להזין כותרת ולבחור לימודית');
      return;
    }
    
    setSaving(true);
    setSaved(false);

    try {
      const storyData = {
        title,
        reference,
        text,
        summary,
        background,
        extensions,
        limudiyaId,
        order: Number(order),
        glossary,
        questions,
        mapLocation
      };

      const docRef = isNew ? doc(collection(db, 'stories')) : doc(db, 'stories', id!);
      await setDoc(docRef, storyData, { merge: true });
      
      // Update parent limudiya(s) with the new list of stories
      await syncLimudiyaStories(limudiyaId);
      
      // If the story was moved from another limudiya, sync the old one too
      if (initialLimudiyaId && initialLimudiyaId !== limudiyaId) {
        await syncLimudiyaStories(initialLimudiyaId);
      }
      
      setSaved(true);
      setSaving(false);
    } catch (error) {
      console.error("Save failed:", error);
      alert("שגיאה בשמירה.");
      setSaving(false);
    }
  };


  const handleDelete = async () => {
    if (isNew || !id) return;
    if (!window.confirm('האם אתה בטוח שברצונך למחוק סיפור זה?')) return;

    try {
      setSaving(true);
      await deleteDoc(doc(db, 'stories', id));
      await syncLimudiyaStories(limudiyaId);
      navigate('/admin/manage-content');
    } catch (error) {
      console.error("Delete failed:", error);
      alert("המחיקה נכשלה");
      setSaving(false);
    }
  };

  const handleAddGlossary = () => {
    setGlossary([...glossary, { word: '', meaning: '' }]);
  };

  const updateGlossary = (index: number, field: keyof GlossaryItem, value: string) => {
    const newGlossary = [...glossary];
    newGlossary[index][field] = value;
    setGlossary(newGlossary);
  };

  const removeGlossary = (index: number) => {
    setGlossary(glossary.filter((_, i) => i !== index));
  };

  const handleAddQuestion = () => {
    setQuestions([...questions, { text: '', options: ['', '', '', ''], correctAnswer: 0 }]);
  };

  const updateQuestion = (index: number, field: string, value: any) => {
    const newQuestions = [...questions];
    if (field === 'text') newQuestions[index].text = value;
    else if (field === 'correctAnswer') newQuestions[index].correctAnswer = Number(value);
    setQuestions(newQuestions);
  };

  const updateOption = (qIndex: number, oIndex: number, value: string) => {
    const newQuestions = [...questions];
    newQuestions[qIndex].options[oIndex] = value;
    setQuestions(newQuestions);
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  if (loading) return <div className="page-container"><PageHeader title="טוען..." /></div>;

  return (
    <div className="page-container">
      <PageHeader title={isNew ? 'יצירת סיפור' : 'עריכת סיפור'} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', paddingBottom: '100px' }}>
        {/* Core Info */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ borderBottom: '1px solid #EEE', paddingBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
             <AlignRight size={18} /> פרטי יסוד
          </h3>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 800 }}>כותרת</label>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} style={inputStyle} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 800 }}>מקור (רפרנס)</label>
              <input type="text" value={reference} onChange={(e) => setReference(e.target.value)} style={inputStyle} />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 800 }}>שיוך ללימודית</label>
            <select value={limudiyaId} onChange={(e) => setLimudiyaId(e.target.value)} style={inputStyle}>
              <option value="">בחר לימודית...</option>
              {limudiyot.map(l => <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
          </div>
        </section>

        {/* Text Content */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ borderBottom: '1px solid #EEE', paddingBottom: '8px' }}>תוכן הסיפור</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 800 }}>טקסט המקרא (כולל ניקוד)</label>
            <textarea value={text} onChange={(e) => setText(e.target.value)} style={{ ...inputStyle, minHeight: '150px' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 800 }}>פירוש תמציתי / סיכום</label>
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} style={{ ...inputStyle, minHeight: '80px' }} />
          </div>
        </section>

        {/* Tabs Content */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ borderBottom: '1px solid #EEE', paddingBottom: '8px' }}>תוכן מורחב</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 800 }}>רקע כללי</label>
            <textarea value={background} onChange={(e) => setBackground(e.target.value)} style={{ ...inputStyle, minHeight: '80px' }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 800 }}>הרחבות</label>
            <textarea value={extensions} onChange={(e) => setExtensions(e.target.value)} style={{ ...inputStyle, minHeight: '80px' }} />
          </div>
        </section>

        {/* Glossary */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #EEE', paddingBottom: '8px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><List size={18} /> ביאור מילים</h3>
            <button onClick={handleAddGlossary} style={{ color: 'var(--primary)', background: 'none', border: 'none', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Plus size={16} /> הוסף מילה
            </button>
          </div>
          {glossary.map((item, index) => (
            <div key={index} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <input 
                placeholder="מילה" 
                value={item.word} 
                onChange={(e) => updateGlossary(index, 'word', e.target.value)} 
                style={{ ...inputStyle, flex: 1 }} 
              />
              <input 
                placeholder="פירוש" 
                value={item.meaning} 
                onChange={(e) => updateGlossary(index, 'meaning', e.target.value)} 
                style={{ ...inputStyle, flex: 2 }} 
              />
              <button 
                onClick={() => removeGlossary(index)} 
                style={{ padding: '8px', color: '#DC2626', background: 'none', border: 'none' }}
              >
                <X size={20} />
              </button>
            </div>
          ))}
        </section>

        {/* Questions */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #EEE', paddingBottom: '8px' }}>
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <HelpCircle size={18} /> שאלות (חידון)
            </h3>
            <button onClick={handleAddQuestion} style={{ color: 'var(--primary)', background: 'none', border: 'none', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Plus size={16} /> הוסף שאלה
            </button>
          </div>
          {questions.map((q, qIndex) => (
            <div key={qIndex} style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px', backgroundColor: '#F9FAFB', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input 
                  placeholder="השאלה..." 
                  value={q.text} 
                  onChange={(e) => updateQuestion(qIndex, 'text', e.target.value)} 
                  style={{ ...inputStyle, flex: 1 }} 
                />
                <button onClick={() => removeQuestion(qIndex)} style={{ color: '#DC2626', background: 'none', border: 'none' }}><X size={20} /></button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                {q.options.map((opt, oIndex) => (
                  <div key={oIndex} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input 
                      type="radio" 
                      name={`correct-${qIndex}`} 
                      checked={q.correctAnswer === oIndex} 
                      onChange={() => updateQuestion(qIndex, 'correctAnswer', oIndex)} 
                    />
                    <input 
                      placeholder={`אופציה ${oIndex + 1}`} 
                      value={opt} 
                      onChange={(e) => updateOption(qIndex, oIndex, e.target.value)} 
                      style={inputStyle} 
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* Location */}
        <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ borderBottom: '1px solid #EEE', paddingBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={18} /> מיקום במפה
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '0.8rem', fontWeight: 800 }}>שם המקום</label>
            <input type="text" value={mapLocation.name} onChange={(e) => setMapLocation({...mapLocation, name: e.target.value})} style={inputStyle} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
             <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 800 }}>קו רוחב (Lat)</label>
                <input type="number" value={mapLocation.lat} onChange={(e) => setMapLocation({...mapLocation, lat: Number(e.target.value)})} style={inputStyle} />
             </div>
             <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 800 }}>קו אורך (Lng)</label>
                <input type="number" value={mapLocation.lng} onChange={(e) => setMapLocation({...mapLocation, lng: Number(e.target.value)})} style={inputStyle} />
             </div>
          </div>
        </section>

        {/* Actions */}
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
                שמור שינויים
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
            onClick={() => navigate(-1)} 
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

export default StoryEditor;
