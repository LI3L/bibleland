import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import Explanation from './pages/Explanation';
import NavigationRun from './pages/NavigationRun';
import NavigationQuestion from './pages/NavigationQuestion';
import LimudiyaEditor from './pages/admin/LimudiyaEditor';
import StoryEditor from './pages/admin/StoryEditor';
import CompanyManager from './pages/admin/CompanyManager';
import LimudiyotList from './pages/LimudiyotList';
import StoryView from './pages/StoryView';
import Progress from './pages/Progress';
import Login from './pages/Login';
import CompanySelect from './pages/CompanySelect';
import Profile from './pages/Profile';
import AdminDashboard from './pages/admin/AdminDashboard';
import UserManagement from './pages/admin/UserManagement';
import UserActivity from './pages/admin/UserActivity';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UserProgressProvider } from './context/UserProgressContext';
import { useActivity } from './hooks/useActivity';
import TestEditor from './pages/admin/TestEditor';
import TestView from './pages/TestView';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  
  if (loading) return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FEF9F3' }}>
      <div style={{ fontWeight: 800, color: '#E67E22' }}>טוען...</div>
    </div>
  );
  
  if (!user) return <Navigate to="/login" />;
  
  if (!profile?.companyId && location.pathname !== '/select-company') {
    return <Navigate to="/select-company" />;
  }
  
  return (
    <>
      <Header />
      <main className="main-content">
        {children}
      </main>
    </>
  );
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading, isAdmin } = useAuth();
  
  if (loading) return <div>טוען...</div>;
  if (!user || !isAdmin) return <Navigate to="/" />;
  
  return (
    <>
      <Header />
      <main className="main-content">
        {children}
      </main>
    </>
  );
};

const EditorRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isEditor, loading } = useAuth();
  
  if (loading) return <div>טוען...</div>;
  if (!user || !isEditor) return <Navigate to="/" />;
  
  return (
    <>
      <Header />
      <main className="main-content">
        {children}
      </main>
    </>
  );
};

const PageTracker: React.FC = () => {
  const location = useLocation();
  const { logActivity } = useActivity();
  const { user } = useAuth();

  useEffect(() => {
    if (user && location.pathname !== '/login') {
      logActivity('PAGE_VIEW', { path: location.pathname });
    }
  }, [location.pathname, user, logActivity]);

  return null;
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <UserProgressProvider>
        <Router>
          <PageTracker />
          <Routes>
            {/* ... routes ... */}
            <Route path="/login" element={<Login />} />
            {/* ... other routes remain the same ... */}
            <Route path="/select-company" element={
              <ProtectedRoute>
                <CompanySelect />
              </ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } />
            
            <Route path="/" element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            } />
            
            <Route path="/explanation" element={
              <ProtectedRoute>
                <Explanation />
              </ProtectedRoute>
            } />
            
            <Route path="/navigation" element={
              <ProtectedRoute>
                <NavigationRun />
              </ProtectedRoute>
            } />
            
            <Route path="/navigation/run/:id" element={
              <ProtectedRoute>
                <NavigationQuestion />
              </ProtectedRoute>
            } />
            
            <Route path="/limudiyot" element={
              <ProtectedRoute>
                <LimudiyotList />
              </ProtectedRoute>
            } />
            
            <Route path="/story/:id" element={
              <ProtectedRoute>
                <StoryView />
              </ProtectedRoute>
            } />
            
            <Route path="/progress" element={
              <ProtectedRoute>
                <Progress />
              </ProtectedRoute>
            } />
            
            <Route path="/test/:id" element={
              <ProtectedRoute>
                <TestView />
              </ProtectedRoute>
            } />


            <Route path="/admin">
              <Route index element={
                <EditorRoute>
                  <AdminDashboard />
                </EditorRoute>
              } />
              <Route path="users" element={
                <AdminRoute>
                  <UserManagement />
                </AdminRoute>
              } />
              <Route path="manage-content" element={
                <EditorRoute>
                  <LimudiyotList isAdminMode={true} />
                </EditorRoute>
              } />
              <Route path="user/:userId" element={
                <AdminRoute>
                  <UserActivity />
                </AdminRoute>
              } />
              <Route path="companies" element={
                <EditorRoute>
                  <CompanyManager />
                </EditorRoute>
              } />
              <Route path="edit-limudiya/:id" element={
                <EditorRoute>
                  <LimudiyaEditor />
                </EditorRoute>
              } />
              <Route path="edit-story/:id" element={
                <EditorRoute>
                  <StoryEditor />
                </EditorRoute>
              } />
              <Route path="edit-test/:id" element={
                <EditorRoute>
                  <TestEditor />
                </EditorRoute>
              } />
            </Route>
          </Routes>
        </Router>
      </UserProgressProvider>
    </AuthProvider>
  );
};

export default App;
