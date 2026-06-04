import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { Search, User as UserIcon, Clock, ChevronDown, ChevronUp, Check } from 'lucide-react';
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
        
        <div style={{ 
          fontSize: '1.1rem', 
          fontWeight: 800, 
          color: '#1C1C1E',
          backgroundColor: '#F2F2F7',
          padding: '12px 16px',
          borderRadius: '12px',
          display: 'inline-block',
          alignSelf: 'flex-start'
        }}>
          סה״כ מציג: {filteredUsers.length} משתמשים {selectedUnitId === 'all' ? '(מתוך כולם)' : ''}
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
