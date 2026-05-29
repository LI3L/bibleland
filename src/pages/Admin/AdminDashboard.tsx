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
                alignItems: 'center',
                gap: '16px',
                padding: '16px',
                cursor: 'pointer',
                transition: 'transform 0.1s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.01)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
              <div style={{ position: 'relative' }}>
                {user.photoURL ? (
                  <img 
                    src={user.photoURL} 
                    alt={user.fullName} 
                    style={{ width: '56px', height: '56px', borderRadius: '50%' }}
                  />
                ) : (
                  <div style={{ 
                    width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#F2F2F7',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8E8E93'
                  }}>
                    <UserIcon size={24} />
                  </div>
                )}
                {user.role === 'admin' && (
                  <div style={{ 
                    position: 'absolute', bottom: 0, right: 0, backgroundColor: '#E67E22',
                    color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.625rem', fontWeight: 900
                  }}>ADMIN</div>
                )}
                {user.role === 'editor' && (
                  <div style={{ 
                    position: 'absolute', bottom: 0, right: 0, backgroundColor: '#059669',
                    color: 'white', padding: '2px 6px', borderRadius: '4px', fontSize: '0.625rem', fontWeight: 900
                  }}>EDITOR</div>
                )}
              </div>

              <div style={{ flex: 1 }}>
                <h3 style={{ margin: '0 0 4px 0', fontSize: '1.125rem' }}>{user.fullName}</h3>
                <div style={{ color: '#8E8E93', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={14} />
                    {user.lastLogin?.toDate ? user.lastLogin.toDate().toLocaleDateString('he-IL') : 'מעולם לא'}
                  </span>
                  <span>•</span>
                  <span>{user.email}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }} onClick={(e) => e.stopPropagation()}>
                <select 
                  value={user.role || 'user'}
                  onChange={(e) => updateUserRole(user.uid, e.target.value as any)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid #E5E5EA',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    backgroundColor: '#F2F2F7',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  <option value="user">User</option>
                  <option value="editor">Editor</option>
                  <option value="admin">Admin</option>
                </select>
                <div style={{ color: '#D1D1D6' }}>
                  <ChevronLeft size={20} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
