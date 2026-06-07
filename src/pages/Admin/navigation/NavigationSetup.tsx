import React, { useState, useEffect, useRef } from 'react';
import { db } from '../../../firebase';
import { doc, collection, addDoc, updateDoc, getDoc, deleteDoc } from 'firebase/firestore';
import type { NavigationEvent, NavigationRoute, NavigationWaypoint, NavigationQuestion } from '../../../types';
import { Trash2, GripVertical, Plus, Edit2, X, Check, ChevronDown, ChevronUp, Eye } from 'lucide-react';
import NavigationPreview from './NavigationPreview';


// ─── Reusable Custom Dropdown ───────────────────────────────────────────────
const CustomDropdown = ({
  value,
  options,
  onChange,
  placeholder = 'בחר...',
}: {
  value: string;
  options: { label: string; value: string }[];
  onChange: (val: string) => void;
  placeholder?: string;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const selectedLabel = options.find(o => o.value === value)?.label;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setIsOpen(false);
    };
    if (isOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen]);

  return (
    <div ref={ref} style={{ position: 'relative', width: '100%' }}>
      <button
        type="button"
        onClick={() => setIsOpen(v => !v)}
        style={{
          width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '10px 14px', borderRadius: '10px', border: '1px solid #E5E5EA',
          backgroundColor: '#FFFFFF', cursor: 'pointer', fontSize: '0.9rem', color: '#1C1C1E',
          fontFamily: 'inherit', textAlign: 'right', gap: '8px'
        }}
      >
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {selectedLabel ?? placeholder}
        </span>
        {isOpen ? <ChevronUp size={16} color="#8E8E93" style={{ flexShrink: 0 }} /> : <ChevronDown size={16} color="#8E8E93" style={{ flexShrink: 0 }} />}
      </button>

      {isOpen && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 6px)', left: 0, right: 0,
          backgroundColor: '#FFFFFF', borderRadius: '10px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)', border: '1px solid #E5E5EA',
          zIndex: 100, maxHeight: '220px', overflowY: 'auto'
        }}>
          {options.map(opt => (
            <div
              key={opt.value}
              onMouseDown={(e) => { e.preventDefault(); onChange(opt.value); setIsOpen(false); }}
              style={{
                padding: '10px 14px', cursor: 'pointer',
                backgroundColor: value === opt.value ? '#F2F2F7' : '#FFFFFF',
                borderBottom: '1px solid #F2F2F7',
                fontWeight: value === opt.value ? 700 : 400,
                fontSize: '0.875rem'
              }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#F2F2F7'; }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = value === opt.value ? '#F2F2F7' : '#FFFFFF'; }}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
// ────────────────────────────────────────────────────────────────────────────

interface Props {
  eventId: string;
}

const PRESET_COLORS = [
  { value: '#2563EB', label: 'כחול' },
  { value: '#DC2626', label: 'אדום' },
  { value: '#059669', label: 'ירוק' },
  { value: '#D97706', label: 'צהוב' },
  { value: '#7C3AED', label: 'סגול' },
  { value: '#EA580C', label: 'כתום' },
];

const NavigationSetup: React.FC<Props> = ({ eventId }) => {
  const [eventData, setEventData] = useState<NavigationEvent | null>(null);
  const [questions, setQuestions] = useState<NavigationQuestion[]>([]);
  const [waypoints, setWaypoints] = useState<NavigationWaypoint[]>([]);
  const [activeTab, setActiveTab] = useState<'routes'|'waypoints'|'questions'>('questions');

  // Route Form
  const [newRouteLabel, setNewRouteLabel] = useState('');
  const [newRouteColor, setNewRouteColor] = useState(PRESET_COLORS[0].value);
  const [addingRoute, setAddingRoute] = useState(false);
  const [editingRouteId, setEditingRouteId] = useState<string | null>(null);
  const [editRouteLabel, setEditRouteLabel] = useState('');
  const [editRouteColor, setEditRouteColor] = useState('');

  // Waypoint Form
  const [waypointNumber, setWaypointNumber] = useState('');
  const [password, setPassword] = useState('');
  const [addingWaypoint, setAddingWaypoint] = useState(false);
  const [editingWaypointId, setEditingWaypointId] = useState<string | null>(null);
  const [editWaypointNumber, setEditWaypointNumber] = useState('');
  const [editWaypointPassword, setEditWaypointPassword] = useState('');

  // Question Form
  const [questionText, setQuestionText] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [addingQuestion, setAddingQuestion] = useState(false);
  
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [editQuestionText, setEditQuestionText] = useState('');
  const [editOptions, setEditOptions] = useState(['', '', '', '']);
  const [editCorrectIndex, setEditCorrectIndex] = useState(0);
  const [editQuestionPosition, setEditQuestionPosition] = useState(0);

  // Preview States
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [previewRoute, setPreviewRoute] = useState<NavigationRoute | null>(null);

  // Drag and drop state
  const [draggedItem, setDraggedItem] = useState<{ type: string; id?: string; routeId?: string; index: number } | null>(null);
  const [activeRouteId, setActiveRouteId] = useState<string | null>(null);
  const [selectedWaypointToAdd, setSelectedWaypointToAdd] = useState<string>('');

  useEffect(() => {
    fetchEvent();
  }, [eventId]);

  const fetchEvent = async () => {
    const docRef = doc(db, 'navigationEvents', eventId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const raw = docSnap.data();
      let routes = raw.routes || [];
      const questionIds = raw.questionIds || [];
      const waypointIds = raw.waypointIds || [];
      
      const data = { id: docSnap.id, ...raw, routes, questionIds, waypointIds } as unknown as NavigationEvent;
      setEventData(data);

      // Load all questions in parallel
      const questionPromises = questionIds.map(async (qid: string) => {
        const qDoc = await getDoc(doc(db, 'navigationQuestions', qid));
        if (qDoc.exists()) {
          return { id: qDoc.id, ...qDoc.data() } as NavigationQuestion;
        }
        return null;
      });

      // Load all waypoints in parallel
      const waypointPromises = waypointIds.map(async (wid: string) => {
        const wDoc = await getDoc(doc(db, 'navigationWaypoints', wid));
        if (wDoc.exists()) {
          return { id: wDoc.id, ...wDoc.data() } as NavigationWaypoint;
        }
        return null;
      });

      const [loadedQs, loadedWs] = await Promise.all([
        Promise.all(questionPromises),
        Promise.all(waypointPromises)
      ]);

      setQuestions(loadedQs.filter((q): q is NavigationQuestion => q !== null));
      setWaypoints(loadedWs.filter((w): w is NavigationWaypoint => w !== null));
    }
  };

  // --- Questions ---
  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventData || !questionText || options.some(o => !o)) return;
    setAddingQuestion(true);
    try {
      const qRef = await addDoc(collection(db, 'navigationQuestions'), {
        eventId, text: questionText, options, correctOptionIndex: correctIndex
      });
      const newQuestionIds = [...(eventData.questionIds || []), qRef.id];
      await updateDoc(doc(db, 'navigationEvents', eventId), { questionIds: newQuestionIds });
      setEventData({ ...eventData, questionIds: newQuestionIds });
      setQuestions([...questions, { id: qRef.id, eventId, text: questionText, options, correctOptionIndex: correctIndex }]);
      setQuestionText(''); setOptions(['', '', '', '']); setCorrectIndex(0);
    } catch (err) {
      console.error(err); alert('שגיאה בהוספת שאלה');
    } finally {
      setAddingQuestion(false);
    }
  };

  const handleEditQuestionSave = async (qId: string) => {
    if (!editQuestionText || editOptions.some(o => !o) || !eventData) return;
    try {
      await updateDoc(doc(db, 'navigationQuestions', qId), {
        text: editQuestionText, options: editOptions, correctOptionIndex: editCorrectIndex
      });
      
      // Reorder if position changed
      const currentIndex = eventData.questionIds.indexOf(qId);
      const newIndex = editQuestionPosition;
      let newQuestionIds = [...eventData.questionIds];
      let newQs = [...questions];
      
      if (currentIndex !== newIndex) {
        newQuestionIds.splice(currentIndex, 1);
        newQuestionIds.splice(newIndex, 0, qId);
        newQs.splice(currentIndex, 1);
        const updatedQ = { ...questions[currentIndex], text: editQuestionText, options: editOptions, correctOptionIndex: editCorrectIndex };
        newQs.splice(newIndex, 0, updatedQ);
        await updateDoc(doc(db, 'navigationEvents', eventId), { questionIds: newQuestionIds });
        setEventData({ ...eventData, questionIds: newQuestionIds });
        setQuestions(newQs);
      } else {
        setQuestions(questions.map(q => q.id === qId ? { ...q, text: editQuestionText, options: editOptions, correctOptionIndex: editCorrectIndex } : q));
      }
      setEditingQuestionId(null);
    } catch (err) {
      console.error(err); alert('שגיאה בעדכון השאלה');
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!eventData) return;
    if (!window.confirm('למחוק שאלה זו?')) return;
    const newQuestionIds = eventData.questionIds.filter(id => id !== qId);
    await updateDoc(doc(db, 'navigationEvents', eventId), { questionIds: newQuestionIds });
    await deleteDoc(doc(db, 'navigationQuestions', qId));
    setEventData({ ...eventData, questionIds: newQuestionIds });
    setQuestions(questions.filter(q => q.id !== qId));
  };

  // --- Waypoints ---
  const handleAddWaypoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventData || !waypointNumber || !password) return;
    setAddingWaypoint(true);
    try {
      const wpData = { eventId, number: parseInt(waypointNumber), password };
      const wpRef = await addDoc(collection(db, 'navigationWaypoints'), wpData);
      const newWaypointIds = [...(eventData.waypointIds || []), wpRef.id];
      await updateDoc(doc(db, 'navigationEvents', eventId), { waypointIds: newWaypointIds });
      setEventData({ ...eventData, waypointIds: newWaypointIds });
      setWaypoints([...waypoints, { id: wpRef.id, ...wpData }]);
      setWaypointNumber(''); setPassword('');
    } catch (err) {
      console.error(err); alert('שגיאה בהוספת נקודה');
    } finally {
      setAddingWaypoint(false);
    }
  };

  const handleEditWaypointSave = async (wpId: string) => {
    if (!editWaypointNumber || !editWaypointPassword) return;
    try {
      const num = parseInt(editWaypointNumber);
      await updateDoc(doc(db, 'navigationWaypoints', wpId), { number: num, password: editWaypointPassword });
      setWaypoints(waypoints.map(w => w.id === wpId ? { ...w, number: num, password: editWaypointPassword } : w));
      setEditingWaypointId(null);
    } catch (err) {
      console.error(err); alert('שגיאה בעדכון הנקודה');
    }
  };

  const handleDeleteWaypoint = async (wpId: string) => {
    if (!eventData) return;
    if (!window.confirm('למחוק נקודה זו ממאגר הנקודות? זה ימחק אותה גם ממסלולים שמשתמשים בה.')) return;
    const newWaypointIds = eventData.waypointIds.filter(id => id !== wpId);
    const newRoutes = eventData.routes.map(r => ({
      ...r, waypointIds: r.waypointIds.filter(id => id !== wpId)
    }));
    await updateDoc(doc(db, 'navigationEvents', eventId), { waypointIds: newWaypointIds, routes: newRoutes });
    await deleteDoc(doc(db, 'navigationWaypoints', wpId));
    setEventData({ ...eventData, waypointIds: newWaypointIds, routes: newRoutes });
    setWaypoints(waypoints.filter(w => w.id !== wpId));
  };

  // --- Routes ---
  const handleAddRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRouteLabel || !eventData) return;
    setAddingRoute(true);
    try {
      const newRoute: NavigationRoute = {
        id: crypto.randomUUID(), color: newRouteColor, colorLabel: newRouteLabel, waypointIds: []
      };
      const newRoutes = [...(eventData.routes || []), newRoute];
      await updateDoc(doc(db, 'navigationEvents', eventId), { routes: newRoutes });
      setEventData({ ...eventData, routes: newRoutes });
      setNewRouteLabel('');
    } catch (error) {
      console.error(error); alert('שגיאה ביצירת מסלול');
    } finally {
      setAddingRoute(false);
    }
  };

  const handleEditRouteSave = async (routeId: string) => {
    if (!eventData || !editRouteLabel) return;
    try {
      const newRoutes = eventData.routes.map(r => r.id === routeId ? { ...r, colorLabel: editRouteLabel, color: editRouteColor } : r);
      await updateDoc(doc(db, 'navigationEvents', eventId), { routes: newRoutes });
      setEventData({ ...eventData, routes: newRoutes });
      setEditingRouteId(null);
    } catch (err) {
      console.error(err); alert('שגיאה בעדכון מסלול');
    }
  };

  const handleDeleteRoute = async (routeId: string) => {
    if (!eventData) return;
    if (!window.confirm('מחק מסלול?')) return;
    const newRoutes = eventData.routes.filter(r => r.id !== routeId);
    await updateDoc(doc(db, 'navigationEvents', eventId), { routes: newRoutes });
    setEventData({ ...eventData, routes: newRoutes });
  };

  const handleAddWaypointToRoute = async (routeId: string) => {
    if (!eventData || !selectedWaypointToAdd) return;
    const routeIndex = eventData.routes.findIndex(r => r.id === routeId);
    const newRoutes = [...eventData.routes];
    newRoutes[routeIndex].waypointIds.push(selectedWaypointToAdd);
    await updateDoc(doc(db, 'navigationEvents', eventId), { routes: newRoutes });
    setEventData({ ...eventData, routes: newRoutes });
    setSelectedWaypointToAdd(''); setActiveRouteId(null);
  };

  const handleRemoveWaypointFromRoute = async (routeId: string, wpIndex: number) => {
    if (!eventData) return;
    const routeIndex = eventData.routes.findIndex(r => r.id === routeId);
    const newRoutes = [...eventData.routes];
    newRoutes[routeIndex].waypointIds.splice(wpIndex, 1);
    await updateDoc(doc(db, 'navigationEvents', eventId), { routes: newRoutes });
    setEventData({ ...eventData, routes: newRoutes });
  };

  // Drag Drop logic
  const onDragStart = (e: React.DragEvent, type: string, index: number, routeId?: string) => {
    e.stopPropagation();
    setDraggedItem({ type, index, routeId });
    e.dataTransfer.effectAllowed = 'move';
  };
  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); };
  const onDragEnd = () => { setDraggedItem(null); };
  const onDrop = async (e: React.DragEvent, type: string, targetIndex: number, routeId?: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!draggedItem || !eventData || draggedItem.type !== type) return;

    if (type === 'question') {
      const newIds = [...eventData.questionIds];
      const [moved] = newIds.splice(draggedItem.index, 1);
      newIds.splice(targetIndex, 0, moved);
      await updateDoc(doc(db, 'navigationEvents', eventId), { questionIds: newIds });
      setEventData({ ...eventData, questionIds: newIds });
      const newQs = [...questions]; const [mQ] = newQs.splice(draggedItem.index, 1); newQs.splice(targetIndex, 0, mQ);
      setQuestions(newQs);
    } 
    else if (type === 'waypoint') {
      const newIds = [...eventData.waypointIds];
      const [moved] = newIds.splice(draggedItem.index, 1);
      newIds.splice(targetIndex, 0, moved);
      await updateDoc(doc(db, 'navigationEvents', eventId), { waypointIds: newIds });
      setEventData({ ...eventData, waypointIds: newIds });
      const newWs = [...waypoints]; const [mW] = newWs.splice(draggedItem.index, 1); newWs.splice(targetIndex, 0, mW);
      setWaypoints(newWs);
    }
    else if (type === 'route-waypoint' && draggedItem.routeId === routeId) {
      const rIdx = eventData.routes.findIndex(r => r.id === routeId);
      const newRoutes = [...eventData.routes];
      const wps = [...newRoutes[rIdx].waypointIds];
      const [moved] = wps.splice(draggedItem.index, 1);
      wps.splice(targetIndex, 0, moved);
      newRoutes[rIdx].waypointIds = wps;
      await updateDoc(doc(db, 'navigationEvents', eventId), { routes: newRoutes });
      setEventData({ ...eventData, routes: newRoutes });
    }
    setDraggedItem(null);
  };

  if (!eventData) return <div>טוען...</div>;

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1px solid #E5E7EB', paddingBottom: '12px' }}>
        <button onClick={() => setActiveTab('questions')} style={{ padding: '8px 16px', border: 'none', background: activeTab === 'questions' ? '#7C3AED' : 'transparent', color: activeTab === 'questions' ? 'white' : '#4B5563', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>1. שאלות ({questions.length})</button>
        <button onClick={() => setActiveTab('waypoints')} style={{ padding: '8px 16px', border: 'none', background: activeTab === 'waypoints' ? '#7C3AED' : 'transparent', color: activeTab === 'waypoints' ? 'white' : '#4B5563', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>2. תחנות (נ"צ) ({waypoints.length})</button>
        <button onClick={() => setActiveTab('routes')} style={{ padding: '8px 16px', border: 'none', background: activeTab === 'routes' ? '#7C3AED' : 'transparent', color: activeTab === 'routes' ? 'white' : '#4B5563', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>3. מסלולים ({eventData.routes.length})</button>
      </div>

      {activeTab === 'questions' && (
        <div>
          <div style={{ marginBottom: '32px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
            <h3 style={{ margin: '0 0 16px 0' }}>הוספת שאלה (לפי סדר התחנות)</h3>
            <p style={{ fontSize: '0.875rem', color: '#6B7280', marginBottom: '16px' }}>
              השאלות יופיעו לפי הסדר הזה בכל מסלול. שאלה ראשונה בתחנה הראשונה, שאלה שנייה בתחנה השנייה וכו'.
            </p>
            <form onSubmit={handleAddQuestion} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <input 
                type="text" value={questionText} onChange={e => setQuestionText(e.target.value)}
                placeholder="שאלת ניווט" required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #D1D5DB' }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {options.map((opt, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input type="radio" name="correct_global" checked={correctIndex === idx} onChange={() => setCorrectIndex(idx)} />
                    <input type="text" value={opt} onChange={e => { const n = [...options]; n[idx] = e.target.value; setOptions(n); }} placeholder={`תשובה ${idx + 1}`} required style={{ flex: 1, padding: '8px', borderRadius: '8px', border: '1px solid #D1D5DB' }} />
                  </div>
                ))}
              </div>
              <button type="submit" disabled={addingQuestion} style={{ padding: '10px 24px', backgroundColor: '#7C3AED', color: 'white', borderRadius: '8px', border: 'none', fontWeight: 'bold', cursor: 'pointer', width: 'fit-content' }}>
                {addingQuestion ? 'שומר...' : 'הוסף שאלה'}
              </button>
            </form>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {questions.map((q, idx) => (
              <div
                key={q.id}
                draggable={editingQuestionId !== q.id}
                onDragStart={(e) => onDragStart(e, 'question', idx)}
                onDragEnd={onDragEnd}
                onDragOver={onDragOver}
                onDrop={(e) => onDrop(e, 'question', idx)}
                style={{ padding: '12px', backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '8px' }}
              >
                {editingQuestionId === q.id ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <label style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 'bold', whiteSpace: 'nowrap' }}>תחנה מספר:</label>
                      <div style={{ flex: 1 }}>
                        <CustomDropdown
                          value={editQuestionPosition.toString()}
                          onChange={v => setEditQuestionPosition(parseInt(v))}
                          options={questions.map((_, posIdx) => ({ label: (posIdx + 1).toString(), value: posIdx.toString() }))}
                        />
                      </div>
                    </div>
                    <input type="text" value={editQuestionText} onChange={e => setEditQuestionText(e.target.value)} style={{ padding: '8px', borderRadius: '6px', border: '1px solid #D1D5DB', width: '100%' }} />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {editOptions.map((opt, oIdx) => (
                        <div key={oIdx} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input type="radio" name={`edit_correct_${q.id}`} checked={editCorrectIndex === oIdx} onChange={() => setEditCorrectIndex(oIdx)} />
                          <input type="text" value={opt} onChange={e => { const n = [...editOptions]; n[oIdx] = e.target.value; setEditOptions(n); }} style={{ flex: 1, padding: '6px', borderRadius: '6px', border: '1px solid #D1D5DB' }} />
                        </div>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleEditQuestionSave(q.id)} style={{ background: '#10B981', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}><Check size={16} /> שמור</button>
                      <button onClick={() => setEditingQuestionId(null)} style={{ background: 'transparent', color: '#6B7280', border: '1px solid #D1D5DB', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}><X size={16} /> ביטול</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'grab' }}>
                    <GripVertical size={20} color="#9CA3AF" />
                    <div style={{ fontWeight: 'bold', minWidth: '24px' }}>{idx + 1}.</div>
                    <div style={{ flex: 1 }}>{q.text}</div>
                    <button onClick={() => { setEditingQuestionId(q.id); setEditQuestionText(q.text); setEditOptions([...q.options]); setEditCorrectIndex(q.correctOptionIndex); setEditQuestionPosition(idx); }} style={{ background: 'none', border: 'none', color: '#3B82F6', cursor: 'pointer' }}><Edit2 size={18} /></button>
                    <button onClick={() => handleDeleteQuestion(q.id)} style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer' }}><Trash2 size={18} /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'waypoints' && (
        <div>
          <div style={{ marginBottom: '32px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
            <h3 style={{ margin: '0 0 16px 0' }}>הוספת נקודת ציון (נ"צ) למאגר</h3>
            <form onSubmit={handleAddWaypoint} style={{ display: 'flex', gap: '12px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: 'bold' }}>מספר נ"צ</label>
                <input type="number" value={waypointNumber} onChange={e => setWaypointNumber(e.target.value)} required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #D1D5DB' }} />
              </div>
              <div style={{ flex: 1, minWidth: '200px' }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: 'bold' }}>סיסמה בתחנה</label>
                <input type="text" value={password} onChange={e => setPassword(e.target.value)} required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #D1D5DB' }} />
              </div>
              <button type="submit" disabled={addingWaypoint} style={{ padding: '10px 24px', backgroundColor: '#7C3AED', color: 'white', borderRadius: '8px', border: 'none', fontWeight: 'bold', cursor: 'pointer', height: '42px' }}>
                {addingWaypoint ? 'שומר...' : 'הוסף נ"צ'}
              </button>
            </form>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {waypoints.map((wp, idx) => (
              <div key={wp.id} style={{ padding: '12px', backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '8px' }}>
                {editingWaypointId === wp.id ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span>נ"צ:</span>
                      <input type="number" value={editWaypointNumber} onChange={e => setEditWaypointNumber(e.target.value)} style={{ padding: '6px', borderRadius: '6px', border: '1px solid #D1D5DB', width: '100px' }} />
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <span>סיסמה:</span>
                      <input type="text" value={editWaypointPassword} onChange={e => setEditWaypointPassword(e.target.value)} style={{ padding: '6px', borderRadius: '6px', border: '1px solid #D1D5DB' }} />
                    </div>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button onClick={() => handleEditWaypointSave(wp.id)} style={{ background: '#10B981', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}><Check size={16} /></button>
                      <button onClick={() => setEditingWaypointId(null)} style={{ background: 'transparent', color: '#6B7280', border: '1px solid #D1D5DB', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}><X size={16} /></button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ fontWeight: 'bold', minWidth: '24px' }}>{idx + 1}.</div>
                    <div style={{ flex: 1, display: 'flex', gap: '24px' }}>
                      <div>נ"צ: <strong>{wp.number}</strong></div>
                      <div>סיסמה: <strong>{wp.password}</strong></div>
                    </div>
                    <button onClick={() => { setEditingWaypointId(wp.id); setEditWaypointNumber(wp.number.toString()); setEditWaypointPassword(wp.password); }} style={{ background: 'none', border: 'none', color: '#3B82F6', cursor: 'pointer' }}><Edit2 size={18} /></button>
                    <button onClick={() => handleDeleteWaypoint(wp.id)} style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer' }}><Trash2 size={18} /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'routes' && (
        <div>
          <div style={{ marginBottom: '32px', padding: '20px', backgroundColor: '#F9FAFB', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
            <h3 style={{ margin: '0 0 16px 0' }}>הוספת מסלול חדש</h3>
            <form onSubmit={handleAddRoute} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: 'bold' }}>שם המסלול (לדוגמה: "נמר" או "כחול")</label>
                <input type="text" value={newRouteLabel} onChange={e => setNewRouteLabel(e.target.value)} required style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #D1D5DB', boxSizing: 'border-box' }} />
              </div>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '250px' }}>
                  <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.875rem', fontWeight: 'bold' }}>צבע ייצוגי</label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {PRESET_COLORS.map(c => (
                      <button key={c.value} type="button" onClick={() => setNewRouteColor(c.value)} style={{ width: '36px', height: '36px', borderRadius: '50%', border: newRouteColor === c.value ? '3px solid #111827' : '2px solid transparent', backgroundColor: c.value, cursor: 'pointer', padding: 0 }} title={c.label} />
                    ))}
                  </div>
                </div>
                <button type="submit" disabled={addingRoute || !newRouteLabel} style={{ padding: '10px 24px', backgroundColor: '#7C3AED', color: 'white', borderRadius: '8px', border: 'none', fontWeight: 'bold', cursor: 'pointer', height: '42px', minWidth: '120px' }}>
                  {addingRoute ? 'מוסיף...' : 'הוסף מסלול'}
                </button>
              </div>
            </form>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {eventData.routes.map(route => (
              <div key={route.id} style={{ border: `2px solid ${route.color}40`, borderRadius: '12px' }}>
                <div style={{ backgroundColor: `${route.color}10`, padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${route.color}30`, borderTopLeftRadius: '10px', borderTopRightRadius: '10px' }}>
                  {editingRouteId === route.id ? (
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', flex: 1 }}>
                      <input type="text" value={editRouteLabel} onChange={e => setEditRouteLabel(e.target.value)} style={{ padding: '6px', borderRadius: '6px', border: '1px solid #D1D5DB' }} />
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {PRESET_COLORS.map(c => (
                          <button key={c.value} type="button" onClick={() => setEditRouteColor(c.value)} style={{ width: '24px', height: '24px', borderRadius: '50%', border: editRouteColor === c.value ? '2px solid #111827' : '1px solid transparent', backgroundColor: c.value, cursor: 'pointer', padding: 0 }} />
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', marginRight: 'auto' }}>
                        <button onClick={() => handleEditRouteSave(route.id)} style={{ background: '#10B981', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}><Check size={16} /></button>
                        <button onClick={() => setEditingRouteId(null)} style={{ background: 'white', color: '#6B7280', border: '1px solid #D1D5DB', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}><X size={16} /></button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '20px', height: '20px', borderRadius: '50%', backgroundColor: route.color }}></div>
                        <h3 style={{ margin: 0, color: route.color }}>מסלול {route.colorLabel}</h3>
                        <span style={{ backgroundColor: 'white', padding: '4px 8px', borderRadius: '12px', fontSize: '0.875rem', fontWeight: 'bold' }}>{route.waypointIds.length} נקודות</span>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button 
                          onClick={() => {
                            setPreviewRoute(route);
                            setIsPreviewOpen(true);
                          }} 
                          style={{ background: 'none', border: 'none', color: '#10B981', cursor: 'pointer' }}
                          title="תצוגה מקדימה למסלול (סימולציה)"
                        >
                          <Eye size={18} />
                        </button>
                        <button onClick={() => { setEditingRouteId(route.id); setEditRouteLabel(route.colorLabel); setEditRouteColor(route.color); }} style={{ background: 'none', border: 'none', color: '#3B82F6', cursor: 'pointer' }}><Edit2 size={16} /></button>
                        <button onClick={() => handleDeleteRoute(route.id)} style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer' }}><Trash2 size={16} /></button>
                      </div>
                    </>
                  )}
                </div>

                <div style={{ padding: '16px' }}>
                  {route.waypointIds.length === 0 ? (
                    <p style={{ color: '#6B7280', textAlign: 'center', margin: '20px 0' }}>אין נקודות במסלול זה.</p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {route.waypointIds.map((wpId, idx) => {
                        const wp = waypoints.find(w => w.id === wpId);
                        const q = questions[idx];
                        return (
                          <div
                            key={`${wpId}-${idx}`}
                            draggable
                            onDragStart={(e) => onDragStart(e, 'route-waypoint', idx, route.id)}
                            onDragEnd={onDragEnd}
                            onDragOver={onDragOver}
                            onDrop={(e) => onDrop(e, 'route-waypoint', idx, route.id)}
                            style={{ display: 'flex', alignItems: 'flex-start', padding: '12px', backgroundColor: 'white', border: '1px solid #E5E7EB', borderRadius: '8px', gap: '10px', cursor: 'grab' }}
                          >
                            <GripVertical size={18} color="#9CA3AF" style={{ flexShrink: 0, marginTop: '2px' }} />
                            <div style={{ fontWeight: 'bold', minWidth: '20px', color: '#6B7280', fontSize: '0.875rem', marginTop: '2px' }}>{idx + 1}.</div>
                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
                                <span>נ"צ: <strong>{wp?.number ?? 'חסר'}</strong></span>
                                <span>סיסמה: <strong>{wp?.password ?? 'חסר'}</strong></span>
                              </div>
                              {q && <div style={{ color: '#059669', fontSize: '0.8rem' }}>שאלה: {q.text}</div>}
                              {!q && <div style={{ color: '#EF4444', fontSize: '0.8rem' }}>⚠ אין שאלה מוגדרת לשלב זה</div>}
                            </div>
                            <button onClick={() => handleRemoveWaypointFromRoute(route.id, idx)} style={{ background: 'none', border: 'none', color: '#DC2626', cursor: 'pointer', flexShrink: 0, padding: '2px' }}><Trash2 size={16} /></button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeRouteId === route.id ? (
                    <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <CustomDropdown
                        value={selectedWaypointToAdd}
                        onChange={v => setSelectedWaypointToAdd(v)}
                        placeholder="בחר נ&quot;צ מהמאגר..."
                        options={waypoints.filter(w => !route.waypointIds.includes(w.id)).map(w => ({
                          label: `נ"צ ${w.number} — סיסמה: ${w.password}`,
                          value: w.id
                        }))}
                      />
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => handleAddWaypointToRoute(route.id)}
                          disabled={!selectedWaypointToAdd}
                          style={{ flex: 1, padding: '10px', backgroundColor: selectedWaypointToAdd ? '#059669' : '#D1D5DB', color: 'white', borderRadius: '8px', border: 'none', fontWeight: 'bold', cursor: selectedWaypointToAdd ? 'pointer' : 'default', transition: 'background 0.2s' }}
                        >
                          הוסף נ"צ למסלול
                        </button>
                        <button
                          onClick={() => setActiveRouteId(null)}
                          style={{ padding: '10px 16px', backgroundColor: 'transparent', color: '#6B7280', borderRadius: '8px', border: '1px solid #D1D5DB', cursor: 'pointer' }}
                        >
                          ביטול
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => setActiveRouteId(route.id)} style={{ marginTop: '16px', display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 16px', backgroundColor: '#F3F4F6', color: '#4B5563', borderRadius: '8px', border: '1px dashed #9CA3AF', cursor: 'pointer', width: '100%', justifyContent: 'center', fontWeight: 'bold' }}>
                      <Plus size={18} /> הוסף נ"צ למסלול זה
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {previewRoute && (
        <NavigationPreview
          isOpen={isPreviewOpen}
          onClose={() => {
            setIsPreviewOpen(false);
            setPreviewRoute(null);
          }}
          route={previewRoute}
          waypoints={waypoints}
          questions={questions}
        />
      )}
    </div>
  );
};

export default NavigationSetup;
