const STYLE_MAP = {
  // Fee statuses
  Paid: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  'Partially Paid': 'bg-sky-50 text-sky-700 ring-sky-600/20',
  Overdue: 'bg-rose-50 text-rose-700 ring-rose-600/20',

  // Payment verification
  verified: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  pending: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-600/20',

  // Room statuses
  Available: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  'Partially Occupied': 'bg-teal-50 text-teal-700 ring-teal-600/20',
  'Fully Occupied': 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  Maintenance: 'bg-orange-50 text-orange-700 ring-orange-600/20',

  // Complaint statuses
  Submitted: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  'Under Review': 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Assigned: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  'In Progress': 'bg-sky-50 text-sky-700 ring-sky-600/20',
  Resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Reopened: 'bg-rose-50 text-rose-700 ring-rose-600/20',

  // Priorities
  Low: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  Normal: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  Medium: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Important: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  High: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  Urgent: 'bg-rose-50 text-rose-700 ring-rose-600/20',

  // Account status
  Active: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Inactive: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

export function StatusBadge({ value, className = '' }) {
  const style = STYLE_MAP[value] || 'bg-slate-100 text-slate-700 ring-slate-500/20';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset capitalize ${style} ${className}`}
    >
      {value || '—'}
    </span>
  );
}
