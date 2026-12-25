import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};
import Header from './components/Header';
import Home from './pages/Home';
import Explanation from './pages/Explanation';
import NavigationRun from './pages/NavigationRun';
import NavigationQuestion from './pages/NavigationQuestion';
import LimudiyaEditor from './pages/Admin/LimudiyaEditor';
import StoryEditor from './pages/Admin/StoryEditor';
import CompanyManager from './pages/Admin/CompanyManager';
import LimudiyotList from './pages/LimudiyotList';
import StoryView from './pages/StoryView';
import Progress from './pages/Progress';
import Login from './pages/Login';
import CompanySelect from './pages/CompanySelect';
import Profile from './pages/Profile';
import AdminDashboard from './pages/Admin/AdminDashboard';
import UserManagement from './pages/Admin/UserManagement';
import ExportGrades from './pages/Admin/ExportGrades';
import CommanderDashboard from './pages/Admin/CommanderDashboard';
import HomeSettingsManager from './pages/Admin/HomeSettingsManager';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UserProgressProvider } from './context/UserProgressContext';

import TestEditor from './pages/Admin/TestEditor';
import TestView from './pages/TestView';
import LoadingScreen from './components/LoadingScreen';
import MachzorModal from './components/MachzorModal';
import NavigationManager from './pages/Admin/navigation/NavigationManager';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  
  if (loading) return <LoadingScreen />;
  
  if (!user) return <Navigate to="/login" />;
  
  const isMifkada = profile?.companyName === 'מפקדה';
  const needsOnboarding = !profile?.battalionId || (!isMifkada && !profile?.companyId);
  
  if (needsOnboarding && location.pathname !== '/select-company') {
    return <Navigate to="/select-company" />;
  }

  const needsMachzorModal =
    Boolean(profile) && !needsOnboarding && !hasValidMachzor(profile?.machzor) && location.pathname !== '/select-company';
  
  return (
    <>
      <Header />
      <main className="main-content">
        {children}
      </main>
      {needsMachzorModal && <MachzorModal />}
    </>
  );
};

const hasValidMachzor = (machzor?: number) =>
  typeof machzor === 'number' && Number.isInteger(machzor) && machzor >= 1;

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading, isAdmin } = useAuth();
  
  if (loading) return <LoadingScreen />;
  if (!user || !isAdmin) return <Navigate to="/" />;
  
  return (
    <>
      <Header />
      <main className="main-content">
        {children}
      </main>
      {profile && !hasValidMachzor(profile.machzor) && <MachzorModal />}
    </>
  );
};

const EditorRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, isEditor, loading } = useAuth();
  
  if (loading) return <LoadingScreen />;
  if (!user || !isEditor) return <Navigate to="/" />;
  
  return (
    <>
      <Header />
      <main className="main-content">
        {children}
      </main>
      {profile && !hasValidMachzor(profile.machzor) && <MachzorModal />}
    </>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <UserProgressProvider>
        <Router>
          <ScrollToTop />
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
            
            <Route path="/navigation/question/:groupId/:waypointId" element={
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
              <Route path="home-settings" element={
                <AdminRoute>
                  <HomeSettingsManager />
                </AdminRoute>
              } />
              <Route path="manage-content" element={
                <EditorRoute>
                  <LimudiyotList isAdminMode={true} />
                </EditorRoute>
              } />
              <Route path="companies" element={
                <EditorRoute>
                  <CompanyManager />
                </EditorRoute>
              } />
              <Route path="commanders" element={
                <EditorRoute>
                  <CommanderDashboard />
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
              <Route path="export-grades" element={
                <AdminRoute>
                  <ExportGrades />
                </AdminRoute>
              } />
              <Route path="navigation" element={
                <EditorRoute>
                  <NavigationManager />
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
