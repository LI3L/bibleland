import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { Search, User as UserIcon, Clock, ChevronDown, ChevronUp, Check, Download, BarChart2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import PageHeader from '../../components/PageHeader';

interface Unit {
  id: string;
  name: string;
  type: 'battalion' | 'company';
  battalionId?: string;
}

interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  photoURL: string;
  lastLogin: any;
  firstLogin: any;
  role: 'user' | 'admin' | 'editor';
  battalionId?: string;
  companyId?: string;
  companyName?: string;
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [showStats, setShowStats] = useState(false);

  useEffect(() => {
    // Fetch units
    const fetchUnits = async () => {
      const batSnap = await getDocs(collection(db, 'battalions'));
      const batList: Unit[] = [];
      batSnap.forEach(d => {
        if (!d.data().isDeleted) batList.push({ id: d.id, name: `גדוד ${d.data().name}`, type: 'battalion' });
      });

      const compSnap = await getDocs(collection(db, 'companies'));
      const compList: Unit[] = [];
      compSnap.forEach(d => {
        if (!d.data().isDeleted) compList.push({ id: d.id, name: `פלוגה ${d.data().name}`, type: 'company', battalionId: d.data().battalionId });
      });

      setUnits([...batList, ...compList]);
    };
    fetchUnits();

    const q = query(collection(db, 'users'), orderBy('lastLogin', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersData = snapshot.docs.map(doc => ({
        ...doc.data(),
        uid: doc.id
      })) as UserProfile[];
      setUsers(usersData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.role-dropdown-container')) {
        setActiveDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const updateUserRole = async (uid: string, newRole: 'user' | 'admin' | 'editor') => {
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { role: newRole });
    } catch (error) {
      console.error("Error updating role:", error);
      alert("Failed to update role. Make sure you have admin permissions.");
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) || user.email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    let matchesUnit = true;
    if (selectedUnitId !== 'all') {
      const selectedUnit = units.find(u => u.id === selectedUnitId);
      if (selectedUnit) {
        if (selectedUnit.type === 'battalion') {
          matchesUnit = user.battalionId === selectedUnit.id;
        } else {
          matchesUnit = user.companyId === selectedUnit.id;
        }
      }
    }
    
    return matchesSearch && matchesUnit;
  });

  // Calculate statistics
  const statsData = React.useMemo(() => {
    const batStats: Record<string, { name: string, count: number }> = {};
    const compStats: Record<string, { name: string, battalionName: string, count: number }> = {};

    units.filter(u => u.type === 'battalion').forEach(b => {
      batStats[b.id] = { name: b.name, count: 0 };
    });

    units.filter(u => u.type === 'company').forEach(c => {
      const batName = units.find(b => b.id === c.battalionId)?.name || 'ללא גדוד';
      compStats[c.id] = { name: c.name, battalionName: batName, count: 0 };
    });

    users.forEach(u => {
      if (u.battalionId && batStats[u.battalionId]) {
        batStats[u.battalionId].count += 1;
      }
      if (u.companyId && compStats[u.companyId]) {
        compStats[u.companyId].count += 1;
      }
    });

    return {
      battalions: Object.values(batStats).sort((a, b) => b.count - a.count),
      companies: Object.values(compStats).sort((a, b) => b.count - a.count)
    };
  }, [users, units]);

  const exportToExcel = () => {
    const workbook = XLSX.utils.book_new();

    // Sheet 1: All Users
    const usersData = users.map(u => {
      const batName = units.find(un => un.id === u.battalionId)?.name || '';
      const compName = units.find(un => un.id === u.companyId)?.name || '';
      return {
        'שם מלא': u.fullName,
        'אימייל': u.email,
        'הרשאה': u.role === 'admin' ? 'מנהל' : u.role === 'editor' ? 'עורך' : 'משתמש',
        'גדוד': batName,
        'פלוגה': compName,
        'התחברות אחרונה': u.lastLogin?.toDate ? u.lastLogin.toDate().toLocaleString('he-IL') : 'מעולם לא'
      };
    });
    const wsUsers = XLSX.utils.json_to_sheet(usersData);
    XLSX.utils.book_append_sheet(workbook, wsUsers, "משתמשים");

    // Sheet 2: Battalion Stats
    const batData = statsData.battalions.map(b => ({
      'גדוד': b.name,
      'רשומים': b.count
    }));
    const wsBat = XLSX.utils.json_to_sheet(batData);
    XLSX.utils.book_append_sheet(workbook, wsBat, "סיכום גדודים");

    // Sheet 3: Company Stats
    const compData = statsData.companies.map(c => ({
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

  return (
    <div className="page-container">
      <PageHeader title="ניהול משתמשים" />
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <div style={{ 
              position: 'absolute', 
              right: '16px', 
              top: '50%', 
              transform: 'translateY(-50%)',
              color: '#8E8E93'
            }}>
              <div style={{ transform: 'scaleX(-1)' }}><Search size={20} /></div>
            </div>
            <input 
              type="text" 
              placeholder="חיפוש לפי שם או אימייל..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '16px 48px 16px 16px',
                borderRadius: '16px',
                border: '1px solid #E5E5EA',
                fontSize: '1rem',
                outline: 'none',
                boxSizing: 'border-box',
                textAlign: 'right'
              }}
            />
          </div>

          <select
            value={selectedUnitId}
            onChange={(e) => setSelectedUnitId(e.target.value)}
            style={{
              padding: '16px',
              borderRadius: '16px',
              border: '1px solid #E5E5EA',
              fontSize: '1rem',
              outline: 'none',
              backgroundColor: 'white',
              cursor: 'pointer',
              minWidth: '200px'
            }}
          >
            <option value="all">כל המשתמשים</option>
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
        
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ 
            fontSize: '1.1rem', 
            fontWeight: 800, 
            color: '#1C1C1E',
            backgroundColor: '#F2F2F7',
            padding: '12px 16px',
            borderRadius: '12px',
            display: 'inline-block'
          }}>
            סה״כ מציג: {filteredUsers.length} משתמשים {selectedUnitId === 'all' ? '(מתוך כולם)' : ''}
          </div>

          <button 
            onClick={() => setShowStats(!showStats)}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              padding: '12px 16px',
              borderRadius: '12px',
              border: 'none',
              backgroundColor: showStats ? '#E5E5EA' : '#007AFF',
              color: showStats ? '#1C1C1E' : '#FFFFFF',
              fontWeight: 800,
              fontSize: '1rem',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            <BarChart2 size={20} />
            {showStats ? 'הסתר סטטיסטיקות' : 'סטטיסטיקות רישום'}
          </button>
        </div>
      </div>

      {showStats && (
        <div className="card" style={{ padding: '24px', marginBottom: '24px', display: 'flex', flexDirection: 'column', gap: '24px', backgroundColor: '#F8F9FA' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0, color: '#1C1C1E' }}>
              סיכום רשומים
            </h2>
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
            {/* Battalion Stats */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E5E5EA', padding: '16px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, borderBottom: '2px solid #F2F2F7', paddingBottom: '8px', marginBottom: '12px' }}>לפי גדודים</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {statsData.battalions.map(b => (
                  <div key={b.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.95rem' }}>
                    <span style={{ fontWeight: 600 }}>{b.name}</span>
                    <span style={{ backgroundColor: '#F2F2F7', padding: '4px 8px', borderRadius: '8px', fontWeight: 800 }}>{b.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Company Stats */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E5E5EA', padding: '16px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, borderBottom: '2px solid #F2F2F7', paddingBottom: '8px', marginBottom: '12px' }}>לפי פלוגות</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto', paddingRight: '4px' }}>
                {statsData.companies.map(c => (
                  <div key={c.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.95rem', paddingBottom: '4px', borderBottom: '1px solid #F2F2F7' }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: 600 }}>{c.name}</span>
                      <span style={{ fontSize: '0.75rem', color: '#8E8E93' }}>{c.battalionName}</span>
                    </div>
                    <span style={{ backgroundColor: '#F2F2F7', padding: '4px 8px', borderRadius: '8px', fontWeight: 800 }}>{c.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px' }}>טוען משתמשים...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredUsers.map((user) => (
            <div 
              key={user.uid}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                padding: '16px',
                boxSizing: 'border-box',
                width: '100%',
                position: 'relative',
                zIndex: activeDropdown === user.uid ? 20 : 1
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '100%' }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  {user.photoURL ? (
                    <img 
                      src={user.photoURL} 
                      alt={user.fullName} 
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(user.fullName)}&background=F2F2F7&color=8E8E93`;
                      }}
                      style={{ width: '48px', height: '48px', borderRadius: '50%' }}
                    />
                  ) : (
                    <div style={{ 
                      width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#F2F2F7',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8E8E93'
                    }}>
                      <UserIcon size={20} />
                    </div>
                  )}
                  {user.role === 'admin' && (
                    <div style={{ 
                      position: 'absolute', bottom: -4, right: -4, backgroundColor: '#E67E22',
                      color: 'white', padding: '2px 4px', borderRadius: '4px', fontSize: '0.5rem', fontWeight: 900,
                      border: '2px solid white'
                    }}>ADMIN</div>
                  )}
                  {user.role === 'editor' && (
                    <div style={{ 
                      position: 'absolute', bottom: -4, right: -4, backgroundColor: '#059669',
                      color: 'white', padding: '2px 4px', borderRadius: '4px', fontSize: '0.5rem', fontWeight: 900,
                      border: '2px solid white'
                    }}>EDITOR</div>
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 style={{ margin: '0 0 2px 0', fontSize: '1rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {user.fullName}
                  </h3>
                  <div style={{ color: '#8E8E93', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Clock size={12} />
                      {user.lastLogin?.toDate ? user.lastLogin.toDate().toLocaleDateString('he-IL') : 'מעולם לא'}
                    </span>
                    <span>•</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</span>
                  </div>
                </div>
              </div>

              <div 
                style={{ 
                  display: 'flex', 
                  flexDirection: 'column',
                  paddingTop: '12px',
                  borderTop: '1px solid #F2F2F7',
                  position: 'relative'
                }} 
                onClick={(e) => e.stopPropagation()}
                className="role-dropdown-container"
              >
                <div 
                  onClick={() => setActiveDropdown(activeDropdown === user.uid ? null : user.uid)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 16px',
                    borderRadius: '12px',
                    backgroundColor: '#F8F9FA',
                    border: '1px solid #E5E5EA',
                    cursor: 'pointer'
                  }}
                >
                  <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#8E8E93' }}>הרשאה:</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ 
                      fontSize: '0.9rem', 
                      fontWeight: 800, 
                      color: user.role === 'admin' ? '#C16200' : user.role === 'editor' ? '#059669' : '#1C1C1E'
                    }}>
                      {user.role === 'admin' ? 'מנהל (Admin)' : user.role === 'editor' ? 'עורך (Editor)' : 'משתמש רגיל'}
                    </span>
                    {activeDropdown === user.uid ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </div>

                {activeDropdown === user.uid && (
                  <div style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    backgroundColor: 'white',
                    borderRadius: '12px',
                    boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
                    zIndex: 10,
                    marginTop: '4px',
                    padding: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px'
                  }}>
                    {(['user', 'editor', 'admin'] as const).map((role) => (
                      <div 
                        key={role}
                        onClick={(e) => {
                          e.stopPropagation();
                          updateUserRole(user.uid, role);
                          setActiveDropdown(null);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '12px 16px',
                          borderRadius: '8px',
                          backgroundColor: user.role === role ? '#FFF4E5' : 'transparent',
                          cursor: 'pointer',
                          fontWeight: user.role === role ? 800 : 600,
                          color: user.role === role ? '#C16200' : '#1C1C1E'
                        }}
                      >
                        <span>{role === 'admin' ? 'מנהל (Admin)' : role === 'editor' ? 'עורך (Editor)' : 'משתמש רגיל'}</span>
                        {user.role === role && <Check size={16} />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default UserManagement;
