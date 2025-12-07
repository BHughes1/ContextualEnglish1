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

const ProtectedRoute: React.FC<{ children: React.ReactNode, allowedRoles?: string[] }> = ({ children, allowedRoles }) => {
  const { user, role, loading } = useAuth();
  
  if (loading) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }
  
  if (!user) {
    return <Navigate to="/auth/login" replace />;
  }
  
  // If route has specific roles allowed, check them
  if (allowedRoles && role && !allowedRoles.includes(role)) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return <>{children}</>;
};

const DashboardRedirect: React.FC = () => {
  const { role, orgId } = useAuth();
  
  // If user has no Org ID yet, send them to create/select one
  if (!orgId) {
    return <Navigate to="/org/select-or-create" replace />;
  }

  if (role === 'orgAdmin') return <Navigate to="/admin" replace />;
  if (role === 'teacher') return <Navigate to="/teacher" replace />;
  if (role === 'student') return <Navigate to="/student" replace />;
  
  // Fallback
  return <Navigate to="/org/select-or-create" replace />;
};

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { path: 'auth/login', element: <LoginPage /> },
      { path: 'auth/register', element: <RegisterPage /> },
      { path: 'org/select-or-create', element: <ProtectedRoute><OrgSelectCreatePage /></ProtectedRoute> },
      
      { path: 'dashboard', element: <ProtectedRoute><DashboardRedirect /></ProtectedRoute> },
      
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