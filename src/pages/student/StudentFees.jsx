import { useState } from 'react';
import { CalendarClock, Download, IndianRupee, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import { submitStudentPaymentProof } from '../../services/feeService';
import { uploadHostelFile } from '../../services/storageService';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { PAYMENT_METHODS } from '../../utils/constants';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function StudentFees() {
  const { hostel, isDemo } = useAuth();
  const { feeRecords, payments, myStudent } = useHostelData();

  const [uploadFee, setUploadFee] = useState(null);
  const [form, setForm] = useState({
    amount: '',
    method: 'UPI',
    transactionRef: '',
    notes: '',
    receiptUrl: '',
  });
  const [uploadingFile, setUploadingFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const openProofModal = (fee) => {
    setUploadFee(fee);
    setForm({
      amount: String(fee.remainingBalance || fee.totalAmount),
      method: 'UPI',
      transactionRef: '',
      notes: '',
      receiptUrl: '',
    });
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const url = await uploadHostelFile({ file, hostelId: hostel.id, folder: 'receipts', isDemo });
      setForm((f) => ({ ...f, receiptUrl: url }));
      toast.success('Receipt image ready.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    if (!uploadFee) return;
    if (!form.transactionRef.trim()) {
      toast.error('Please enter your UPI / Transaction reference number.');
      return;
    }
    setSubmitting(true);
    try {
      await submitStudentPaymentProof(
        {
          hostelId: hostel.id,
          feeRecord: uploadFee,
          amount: Number(form.amount),
          method: form.method,
          transactionRef: form.transactionRef,
          receiptUrl: form.receiptUrl,
          notes: form.notes,
        },
        isDemo
      );
      toast.success('Payment proof submitted! Your warden will verify it shortly.');
      setUploadFee(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const downloadReceipt = (fee) => {
    const text = [
      `NILAYA HOSTEL FEE RECEIPT`,
      `Hostel: ${hostel?.name}`,
      `Student: ${myStudent?.fullName || fee.studentName} (${fee.registrationNumber})`,
      `Room: ${fee.roomNumber}`,
      `Billing Month: ${fee.monthLabel}`,
      `Total Fee: ${formatCurrency(fee.totalAmount)}`,
      `Amount Paid: ${formatCurrency(fee.amountPaid)}`,
      `Remaining Balance: ${formatCurrency(fee.remainingBalance)}`,
      `Status: ${fee.status}`,
      `Method: ${fee.paymentMethod || 'N/A'}`,
      `Receipt Ref: ${fee.receiptRef || 'N/A'}`,
    ].join('\n');

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NILAYA-Receipt-${fee.monthKey}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentFee = feeRecords[0] || null;
  const pendingSubmissions = payments.filter((p) => p.verificationStatus === 'pending');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">My Fees</h1>
        <p className="text-sm text-slate-600">
          Track monthly dues, upcoming deadlines, upload payment screenshots, and download receipts.
        </p>
      </div>

      {pendingSubmissions.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Verification Pending:</strong> You have {pendingSubmissions.length} submitted
          payment receipt(s) awaiting Warden review. Balance updates once verified.
        </div>
      )}

      {currentFee && (
        <div className="card-surface p-6 bg-gradient-to-br from-white to-slate-50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-extrabold text-navy-900">
                  {currentFee.monthLabel} Hostel Fee
                </h2>
                <StatusBadge value={currentFee.status} />
              </div>
              <p className="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5" />
                Due Date: <strong>{formatDate(currentFee.dueDate)}</strong>
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {currentFee.remainingBalance > 0 && (
                <button
                  type="button"
                  onClick={() => openProofModal(currentFee)}
                  className="btn-primary"
                >
                  <Upload className="h-4 w-4" />
                  Upload Payment Proof
                </button>
              )}
              {currentFee.amountPaid > 0 && (
                <button
                  type="button"
                  onClick={() => downloadReceipt(currentFee)}
                  className="btn-secondary"
                >
                  <Download className="h-4 w-4" />
                  Download Receipt
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Total Fee</p>
              <p className="mt-0.5 text-lg font-extrabold text-navy-900">
                {formatCurrency(currentFee.totalAmount)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Paid</p>
              <p className="mt-0.5 text-lg font-extrabold text-emerald-600">
                {formatCurrency(currentFee.amountPaid)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Remaining Balance</p>
              <p className="mt-0.5 text-lg font-extrabold text-rose-600">
                {formatCurrency(currentFee.remainingBalance)}
              </p>
            </div>
          </div>
        </div>
      )}

      {feeRecords.length === 0 ? (
        <EmptyState
          icon={IndianRupee}
          title="No fee records yet"
          description="Your monthly fee bills will appear here once generated by your warden."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h3 className="text-sm font-bold text-navy-900">All Monthly Fee Records</h3>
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
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {feeRecords.map((f) => (
                  <tr key={f.id}>
                    <td className="px-4 py-3 font-bold text-navy-900">{f.monthLabel}</td>
                    <td className="px-4 py-3">{formatCurrency(f.totalAmount)}</td>
                    <td className="px-4 py-3 text-emerald-700 font-semibold">
                      {formatCurrency(f.amountPaid)}
                    </td>
                    <td className="px-4 py-3 text-rose-700 font-semibold">
                      {formatCurrency(f.remainingBalance)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{formatDate(f.dueDate)}</td>
                    <td className="px-4 py-3"><StatusBadge value={f.status} /></td>
                    <td className="px-4 py-3 text-right">
                      {f.remainingBalance > 0 ? (
                        <button
                          type="button"
                          onClick={() => openProofModal(f)}
                          className="btn-primary py-1.5 px-3 text-xs"
                        >
                          Upload Proof
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => downloadReceipt(f)}
                          className="btn-secondary py-1.5 px-3 text-xs"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Receipt
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Upload Payment Proof Modal */}
      <Modal
        open={Boolean(uploadFee)}
        onClose={() => setUploadFee(null)}
        title={`Upload Payment Proof — ${uploadFee?.monthLabel}`}
        subtitle={`Remaining balance: ${formatCurrency(uploadFee?.remainingBalance)}. Verified manually by your warden.`}
      >
        <form onSubmit={handleSubmitProof} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Amount Paid (₹) *</label>
              <input
                type="number"
                required
                min={1}
                max={uploadFee?.remainingBalance}
                className="input-field"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Method *</label>
              <select
                className="input-field"
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label-text">UPI / Bank Reference / UTR *</label>
            <input
              required
              className="input-field"
              placeholder="e.g., UPI-435689012344"
              value={form.transactionRef}
              onChange={(e) => setForm({ ...form, transactionRef: e.target.value })}
            />
          </div>

          <div>
            <label className="label-text">Upload Screenshot / Receipt</label>
            <input
              type="file"
              accept="image/*,.pdf"
              onChange={handleFileChange}
              className="text-xs"
            />
            {uploadingFile && <p className="text-xs text-brand-600 mt-1">Processing file...</p>}
            {form.receiptUrl && (
              <p className="text-xs text-emerald-600 mt-1 font-medium">Receipt attached cleanly.</p>
            )}
          </div>

          <div>
            <label className="label-text">Notes (Optional)</label>
            <input
              className="input-field"
              placeholder="Any message for the warden..."
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setUploadFee(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting || uploadingFile} className="btn-primary">
              {submitting ? 'Submitting...' : 'Submit for Verification'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
