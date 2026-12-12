import { useMemo, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Download,
  Eye,
  IndianRupee,
  Plus,
  Search,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import {
  generateMonthlyFeeRecords,
  recordManualPayment,
  runAutomatedFeeDeadlineCheck,
  verifyStudentPayment,
} from '../../services/feeService';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/EmptyState';
import { exportToCsv } from '../../utils/csv';
import { formatCurrency, formatDate, getMonthKey } from '../../utils/formatters';
import { FEE_STATUSES, PAYMENT_METHODS } from '../../utils/constants';

const PAGE_SIZE = 10;

export function WardenFees() {
  const { hostel, isDemo } = useAuth();
  const { students, feeRecords, payments } = useHostelData();

  const [monthFilter, setMonthFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [generateOpen, setGenerateOpen] = useState(false);
  const [genForm, setGenForm] = useState({
    monthKey: getMonthKey(new Date()),
    dueDate: `${getMonthKey(new Date())}-10`,
    targetStudentId: 'all',
    customAmount: '',
  });
  const [generating, setGenerating] = useState(false);

  const [manualPayFee, setManualPayFee] = useState(null);
  const [payForm, setPayForm] = useState({
    amount: '',
    method: 'Cash',
    transactionRef: '',
    notes: '',
  });
  const [recordingPay, setRecordingPay] = useState(false);

  const [previewReceipt, setPreviewReceipt] = useState(null);
  const [rejectModalPayment, setRejectModalPayment] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [checkingDeadlines, setCheckingDeadlines] = useState(false);

  const months = useMemo(
    () =>
      Array.from(new Set(feeRecords.map((f) => f.monthKey)))
        .filter(Boolean)
        .sort()
        .reverse(),
    [feeRecords]
  );

  const pendingReceipts = useMemo(
    () => payments.filter((p) => p.verificationStatus === 'pending'),
    [payments]
  );

  const filteredFees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feeRecords.filter((f) => {
      if (monthFilter !== 'all' && f.monthKey !== monthFilter) return false;
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (q) {
        const hit =
          f.studentName?.toLowerCase().includes(q) ||
          f.registrationNumber?.toLowerCase().includes(q) ||
          f.roomNumber?.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [feeRecords, monthFilter, statusFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredFees.length / PAGE_SIZE));
  const paginated = filteredFees.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleGenerateFees = async (e) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const targetStudents =
        genForm.targetStudentId === 'all'
          ? students
          : students.filter((s) => s.id === genForm.targetStudentId);

      const created = await generateMonthlyFeeRecords(
        {
          hostelId: hostel.id,
          monthKey: genForm.monthKey,
          dueDate: genForm.dueDate,
          students: targetStudents,
          customAmount: genForm.customAmount ? Number(genForm.customAmount) : null,
          timeZone: hostel.timezone,
        },
        isDemo
      );

      toast.success(
        created > 0
          ? `Generated ${created} monthly fee record(s).`
          : 'Fee records already exist for all selected students in this month.'
      );
      setGenerateOpen(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const openManualPayment = (fee) => {
    setManualPayFee(fee);
    setPayForm({
      amount: String(fee.remainingBalance || fee.totalAmount),
      method: 'Cash',
      transactionRef: '',
      notes: '',
    });
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    if (!manualPayFee) return;
    setRecordingPay(true);
    try {
      await recordManualPayment(
        {
          hostelId: hostel.id,
          feeRecord: manualPayFee,
          amount: Number(payForm.amount),
          method: payForm.method,
          transactionRef: payForm.transactionRef,
          notes: payForm.notes,
          timeZone: hostel.timezone,
        },
        isDemo
      );
      toast.success(`Recorded ${formatCurrency(payForm.amount)} from ${manualPayFee.studentName}.`);
      setManualPayFee(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRecordingPay(false);
    }
  };

  const handleVerifyPayment = async (payment, approved, reason = '') => {
    try {
      await verifyStudentPayment(
        { payment, approved, rejectionReason: reason, timeZone: hostel.timezone },
        isDemo
      );
      toast.success(
        approved
          ? `Verified ${formatCurrency(payment.amount)} payment from ${payment.studentName}.`
          : `Rejected receipt from ${payment.studentName}.`
      );
      setRejectModalPayment(null);
      setRejectionReason('');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleRunDeadlineCheck = async () => {
    setCheckingDeadlines(true);
    try {
      const res = await runAutomatedFeeDeadlineCheck(hostel.id, hostel.timezone, isDemo);
      toast.success(
        `Deadline check complete: ${res.updatedCount} marked overdue, ${res.remindersSent} reminder(s) dispatched.`
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCheckingDeadlines(false);
    }
  };

  const handleExport = () => {
    exportToCsv(
      `nilaya-fees-${new Date().toISOString().slice(0, 10)}.csv`,
      filteredFees,
      [
        { key: 'monthLabel', label: 'Month' },
        { key: 'registrationNumber', label: 'Reg No' },
        { key: 'studentName', label: 'Student' },
        { key: 'roomNumber', label: 'Room' },
        { key: 'totalAmount', label: 'Total Amount' },
        { key: 'amountPaid', label: 'Amount Paid' },
        { key: 'remainingBalance', label: 'Balance' },
        { key: 'dueDate', label: 'Due Date' },
        { key: 'status', label: 'Status' },
        { key: 'receiptRef', label: 'Receipt Ref' },
      ]
    );
    toast.success('Fee records exported as CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Smart Fee Management</h1>
          <p className="text-sm text-slate-600">
            Automate monthly deadlines, send duplicate-free reminders, and verify student receipts.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleRunDeadlineCheck}
            disabled={checkingDeadlines}
            className="btn-secondary text-xs sm:text-sm"
          >
            <BellRing className="h-4 w-4 text-amber-600" />
            {checkingDeadlines ? 'Checking...' : 'Run Due-Date Check'}
          </button>
          <button type="button" onClick={handleExport} className="btn-secondary text-xs sm:text-sm">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button type="button" onClick={() => setGenerateOpen(true)} className="btn-primary text-xs sm:text-sm">
            <Plus className="h-4 w-4" />
            Create Monthly Fees
          </button>
        </div>
      </div>

      {/* Pending Receipt Verifications */}
      {pendingReceipts.length > 0 && (
        <div className="card-surface border-amber-200 bg-amber-50/40 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-navy-900">
              Student Payment Receipts Awaiting Verification ({pendingReceipts.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingReceipts.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-amber-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-navy-900">
                    {p.studentName} • {formatCurrency(p.amount)}
                  </p>
                  <p className="text-xs text-slate-500">
                    {p.monthLabel} • {p.method} • Ref: <strong>{p.transactionRef}</strong>
                  </p>
                  {p.notes && <p className="mt-1 text-xs text-slate-600 italic">"{p.notes}"</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {p.receiptUrl && (
                    <button
                      type="button"
                      onClick={() => setPreviewReceipt(p)}
                      className="btn-secondary py-1.5 px-2.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Receipt
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleVerifyPayment(p, true)}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verify
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectModalPayment(p)}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card-surface p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search student or room..."
            className="input-field pl-9"
          />
        </div>

        <select
          value={monthFilter}
          onChange={(e) => {
            setMonthFilter(e.target.value);
            setPage(1);
          }}
          className="input-field"
        >
          <option value="all">All Months</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="input-field"
        >
          <option value="all">All Payment Statuses</option>
          {FEE_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {filteredFees.length === 0 ? (
        <EmptyState
          icon={IndianRupee}
          title="No fee records found"
          description="Generate a monthly fee cycle or adjust your filters."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 text-left">Student</th>
                  <th className="px-4 py-3.5 text-left">Month</th>
                  <th className="px-4 py-3.5 text-left">Total</th>
                  <th className="px-4 py-3.5 text-left">Paid</th>
                  <th className="px-4 py-3.5 text-left">Balance</th>
                  <th className="px-4 py-3.5 text-left">Due Date</th>
                  <th className="px-4 py-3.5 text-left">Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {paginated.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-bold text-navy-900">{f.studentName}</p>
                      <p className="text-xs text-slate-500">
                        Rm {f.roomNumber} • {f.registrationNumber}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 font-medium">{f.monthLabel}</td>
                    <td className="px-4 py-3.5 font-semibold">{formatCurrency(f.totalAmount)}</td>
                    <td className="px-4 py-3.5 text-emerald-700 font-semibold">
                      {formatCurrency(f.amountPaid)}
                    </td>
                    <td className="px-4 py-3.5 text-rose-700 font-semibold">
                      {formatCurrency(f.remainingBalance)}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{formatDate(f.dueDate)}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge value={f.status} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {f.remainingBalance > 0 ? (
                        <button
                          type="button"
                          onClick={() => openManualPayment(f)}
                          className="btn-secondary py-1.5 px-3 text-xs"
                        >
                          Record Payment
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">
                          {f.receiptRef || 'Settled'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={filteredFees.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Generate Monthly Fees Modal */}
      <Modal
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        title="Create Monthly Fee Records"
        subtitle="Automatically skips students who already have a record for the chosen month."
      >
        <form onSubmit={handleGenerateFees} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Billing Month *</label>
              <input
                type="month"
                required
                className="input-field"
                value={genForm.monthKey}
                onChange={(e) => setGenForm({ ...genForm, monthKey: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Due Date *</label>
              <input
                type="date"
                required
                className="input-field"
                value={genForm.dueDate}
                onChange={(e) => setGenForm({ ...genForm, dueDate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label-text">Apply To</label>
            <select
              className="input-field"
              value={genForm.targetStudentId}
              onChange={(e) => setGenForm({ ...genForm, targetStudentId: e.target.value })}
            >
              <option value="all">All Active Students ({students.filter((s) => s.accountStatus !== 'Inactive').length})</option>
              {students
                .filter((s) => s.accountStatus !== 'Inactive')
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} (Rm {s.roomNumber || 'N/A'} — {formatCurrency(s.monthlyFee)})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="label-text">Custom Fee Amount Override (Optional)</label>
            <input
              type="number"
              className="input-field"
              placeholder="Leave blank to use each student's configured monthly fee"
              value={genForm.customAmount}
              onChange={(e) => setGenForm({ ...genForm, customAmount: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setGenerateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={generating} className="btn-primary">
              {generating ? 'Generating...' : 'Generate Fee Records'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Record Manual Payment Modal */}
      <Modal
        open={Boolean(manualPayFee)}
        onClose={() => setManualPayFee(null)}
        title={`Record Payment — ${manualPayFee?.studentName}`}
        subtitle={`${manualPayFee?.monthLabel} • Remaining Balance: ${formatCurrency(manualPayFee?.remainingBalance)}`}
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Amount Received (₹) *</label>
              <input
                type="number"
                required
                min={1}
                max={manualPayFee?.remainingBalance}
                className="input-field"
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Payment Method *</label>
              <select
                className="input-field"
                value={payForm.method}
                onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label-text">Receipt / Transaction Reference</label>
            <input
              className="input-field"
              placeholder="Auto-generated if left empty"
              value={payForm.transactionRef}
              onChange={(e) => setPayForm({ ...payForm, transactionRef: e.target.value })}
            />
          </div>

          <div>
            <label className="label-text">Notes</label>
            <input
              className="input-field"
              placeholder="e.g., Cash collected at warden desk"
              value={payForm.notes}
              onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setManualPayFee(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={recordingPay} className="btn-primary">
              {recordingPay ? 'Recording...' : 'Confirm Payment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Receipt Preview Modal */}
      <Modal
        open={Boolean(previewReceipt)}
        onClose={() => setPreviewReceipt(null)}
        title={`Receipt Proof — ${previewReceipt?.studentName}`}
        subtitle={`Ref: ${previewReceipt?.transactionRef} • Amount: ${formatCurrency(previewReceipt?.amount)}`}
      >
        {previewReceipt?.receiptUrl && (
          <img
            src={previewReceipt.receiptUrl}
            alt="Payment receipt"
            className="w-full rounded-xl border border-slate-200 max-h-96 object-contain bg-slate-50"
          />
        )}
        <div className="mt-5 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setRejectModalPayment(previewReceipt);
              setPreviewReceipt(null);
            }}
            className="btn-danger"
          >
            Reject
          </button>
          <button
            type="button"
            onClick={() => {
              handleVerifyPayment(previewReceipt, true);
              setPreviewReceipt(null);
            }}
            className="btn-primary bg-emerald-600 hover:bg-emerald-700"
          >
            Verify & Mark Paid
          </button>
        </div>
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        open={Boolean(rejectModalPayment)}
        onClose={() => setRejectModalPayment(null)}
        title="Reject Payment Receipt"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Provide a short reason so <strong>{rejectModalPayment?.studentName}</strong> can upload a valid receipt.
          </p>
          <input
            className="input-field"
            placeholder="e.g., Transaction ID unreadable or amount mismatch"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
          />
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setRejectModalPayment(null)} className="btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => handleVerifyPayment(rejectModalPayment, false, rejectionReason)}
              className="btn-danger"
            >
              Reject Receipt
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
