import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase';
import { Search, User as UserIcon, Clock, ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  photoURL: string;
  lastLogin: any;
  firstLogin: any;
  role: string;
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

  const filteredUsers = users.filter(user => 
    user.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', paddingBottom: '40px' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 900 }}>ניהול פרויקט</h1>
        <p style={{ color: '#8E8E93' }}>צפייה בכלל המשתמשים ופעילותם באפליקציה</p>
      </div>

      <div style={{ position: 'relative' }}>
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

              <div style={{ color: '#D1D1D6' }}>
                <ChevronLeft size={20} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
