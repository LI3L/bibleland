import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../firebase';
import { Search, User as UserIcon, Clock, ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';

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
      <PageHeader title="ניהול פרויקט" />
      <p style={{ color: '#8E8E93', marginBottom: '24px' }}>צפייה בכלל המשתמשים ופעילותם באפליקציה</p>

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
                transition: 'transform 0.1s ease',
                boxSizing: 'border-box',
                width: '100%'
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.01)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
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
                  alignItems: 'center', 
                  justifyContent: 'space-between',
                  paddingTop: '12px',
                  borderTop: '1px solid #F2F2F7'
                }} 
                onClick={(e) => e.stopPropagation()}
              >
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#8E8E93' }}>שינוי הרשאה:</span>
                <select 
                  value={user.role || 'user'}
                  onChange={(e) => updateUserRole(user.uid, e.target.value as any)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid #E5E5EA',
                    fontSize: '0.8125rem',
                    fontWeight: 700,
                    backgroundColor: '#F2F2F7',
                    outline: 'none',
                    cursor: 'pointer',
                    color: user.role === 'admin' ? '#C16200' : user.role === 'editor' ? '#059669' : '#1C1C1E'
                  }}
                >
                  <option value="user">משתמש רגיל</option>
                  <option value="editor">עורך (Editor)</option>
                  <option value="admin">מנהל (Admin)</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
