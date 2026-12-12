import { Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BedDouble,
  IndianRupee,
  MessageSquareWarning,
  Megaphone,
  Bell,
  BarChart3,
  Settings,
} from 'lucide-react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { useHostelData } from '../contexts/DataContext';

export function WardenLayout() {
  const { unreadNotificationsCount, complaints, payments } = useHostelData();
  const navigate = useNavigate();

  const openComplaints = complaints.filter((c) => c.status !== 'Resolved').length;
  const pendingVerifications = payments.filter((p) => p.verificationStatus === 'pending').length;

  const navItems = [
    { to: '/warden/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/warden/students', label: 'Student Management', icon: Users },
    { to: '/warden/rooms', label: 'Room Management', icon: BedDouble },
    { to: '/warden/fees', label: 'Fee Management', icon: IndianRupee, badge: pendingVerifications },
    { to: '/warden/complaints', label: 'Complaint Management', icon: MessageSquareWarning, badge: openComplaints },
    { to: '/warden/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/warden/notifications', label: 'Notifications', icon: Bell, badge: unreadNotificationsCount },
    { to: '/warden/reports', label: 'Reports & Analytics', icon: BarChart3 },
    { to: '/warden/settings', label: 'Settings', icon: Settings },
  ];

  const handleGlobalSearch = (q) => {
    navigate(`/warden/students?q=${encodeURIComponent(q)}`);
  };

  return (
    <DashboardShell
      navItems={navItems}
      notificationsPath="/warden/notifications"
      searchPlaceholder="Search students by name, reg no, or room..."
      onGlobalSearch={handleGlobalSearch}
    >
      <Outlet />
    </DashboardShell>
  );
}
