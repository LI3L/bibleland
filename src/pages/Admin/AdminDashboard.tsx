import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { Search, User as UserIcon, Clock, ChevronDown, ChevronUp, Check, ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import { useAuth } from '../../context/AuthContext';
import { Users as CompaniesIcon, Calendar } from 'lucide-react';

interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  photoURL: string;
  lastLogin: any;
  firstLogin: any;
  role: 'user' | 'admin' | 'editor';
}

const AdminDashboard: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const { isAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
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

  const updateUserRole = async (uid: string, newRole: 'user' | 'admin' | 'editor') => {
    try {
      const userRef = doc(db, 'users', uid);
      await updateDoc(userRef, { role: newRole });
    } catch (error) {
      console.error("Error updating role:", error);
      alert("Failed to update role. Make sure you have admin permissions.");
    }
  };

  const filteredUsers = users.filter(user => 
    user.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="page-container">
      <PageHeader title="מרכז ניהול" />
      <p style={{ color: '#8E8E93', marginBottom: '24px' }}>ניהול משתמשים, תוכן והגדרות מערכת</p>

      {/* Editor Content Management Section */}
      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '16px' }}>ניהול תוכן ומידע</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div 
            onClick={() => navigate('/admin/companies')}
            className="card"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', padding: '24px', cursor: 'pointer' }}
          >
            <div style={{ backgroundColor: '#EFF6FF', color: '#2563EB', padding: '12px', borderRadius: '16px' }}>
              <CompaniesIcon size={24} />
            </div>
            <span style={{ fontWeight: 800 }}>ניהול פלוגות</span>
          </div>
          
          <div 
            onClick={() => navigate('/admin/dates')}
            className="card"
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', padding: '24px', cursor: 'pointer' }}
          >
            <div style={{ backgroundColor: '#F0FDF4', color: '#059669', padding: '12px', borderRadius: '16px' }}>
              <Calendar size={24} />
            </div>
            <span style={{ fontWeight: 800 }}>ניהול תאריכים</span>
          </div>
        </div>
      </div>

      {isAdmin && (
        <>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '16px' }}>ניהול משתמשים והרשאות</h2>

          <div style={{ position: 'relative', marginBottom: '24px' }}>
            <div style={{ 
              position: 'absolute', 
              right: '16px', 
              top: '50%', 
              transform: 'translateY(-50%)',
              color: '#8E8E93'
            }}>
              <Search size={20} />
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
                boxSizing: 'border-box'
              }}
            />
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '40px' }}>טוען משתמשים...</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {filteredUsers.map((user) => (
                <div 
                  key={user.uid}
                  className="card"
                  onClick={() => navigate(`/admin/user/${user.uid}`)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                    padding: '16px',
                    cursor: 'pointer',
                    transition: 'box-shadow 0.2s ease',
                    boxSizing: 'border-box',
                    width: '100%',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', width: '100%' }}>
                    <div style={{ position: 'relative', flexShrink: 0 }}>
                      {user.photoURL ? (
                        <img 
                          src={user.photoURL} 
                          alt={user.fullName} 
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

                    <div style={{ color: '#D1D1D6', flexShrink: 0 }}>
                      <ChevronLeft size={20} />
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
                            onClick={() => {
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
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
