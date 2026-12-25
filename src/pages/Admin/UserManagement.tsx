import React, { useState, useEffect, useRef, useMemo } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { Search, User as UserIcon, Clock, ChevronDown, ChevronUp, Check, Download } from 'lucide-react';
import PageHeader from '../../components/PageHeader';
import * as XLSX from 'xlsx';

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
  machzor?: number;
}

const UserManagement: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBattalionId, setSelectedBattalionId] = useState<string>('all');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('all');
  const [selectedMachzor, setSelectedMachzor] = useState<string>('all');
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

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
    
    let matchesBattalion = true;
    if (selectedBattalionId !== 'all') {
      matchesBattalion = user.battalionId === selectedBattalionId;
    }

    let matchesCompany = true;
    if (selectedCompanyId !== 'all') {
      matchesCompany = user.companyId === selectedCompanyId;
    }

    let matchesMachzor = true;
    if (selectedMachzor === 'none') {
      matchesMachzor = typeof user.machzor !== 'number' || !Number.isInteger(user.machzor);
    } else if (selectedMachzor !== 'all') {
      matchesMachzor = String(user.machzor) === selectedMachzor;
    }
    
    return matchesSearch && matchesBattalion && matchesCompany && matchesMachzor;
  });

  const machzorOptions = useMemo(() => {
    const distinct = new Set<number>();
    let hasMissing = false;
    users.forEach(u => {
      if (typeof u.machzor === 'number' && Number.isInteger(u.machzor)) {
        distinct.add(u.machzor);
      } else {
        hasMissing = true;
      }
    });
    const opts = [{ label: 'כל המחזורים', value: 'all' }];
    Array.from(distinct)
      .sort((a, b) => b - a)
      .forEach(m => opts.push({ label: `מחזור ${m}`, value: String(m) }));
    if (hasMissing) {
      opts.push({ label: 'ללא מחזור', value: 'none' });
    }
    return opts;
  }, [users]);

  const battalionOptions = useMemo(() => [
    { label: 'כל הגדודים', value: 'all' },
    ...units.filter(u => u.type === 'battalion').map(u => ({ label: u.name, value: u.id }))
  ], [units]);

  const companyOptions = useMemo(() => {
    const baseOptions = [{ label: 'כל הפלוגות', value: 'all' }];
    const compUnits = units.filter(u => u.type === 'company' && (selectedBattalionId === 'all' || u.battalionId === selectedBattalionId));
    return [
      ...baseOptions,
      ...compUnits.map(u => {
        const bat = units.find(b => b.id === u.battalionId);
        return { label: `${u.name} ${bat ? `(${bat.name})` : ''}`, value: u.id };
      })
    ];
  }, [units, selectedBattalionId]);

  const exportUsersToExcel = () => {
    const workbook = XLSX.utils.book_new();
    const dataToExport = filteredUsers.map(u => {
      const batName = units.find(un => un.id === u.battalionId && un.type === 'battalion')?.name || 'לא שויך';
      const compName = units.find(un => un.id === u.companyId && un.type === 'company')?.name || 'לא שויך';
      const lastLoginStr = u.lastLogin?.toDate ? u.lastLogin.toDate().toLocaleString('he-IL') : 'מעולם לא';
      const roleStr = u.role === 'admin' ? 'מנהל' : u.role === 'editor' ? 'עורך' : 'משתמש';

      return {
        'שם מלא': u.fullName || '',
        'אימייל': u.email || '',
        'שיוך גדודי': batName,
        'שיוך פלוגתי': compName,
        'מחזור': typeof u.machzor === 'number' ? u.machzor : 'ללא מחזור',
        'תפקיד': roleStr,
        'חיבור אחרון': lastLoginStr
      };
    });

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    if (!ws['!views']) ws['!views'] = [];
    ws['!views'].push({ rightToLeft: true });

    XLSX.utils.book_append_sheet(workbook, ws, "משתמשים");
    XLSX.writeFile(workbook, "רשימת_משתמשים_ארץ_התנך.xlsx");
  };

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '8px' }}>
        <PageHeader title="ניהול משתמשים" />
        <button 
          onClick={exportUsersToExcel}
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
          ייצא משתמשים לאקסל
        </button>
      </div>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
        {/* Search Row */}
        <div style={{ position: 'relative', width: '100%' }}>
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

        {/* Filter and Count Row */}
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap', width: '100%', zIndex: 30 }}>
          <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', flex: '1 1 300px' }}>
            <CustomDropdown
              value={selectedBattalionId}
              onChange={(val) => {
                setSelectedBattalionId(val);
                setSelectedCompanyId('all');
              }}
              options={battalionOptions}
              placeholder="כל הגדודים"
              isOpen={openDropdown === 'battalion'}
              setIsOpen={(isOpen) => setOpenDropdown(isOpen ? 'battalion' : null)}
            />
            
            <CustomDropdown
              value={selectedCompanyId}
              onChange={setSelectedCompanyId}
              options={companyOptions}
              placeholder="כל הפלוגות"
              isOpen={openDropdown === 'company'}
              setIsOpen={(isOpen) => setOpenDropdown(isOpen ? 'company' : null)}
            />

            <CustomDropdown
              value={selectedMachzor}
              onChange={setSelectedMachzor}
              options={machzorOptions}
              placeholder="כל המחזורים"
              isOpen={openDropdown === 'machzor'}
              setIsOpen={(isOpen) => setOpenDropdown(isOpen ? 'machzor' : null)}
            />
          </div>
          
          <div style={{ 
            fontSize: '1rem', 
            fontWeight: 800, 
            color: '#1C1C1E',
            backgroundColor: '#F2F2F7',
            padding: '12px 16px',
            borderRadius: '12px',
            display: 'inline-block',
            whiteSpace: 'nowrap'
          }}>
            סה״כ: {filteredUsers.length} משתמשים
          </div>
        </div>
      </div>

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
                    <span>•</span>
                    <span style={{ whiteSpace: 'nowrap', fontWeight: 700, color: typeof user.machzor === 'number' ? '#C16200' : '#8E8E93' }}>
                      {typeof user.machzor === 'number' ? `מחזור ${user.machzor}` : 'ללא מחזור'}
                    </span>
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
