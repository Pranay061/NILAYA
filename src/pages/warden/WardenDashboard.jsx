import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  BedDouble,
  UserCheck,
  DoorOpen,
  IndianRupee,
  Clock,
  AlertCircle,
  MessageSquareWarning,
  TrendingUp,
  ShieldAlert,
  ArrowRight,
  CalendarClock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import { StatCard } from '../../components/ui/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { DashboardSkeleton } from '../../components/ui/Skeleton';
import { formatCurrency, formatDate, formatRelativeTime, getMonthKey, toDate } from '../../utils/formatters';
import { computeComplaintSla } from '../../utils/feeStatus';

const CHART_COLORS = ['#4f46e5', '#0d9488', '#f59e0b', '#ef4444', '#6366f1', '#10b981'];

export function WardenDashboard() {
  const { user, hostel } = useAuth();
  const {
    students,
    rooms,
    feeRecords,
    payments,
    complaints,
    notifications,
    activityLogs,
    dataLoading,
  } = useHostelData();
  const navigate = useNavigate();

  const curMonthKey = getMonthKey(new Date());

  const stats = useMemo(() => {
    const activeStudents = students.filter((s) => s.accountStatus !== 'Inactive');
    const totalBeds = rooms.reduce((acc, r) => acc + Number(r.totalCapacity || 0), 0);
    const occupiedBeds = rooms.reduce((acc, r) => acc + Number(r.occupiedBeds || 0), 0);
    const availableBeds = Math.max(0, totalBeds - occupiedBeds);

    const feesCollected = feeRecords.reduce((acc, f) => acc + Number(f.amountPaid || 0), 0);
    const currentMonthFees = feeRecords.filter((f) => f.monthKey === curMonthKey);
    const pendingPayments = currentMonthFees
      .filter((f) => f.status === 'Pending' || f.status === 'Partially Paid')
      .reduce((acc, f) => acc + Number(f.remainingBalance || 0), 0);
    const overdueCount = feeRecords.filter((f) => f.status === 'Overdue').length;
    const overdueAmount = feeRecords
      .filter((f) => f.status === 'Overdue')
      .reduce((acc, f) => acc + Number(f.remainingBalance || 0), 0);
    const openComplaints = complaints.filter((c) => c.status !== 'Resolved').length;

    return {
      totalStudents: activeStudents.length,
      totalRooms: rooms.length,
      occupiedBeds,
      availableBeds,
      totalBeds,
      occupancyPct: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
      feesCollected,
      pendingPayments,
      overdueCount,
      overdueAmount,
      openComplaints,
    };
  }, [students, rooms, feeRecords, complaints, curMonthKey]);

  const monthlyCollectionData = useMemo(() => {
    const map = {};
    feeRecords.forEach((f) => {
      const key = f.monthKey || 'Unknown';
      if (!map[key]) {
        map[key] = { month: f.monthLabel?.slice(0, 3) || key, monthKey: key, collected: 0, pending: 0 };
      }
      map[key].collected += Number(f.amountPaid || 0);
      map[key].pending += Number(f.remainingBalance || 0);
    });
    return Object.values(map).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }, [feeRecords]);

  const paidVsUnpaidData = useMemo(() => {
    const cur = feeRecords.filter((f) => f.monthKey === curMonthKey);
    const source = cur.length > 0 ? cur : feeRecords;
    const paid = source.filter((f) => f.status === 'Paid').length;
    const partial = source.filter((f) => f.status === 'Partially Paid').length;
    const pending = source.filter((f) => f.status === 'Pending').length;
    const overdue = source.filter((f) => f.status === 'Overdue').length;
    return [
      { name: 'Paid', value: paid },
      { name: 'Partial', value: partial },
      { name: 'Pending', value: pending },
      { name: 'Overdue', value: overdue },
    ].filter((d) => d.value > 0);
  }, [feeRecords, curMonthKey]);

  const complaintCategoryData = useMemo(() => {
    const counts = {};
    complaints.forEach((c) => {
      counts[c.category] = (counts[c.category] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({ name: name.replace(' problems', '').replace(' issues', ''), count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [complaints]);

  const roomOccupancyChart = useMemo(() => {
    const floors = {};
    rooms.forEach((r) => {
      const fl = r.floor || 'Ground';
      if (!floors[fl]) floors[fl] = { floor: fl, occupied: 0, available: 0 };
      floors[fl].occupied += Number(r.occupiedBeds || 0);
      floors[fl].available += Number(r.availableBeds || 0);
    });
    return Object.values(floors);
  }, [rooms]);

  const complaintTrendData = useMemo(() => {
    const map = {};
    complaints.forEach((c) => {
      const d = toDate(c.createdAt) || new Date();
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      if (!map[key]) map[key] = { key, month: label, raised: 0, resolved: 0 };
      map[key].raised += 1;
      if (c.status === 'Resolved') map[key].resolved += 1;
    });
    return Object.values(map).sort((a, b) => a.key.localeCompare(b.key));
  }, [complaints]);

  const insights = useMemo(() => {
    const slaTargets = hostel?.slaHours;
    const breachedTickets = complaints.filter((c) => computeComplaintSla(c, slaTargets).isBreached);

    const roomComplaintCounts = {};
    complaints.forEach((c) => {
      if (c.roomNumber && c.roomNumber !== 'N/A') {
        roomComplaintCounts[c.roomNumber] = (roomComplaintCounts[c.roomNumber] || 0) + 1;
      }
    });
    const repeatedRooms = Object.entries(roomComplaintCounts)
      .filter(([, cnt]) => cnt >= 2)
      .sort((a, b) => b[1] - a[1]);

    const upcomingDeadlines = feeRecords
      .filter((f) => f.status !== 'Paid' && f.remainingBalance > 0)
      .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
      .slice(0, 4);

    return {
      breachedTickets,
      repeatedRooms,
      topCategory: complaintCategoryData[0]?.name || 'None',
      upcomingDeadlines,
      pendingVerifications: payments.filter((p) => p.verificationStatus === 'pending'),
    };
  }, [complaints, feeRecords, payments, hostel, complaintCategoryData]);

  if (dataLoading) return <DashboardSkeleton />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">
            Welcome back, {user?.name?.split(' ')[0]}
          </h1>
          <p className="text-sm text-slate-600">
            Real-time operational overview for <strong>{hostel?.name}</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/warden/complaints?new=manual')}
            className="btn-secondary text-xs sm:text-sm"
          >
            Log Manual Complaint
          </button>
          <button
            type="button"
            onClick={() => navigate('/warden/fees')}
            className="btn-primary text-xs sm:text-sm"
          >
            Manage Fees
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 8 Dynamic KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Students"
          value={stats.totalStudents}
          subtitle="Active hostel residents"
          icon={Users}
          tone="indigo"
          onClick={() => navigate('/warden/students')}
        />
        <StatCard
          title="Total Rooms"
          value={stats.totalRooms}
          subtitle={`${stats.occupancyPct}% total bed occupancy`}
          icon={BedDouble}
          tone="navy"
          onClick={() => navigate('/warden/rooms')}
        />
        <StatCard
          title="Occupied Beds"
          value={stats.occupiedBeds}
          subtitle={`Out of ${stats.totalBeds} configured beds`}
          icon={UserCheck}
          tone="teal"
          onClick={() => navigate('/warden/rooms')}
        />
        <StatCard
          title="Available Beds"
          value={stats.availableBeds}
          subtitle="Ready for new allocation"
          icon={DoorOpen}
          tone="emerald"
          onClick={() => navigate('/warden/rooms')}
        />
        <StatCard
          title="Fees Collected"
          value={formatCurrency(stats.feesCollected)}
          subtitle="Cumulative verified & recorded"
          icon={IndianRupee}
          tone="emerald"
          onClick={() => navigate('/warden/fees')}
        />
        <StatCard
          title="Pending Payments"
          value={formatCurrency(stats.pendingPayments)}
          subtitle="Current cycle balance due"
          icon={Clock}
          tone="amber"
          onClick={() => navigate('/warden/fees')}
        />
        <StatCard
          title="Overdue Payments"
          value={`${stats.overdueCount} (${formatCurrency(stats.overdueAmount)})`}
          subtitle="Past payment deadline"
          icon={AlertCircle}
          tone="rose"
          onClick={() => navigate('/warden/fees')}
        />
        <StatCard
          title="Open Complaints"
          value={stats.openComplaints}
          subtitle={`${insights.breachedTickets.length} SLA breached`}
          icon={MessageSquareWarning}
          tone="rose"
          onClick={() => navigate('/warden/complaints')}
        />
      </div>

      {/* Hostel Insights & Complaint Accountability Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card-surface p-5 lg:col-span-2 bg-gradient-to-br from-navy-900 to-navy-800 text-white border-0">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-teal-400" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-teal-300">
                Hostel Insights & Complaint Accountability
              </h2>
            </div>
            <span className="text-xs text-slate-300">{stats.occupancyPct}% Occupancy</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-white/10 p-3.5">
              <p className="text-slate-300">Most Frequent Issue</p>
              <p className="mt-1 text-base font-bold text-white">{insights.topCategory}</p>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <p className="text-slate-300">Repeated Maintenance Rooms</p>
              <p className="mt-1 text-base font-bold text-white">
                {insights.repeatedRooms.length > 0
                  ? insights.repeatedRooms.map(([rm, cnt]) => `Rm ${rm} (${cnt})`).join(', ')
                  : 'None'}
              </p>
            </div>
            <div className="rounded-xl bg-white/10 p-3.5">
              <p className="text-slate-300">SLA Breached Tickets</p>
              <p className="mt-1 text-base font-bold text-rose-300">
                {insights.breachedTickets.length} requiring action
              </p>
            </div>
          </div>
        </div>

        <div className="card-surface p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Pending Receipt Verifications
            </h2>
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              {insights.pendingVerifications.length}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-600">
            {insights.pendingVerifications.length > 0
              ? `${insights.pendingVerifications[0].studentName} uploaded ${formatCurrency(
                  insights.pendingVerifications[0].amount
                )} proof awaiting review.`
              : 'All student-submitted receipts have been verified.'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/warden/fees')}
            className="btn-secondary mt-4 w-full py-2 text-xs"
          >
            Review Receipts
          </button>
        </div>
      </div>

      {/* Interactive Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card-surface p-5 lg:col-span-2">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Monthly Fee Collection vs Pending</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyCollectionData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="collected" name="Collected (₹)" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                <Bar dataKey="pending" name="Balance Due (₹)" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Paid vs Unpaid Students</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paidVsUnpaidData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={4}
                >
                  {paidVsUnpaidData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card-surface p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Complaint Categories</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={complaintCategoryData} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={85} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Tickets" fill="#0d9488" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Hostel Occupancy by Floor</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={roomOccupancyChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="floor" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="occupied" stackId="a" name="Occupied Beds" fill="#1b2d52" />
                <Bar dataKey="available" stackId="a" name="Available Beds" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface p-5">
          <h3 className="text-sm font-bold text-navy-900 mb-4">Complaint Resolution Trends</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={complaintTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="raised" name="Raised" stroke="#f59e0b" strokeWidth={2.5} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#10b981" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity, Upcoming Deadlines & Unread Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-navy-900">Recent Activity</h3>
            <span className="text-xs text-slate-400">Live log</span>
          </div>
          <div className="space-y-3">
            {activityLogs.slice(0, 5).map((act) => (
              <div key={act.id} className="flex items-start gap-2.5 text-xs border-b border-slate-100 pb-2.5 last:border-0">
                <span className="mt-1 h-2 w-2 rounded-full bg-brand-600 shrink-0" />
                <div>
                  <p className="text-slate-800 font-medium">{act.action}</p>
                  <p className="text-slate-400 mt-0.5">
                    {act.actor} • {formatRelativeTime(act.createdAt)}
                  </p>
                </div>
              </div>
            ))}
            {activityLogs.length === 0 && (
              <p className="text-xs text-slate-500">No activity recorded yet.</p>
            )}
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4 text-amber-600" />
              Upcoming & Overdue Deadlines
            </h3>
            <button
              type="button"
              onClick={() => navigate('/warden/fees')}
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              View all
            </button>
          </div>
          <div className="space-y-2.5">
            {insights.upcomingDeadlines.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5 text-xs"
              >
                <div>
                  <p className="font-bold text-navy-900">{f.studentName}</p>
                  <p className="text-slate-500">
                    Rm {f.roomNumber} • Due {formatDate(f.dueDate)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-navy-900">{formatCurrency(f.remainingBalance)}</p>
                  <StatusBadge value={f.status} className="mt-0.5" />
                </div>
              </div>
            ))}
            {insights.upcomingDeadlines.length === 0 && (
              <p className="text-xs text-slate-500">No pending deadlines!</p>
            )}
          </div>
        </div>

        <div className="card-surface p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-navy-900">Recent Complaints & Alerts</h3>
            <button
              type="button"
              onClick={() => navigate('/warden/notifications')}
              className="text-xs font-semibold text-brand-600 hover:underline"
            >
              {notifications.filter((n) => !n.read).length} unread
            </button>
          </div>
          <div className="space-y-2.5">
            {complaints.slice(0, 4).map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => navigate('/warden/complaints')}
                className="w-full flex items-center justify-between rounded-xl bg-slate-50 hover:bg-slate-100 px-3 py-2.5 text-left text-xs transition-colors"
              >
                <div className="min-w-0 pr-2">
                  <p className="font-bold text-navy-900 truncate">
                    {c.ticketId} • {c.subject}
                  </p>
                  <p className="text-slate-500">
                    {c.studentName} (Rm {c.roomNumber}) • {c.reportingChannel}
                  </p>
                </div>
                <StatusBadge value={c.status} />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
