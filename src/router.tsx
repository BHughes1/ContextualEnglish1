import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { MainLayout } from './components/Layout/MainLayout';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { OrgSelectCreatePage } from './pages/admin/OrgSelectCreatePage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { TeacherDashboardPage } from './pages/teacher/TeacherDashboardPage';
import { AssignmentsListPage } from './pages/teacher/AssignmentsListPage';
import { AssignmentEditorPage } from './pages/teacher/AssignmentEditorPage';
import { AssignmentDetailPage } from './pages/teacher/AssignmentDetailPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { StudentAssignmentsListPage } from './pages/student/StudentAssignmentsListPage';
import { StudentAssignmentViewPage } from './pages/student/StudentAssignmentViewPage';
import { useAuth } from './hooks/useAuth';

// ProtectedRoute: Ensures user is logged in.
// If roles are provided, checks against them.
const ProtectedRoute: React.FC<{ children: React.ReactNode, allowedRoles?: string[] }> = ({ children, allowedRoles }) => {
  const { user, role, loading } = useAuth();
  
  // 1. If Auth is still loading, show nothing (or spinner) to prevent premature redirects
  if (loading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }
  
  // 2. Not logged in -> Login
  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }
  
  // 3. Logged in but wrong role -> Dashboard (which then redirects appropriately)
  // This prevents accessing unauthorized routes without looping
  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return <>{children}</>;
};

// DashboardRedirect: Routing logic based on role/org status
const DashboardRedirect: React.FC = () => {
  const { role, orgId, loading } = useAuth();
  
  if (loading) return <div>Loading...</div>;

  // If user has no Org ID yet, send them to create/select one
  // This is the specific guard that was part of the loop.
  // By ensuring 'loading' is false and AuthContext is updated, we avoid bouncing.
  if (!orgId) {
    return <Navigate to="/org/select-or-create" replace />;
  }

  // Role-based routing
  if (role === 'orgAdmin') return <Navigate to="/admin" replace />;
  if (role === 'teacher') return <Navigate to="/teacher" replace />;
  if (role === 'student') return <Navigate to="/student" replace />;
  
  // Fallback if org exists but no role (edge case)
  return <div className="p-10">Account pending role assignment. Please contact admin.</div>;
};

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { path: 'auth/login', element: <LoginPage /> },
      { path: 'auth/register', element: <RegisterPage /> },
      
      // Org Setup Route
      { 
        path: 'org/select-or-create', 
        element: <ProtectedRoute><OrgSelectCreatePage /></ProtectedRoute> 
      },
      
      // Main Dashboard Entry Point
      { 
        path: 'dashboard', 
        element: <ProtectedRoute><DashboardRedirect /></ProtectedRoute> 
      },
      
      // Admin
      { path: 'admin', element: <ProtectedRoute allowedRoles={['orgAdmin']}><AdminDashboardPage /></ProtectedRoute> },
      
      // Teacher
      { path: 'teacher', element: <ProtectedRoute allowedRoles={['teacher', 'orgAdmin']}><TeacherDashboardPage /></ProtectedRoute> },
      { path: 'teacher/assignments', element: <ProtectedRoute allowedRoles={['teacher', 'orgAdmin']}><AssignmentsListPage /></ProtectedRoute> },
      { path: 'teacher/assignments/new', element: <ProtectedRoute allowedRoles={['teacher', 'orgAdmin']}><AssignmentEditorPage /></ProtectedRoute> },
      { path: 'teacher/assignments/:assignmentId', element: <ProtectedRoute allowedRoles={['teacher', 'orgAdmin']}><AssignmentDetailPage /></ProtectedRoute> },
      
      // Student
      { path: 'student', element: <ProtectedRoute allowedRoles={['student']}><StudentDashboardPage /></ProtectedRoute> },
      { path: 'student/assignments', element: <ProtectedRoute allowedRoles={['student']}><StudentAssignmentsListPage /></ProtectedRoute> },
      { path: 'student/assignments/:assignmentId', element: <ProtectedRoute allowedRoles={['student', 'teacher', 'orgAdmin']}><StudentAssignmentViewPage /></ProtectedRoute> },
      
      { index: true, element: <Navigate to="/auth/login" /> }
    ]
  }
]);