import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, BedDouble, Mail, Phone, Shield, User } from 'lucide-react';
import { useHostelData } from '../../contexts/DataContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function WardenStudentProfile() {
  const { id } = useParams();
  const { students, feeRecords, complaints } = useHostelData();

  const student = students.find((s) => s.id === id);

  if (!student) {
    return (
      <EmptyState
        icon={User}
        title="Student not found"
        description="This resident record may have been removed or belongs to another hostel."
        action={
          <Link to="/warden/students" className="btn-primary">
            Back to Students
          </Link>
        }
      />
    );
  }

  const studentFees = feeRecords.filter((f) => f.studentId === student.id);
  const studentComplaints = complaints.filter((c) => c.studentId === student.id);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to="/warden/students"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-2xl font-extrabold text-navy-900">{student.fullName}</h1>
            <p className="text-sm text-slate-500">
              {student.registrationNumber} • Joined {formatDate(student.joiningDate)}
            </p>
          </div>
        </div>
        <StatusBadge value={student.accountStatus} />
      </div>

      {/* Personal, Guardian, and Room Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card-surface p-5 space-y-3">
          <h2 className="text-sm font-bold text-navy-900 flex items-center gap-2">
            <User className="h-4 w-4 text-brand-600" />
            Personal & Academic Info
          </h2>
          <div className="space-y-2 text-sm">
            <p className="flex items-center gap-2 text-slate-700">
              <Phone className="h-4 w-4 text-slate-400" />
              {student.mobile}
            </p>
            <p className="flex items-center gap-2 text-slate-700">
              <Mail className="h-4 w-4 text-slate-400" />
              {student.email}
            </p>
            <div className="pt-2 border-t border-slate-100 text-xs space-y-1.5 text-slate-600">
              <p><strong>Gender:</strong> {student.gender}</p>
              <p><strong>Course / Role:</strong> {student.courseOrOccupation || '—'}</p>
              <p><strong>Institution:</strong> {student.institution || '—'}</p>
            </div>
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <h2 className="text-sm font-bold text-navy-900 flex items-center gap-2">
            <Shield className="h-4 w-4 text-teal-600" />
            Guardian & Emergency Contacts
          </h2>
          <div className="text-sm space-y-2 text-slate-700">
            <p><strong>Parent / Guardian:</strong> {student.parentName || '—'}</p>
            <p><strong>Parent Mobile:</strong> {student.parentMobile || '—'}</p>
            <p><strong>Emergency Contact:</strong> {student.emergencyContact || '—'}</p>
          </div>
        </div>

        <div className="card-surface p-5 space-y-3">
          <h2 className="text-sm font-bold text-navy-900 flex items-center gap-2">
            <BedDouble className="h-4 w-4 text-indigo-600" />
            Room & Fee Configuration
          </h2>
          <div className="text-sm space-y-2 text-slate-700">
            <p><strong>Hostel:</strong> {student.hostelName}</p>
            <p>
              <strong>Allocation:</strong>{' '}
              {student.roomNumber ? `Room ${student.roomNumber} (${student.bedNumber})` : 'Unassigned'}
            </p>
            <p><strong>Monthly Fee:</strong> {formatCurrency(student.monthlyFee)}</p>
          </div>
        </div>
      </div>

      {/* Payment History */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-navy-900">Fee & Payment History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left">Month</th>
                <th className="px-4 py-3 text-left">Total</th>
                <th className="px-4 py-3 text-left">Paid</th>
                <th className="px-4 py-3 text-left">Balance</th>
                <th className="px-4 py-3 text-left">Due Date</th>
                <th className="px-4 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {studentFees.map((f) => (
                <tr key={f.id}>
                  <td className="px-4 py-3 font-semibold text-navy-900">{f.monthLabel}</td>
                  <td className="px-4 py-3">{formatCurrency(f.totalAmount)}</td>
                  <td className="px-4 py-3 text-emerald-700 font-medium">{formatCurrency(f.amountPaid)}</td>
                  <td className="px-4 py-3 text-rose-700 font-medium">{formatCurrency(f.remainingBalance)}</td>
                  <td className="px-4 py-3 text-slate-600">{formatDate(f.dueDate)}</td>
                  <td className="px-4 py-3"><StatusBadge value={f.status} /></td>
                </tr>
              ))}
              {studentFees.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-500">
                    No fee records generated for this student yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Complaint History */}
      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-bold text-navy-900">Complaint History</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {studentComplaints.map((c) => (
            <div key={c.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-bold text-navy-900">
                  {c.ticketId} • {c.subject}
                </p>
                <p className="text-xs text-slate-500">
                  {c.category} • {c.reportingChannel} • {formatDate(c.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge value={c.priority} />
                <StatusBadge value={c.status} />
              </div>
            </div>
          ))}
          {studentComplaints.length === 0 && (
            <p className="px-5 py-6 text-center text-sm text-slate-500">No complaints submitted.</p>
          )}
        </div>
      </div>
    </div>
  );
}
