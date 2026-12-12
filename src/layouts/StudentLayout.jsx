import { Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UserCircle,
  BedDouble,
  IndianRupee,
  ReceiptText,
  PlusCircle,
  ClipboardList,
  Megaphone,
  Bell,
  LifeBuoy,
} from 'lucide-react';
import { DashboardShell } from '../components/layout/DashboardShell';
import { useHostelData } from '../contexts/DataContext';

export function StudentLayout() {
  const { unreadNotificationsCount, feeRecords } = useHostelData();
  const navigate = useNavigate();

  const unpaidCount = feeRecords.filter((f) => f.status !== 'Paid').length;

  const navItems = [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/student/profile', label: 'My Profile', icon: UserCircle },
    { to: '/student/room', label: 'My Room', icon: BedDouble },
    { to: '/student/fees', label: 'My Fees', icon: IndianRupee, badge: unpaidCount },
    { to: '/student/payments', label: 'Payment History', icon: ReceiptText },
    { to: '/student/raise-complaint', label: 'Raise Complaint', icon: PlusCircle },
    { to: '/student/complaints', label: 'My Complaints', icon: ClipboardList },
    { to: '/student/announcements', label: 'Announcements', icon: Megaphone },
    { to: '/student/notifications', label: 'Notifications', icon: Bell, badge: unreadNotificationsCount },
    { to: '/student/support', label: 'Help & Support', icon: LifeBuoy },
  ];

  const mobileBottomItems = [
    { to: '/student/dashboard', label: 'Home', icon: LayoutDashboard },
    { to: '/student/fees', label: 'Fees', icon: IndianRupee },
    { to: '/student/complaints', label: 'Tickets', icon: ClipboardList },
    { to: '/student/announcements', label: 'Notices', icon: Megaphone },
    { to: '/student/profile', label: 'Profile', icon: UserCircle },
  ];

  return (
    <DashboardShell
      navItems={navItems}
      mobileBottomItems={mobileBottomItems}
      notificationsPath="/student/notifications"
      searchPlaceholder="Search announcements or tickets..."
      onGlobalSearch={(q) => navigate(`/student/complaints?q=${encodeURIComponent(q)}`)}
    >
      <Outlet />
    </DashboardShell>
  );
}
