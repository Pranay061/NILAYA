import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ClipboardList, PlusCircle, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import { updateComplaint } from '../../services/complaintService';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatDateTime } from '../../utils/formatters';

const TRACKER_STEPS = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved'];

function ComplaintTracker({ status }) {
  const effectiveIdx =
    status === 'Reopened' ? 1 : Math.max(0, TRACKER_STEPS.indexOf(status));

  return (
    <div className="mt-4 pt-4 border-t border-slate-100">
      <div className="grid grid-cols-5 gap-1">
        {TRACKER_STEPS.map((step, idx) => {
          const done = idx <= effectiveIdx;
          return (
            <div key={step} className="flex flex-col items-center text-center">
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ${
                  done ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400'
                }`}
              >
                {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
              </div>
              <span
                className={`mt-1 text-[10px] font-semibold leading-tight ${
                  done ? 'text-navy-900' : 'text-slate-400'
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StudentComplaints() {
  const { isDemo } = useAuth();
  const { complaints } = useHostelData();
  const [searchParams] = useSearchParams();
  const [statusFilter, setStatusFilter] = useState('all');
  const q = (searchParams.get('q') || '').toLowerCase();

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (q) {
        return (
          c.ticketId?.toLowerCase().includes(q) ||
          c.subject?.toLowerCase().includes(q) ||
          c.category?.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [complaints, statusFilter, q]);

  const handleReopen = async (ticket) => {
    try {
      await updateComplaint(ticket.id, { status: 'Reopened' }, isDemo);
      toast.info(`Ticket ${ticket.ticketId} reopened for warden review.`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">My Complaints</h1>
          <p className="text-sm text-slate-600">
            Track live resolution progress and warden responses for all your submitted tickets.
          </p>
        </div>
        <Link to="/student/raise-complaint" className="btn-primary">
          <PlusCircle className="h-4 w-4" />
          Raise Complaint
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {['all', ...TRACKER_STEPS, 'Reopened'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
              statusFilter === st
                ? 'bg-navy-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st === 'all' ? 'All Tickets' : st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No complaints found"
          description="You haven't raised any complaints matching this filter."
          action={
            <Link to="/student/raise-complaint" className="btn-primary">
              Raise a Complaint
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((c) => (
            <div key={c.id} className="card-surface p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-navy-900 px-2 py-0.5 text-[11px] font-bold text-white">
                      {c.ticketId}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">{c.category}</span>
                    <StatusBadge value={c.priority} />
                    <StatusBadge value={c.status} />
                  </div>
                  <h3 className="mt-2 text-base font-bold text-navy-900">{c.subject}</h3>
                  <p className="mt-1 text-sm text-slate-600">{c.description}</p>
                </div>

                <div className="text-xs text-slate-500 sm:text-right shrink-0">
                  <p>{formatDateTime(c.createdAt)}</p>
                  {c.assignedTo && (
                    <p className="mt-1 font-semibold text-brand-600">Assigned: {c.assignedTo}</p>
                  )}
                </div>
              </div>

              {c.wardenResponse && (
                <div className="mt-4 rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs text-teal-900">
                  <strong className="block mb-0.5">Warden Response:</strong>
                  {c.wardenResponse}
                </div>
              )}

              <ComplaintTracker status={c.status} />

              {c.status === 'Resolved' && (
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleReopen(c)}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Issue Not Fixed? Reopen
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
