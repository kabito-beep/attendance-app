import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Pages

import Login from './pages/Login';
import Register from './pages/Register';
import StaffDashboard from './pages/StaffDashboard';
import StudentDashboard from './pages/StudentDashboard';
import MarkAttendance from './pages/MarkAttendance';
import ManageSubjects from './pages/ManageSubjects';
import AttendanceSummary from './pages/AttendanceSummary';
import StudentView from './pages/StudentView';
import Layout from './components/Layout';

const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
        <p className="text-slate-500 text-sm font-medium">Loading...</p>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={user.role === 'staff' ? '/staff' : '/student'} replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to={user.role === 'staff' ? '/staff' : '/student'} replace />;
  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: '#1e293b',
              color: '#f8fafc',
              borderRadius: '12px',
              padding: '12px 16px',
              fontSize: '14px',
              fontFamily: 'DM Sans, sans-serif',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

          {/* Staff Routes */}
          <Route path="/staff" element={<ProtectedRoute role="staff"><Layout /></ProtectedRoute>}>
            <Route index element={<StaffDashboard />} />
            <Route path="mark-attendance" element={<MarkAttendance />} />
            <Route path="subjects" element={<ManageSubjects />} />
            <Route path="summary/:subjectId" element={<AttendanceSummary />} />
          </Route>

          {/* Student Routes */}
          <Route path="/student" element={<ProtectedRoute role="student"><Layout /></ProtectedRoute>}>
            <Route index element={<StudentDashboard />} />
            <Route path="subject/:subjectId" element={<StudentView />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
