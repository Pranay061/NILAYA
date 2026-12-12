import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import { exportToCsv } from '../../utils/csv';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { computeComplaintSla } from '../../utils/feeStatus';

const REPORT_TYPES = [
  { id: 'monthly_collection', label: 'Monthly Fee Collection' },
  { id: 'pending_fees', label: 'Pending Fees Report' },
  { id: 'overdue_payments', label: 'Overdue Payments Report' },
  { id: 'student_list', label: 'Student Directory' },
  { id: 'room_occupancy', label: 'Room Occupancy' },
  { id: 'complaints', label: 'Complaint Summary' },
  { id: 'complaint_resolution', label: 'Complaint SLA & Resolution' },
];

export function WardenReports() {
  const { hostel } = useAuth();
  const { students, rooms, feeRecords, complaints } = useHostelData();
  const [selectedReport, setSelectedReport] = useState('monthly_collection');

  const reportData = useMemo(() => {
    switch (selectedReport) {
      case 'monthly_collection': {
        const byMonth = {};
        feeRecords.forEach((f) => {
          if (!byMonth[f.monthKey]) {
            byMonth[f.monthKey] = {
              month: f.monthLabel,
              totalBilled: 0,
              collected: 0,
              balance: 0,
              records: 0,
            };
          }
          byMonth[f.monthKey].totalBilled += Number(f.totalAmount || 0);
          byMonth[f.monthKey].collected += Number(f.amountPaid || 0);
          byMonth[f.monthKey].balance += Number(f.remainingBalance || 0);
          byMonth[f.monthKey].records += 1;
        });
        return {
          columns: [
            { key: 'month', label: 'Month' },
            { key: 'records', label: 'Students Billed' },
            { key: 'totalBilled', label: 'Total Billed', fmt: formatCurrency },
            { key: 'collected', label: 'Collected', fmt: formatCurrency },
            { key: 'balance', label: 'Pending Balance', fmt: formatCurrency },
          ],
          rows: Object.values(byMonth),
        };
      }
      case 'pending_fees':
        return {
          columns: [
            { key: 'studentName', label: 'Student' },
            { key: 'roomNumber', label: 'Room' },
            { key: 'monthLabel', label: 'Month' },
            { key: 'remainingBalance', label: 'Remaining', fmt: formatCurrency },
            { key: 'dueDate', label: 'Due Date', fmt: formatDate },
            { key: 'status', label: 'Status' },
          ],
          rows: feeRecords.filter((f) => f.status === 'Pending' || f.status === 'Partially Paid'),
        };
      case 'overdue_payments':
        return {
          columns: [
            { key: 'studentName', label: 'Student' },
            { key: 'roomNumber', label: 'Room' },
            { key: 'monthLabel', label: 'Month' },
            { key: 'remainingBalance', label: 'Overdue Amount', fmt: formatCurrency },
            { key: 'dueDate', label: 'Due Date', fmt: formatDate },
          ],
          rows: feeRecords.filter((f) => f.status === 'Overdue'),
        };
      case 'student_list':
        return {
          columns: [
            { key: 'registrationNumber', label: 'Reg No' },
            { key: 'fullName', label: 'Full Name' },
            { key: 'mobile', label: 'Mobile' },
            { key: 'roomNumber', label: 'Room' },
            { key: 'bedNumber', label: 'Bed' },
            { key: 'monthlyFee', label: 'Monthly Fee', fmt: formatCurrency },
            { key: 'accountStatus', label: 'Status' },
          ],
          rows: students,
        };
      case 'room_occupancy':
        return {
          columns: [
            { key: 'roomNumber', label: 'Room' },
            { key: 'floor', label: 'Floor' },
            { key: 'roomType', label: 'Type' },
            { key: 'totalCapacity', label: 'Capacity' },
            { key: 'occupiedBeds', label: 'Occupied' },
            { key: 'availableBeds', label: 'Available' },
            { key: 'status', label: 'Status' },
          ],
          rows: rooms,
        };
      case 'complaints':
        return {
          columns: [
            { key: 'ticketId', label: 'Ticket' },
            { key: 'studentName', label: 'Student' },
            { key: 'roomNumber', label: 'Room' },
            { key: 'category', label: 'Category' },
            { key: 'reportingChannel', label: 'Channel' },
            { key: 'priority', label: 'Priority' },
            { key: 'status', label: 'Status' },
          ],
          rows: complaints,
        };
      case 'complaint_resolution':
        return {
          columns: [
            { key: 'ticketId', label: 'Ticket' },
            { key: 'category', label: 'Category' },
            { key: 'priority', label: 'Priority' },
            { key: 'status', label: 'Status' },
            { key: 'elapsedHours', label: 'Elapsed (hrs)' },
            { key: 'targetHours', label: 'SLA Target (hrs)' },
            { key: 'slaState', label: 'SLA Status' },
          ],
          rows: complaints.map((c) => {
            const sla = computeComplaintSla(c, hostel?.slaHours);
            return {
              ...c,
              elapsedHours: sla.elapsedHours,
              targetHours: sla.targetHours,
              slaState: c.status === 'Resolved' ? 'Met / Closed' : sla.isBreached ? 'Breached' : 'On Track',
            };
          }),
        };
      default:
        return { columns: [], rows: [] };
    }
  }, [selectedReport, feeRecords, students, rooms, complaints, hostel]);

  const handleDownloadCsv = () => {
    const ok = exportToCsv(
      `nilaya-${selectedReport}-${new Date().toISOString().slice(0, 10)}.csv`,
      reportData.rows,
      reportData.columns.map((c) => ({ key: c.key, label: c.label }))
    );
    if (ok) toast.success('Report exported as CSV.');
    else toast.error('No rows available to export.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Reports & Analytics</h1>
          <p className="text-sm text-slate-600">
            Generate, inspect, and download operational and financial reports in CSV format.
          </p>
        </div>
        <button type="button" onClick={handleDownloadCsv} className="btn-primary">
          <Download className="h-4 w-4" />
          Download CSV
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {REPORT_TYPES.map((rep) => (
          <button
            key={rep.id}
            type="button"
            onClick={() => setSelectedReport(rep.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              selectedReport === rep.id
                ? 'bg-navy-900 text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            {rep.label}
          </button>
        ))}
      </div>

      <div className="card-surface overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-3.5 flex items-center justify-between">
          <h2 className="text-sm font-bold text-navy-900">
            {REPORT_TYPES.find((r) => r.id === selectedReport)?.label}
          </h2>
          <span className="text-xs font-semibold text-slate-500">{reportData.rows.length} rows</span>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                {reportData.columns.map((col) => (
                  <th key={col.key} className="px-4 py-3 text-left">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {reportData.rows.map((row, idx) => (
                <tr key={row.id || idx} className="hover:bg-slate-50/70">
                  {reportData.columns.map((col) => (
                    <td key={col.key} className="px-4 py-3 text-slate-700">
                      {col.fmt ? col.fmt(row[col.key]) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))}
              {reportData.rows.length === 0 && (
                <tr>
                  <td colSpan={reportData.columns.length} className="px-4 py-8 text-center text-slate-500">
                    No matching records for this report.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
