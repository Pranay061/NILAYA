import { Navigate, Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { WardenLayout } from '../layouts/WardenLayout';
import { StudentLayout } from '../layouts/StudentLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { ROLES } from '../utils/constants';

import { LandingPage } from '../pages/public/LandingPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';

import { WardenDashboard } from '../pages/warden/WardenDashboard';
import { WardenStudents } from '../pages/warden/WardenStudents';
import { WardenStudentProfile } from '../pages/warden/WardenStudentProfile';
import { WardenRooms } from '../pages/warden/WardenRooms';
import { WardenFees } from '../pages/warden/WardenFees';
import { WardenComplaints } from '../pages/warden/WardenComplaints';
import { WardenAnnouncements } from '../pages/warden/WardenAnnouncements';
import { WardenReports } from '../pages/warden/WardenReports';
import { WardenSettings } from '../pages/warden/WardenSettings';

import { StudentDashboard } from '../pages/student/StudentDashboard';
import { StudentProfile } from '../pages/student/StudentProfile';
import { StudentRoom } from '../pages/student/StudentRoom';
import { StudentFees } from '../pages/student/StudentFees';
import { StudentPayments } from '../pages/student/StudentPayments';
import { StudentRaiseComplaint } from '../pages/student/StudentRaiseComplaint';
import { StudentComplaints } from '../pages/student/StudentComplaints';
import { StudentAnnouncements } from '../pages/student/StudentAnnouncements';
import { StudentSupport } from '../pages/student/StudentSupport';

import { NotificationsPage } from '../pages/common/NotificationsPage';

export function AppRoutes() {
  return (
    <Routes>
      {/* Public & Auth Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      {/* Protected Warden / Admin Portal */}
      <Route element={<ProtectedRoute allowedRole={ROLES.WARDEN} />}>
        <Route path="/warden" element={<WardenLayout />}>
          <Route index element={<Navigate to="/warden/dashboard" replace />} />
          <Route path="dashboard" element={<WardenDashboard />} />
          <Route path="students" element={<WardenStudents />} />
          <Route path="students/:id" element={<WardenStudentProfile />} />
          <Route path="rooms" element={<WardenRooms />} />
          <Route path="fees" element={<WardenFees />} />
          <Route path="complaints" element={<WardenComplaints />} />
          <Route path="announcements" element={<WardenAnnouncements />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="reports" element={<WardenReports />} />
          <Route path="settings" element={<WardenSettings />} />
        </Route>
      </Route>

      {/* Protected Student Portal */}
      <Route element={<ProtectedRoute allowedRole={ROLES.STUDENT} />}>
        <Route path="/student" element={<StudentLayout />}>
          <Route index element={<Navigate to="/student/dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="profile" element={<StudentProfile />} />
          <Route path="room" element={<StudentRoom />} />
          <Route path="fees" element={<StudentFees />} />
          <Route path="payments" element={<StudentPayments />} />
          <Route path="raise-complaint" element={<StudentRaiseComplaint />} />
          <Route path="complaints" element={<StudentComplaints />} />
          <Route path="announcements" element={<StudentAnnouncements />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="support" element={<StudentSupport />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
