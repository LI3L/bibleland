import React, { useState, useEffect, useMemo } from 'react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import PageHeader from '../../components/PageHeader';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Users, CheckCircle, TrendingUp, Award, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

interface Unit {
  id: string;
  name: string;
  type: 'battalion' | 'company';
  battalionId?: string;
}

interface Submission {
  userId: string;
  userName: string;
  score: number;
  timeTaken: number;
  battalionId: string;
  companyId: string;
  timestamp: any;
}

const CommanderDashboard: React.FC = () => {
  const [units, setUnits] = useState<Unit[]>([]);
  const [selectedUnitId, setSelectedUnitId] = useState<string>('all');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [usersMap, setUsersMap] = useState<Record<string, { name: string, battalionId: string, companyId: string }>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch battalions
        const batSnap = await getDocs(collection(db, 'battalions'));
        const batList: Unit[] = [];
        batSnap.forEach(doc => {
          if (!doc.data().isDeleted) {
            batList.push({ id: doc.id, name: `גדוד ${doc.data().name}`, type: 'battalion' });
          }
        });

        // Fetch companies
        const compSnap = await getDocs(collection(db, 'companies'));
        const compList: Unit[] = [];
        compSnap.forEach(doc => {
          if (!doc.data().isDeleted) {
            compList.push({ 
              id: doc.id, 
              name: `פלוגה ${doc.data().name}`, 
              type: 'company',
              battalionId: doc.data().battalionId 
            });
          }
        });

        const allUnits = [...batList, ...compList];
        setUnits(allUnits);

        // Fetch users
        const uSnap = await getDocs(collection(db, 'users'));
        const uMap: Record<string, { name: string, battalionId: string, companyId: string }> = {};
        uSnap.forEach(doc => {
          const d = doc.data();
          uMap[doc.id] = {
            name: d.fullName || d.email || 'לא ידוע',
            battalionId: d.battalionId || '',
            companyId: d.companyId || ''
          };
        });
        setUsersMap(uMap);

        // Fetch submissions
        const subSnap = await getDocs(query(collection(db, 'testSubmissions'), orderBy('timestamp', 'asc')));
        const subs: Submission[] = subSnap.docs.map(doc => {
          const d = doc.data();
          const u = uMap[d.userId] || { name: d.userName || 'אנונימי', battalionId: '', companyId: d.companyId || '' };
          return {
            userId: d.userId,
            userName: u.name,
            score: d.score || 0,
            timeTaken: d.timeTaken || 0,
            battalionId: u.battalionId,
            companyId: u.companyId,
            timestamp: d.timestamp
          };
        });
        setSubmissions(subs);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const selectedUnit = useMemo(() => units.find(u => u.id === selectedUnitId), [units, selectedUnitId]);

  const dashboardData = useMemo(() => {
    if (!selectedUnit) return null;

    // Filter submissions based on unit
    const filteredSubs = submissions.filter(s => {
      if (selectedUnit.type === 'battalion') {
        return s.battalionId === selectedUnit.id;
      }
      return s.companyId === selectedUnit.id;
    });

    // Calculate KPIs
    const totalSubmissions = filteredSubs.length;
    const passedSubs = filteredSubs.filter(s => s.score >= 60).length;
    const successRate = totalSubmissions > 0 ? Math.round((passedSubs / totalSubmissions) * 100) : 0;
    const avgScore = totalSubmissions > 0 ? Math.round(filteredSubs.reduce((acc, s) => acc + s.score, 0) / totalSubmissions) : 0;

    // Users in unit
    const usersInUnit = Object.keys(usersMap).filter(uid => {
      if (selectedUnit.type === 'battalion') return usersMap[uid].battalionId === selectedUnit.id;
      return usersMap[uid].companyId === selectedUnit.id;
    });
    const totalUsers = usersInUnit.length;

    // Chart Data (Submissions per day)
    const chartMap: Record<string, number> = {};
    filteredSubs.forEach(s => {
      if (s.timestamp && s.timestamp.toDate) {
        const dateStr = s.timestamp.toDate().toLocaleDateString('he-IL', { day: '2-digit', month: '2-digit' });
        chartMap[dateStr] = (chartMap[dateStr] || 0) + 1;
      }
    });
    const chartData = Object.entries(chartMap).map(([date, count]) => ({ date, count }));

    // Top Users
    const userBestSubs: Record<string, Submission> = {};
    filteredSubs.forEach(s => {
      if (!userBestSubs[s.userId] || s.score > userBestSubs[s.userId].score) {
        userBestSubs[s.userId] = s;
      }
    });
    const topUsers = Object.values(userBestSubs)
      .sort((a, b) => b.score - a.score || a.timeTaken - b.timeTaken)
      .slice(0, 10);

    return { totalSubmissions, successRate, avgScore, totalUsers, chartData, topUsers };
  }, [selectedUnit, submissions, usersMap]);

  const globalStats = useMemo(() => {
    if (selectedUnitId !== 'all') return null;

    const batStats: Record<string, { name: string, count: number }> = {};
    const compStats: Record<string, { name: string, battalionName: string, count: number }> = {};

    units.filter(u => u.type === 'battalion').forEach(b => {
      batStats[b.id] = { name: b.name, count: 0 };
    });

    units.filter(u => u.type === 'company').forEach(c => {
      const batName = units.find(b => b.id === c.battalionId)?.name || 'ללא גדוד';
      compStats[c.id] = { name: c.name, battalionName: batName, count: 0 };
    });

    Object.values(usersMap).forEach(u => {
      if (u.battalionId && batStats[u.battalionId]) {
        batStats[u.battalionId].count += 1;
      }
      if (u.companyId && compStats[u.companyId]) {
        compStats[u.companyId].count += 1;
      }
    });

    return {
      battalions: Object.values(batStats).sort((a, b) => b.count - a.count),
      companies: Object.values(compStats).sort((a, b) => b.count - a.count),
      totalUsers: Object.keys(usersMap).length
    };
  }, [selectedUnitId, units, usersMap]);

  const exportToExcel = () => {
    if (!globalStats) return;
    const workbook = XLSX.utils.book_new();

    // Sheet 1: All Users
    const usersData = Object.values(usersMap).map((u) => {
      const batName = units.find(un => un.id === u.battalionId)?.name || '';
      const compName = units.find(un => un.id === u.companyId)?.name || '';
      return {
        'שם משתמש': u.name,
        'גדוד': batName,
        'פלוגה': compName
      };
    });
    const wsUsers = XLSX.utils.json_to_sheet(usersData);
    XLSX.utils.book_append_sheet(workbook, wsUsers, "משתמשים");

    // Sheet 2: Battalion Stats
    const batData = globalStats.battalions.map(b => ({
      'גדוד': b.name,
      'רשומים': b.count
    }));
    const wsBat = XLSX.utils.json_to_sheet(batData);
    XLSX.utils.book_append_sheet(workbook, wsBat, "סיכום גדודים");

    // Sheet 3: Company Stats
    const compData = globalStats.companies.map(c => ({
      'פלוגה': c.name,
      'גדוד שיוך': c.battalionName,
      'רשומים': c.count
    }));
    const wsComp = XLSX.utils.json_to_sheet(compData);
    XLSX.utils.book_append_sheet(workbook, wsComp, "סיכום פלוגות");

    // Fix RTL direction for all sheets
    [wsUsers, wsBat, wsComp].forEach(ws => {
      if (!ws['!views']) ws['!views'] = [];
      ws['!views'].push({ rightToLeft: true });
    });

    XLSX.writeFile(workbook, "סטטיסטיקות_רישום_ארץ_התנך.xlsx");
  };

  if (loading) {
    return (
      <div className="page-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <div style={{ width: '48px', height: '48px', borderRadius: '50%', border: '4px solid #F2F2F7', borderTopColor: '#007AFF', animation: 'spin 0.8s linear infinite' }} />
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return (
    <div className="page-container" style={{ paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <PageHeader title="דשבורד מפקדים" />
      
      <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>בחר יחידה להצגה</h3>
        <select 
          value={selectedUnitId} 
          onChange={(e) => setSelectedUnitId(e.target.value)}
          className="auth-input"
          style={{ width: '100%', maxWidth: '400px', cursor: 'pointer' }}
        >
          <option value="all">כלל צה״ל (כל היחידות)</option>
          <optgroup label="גדודים">
            {units.filter(u => u.type === 'battalion').map(u => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </optgroup>
          <optgroup label="פלוגות">
            {units.filter(u => u.type === 'company').map(u => {
              const bat = units.find(b => b.id === u.battalionId);
              return (
                <option key={u.id} value={u.id}>{u.name} {bat ? `(${bat.name})` : ''}</option>
              );
            })}
          </optgroup>
        </select>
      </div>

      {selectedUnitId === 'all' && globalStats && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F8F9FA', padding: '16px 24px', borderRadius: '16px' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#1C1C1E' }}>סטטיסטיקות רישום</h2>
              <p style={{ margin: 0, color: '#8E8E93', fontSize: '0.9rem', marginTop: '4px' }}>סה״כ רשומים במערכת: <span style={{ fontWeight: 800, color: '#007AFF' }}>{globalStats.totalUsers}</span></p>
            </div>
            <button 
              onClick={exportToExcel}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '10px 16px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#34C759',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.9rem',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(52, 199, 89, 0.3)'
              }}
            >
              <Download size={18} />
              ייצא נתונים לאקסל
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, borderBottom: '2px solid #F2F2F7', paddingBottom: '12px', marginBottom: '16px' }}>חלוקה לפי גדודים</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {globalStats.battalions.map(b => (
                  <div key={b.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700 }}>{b.name}</span>
                    <span style={{ backgroundColor: '#F2F2F7', padding: '4px 12px', borderRadius: '12px', fontWeight: 800, color: '#007AFF' }}>{b.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card" style={{ padding: '20px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, borderBottom: '2px solid #F2F2F7', paddingBottom: '12px', marginBottom: '16px' }}>חלוקה לפי פלוגות</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '400px', overflowY: 'auto', paddingRight: '8px' }}>
                {globalStats.companies.map(c => (
                  <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #F2F2F7', paddingBottom: '8px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 700 }}>{c.name}</span>
                      <span style={{ fontSize: '0.75rem', color: '#8E8E93' }}>{c.battalionName}</span>
                    </div>
                    <span style={{ backgroundColor: '#F2F2F7', padding: '4px 12px', borderRadius: '12px', fontWeight: 800, color: '#007AFF' }}>{c.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedUnitId !== 'all' && dashboardData && (
        <>
          {/* KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '16px' }}>
            <div className="card" style={{ padding: '20px', textAlign: 'center', backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }}>
              <Users size={28} color="#3B82F6" style={{ margin: '0 auto 8px' }} />
              <div style={{ fontSize: '2rem', fontWeight: 900, color: '#1E3A8A' }}>{dashboardData.totalUsers}</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#3B82F6' }}>חיילים רשומים</div>
            </div>
            
            <div className="card" style={{ padding: '20px', textAlign: 'center', backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }}>
              <CheckCircle size={28} color="#22C55E" style={{ margin: '0 auto 8px' }} />
              <div style={{ fontSize: '2rem', fontWeight: 900, color: '#14532D' }}>{dashboardData.successRate}%</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#22C55E' }}>אחוז מעבר</div>
            </div>

            <div className="card" style={{ padding: '20px', textAlign: 'center', backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }}>
              <Award size={28} color="#F59E0B" style={{ margin: '0 auto 8px' }} />
              <div style={{ fontSize: '2rem', fontWeight: 900, color: '#78350F' }}>{dashboardData.avgScore}</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#F59E0B' }}>ממוצע ציונים</div>
            </div>

            <div className="card" style={{ padding: '20px', textAlign: 'center', backgroundColor: '#F3E8FF', borderColor: '#E9D5FF' }}>
              <TrendingUp size={28} color="#A855F7" style={{ margin: '0 auto 8px' }} />
              <div style={{ fontSize: '2rem', fontWeight: 900, color: '#581C87' }}>{dashboardData.totalSubmissions}</div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#A855F7' }}>מבחנים שהוגשו</div>
            </div>
          </div>

          {/* Chart */}
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 900, marginBottom: '24px' }}>הגשות לאורך זמן</h3>
            {dashboardData.chartData.length > 0 ? (
              <div style={{ width: '100%', height: '300px' }} dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dashboardData.chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E5EA" />
                    <XAxis dataKey="date" tick={{ fill: '#8E8E93', fontSize: 12, fontWeight: 700 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#8E8E93', fontSize: 12, fontWeight: 700 }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip cursor={{ fill: '#F2F2F7' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Bar dataKey="count" fill="#007AFF" radius={[4, 4, 0, 0]} name="מבחנים" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: '#8E8E93', padding: '40px 0' }}>אין נתוני הגשות ליחידה זו.</p>
            )}
          </div>

          {/* Top Users */}
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 900, marginBottom: '20px' }}>מצטייני היחידה (Top 10)</h3>
            {dashboardData.topUsers.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {dashboardData.topUsers.map((user, idx) => (
                  <div key={user.userId} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '12px', backgroundColor: '#F2F2F7', borderRadius: '12px' }}>
                    <div style={{ 
                      width: '32px', height: '32px', borderRadius: '50%', 
                      backgroundColor: idx === 0 ? '#FFD700' : idx === 1 ? '#C0C0C0' : idx === 2 ? '#CD7F32' : '#E5E5EA',
                      color: idx < 3 ? '#FFF' : '#8E8E93',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 900, fontSize: '1rem'
                    }}>
                      {idx + 1}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800, fontSize: '1rem' }}>{user.userName}</div>
                    </div>
                    <div style={{ fontWeight: 900, color: '#007AFF', fontSize: '1.2rem' }}>
                      {user.score}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: '#8E8E93', padding: '20px 0' }}>אין הגשות למצטיינים ביחידה זו.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default CommanderDashboard;
