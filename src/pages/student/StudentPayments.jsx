import { useState } from 'react';
import { Eye, ReceiptText } from 'lucide-react';
import { useHostelData } from '../../contexts/DataContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatCurrency, formatDateTime } from '../../utils/formatters';

export function StudentPayments() {
  const { payments } = useHostelData();
  const [preview, setPreview] = useState(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Payment History</h1>
        <p className="text-sm text-slate-600">
          Complete log of your submitted receipts and warden-recorded hostel payments.
        </p>
      </div>

      {payments.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No payment transactions yet"
          description="Uploaded payment proofs and verified receipts will appear here."
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">Month</th>
                  <th className="px-4 py-3 text-left">Amount</th>
                  <th className="px-4 py-3 text-left">Method</th>
                  <th className="px-4 py-3 text-left">Reference</th>
                  <th className="px-4 py-3 text-left">Date</th>
                  <th className="px-4 py-3 text-left">Verification</th>
                  <th className="px-4 py-3 text-right">Proof</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-bold text-navy-900">{p.monthLabel}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="px-4 py-3">{p.method}</td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-600">
                      {p.transactionRef || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDateTime(p.createdAt)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge value={p.verificationStatus} />
                      {p.rejectionReason && (
                        <p className="mt-1 text-[11px] text-rose-600">{p.rejectionReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.receiptUrl ? (
                        <button
                          type="button"
                          onClick={() => setPreview(p)}
                          className="btn-secondary py-1 px-2.5 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={`Receipt — ${preview?.monthLabel}`}
        subtitle={`Ref: ${preview?.transactionRef}`}
      >
        {preview?.receiptUrl && (
          <img
            src={preview.receiptUrl}
            alt="Payment receipt"
            className="w-full rounded-xl border border-slate-200 max-h-96 object-contain"
          />
        )}
      </Modal>
    </div>
  );
}
