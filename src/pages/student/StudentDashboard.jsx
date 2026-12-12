import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BedDouble,
  Bell,
  CalendarClock,
  ClipboardList,
  IndianRupee,
  Megaphone,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { DashboardSkeleton } from '../../components/ui/Skeleton';
import { isAnnouncementForStudent } from '../../services/announcementService';
import { formatCurrency, formatDate, formatRelativeTime, getMonthKey } from '../../utils/formatters';

export function StudentDashboard() {
  const { user, hostel } = useAuth();
  const { myStudent, rooms, feeRecords, complaints, announcements, notifications, dataLoading } =
    useHostelData();
  const navigate = useNavigate();

  const curMonthKey = getMonthKey(new Date());

  const currentFee = useMemo(() => {
    return (
      feeRecords.find((f) => f.monthKey === curMonthKey) ||
      feeRecords[0] ||
      null
    );
  }, [feeRecords, curMonthKey]);

  const activeComplaints = useMemo(
    () => complaints.filter((c) => c.status !== 'Resolved'),
    [complaints]
  );

  const visibleAnnouncements = useMemo(
    () => announcements.filter((a) => isAnnouncementForStudent(a, myStudent, rooms)).slice(0, 3),
    [announcements, myStudent, rooms]
  );

  if (dataLoading) return <DashboardSkeleton />;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-brand-900 p-6 sm:p-8 text-white shadow-soft">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-teal-300">
              {hostel?.name} • Resident Portal
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold">
              Hello, {myStudent?.fullName || user?.name}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              {myStudent?.roomNumber
                ? `Room ${myStudent.roomNumber} (${myStudent.bedNumber}) • Reg No: ${myStudent.registrationNumber}`
                : 'Room allocation pending from warden'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/student/fees')}
              className="btn-primary bg-teal-500 hover:bg-teal-600 text-xs sm:text-sm"
            >
              <IndianRupee className="h-4 w-4" />
              Pay / Upload Receipt
            </button>
            <button
              type="button"
              onClick={() => navigate('/student/raise-complaint')}
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-white/20 transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              Raise Complaint
            </button>
          </div>
        </div>
      </div>

      {/* 4 Key Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="My Room"
          value={myStudent?.roomNumber ? `Room ${myStudent.roomNumber}` : 'Unassigned'}
          subtitle={myStudent?.bedNumber ? `${myStudent.bedNumber}` : 'Awaiting warden allocation'}
          icon={BedDouble}
          tone="navy"
          onClick={() => navigate('/student/room')}
        />
        <StatCard
          title="Current Month Fee"
          value={currentFee ? formatCurrency(currentFee.remainingBalance) : '₹0'}
          subtitle={
            currentFee
              ? `${currentFee.monthLabel} • ${currentFee.status}`
              : 'No active dues'
          }
          icon={IndianRupee}
          tone={currentFee?.status === 'Overdue' ? 'rose' : currentFee?.status === 'Paid' ? 'emerald' : 'amber'}
          onClick={() => navigate('/student/fees')}
        />
        <StatCard
          title="Upcoming Due Date"
          value={currentFee ? formatDate(currentFee.dueDate) : '—'}
          subtitle={
            currentFee
              ? `Total: ${formatCurrency(currentFee.totalAmount)}`
              : 'No upcoming deadline'
          }
          icon={CalendarClock}
          tone="indigo"
          onClick={() => navigate('/student/fees')}
        />
        <StatCard
          title="Active Complaints"
          value={activeComplaints.length}
          subtitle={`${complaints.length} total tickets raised`}
          icon={ClipboardList}
          tone="teal"
          onClick={() => navigate('/student/complaints')}
        />
      </div>

      {/* Fee Alert + Announcements + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card-surface p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-brand-600" />
              Latest Hostel Announcements
            </h2>
            <button
              type="button"
              onClick={() => navigate('/student/announcements')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-3">
            {visibleAnnouncements.map((a) => (
              <div
                key={a.id}
                onClick={() => navigate('/student/announcements')}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 hover:bg-slate-50 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-brand-600">{a.category}</span>
                  <StatusBadge value={a.priority} />
                </div>
                <h3 className="mt-1 text-sm font-bold text-navy-900">{a.title}</h3>
                <p className="mt-1 text-xs text-slate-600 line-clamp-2">{a.message}</p>
              </div>
            ))}
            {visibleAnnouncements.length === 0 && (
              <p className="text-sm text-slate-500 py-4">No active announcements.</p>
            )}
          </div>
        </div>

        <div className="card-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
              <Bell className="h-4 w-4 text-teal-600" />
              Recent Notifications
            </h2>
            <button
              type="button"
              onClick={() => navigate('/student/notifications')}
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              View all
            </button>
          </div>

          <div className="space-y-2.5">
            {notifications.slice(0, 4).map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => navigate(n.link || '/student/notifications')}
                className={`w-full rounded-xl p-3 text-left text-xs transition-colors ${
                  !n.read ? 'bg-brand-50/60 border border-brand-100' : 'bg-slate-50 hover:bg-slate-100'
                }`}
              >
                <p className="font-bold text-navy-900">{n.title}</p>
                <p className="mt-0.5 text-slate-600 line-clamp-2">{n.message}</p>
                <p className="mt-1 text-[11px] text-slate-400">{formatRelativeTime(n.createdAt)}</p>
              </button>
            ))}
            {notifications.length === 0 && (
              <p className="text-xs text-slate-500 py-4">No notifications yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
