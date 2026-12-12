import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Clock,
  MessageSquareWarning,
  PhoneCall,
  Plus,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import { createComplaint, updateComplaint } from '../../services/complaintService';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_CHANNELS,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../../utils/constants';
import { computeComplaintSla } from '../../utils/feeStatus';
import { formatDateTime } from '../../utils/formatters';

export function WardenComplaints() {
  const { hostel, isDemo } = useAuth();
  const { complaints, students } = useHostelData();
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [channelFilter, setChannelFilter] = useState('all');

  const [manualOpen, setManualOpen] = useState(searchParams.get('new') === 'manual');
  const [manualForm, setManualForm] = useState({
    studentId: '',
    category: COMPLAINT_CATEGORIES[0],
    reportingChannel: 'WhatsApp',
    priority: 'Medium',
    subject: '',
    description: '',
    assignedTo: '',
  });
  const [creating, setCreating] = useState(false);

  const [activeTicket, setActiveTicket] = useState(null);
  const [ticketForm, setTicketForm] = useState({
    status: 'Under Review',
    assignedTo: '',
    wardenResponse: '',
    privateNotes: '',
  });
  const [updating, setUpdating] = useState(false);

  const analytics = useMemo(() => {
    const resolved = complaints.filter((c) => c.status === 'Resolved');
    const totalHours = resolved.reduce(
      (acc, c) => acc + computeComplaintSla(c, hostel?.slaHours).elapsedHours,
      0
    );
    const avgResolution = resolved.length ? (totalHours / resolved.length).toFixed(1) : '0.0';
    const breached = complaints.filter((c) => computeComplaintSla(c, hostel?.slaHours).isBreached).length;

    const catCounts = {};
    complaints.forEach((c) => {
      catCounts[c.category] = (catCounts[c.category] || 0) + 1;
    });
    const topCategory = Object.entries(catCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'None';

    return { avgResolution, breached, topCategory };
  }, [complaints, hostel]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (priorityFilter !== 'all' && c.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (channelFilter !== 'all' && c.reportingChannel !== channelFilter) return false;
      if (q) {
        const hit =
          c.ticketId?.toLowerCase().includes(q) ||
          c.subject?.toLowerCase().includes(q) ||
          c.studentName?.toLowerCase().includes(q) ||
          c.roomNumber?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [complaints, categoryFilter, priorityFilter, statusFilter, channelFilter, search]);

  const handleLogManual = async (e) => {
    e.preventDefault();
    const stu = students.find((s) => s.id === manualForm.studentId);
    if (!stu) {
      toast.error('Please select the reporting student.');
      return;
    }
    setCreating(true);
    try {
      const created = await createComplaint(
        {
          hostelId: hostel.id,
          studentId: stu.id,
          userId: stu.userId,
          studentName: stu.fullName,
          roomNumber: stu.roomNumber || 'N/A',
          category: manualForm.category,
          subject: manualForm.subject,
          description: manualForm.description,
          reportingChannel: manualForm.reportingChannel,
          priority: manualForm.priority,
          status: manualForm.assignedTo ? 'Assigned' : 'Submitted',
          assignedTo: manualForm.assignedTo,
        },
        isDemo
      );
      toast.success(`Logged ${created.ticketId} from ${manualForm.reportingChannel}.`);
      setManualOpen(false);
      setManualForm({
        studentId: '',
        category: COMPLAINT_CATEGORIES[0],
        reportingChannel: 'WhatsApp',
        priority: 'Medium',
        subject: '',
        description: '',
        assignedTo: '',
      });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCreating(false);
    }
  };

  const openTicketModal = (ticket) => {
    setActiveTicket(ticket);
    setTicketForm({
      status: ticket.status,
      assignedTo: ticket.assignedTo || '',
      wardenResponse: ticket.wardenResponse || '',
      privateNotes: ticket.privateNotes || '',
    });
  };

  const handleUpdateTicket = async (e) => {
    e.preventDefault();
    if (!activeTicket) return;
    setUpdating(true);
    try {
      await updateComplaint(activeTicket.id, ticketForm, isDemo);
      toast.success(`Updated ${activeTicket.ticketId} (${ticketForm.status})`);
      setActiveTicket(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Centralized Complaint Desk</h1>
          <p className="text-sm text-slate-600">
            Unify Student Portal, WhatsApp, Phone Call, and Direct Visit complaints with SLA tracking.
          </p>
        </div>
        <button type="button" onClick={() => setManualOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" />
          Log Manual Complaint
        </button>
      </div>

      {/* Analytics Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card-surface p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Top Reported Issue</p>
            <p className="mt-1 text-lg font-extrabold text-navy-900">{analytics.topCategory}</p>
          </div>
          <MessageSquareWarning className="h-6 w-6 text-brand-600" />
        </div>
        <div className="card-surface p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">Avg Resolution Time</p>
            <p className="mt-1 text-lg font-extrabold text-teal-700">{analytics.avgResolution} hrs</p>
          </div>
          <Clock className="h-6 w-6 text-teal-600" />
        </div>
        <div className="card-surface p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-500">SLA Breached Open Tickets</p>
            <p className="mt-1 text-lg font-extrabold text-rose-600">{analytics.breached}</p>
          </div>
          <AlertTriangle className="h-6 w-6 text-rose-600" />
        </div>
      </div>

      {/* Filters */}
      <div className="card-surface p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ticket ID, student, room..."
            className="input-field pl-9"
          />
        </div>

        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input-field">
          <option value="all">All Categories</option>
          {COMPLAINT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        <select value={channelFilter} onChange={(e) => setChannelFilter(e.target.value)} className="input-field">
          <option value="all">All Channels</option>
          {COMPLAINT_CHANNELS.map((ch) => (
            <option key={ch} value={ch}>{ch}</option>
          ))}
        </select>

        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="input-field">
          <option value="all">All Priorities</option>
          {COMPLAINT_PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-field">
          <option value="all">All Statuses</option>
          {COMPLAINT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* Complaints List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={PhoneCall}
          title="No complaints match your filters"
          description="Log a WhatsApp/phone complaint manually or clear filters."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((c) => {
            const sla = computeComplaintSla(c, hostel?.slaHours);
            return (
              <div
                key={c.id}
                onClick={() => openTicketModal(c)}
                className={`card-surface p-5 cursor-pointer hover:border-brand-300 transition-all ${
                  sla.isBreached ? 'border-l-4 border-l-rose-500' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-navy-900 px-2 py-0.5 text-[11px] font-bold text-white">
                        {c.ticketId}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {c.reportingChannel}
                      </span>
                      <StatusBadge value={c.priority} />
                      <StatusBadge value={c.status} />
                      {sla.isBreached && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-600/20">
                          <AlertTriangle className="h-3 w-3" />
                          SLA Breached ({sla.elapsedHours}h / {sla.targetHours}h)
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-navy-900">{c.subject}</h3>
                    <p className="text-xs text-slate-600 line-clamp-2">{c.description}</p>
                  </div>

                  <div className="text-xs text-slate-500 sm:text-right shrink-0 space-y-1">
                    <p className="font-bold text-navy-900">
                      {c.studentName} • Room {c.roomNumber}
                    </p>
                    <p>{c.category}</p>
                    <p>{formatDateTime(c.createdAt)}</p>
                    {c.assignedTo && (
                      <p className="text-brand-600 font-semibold">Assigned: {c.assignedTo}</p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Log Manual Complaint Modal */}
      <Modal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Log Manual Complaint"
        subtitle="Record an issue received via WhatsApp, Phone Call, or Direct Visit."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleLogManual} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Student *</label>
              <select
                required
                className="input-field"
                value={manualForm.studentId}
                onChange={(e) => setManualForm({ ...manualForm, studentId: e.target.value })}
              >
                <option value="">Select student...</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} (Rm {s.roomNumber || 'N/A'})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Reporting Channel *</label>
              <select
                className="input-field"
                value={manualForm.reportingChannel}
                onChange={(e) => setManualForm({ ...manualForm, reportingChannel: e.target.value })}
              >
                {COMPLAINT_CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>{ch}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Category *</label>
              <select
                className="input-field"
                value={manualForm.category}
                onChange={(e) => setManualForm({ ...manualForm, category: e.target.value })}
              >
                {COMPLAINT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Priority</label>
              <select
                className="input-field"
                value={manualForm.priority}
                onChange={(e) => setManualForm({ ...manualForm, priority: e.target.value })}
              >
                {COMPLAINT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label-text">Subject *</label>
            <input
              required
              className="input-field"
              placeholder="Brief summary of the issue"
              value={manualForm.subject}
              onChange={(e) => setManualForm({ ...manualForm, subject: e.target.value })}
            />
          </div>

          <div>
            <label className="label-text">Description *</label>
            <textarea
              required
              rows={3}
              className="input-field"
              placeholder="Details shared over call, WhatsApp, or visit..."
              value={manualForm.description}
              onChange={(e) => setManualForm({ ...manualForm, description: e.target.value })}
            />
          </div>

          <div>
            <label className="label-text">Assign Staff (Optional)</label>
            <input
              className="input-field"
              placeholder="e.g., Suresh (Plumber)"
              value={manualForm.assignedTo}
              onChange={(e) => setManualForm({ ...manualForm, assignedTo: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setManualOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={creating} className="btn-primary">
              {creating ? 'Saving...' : 'Log Complaint'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Update Complaint Modal */}
      <Modal
        open={Boolean(activeTicket)}
        onClose={() => setActiveTicket(null)}
        title={`${activeTicket?.ticketId} — ${activeTicket?.subject}`}
        subtitle={`${activeTicket?.studentName} (Room ${activeTicket?.roomNumber}) • ${activeTicket?.reportingChannel}`}
        maxWidth="max-w-2xl"
      >
        {activeTicket && (
          <form onSubmit={handleUpdateTicket} className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
              {activeTicket.description}
              {activeTicket.attachments?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeTicket.attachments.map((url, idx) => (
                    <img
                      key={idx}
                      src={url}
                      alt="Complaint attachment"
                      className="h-28 rounded-lg border border-slate-200 object-cover"
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Status</label>
                <select
                  className="input-field"
                  value={ticketForm.status}
                  onChange={(e) => setTicketForm({ ...ticketForm, status: e.target.value })}
                >
                  {COMPLAINT_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label-text">Assign Staff</label>
                <input
                  className="input-field"
                  placeholder="Technician / Housekeeping"
                  value={ticketForm.assignedTo}
                  onChange={(e) => setTicketForm({ ...ticketForm, assignedTo: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="label-text">Public Response to Student</label>
              <textarea
                rows={2}
                className="input-field"
                placeholder="Visible to the student in My Complaints..."
                value={ticketForm.wardenResponse}
                onChange={(e) => setTicketForm({ ...ticketForm, wardenResponse: e.target.value })}
              />
            </div>

            <div>
              <label className="label-text">Private Warden Resolution Notes</label>
              <textarea
                rows={2}
                className="input-field"
                placeholder="Internal notes only visible to wardens..."
                value={ticketForm.privateNotes}
                onChange={(e) => setTicketForm({ ...ticketForm, privateNotes: e.target.value })}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setActiveTicket(null)} className="btn-secondary">
                Close
              </button>
              <button type="submit" disabled={updating} className="btn-primary">
                {updating ? 'Updating...' : 'Save & Notify Student'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
