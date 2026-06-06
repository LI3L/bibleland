import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase';
import { collection, query, where, getDocs, doc, setDoc, serverTimestamp, updateDoc, onSnapshot } from 'firebase/firestore';
import type { NavigationGroup, NavigationResult } from '../../../types';
import { Download } from 'lucide-react';

interface Props {
  eventId: string;
  eventStatus?: string;
}

const NavigationResults: React.FC<Props> = ({ eventId, eventStatus }) => {
  const [results, setResults] = useState<NavigationResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribeGroups: (() => void) | undefined;

    const setupLiveListener = async () => {
      try {
        const bSnap = await getDocs(query(collection(db, 'battalions')));
        const bMap = new Map<string, string>();
        bSnap.forEach(doc => {
          bMap.set(doc.id, doc.data().name);
        });

        const q = query(collection(db, 'navigationGroups'), where('eventId', '==', eventId));
        unsubscribeGroups = onSnapshot(q, (snapshot) => {
          const groups = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as NavigationGroup));
          
          const companyMap = new Map<string, {
            companyId: string;
            companyName: string;
            battalionId: string;
            battalionName: string;
            totalTime: number;
            totalScore: number;
            finishedCount: number;
            totalCount: number;
          }>();

          for (const t of groups) {
            if (!companyMap.has(t.companyId)) {
              const batName = t.battalionId ? (bMap.get(t.battalionId) || 'לא ידוע') : 'לא ידוע';
              companyMap.set(t.companyId, {
                companyId: t.companyId,
                companyName: t.companyName,
                battalionId: t.battalionId || '',
                battalionName: `גדוד ${batName}`,
                totalTime: 0,
                totalScore: 0,
                finishedCount: 0,
                totalCount: 0
              });
            }
            
            const cData = companyMap.get(t.companyId)!;
            cData.totalCount++;
            
            const correctAnswersCount = t.answers ? t.answers.filter(a => a.isCorrect).length : 0;
            const totalQuestionsCount = t.answers ? t.answers.length : 0;
            const currentScore = totalQuestionsCount > 0 ? (correctAnswersCount / totalQuestionsCount) * 100 : 0;

            cData.totalScore += currentScore;
            
            if (t.status === 'finished') {
              cData.finishedCount++;
              cData.totalTime += (t.elapsedSeconds || 0);
            }
          }

          const companyResults = Array.from(companyMap.values()).map(cData => ({
            companyId: cData.companyId,
            companyName: cData.companyName,
            battalionId: cData.battalionId,
            battalionName: cData.battalionName,
            avgTimeSeconds: cData.finishedCount > 0 ? cData.totalTime / cData.finishedCount : 0,
            avgScorePercent: cData.totalCount > 0 ? cData.totalScore / cData.totalCount : 0,
            groupCount: cData.totalCount,
            finishedGroups: cData.finishedCount
          })).sort((a, b) => b.avgScorePercent - a.avgScorePercent);

          setResults({
            id: eventId,
            eventId,
            companyResults,
            calculatedAt: serverTimestamp()
          } as NavigationResult);
          
          setLoading(false);
        });
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };

    setupLiveListener();
    return () => { if (unsubscribeGroups) unsubscribeGroups(); };
  }, [eventId]);

  const handleFinishEvent = async () => {
    const confirmText = window.prompt('האם אתה בטוח שברצונך לסיים את אירוע הניווט? (כל הקבוצות ייעצרו ויחושבו תוצאות).\n\nהקלד "סיום" כדי לאשר:');
    if (confirmText !== 'סיום') {
      if (confirmText !== null) alert('הפעולה בוטלה. לא הוקלדה המילה "סיום".');
      return;
    }
    
    setLoading(true);
    try {
      const q = query(collection(db, 'navigationGroups'), where('eventId', '==', eventId), where('status', '==', 'running'));
      const snap = await getDocs(q);
      const now = Date.now();
      
      for (const tDoc of snap.docs) {
        const data = tDoc.data() as NavigationGroup;
        const startMillis = data.startTime?.toMillis ? data.startTime.toMillis() : (data.startTime?.seconds || 0) * 1000;
        const elapsed = startMillis ? Math.floor((now - startMillis) / 1000) : 0;
        await updateDoc(doc(db, 'navigationGroups', tDoc.id), { status: 'finished', endTime: serverTimestamp(), elapsedSeconds: elapsed });
      }
      
      const eventRef = doc(db, 'navigationEvents', eventId);
      await updateDoc(eventRef, { status: 'finished', finishedAt: serverTimestamp() });
      
      if (results) {
        await setDoc(doc(db, 'navigationResults', eventId), {
          eventId: results.eventId,
          companyResults: results.companyResults,
          calculatedAt: serverTimestamp()
        });
      }
      alert('האירוע הסתיים בהצלחה!');
    } catch (error) {
      console.error(error);
      let errMsg = '';
      if (error instanceof Error) errMsg = error.message;
      alert(`שגיאה בסיום האירוע: ${errMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = Math.floor(seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const exportToCSV = () => {
    if (!results || results.companyResults.length === 0) return;
    const BOM = "\uFEFF";
    const header = "מיקום,גדוד,פלוגה,ציון ממוצע (0-100),זמן ממוצע,אחוז סיום\n";
    const rows = results.companyResults.map((c, index) => {
      const position = index + 1;
      const batName = `"${c.battalionName || ''}"`;
      const compName = `"${c.companyName || ''}"`;
      const score = Math.round(c.avgScorePercent);
      const time = `"${formatTime(c.avgTimeSeconds)}"`;
      const finishRatio = `="${c.finishedGroups}/${c.groupCount}"`;
      return `${position},${batName},${compName},${score},${time},${finishRatio}`;
    }).join("\n");
    const csvContent = BOM + header + rows;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `navigation_results_${eventId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) return <div>מחשב תוצאות בזמן אמת...</div>;
  if (!results || results.companyResults.length === 0) return <div>אין תוצאות להצגה או שעדיין לא הוזנקו קבוצות.</div>;

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h2 style={{ margin: 0 }}>תוצאות ניווט ממוצעות לפי פלוגה</h2>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button onClick={exportToCSV} style={{ backgroundColor: '#10B981', color: 'white', padding: '8px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 'bold' }}>
            <Download size={18} /> ייצוא לאקסל
          </button>
          {eventStatus !== 'finished' && (
            <button onClick={handleFinishEvent} style={{ backgroundColor: 'transparent', color: '#DC2626', padding: '8px 16px', borderRadius: '6px', border: '1px solid #DC2626', cursor: 'pointer', fontWeight: 'bold' }}>
              סיים אירוע (סופי)
            </button>
          )}
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right' }}>
          <thead>
            <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '2px solid #E5E7EB' }}>
              <th style={{ padding: '12px', fontWeight: 'bold' }}>מיקום</th>
              <th style={{ padding: '12px', fontWeight: 'bold' }}>גדוד</th>
              <th style={{ padding: '12px', fontWeight: 'bold' }}>פלוגה</th>
              <th style={{ padding: '12px', fontWeight: 'bold' }}>ציון ממוצע (0-100)</th>
              <th style={{ padding: '12px', fontWeight: 'bold' }}>זמן ממוצע (למסיימים)</th>
              <th style={{ padding: '12px', fontWeight: 'bold' }}>אחוז סיום</th>
            </tr>
          </thead>
          <tbody>
            {results.companyResults.map((company, index) => (
              <tr key={company.companyId} style={{ borderBottom: '1px solid #E5E7EB' }}>
                <td style={{ padding: '16px 12px', fontWeight: index === 0 ? 'bold' : 'normal', color: index === 0 ? '#D97706' : 'inherit' }}>
                  {index + 1} {index === 0 && '🏆'}
                </td>
                <td style={{ padding: '16px 12px' }}>{company.battalionName || '-'}</td>
                <td style={{ padding: '16px 12px', fontWeight: 'bold' }}>{company.companyName}</td>
                <td style={{ padding: '16px 12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '100px', height: '8px', backgroundColor: '#F3F4F6', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${company.avgScorePercent}%`, height: '100%', backgroundColor: company.avgScorePercent > 80 ? '#10B981' : company.avgScorePercent > 50 ? '#F59E0B' : '#EF4444' }}></div>
                    </div>
                    {Math.round(company.avgScorePercent)}%
                  </div>
                </td>
                <td style={{ padding: '16px 12px', fontVariantNumeric: 'tabular-nums' }}>
                  {company.avgTimeSeconds > 0 ? formatTime(company.avgTimeSeconds) : '-'}
                </td>
                <td style={{ padding: '16px 12px' }}>
                  {company.finishedGroups} / {company.groupCount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default NavigationResults;
