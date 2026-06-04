import React, { useState, useEffect, useMemo, useRef } from 'react';
import { collection, getDocs, query, orderBy } from 'firebase/firestore';
import { db } from '../../firebase';
import PageHeader from '../../components/PageHeader';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Users, CheckCircle, TrendingUp, Award, Download, ChevronDown, ChevronUp } from 'lucide-react';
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

const CustomDropdown = ({ 
  value, 
  options, 
  onChange, 
  placeholder = "בחר...",
  isOpen,
  setIsOpen
}: { 
  value: string;
  options: { label: string; value: string }[];
  onChange: (val: string) => void;
  placeholder?: string;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}) => {
  const selectedOption = options.find(o => o.value === value);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, setIsOpen]);

  return (
    <div ref={dropdownRef} style={{ position: 'relative', flex: '1 1 200px', maxWidth: '400px' }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '12px 16px', borderRadius: '12px', border: '1px solid #E5E5EA',
          backgroundColor: '#FFFFFF', cursor: 'pointer', fontSize: '1rem', color: '#1C1C1E',
          fontFamily: 'inherit', textAlign: 'right'
        }}
      >
        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        {isOpen ? <ChevronUp size={20} color="#8E8E93" style={{ flexShrink: 0 }} /> : <ChevronDown size={20} color="#8E8E93" style={{ flexShrink: 0 }} />}
      </button>

      {isOpen && (
        <div style={{
          position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '8px',
          backgroundColor: '#FFFFFF', borderRadius: '12px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.12)', border: '1px solid #E5E5EA',
          zIndex: 50, maxHeight: '250px', overflowY: 'auto'
        }}>
          {options.map(opt => (
            <div
              key={opt.value}
              onClick={() => { onChange(opt.value); setIsOpen(false); }}
              style={{
                padding: '12px 16px', cursor: 'pointer',
                backgroundColor: value === opt.value ? '#F2F2F7' : '#FFFFFF',
                borderBottom: '1px solid #F2F2F7',
                fontWeight: value === opt.value ? 700 : 400
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F2F2F7'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = value === opt.value ? '#F2F2F7' : '#FFFFFF'; }}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const CommanderDashboard: React.FC = () => {
  const [units, setUnits] = useState<Unit[]>([]);
  const [viewMode, setViewMode] = useState<'battalion' | 'company'>('battalion');
  const [selectedBattalionId, setSelectedBattalionId] = useState<string>('');
  const [companyFilterBatId, setCompanyFilterBatId] = useState<string>('all');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  
  const selectedUnitId = viewMode === 'battalion' 
    ? selectedBattalionId 
    : (selectedCompanyId || (companyFilterBatId !== 'all' ? companyFilterBatId : ''));
  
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

        if (batList.length > 0) {
          setSelectedBattalionId(batList[0].id);
        }
        if (compList.length > 0) {
          setSelectedCompanyId(compList[0].id);
        }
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <PageHeader title="דשבורד מפקדים" />
        <button 
          onClick={exportToExcel}
          style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            padding: '10px 16px', borderRadius: '8px', border: 'none',
            backgroundColor: '#34C759', color: '#FFFFFF',
            fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(52, 199, 89, 0.3)',
            height: 'fit-content'
          }}
        >
          <Download size={18} />
          ייצא נתונים לאקסל
        </button>
      </div>
      
      <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>בחר יחידה להצגה</h3>
        
        {/* View Mode Toggle */}
        <div style={{ display: 'flex', gap: '8px', backgroundColor: '#F2F2F7', padding: '4px', borderRadius: '12px' }}>
          <button
            onClick={() => setViewMode('battalion')}
            style={{
              flex: 1, padding: '12px', border: 'none', borderRadius: '8px',
              backgroundColor: viewMode === 'battalion' ? '#FFFFFF' : 'transparent',
              boxShadow: viewMode === 'battalion' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
              color: viewMode === 'battalion' ? '#1C1C1E' : '#8E8E93',
              fontWeight: viewMode === 'battalion' ? 800 : 700,
              cursor: 'pointer', transition: 'all 0.2s'
            }}
          >
            גדודים
          </button>
          <button
            onClick={() => setViewMode('company')}
            style={{
              flex: 1, padding: '12px', border: 'none', borderRadius: '8px',
              backgroundColor: viewMode === 'company' ? '#FFFFFF' : 'transparent',
              boxShadow: viewMode === 'company' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
              color: viewMode === 'company' ? '#1C1C1E' : '#8E8E93',
              fontWeight: viewMode === 'company' ? 800 : 700,
              cursor: 'pointer', transition: 'all 0.2s'
            }}
          >
            פלוגות
          </button>
        </div>

        {/* Dropdowns */}
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          {viewMode === 'battalion' && (
            <CustomDropdown
              value={selectedBattalionId}
              onChange={setSelectedBattalionId}
              options={units.filter(u => u.type === 'battalion').map(u => ({ label: u.name, value: u.id }))}
              placeholder="בחר גדוד..."
              isOpen={openDropdown === 'battalion'}
              setIsOpen={(open) => setOpenDropdown(open ? 'battalion' : null)}
            />
          )}

          {viewMode === 'company' && (
            <>
              <CustomDropdown
                value={companyFilterBatId}
                onChange={(batId) => {
                  setCompanyFilterBatId(batId);
                  const comps = units.filter(u => u.type === 'company' && (batId === 'all' || u.battalionId === batId));
                  if (comps.length > 0) setSelectedCompanyId(comps[0].id);
                  else setSelectedCompanyId('');
                }}
                options={[
                  { label: 'סנן לפי גדוד (הכל)', value: 'all' },
                  ...units.filter(u => u.type === 'battalion').map(u => ({ label: u.name, value: u.id }))
                ]}
                placeholder="סנן לפי גדוד..."
                isOpen={openDropdown === 'filterBat'}
                setIsOpen={(open) => setOpenDropdown(open ? 'filterBat' : null)}
              />

              {units.some(u => u.type === 'company' && (companyFilterBatId === 'all' || u.battalionId === companyFilterBatId)) && (
                <CustomDropdown
                  value={selectedCompanyId}
                  onChange={setSelectedCompanyId}
                  options={(() => {
                    const opts = units
                      .filter(u => u.type === 'company' && (companyFilterBatId === 'all' || u.battalionId === companyFilterBatId))
                      .map(u => {
                        const bat = units.find(b => b.id === u.battalionId);
                        return { label: `${u.name} ${bat ? `(${bat.name})` : ''}`, value: u.id };
                      });
                    return opts.length > 0 ? opts : [{ label: 'אין פלוגות תחת גדוד זה', value: '' }];
                  })()}
                  placeholder="בחר פלוגה..."
                  isOpen={openDropdown === 'company'}
                  setIsOpen={(open) => setOpenDropdown(open ? 'company' : null)}
                />
              )}
            </>
          )}
        </div>
      </div>

      {selectedUnitId && dashboardData ? (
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
      ) : (
        <div className="card" style={{ padding: '40px', textAlign: 'center', color: '#8E8E93' }}>
          <p style={{ fontWeight: 700, fontSize: '1.1rem' }}>אנא בחר יחידה להצגת נתונים</p>
        </div>
      )}
    </div>
  );
};

export default CommanderDashboard;
