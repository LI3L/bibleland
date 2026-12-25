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
  machzor?: number;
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
  const [viewMode, setViewMode] = useState<'battalion' | 'company' | 'table'>('battalion');
  const [selectedBattalionId, setSelectedBattalionId] = useState<string>('');
  const [companyFilterBatId, setCompanyFilterBatId] = useState<string>('all');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [selectedMachzor, setSelectedMachzor] = useState<string>('all');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  // Table Overview States
  const [tableTypeFilter, setTableTypeFilter] = useState<'all' | 'battalion' | 'company'>('all');
  const [tableSearchQuery, setTableSearchQuery] = useState('');
  
  const selectedUnitId = viewMode === 'battalion' 
    ? selectedBattalionId 
    : (selectedCompanyId || (companyFilterBatId !== 'all' ? companyFilterBatId : ''));
  
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [usersMap, setUsersMap] = useState<Record<string, { name: string, battalionId: string, companyId: string, machzor?: number }>>({});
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
        const uMap: Record<string, { name: string, battalionId: string, companyId: string, machzor?: number }> = {};
        uSnap.forEach(doc => {
          const d = doc.data();
          uMap[doc.id] = {
            name: d.fullName || d.email || 'לא ידוע',
            battalionId: d.battalionId || '',
            companyId: d.companyId || '',
            machzor: typeof d.machzor === 'number' && Number.isInteger(d.machzor) ? d.machzor : undefined,
          };
        });
        setUsersMap(uMap);

        // Fetch submissions
        const subSnap = await getDocs(query(collection(db, 'testSubmissions'), orderBy('timestamp', 'asc')));
        const subs: Submission[] = subSnap.docs.map(doc => {
          const d = doc.data();
          const u = uMap[d.userId] || { name: d.userName || 'אנונימי', battalionId: '', companyId: d.companyId || '', machzor: undefined };
          const subMachzor = typeof d.machzor === 'number' && Number.isInteger(d.machzor) ? d.machzor : u.machzor;
          return {
            userId: d.userId,
            userName: u.name,
            score: d.score || 0,
            timeTaken: d.timeTaken || 0,
            battalionId: u.battalionId,
            companyId: u.companyId,
            machzor: subMachzor,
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

  const matchesMachzor = (machzor?: number) => {
    if (selectedMachzor === 'all') return true;
    if (selectedMachzor === 'none') return typeof machzor !== 'number' || !Number.isInteger(machzor);
    return String(machzor) === selectedMachzor;
  };

  const machzorOptions = useMemo(() => {
    const distinct = new Set<number>();
    let hasMissing = false;
    Object.values(usersMap).forEach(u => {
      if (typeof u.machzor === 'number' && Number.isInteger(u.machzor)) distinct.add(u.machzor);
      else hasMissing = true;
    });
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
  }, [usersMap, submissions]);

  const selectedUnit = useMemo(() => units.find(u => u.id === selectedUnitId), [units, selectedUnitId]);

  const dashboardData = useMemo(() => {
    if (!selectedUnit) return null;

    // Filter submissions based on unit and machzor
    const filteredSubs = submissions.filter(s => {
      if (!matchesMachzor(s.machzor)) return false;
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
      if (!matchesMachzor(usersMap[uid].machzor)) return false;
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
  }, [selectedUnit, submissions, usersMap, selectedMachzor]);



  const allUnitsStats = useMemo(() => {
    return units.map(unit => {
      const filteredSubs = submissions.filter(s => {
        if (!matchesMachzor(s.machzor)) return false;
        if (unit.type === 'battalion') {
          return s.battalionId === unit.id;
        }
        return s.companyId === unit.id;
      });

      const totalSubmissions = filteredSubs.length;
      const passedSubs = filteredSubs.filter(s => s.score >= 60).length;
      const successRate = totalSubmissions > 0 ? Math.round((passedSubs / totalSubmissions) * 100) : 0;
      const avgScore = totalSubmissions > 0 ? Math.round(filteredSubs.reduce((acc, s) => acc + s.score, 0) / totalSubmissions) : 0;

      const usersInUnit = Object.keys(usersMap).filter(uid => {
        if (!matchesMachzor(usersMap[uid].machzor)) return false;
        if (unit.type === 'battalion') return usersMap[uid].battalionId === unit.id;
        return usersMap[uid].companyId === unit.id;
      });
      const totalUsers = usersInUnit.length;

      const parentBattalion = unit.type === 'company' 
        ? units.find(b => b.id === unit.battalionId)?.name || 'ללא גדוד'
        : '-';

      return {
        id: unit.id,
        name: unit.name,
        type: unit.type === 'battalion' ? 'גדוד' : 'פלוגה',
        parentBattalion,
        totalUsers,
        totalSubmissions,
        successRate: `${successRate}%`,
        avgScore
      };
    }).sort((a, b) => {
      if (a.type !== b.type) {
        return a.type === 'גדוד' ? -1 : 1;
      }
      return b.avgScore - a.avgScore;
    });
  }, [units, submissions, usersMap, selectedMachzor]);

  const filteredTableStats = useMemo(() => {
    return allUnitsStats.filter(item => {
      const matchesType = tableTypeFilter === 'all' 
        || (tableTypeFilter === 'battalion' && item.type === 'גדוד')
        || (tableTypeFilter === 'company' && item.type === 'פלוגה');
      
      const matchesSearch = item.name.includes(tableSearchQuery) 
        || item.parentBattalion.includes(tableSearchQuery);

      return matchesType && matchesSearch;
    });
  }, [allUnitsStats, tableTypeFilter, tableSearchQuery]);

  const exportTableToExcel = () => {
    const workbook = XLSX.utils.book_new();
    const dataToExport = filteredTableStats.map(item => ({
      'שם היחידה': item.name,
      'סוג': item.type,
      'שיוך גדודי': item.parentBattalion,
      'רשומים במערכת': item.totalUsers,
      'סה״כ הגשות': item.totalSubmissions,
      'אחוז מעבר': item.successRate,
      'ציון ממוצע': item.avgScore
    }));
    
    const ws = XLSX.utils.json_to_sheet(dataToExport);
    if (!ws['!views']) ws['!views'] = [];
    ws['!views'].push({ rightToLeft: true });

    XLSX.utils.book_append_sheet(workbook, ws, "סיכום יחידות");
    XLSX.writeFile(workbook, "דו״ח_סיכום_יחידות_ארץ_התנך.xlsx");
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
      </div>
      
      <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {viewMode !== 'table' && <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>בחר יחידה להצגה</h3>}
        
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
          <button
            onClick={() => setViewMode('table')}
            style={{
              flex: 1, padding: '12px', border: 'none', borderRadius: '8px',
              backgroundColor: viewMode === 'table' ? '#FFFFFF' : 'transparent',
              boxShadow: viewMode === 'table' ? '0 2px 8px rgba(0,0,0,0.05)' : 'none',
              color: viewMode === 'table' ? '#1C1C1E' : '#8E8E93',
              fontWeight: viewMode === 'table' ? 800 : 700,
              cursor: 'pointer', transition: 'all 0.2s'
            }}
          >
            טבלת סיכום
          </button>
        </div>

        {/* Machzor Filter */}
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <CustomDropdown
            value={selectedMachzor}
            onChange={setSelectedMachzor}
            options={machzorOptions}
            placeholder="כל המחזורים"
            isOpen={openDropdown === 'machzor'}
            setIsOpen={(open) => setOpenDropdown(open ? 'machzor' : null)}
          />
        </div>

        {/* Dropdowns or Table Filters */}
        {viewMode !== 'table' ? (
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
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', flex: 1, maxWidth: '500px' }}>
                <input
                  type="text"
                  placeholder="חיפוש לפי שם יחידה..."
                  value={tableSearchQuery}
                  onChange={(e) => setTableSearchQuery(e.target.value)}
                  style={{
                    flex: 1, padding: '10px 14px', borderRadius: '10px',
                    border: '1px solid #CBD5E1', fontSize: '0.9rem', minWidth: '180px'
                  }}
                />
                <select
                  value={tableTypeFilter}
                  onChange={(e) => setTableTypeFilter(e.target.value as any)}
                  style={{
                    padding: '10px 14px', borderRadius: '10px',
                    border: '1px solid #CBD5E1', fontSize: '0.9rem', backgroundColor: '#FFFFFF'
                  }}
                >
                  <option value="all">כל היחידות</option>
                  <option value="battalion">גדודים בלבד</option>
                  <option value="company">פלוגות בלבד</option>
                </select>
              </div>
              
              <button
                onClick={exportTableToExcel}
                style={{
                  display: 'flex', alignItems: 'center', gap: '8px',
                  padding: '10px 16px', borderRadius: '10px', border: 'none',
                  backgroundColor: '#059669', color: '#FFFFFF',
                  fontWeight: 800, fontSize: '0.9rem', cursor: 'pointer',
                  boxShadow: '0 2px 8px rgba(5, 150, 105, 0.2)'
                }}
              >
                <Download size={18} />
                ייצא טבלה לאקסל
              </button>
            </div>

            <div style={{ overflowX: 'auto', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'right', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E5E7EB' }}>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', color: '#475569' }}>שם היחידה</th>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', color: '#475569' }}>סוג</th>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', color: '#475569' }}>שיוך גדודי</th>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', color: '#475569' }}>רשומים</th>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', color: '#475569' }}>הגשות</th>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', color: '#475569' }}>אחוז מעבר</th>
                    <th style={{ padding: '12px 16px', fontWeight: 'bold', color: '#475569' }}>ציון ממוצע</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTableStats.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: '#6B7280' }}>
                        לא נמצאו יחידות המתאימות לסינון.
                      </td>
                    </tr>
                  ) : (
                    filteredTableStats.map((item) => (
                      <tr 
                        key={item.id} 
                        style={{ 
                          borderBottom: '1px solid #E5E7EB',
                          backgroundColor: item.type === 'גדוד' ? '#F8FAFC' : '#FFFFFF'
                        }}
                      >
                        <td style={{ padding: '12px 16px', fontWeight: 'bold', color: '#1E293B' }}>{item.name}</td>
                        <td style={{ padding: '12px 16px', color: '#475569' }}>
                          <span style={{
                            fontSize: '0.75rem', padding: '3px 8px', borderRadius: '100px', fontWeight: 'bold',
                            backgroundColor: item.type === 'גדוד' ? '#EEF2FF' : '#F0FDF4',
                            color: item.type === 'גדוד' ? '#4F46E5' : '#15803D'
                          }}>
                            {item.type}
                          </span>
                        </td>
                        <td style={{ padding: '12px 16px', color: '#475569' }}>{item.parentBattalion}</td>
                        <td style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 600 }}>{item.totalUsers}</td>
                        <td style={{ padding: '12px 16px', color: '#1E293B' }}>{item.totalSubmissions}</td>
                        <td style={{ padding: '12px 16px', color: '#1E293B', fontWeight: 600 }}>{item.successRate}</td>
                        <td style={{ padding: '12px 16px', color: item.avgScore >= 75 ? '#15803D' : '#1E293B', fontWeight: 'bold' }}>{item.avgScore}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {viewMode !== 'table' && selectedUnitId && dashboardData ? (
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
