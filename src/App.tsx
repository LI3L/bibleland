import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import Explanation from './pages/Explanation';
import NavigationRun from './pages/NavigationRun';
import NavigationQuestion from './pages/NavigationQuestion';
import LimudiyotList from './pages/LimudiyotList';
import StoryView from './pages/StoryView';
import Progress from './pages/Progress';
import Login from './pages/Login';
import CompanySelect from './pages/CompanySelect';
import Profile from './pages/Profile';
import AdminDashboard from './pages/Admin/AdminDashboard';
import UserActivity from './pages/Admin/UserActivity';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useActivity } from './hooks/useActivity';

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
      <Router>
        <PageTracker />
        <Routes>
          <Route path="/login" element={<Login />} />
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

          <Route path="/admin" element={
            <EditorRoute>
              <AdminDashboard />
            </EditorRoute>
          } />
          
          <Route path="/admin/user/:userId" element={
            <AdminRoute>
              <UserActivity />
            </AdminRoute>
          } />

          <Route path="/admin/companies" element={
            <EditorRoute>
              <div>ניהול פלוגות (בקרוב)</div>
            </EditorRoute>
          } />

          <Route path="/admin/edit-limudiya/:id" element={
            <EditorRoute>
              <div>עריכת לימודיה (בקרוב)</div>
            </EditorRoute>
          } />

          <Route path="/admin/edit-story/:id" element={
            <EditorRoute>
              <div>עריכת סיפור (בקרוב)</div>
            </EditorRoute>
          } />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;
