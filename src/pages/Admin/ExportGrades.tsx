import React, { useState, useEffect, useMemo } from 'react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import PageHeader from '../../components/PageHeader';
import { Download, FileSpreadsheet, Loader2 } from 'lucide-react';
import * as XLSX from 'xlsx';

interface Limudiya {
  id: string;
  title: string;
  order: number;
}

interface Submission {
  userId: string;
  userName: string;
  userEmail: string;
  companyName: string;
  companyId: string;
  machzor?: number;
  limudiyaId: string;
  score: number;
  timeTaken: number;
  timestamp: any;
}

const ExportGrades: React.FC = () => {
  const [limudiyot, setLimudiyot] = useState<Limudiya[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedMachzor, setSelectedMachzor] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        // Fetch limudiyot
        const limSnap = await getDocs(query(collection(db, 'limudiyot'), orderBy('order', 'asc')));
        const lims: Limudiya[] = limSnap.docs.map(doc => ({
          id: doc.id,
          title: doc.data().title || doc.id,
          order: doc.data().order || 0,
        }));
        setLimudiyot(lims);

        // Fetch users
        const usersSnap = await getDocs(collection(db, 'users'));
        const usersMap: Record<string, { name: string; email: string; companyName: string; companyId: string; machzor?: number }> = {};
        usersSnap.forEach(doc => {
          const d = doc.data();
          usersMap[doc.id] = {
            name: d.fullName || d.displayName || d.email || 'לא ידוע',
            email: d.email || '',
            companyName: d.companyName || '',
            companyId: d.companyId || '',
            machzor: typeof d.machzor === 'number' && Number.isInteger(d.machzor) ? d.machzor : undefined,
          };
        });
        // usersMap is used locally below to enrich submissions

        // Fetch all test submissions
        const subSnap = await getDocs(collection(db, 'testSubmissions'));
        const subs: Submission[] = subSnap.docs.map(doc => {
          const d = doc.data();
          const userInfo = usersMap[d.userId] || { name: '', email: '', companyName: '', companyId: '', machzor: undefined };
          const subMachzor = typeof d.machzor === 'number' && Number.isInteger(d.machzor) ? d.machzor : userInfo.machzor;
          return {
            userId: d.userId,
            userName: d.userName || userInfo.name || 'לא ידוע',
            userEmail: d.userEmail || userInfo.email || '',
            companyName: d.companyName || userInfo.companyName || '',
            companyId: d.companyId || userInfo.companyId || '',
            machzor: subMachzor,
            limudiyaId: d.limudiyaId || d.testId || '',
            score: d.score || 0,
            timeTaken: d.timeTaken || 0,
            timestamp: d.timestamp,
          };
        });
        setSubmissions(subs);
      } catch (e) {
        console.error('Error loading data:', e);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const machzorOptions = useMemo(() => {
    const distinct = new Set<number>();
    let hasMissing = false;
    submissions.forEach(s => {
      if (typeof s.machzor === 'number' && Number.isInteger(s.machzor)) distinct.add(s.machzor);
      else hasMissing = true;
    });
    const opts = [{ label: 'כל המחזורים', value: 'all' }];
    Array.from(distinct)
      .sort((a, b) => b - a)
      .forEach(m => opts.push({ label: `מחזור ${m}`, value: String(m) }));
    if (hasMissing) opts.push({ label: 'ללא מחזור', value: 'none' });
    return opts;
  }, [submissions]);

  const filteredSubmissions = useMemo(() => {
    if (selectedMachzor === 'all') return submissions;
    if (selectedMachzor === 'none') {
      return submissions.filter(s => typeof s.machzor !== 'number' || !Number.isInteger(s.machzor));
    }
    return submissions.filter(s => String(s.machzor) === selectedMachzor);
  }, [submissions, selectedMachzor]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const exportLimudiya = (lim: Limudiya) => {
    setExporting(lim.id);

    // Filter submissions for this limudiya, keep best score per user
    const limSubs = filteredSubmissions.filter(s => s.limudiyaId === lim.id);
    const bestPerUser: Record<string, Submission> = {};
    limSubs.forEach(s => {
      if (!bestPerUser[s.userId] || s.score > bestPerUser[s.userId].score) {
        bestPerUser[s.userId] = s;
      }
    });

    // Sort best→worst
    const sorted = Object.values(bestPerUser).sort((a, b) => b.score - a.score || a.timeTaken - b.timeTaken);

    const rows = sorted.map((s, i) => ({
      'דירוג': i + 1,
      'שם מלא': s.userName,
      'אימייל': s.userEmail,
      'פלוגה': s.companyName === 'מפקדה' ? '' : s.companyName,
      'מחזור': typeof s.machzor === 'number' ? s.machzor : 'ללא מחזור',
      'ציון': s.score,
      'זמן': formatTime(s.timeTaken),
      'תאריך הגשה': s.timestamp?.toDate ? s.timestamp.toDate().toLocaleDateString('he-IL') : '',
    }));

    const ws = XLSX.utils.json_to_sheet(rows, { skipHeader: false });

    // RTL column widths
    ws['!cols'] = [
      { wch: 8 },
      { wch: 22 },
      { wch: 28 },
      { wch: 16 },
      { wch: 12 },
      { wch: 10 },
      { wch: 10 },
      { wch: 16 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, lim.title.substring(0, 31));

    XLSX.writeFile(wb, `grades_${lim.title.replace(/[^a-zA-Z\u05D0-\u05EA0-9]/g, '_')}.xlsx`);
    setExporting(null);
  };

  const exportAll = () => {
    setExporting('all');

    const wb = XLSX.utils.book_new();

    limudiyot.forEach(lim => {
      const limSubs = filteredSubmissions.filter(s => s.limudiyaId === lim.id);
      const bestPerUser: Record<string, Submission> = {};
      limSubs.forEach(s => {
        if (!bestPerUser[s.userId] || s.score > bestPerUser[s.userId].score) {
          bestPerUser[s.userId] = s;
        }
      });

      const sorted = Object.values(bestPerUser).sort((a, b) => b.score - a.score || a.timeTaken - b.timeTaken);

      const rows = sorted.map((s, i) => ({
        'דירוג': i + 1,
        'שם מלא': s.userName,
        'אימייל': s.userEmail,
        'פלוגה': s.companyName === 'מפקדה' ? '' : s.companyName,
        'מחזור': typeof s.machzor === 'number' ? s.machzor : 'ללא מחזור',
        'ציון': s.score,
        'זמן': formatTime(s.timeTaken),
        'תאריך הגשה': s.timestamp?.toDate ? s.timestamp.toDate().toLocaleDateString('he-IL') : '',
      }));

      if (rows.length === 0) {
        rows.push({ 'דירוג': '', 'שם מלא': 'אין הגשות', 'אימייל': '', 'פלוגה': '', 'מחזור': '', 'ציון': '', 'זמן': '', 'תאריך הגשה': '' } as any);
      }

      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [{ wch: 8 }, { wch: 22 }, { wch: 28 }, { wch: 16 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 16 }];
      XLSX.utils.book_append_sheet(wb, ws, lim.title.substring(0, 31));
    });

    XLSX.writeFile(wb, 'grades_all_limudiyot.xlsx');
    setExporting(null);
  };

  if (loading) {
    return (
      <div className="page-container">
        <PageHeader title="ייצוא ציונים" />
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '60px', color: '#8E8E93' }}>
          <Loader2 size={32} style={{ animation: 'spin 1s linear infinite' }} />
          <span style={{ marginRight: '12px' }}>טוען נתונים...</span>
        </div>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div className="page-container">
      <PageHeader title="ייצוא ציונים לאקסל" />

      {/* Machzor Filter */}
      <div className="card" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
        <label htmlFor="export-machzor-filter" style={{ fontWeight: 800, fontSize: '0.95rem', color: '#1C1C1E' }}>
          סינון לפי מחזור:
        </label>
        <select
          id="export-machzor-filter"
          value={selectedMachzor}
          onChange={(e) => setSelectedMachzor(e.target.value)}
          style={{
            padding: '10px 14px',
            borderRadius: '12px',
            border: '1px solid #E5E5EA',
            backgroundColor: '#FFFFFF',
            fontSize: '0.95rem',
            fontWeight: 700,
            color: '#1C1C1E',
            minWidth: '180px',
          }}
        >
          {machzorOptions.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* Export All Button */}
      <div className="card" style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ backgroundColor: '#F0FDF4', color: '#059669', padding: '12px', borderRadius: '14px', display: 'flex' }}>
          <FileSpreadsheet size={28} />
        </div>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1.1rem' }}>ייצוא כל הלימודיות</h3>
          <p style={{ margin: 0, fontSize: '0.875rem', color: '#8E8E93' }}>קובץ אקסל אחד עם גיליון נפרד לכל לימודית</p>
        </div>
        <button
          onClick={exportAll}
          disabled={exporting === 'all'}
          style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            backgroundColor: '#059669', color: 'white',
            padding: '12px 20px', borderRadius: '14px',
            border: 'none', fontWeight: 800, cursor: 'pointer',
            fontSize: '0.95rem', opacity: exporting === 'all' ? 0.6 : 1
          }}
        >
          {exporting === 'all' ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <Download size={18} />}
          ייצא הכל
        </button>
      </div>

      {/* Per-Limudiya Export */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {limudiyot.map(lim => {
          const count = filteredSubmissions.filter(s => s.limudiyaId === lim.id).length;
          const uniqueUsers = new Set(filteredSubmissions.filter(s => s.limudiyaId === lim.id).map(s => s.userId)).size;
          return (
            <div key={lim.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px 20px' }}>
              <div style={{ backgroundColor: '#FFF4E5', color: '#C16200', padding: '10px', borderRadius: '12px', display: 'flex' }}>
                <FileSpreadsheet size={22} />
              </div>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1rem' }}>{lim.title}</h3>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#8E8E93' }}>
                  {uniqueUsers} משתתפים • {count} הגשות
                </p>
              </div>
              <button
                onClick={() => exportLimudiya(lim)}
                disabled={exporting === lim.id}
                style={{
                  display: 'flex', alignItems: 'center', gap: '6px',
                  backgroundColor: '#FFF4E5', color: '#C16200',
                  padding: '10px 16px', borderRadius: '12px',
                  border: '1px solid #C1620030', fontWeight: 800, cursor: 'pointer',
                  fontSize: '0.875rem', opacity: exporting === lim.id ? 0.6 : 1
                }}
              >
                {exporting === lim.id
                  ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
                  : <Download size={16} />
                }
                ייצא
              </button>
            </div>
          );
        })}
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default ExportGrades;
