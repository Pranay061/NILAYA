import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Copy,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import { createStudent, deleteStudentRecord, updateStudent } from '../../services/studentService';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/EmptyState';
import { exportToCsv } from '../../utils/csv';
import { formatCurrency, getMonthKey } from '../../utils/formatters';

const PAGE_SIZE = 8;

const EMPTY_FORM = {
  fullName: '',
  registrationNumber: '',
  email: '',
  mobile: '',
  gender: 'Male',
  courseOrOccupation: '',
  institution: '',
  parentName: '',
  parentMobile: '',
  emergencyContact: '',
  joiningDate: new Date().toISOString().slice(0, 10),
  roomId: '',
  bedNumber: '',
  monthlyFee: 7500,
  accountStatus: 'Active',
};

export function WardenStudents() {
  const { hostel, isDemo } = useAuth();
  const { students, rooms, feeRecords } = useHostelData();
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('q') || '');
  const [roomFilter, setRoomFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const curMonthKey = getMonthKey(new Date());

  const studentPaymentStatusMap = useMemo(() => {
    const map = {};
    students.forEach((s) => {
      const rec =
        feeRecords.find((f) => f.studentId === s.id && f.monthKey === curMonthKey) ||
        feeRecords.find((f) => f.studentId === s.id);
      map[s.id] = rec?.status || 'No Record';
    });
    return map;
  }, [students, feeRecords, curMonthKey]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students
      .filter((s) => {
        if (q) {
          const hit =
            s.fullName?.toLowerCase().includes(q) ||
            s.registrationNumber?.toLowerCase().includes(q) ||
            s.roomNumber?.toLowerCase().includes(q) ||
            s.mobile?.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (roomFilter !== 'all' && s.roomNumber !== roomFilter) return false;
        if (statusFilter !== 'all' && s.accountStatus !== statusFilter) return false;
        if (paymentFilter !== 'all' && studentPaymentStatusMap[s.id] !== paymentFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'room') {
          return String(a.roomNumber || 'ZZZ').localeCompare(String(b.roomNumber || 'ZZZ'), undefined, {
            numeric: true,
          });
        }
        if (sortBy === 'fee') return Number(b.monthlyFee || 0) - Number(a.monthlyFee || 0);
        return String(a.fullName).localeCompare(String(b.fullName));
      });
  }, [students, search, roomFilter, statusFilter, paymentFilter, sortBy, studentPaymentStatusMap]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const paginated = filteredStudents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openAddModal = () => {
    setEditingStudent(null);
    setForm({
      ...EMPTY_FORM,
      registrationNumber: `NIL-${new Date().getFullYear()}-${String(students.length + 1).padStart(3, '0')}`,
      monthlyFee: hostel?.defaultMonthlyFee || 7500,
    });
    setFormOpen(true);
  };

  const openEditModal = (stu) => {
    setEditingStudent(stu);
    setForm({
      fullName: stu.fullName || '',
      registrationNumber: stu.registrationNumber || '',
      email: stu.email || '',
      mobile: stu.mobile || '',
      gender: stu.gender || 'Male',
      courseOrOccupation: stu.courseOrOccupation || '',
      institution: stu.institution || '',
      parentName: stu.parentName || '',
      parentMobile: stu.parentMobile || '',
      emergencyContact: stu.emergencyContact || '',
      joiningDate: stu.joiningDate || '',
      roomId: stu.roomId || '',
      bedNumber: stu.bedNumber || '',
      monthlyFee: stu.monthlyFee || 7500,
      accountStatus: stu.accountStatus || 'Active',
    });
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.mobile.trim() || !form.email.trim()) {
      toast.error('Please fill Full Name, Email, and Mobile Number.');
      return;
    }

    setSaving(true);
    try {
      const selectedRoom = rooms.find((r) => r.id === form.roomId);
      const payload = {
        ...form,
        roomNumber: selectedRoom?.roomNumber || '',
        monthlyFee: Number(form.monthlyFee || 0),
      };

      if (editingStudent) {
        await updateStudent(editingStudent.id, payload, isDemo);
        toast.success(`Updated ${form.fullName}'s profile.`);
      } else {
        await createStudent(hostel.id, hostel.name, payload, isDemo);
        toast.success(`Added student ${form.fullName}.`);
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (stu) => {
    const nextStatus = stu.accountStatus === 'Active' ? 'Inactive' : 'Active';
    await updateStudent(stu.id, { accountStatus: nextStatus }, isDemo);
    toast.success(`${stu.fullName} marked as ${nextStatus}.`);
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      await deleteStudentRecord(confirmDelete.id, isDemo);
      toast.success(`Removed student ${confirmDelete.fullName}.`);
      setConfirmDelete(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyInvite = () => {
    if (!hostel?.inviteCode) return;
    navigator.clipboard?.writeText(hostel.inviteCode);
    toast.success(`Invite code ${hostel.inviteCode} copied! Share with new students.`);
  };

  const handleExportCsv = () => {
    exportToCsv(
      `nilaya-students-${new Date().toISOString().slice(0, 10)}.csv`,
      filteredStudents,
      [
        { key: 'registrationNumber', label: 'Reg No' },
        { key: 'fullName', label: 'Full Name' },
        { key: 'email', label: 'Email' },
        { key: 'mobile', label: 'Mobile' },
        { key: 'roomNumber', label: 'Room' },
        { key: 'bedNumber', label: 'Bed' },
        { key: 'monthlyFee', label: 'Monthly Fee' },
        { key: 'accountStatus', label: 'Account Status' },
        { key: 'parentName', label: 'Guardian' },
        { key: 'parentMobile', label: 'Guardian Mobile' },
      ]
    );
    toast.success('Student directory exported as CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Student Management</h1>
          <p className="text-sm text-slate-600">
            Manage resident profiles, guardian contacts, bed assignments, and account status.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={handleCopyInvite} className="btn-secondary text-xs sm:text-sm">
            <Copy className="h-4 w-4 text-brand-600" />
            Invite Code: {hostel?.inviteCode}
          </button>
          <button type="button" onClick={handleExportCsv} className="btn-secondary text-xs sm:text-sm">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button type="button" onClick={openAddModal} className="btn-primary text-xs sm:text-sm">
            <Plus className="h-4 w-4" />
            Add Student
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card-surface p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, reg number, room, phone..."
            className="input-field pl-9"
          />
        </div>

        <select
          value={roomFilter}
          onChange={(e) => {
            setRoomFilter(e.target.value);
            setPage(1);
          }}
          className="input-field"
        >
          <option value="all">All Rooms</option>
          {rooms.map((r) => (
            <option key={r.id} value={r.roomNumber}>
              Room {r.roomNumber}
            </option>
          ))}
        </select>

        <select
          value={paymentFilter}
          onChange={(e) => {
            setPaymentFilter(e.target.value);
            setPage(1);
          }}
          className="input-field"
        >
          <option value="all">All Fee Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Partially Paid">Partially Paid</option>
          <option value="Overdue">Overdue</option>
        </select>

        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="all">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input-field">
            <option value="name">Sort: Name</option>
            <option value="room">Sort: Room</option>
            <option value="fee">Sort: Fee</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {filteredStudents.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching students"
          description="Try clearing filters or add a new student to this hostel."
          action={
            <button type="button" onClick={openAddModal} className="btn-primary">
              <Plus className="h-4 w-4" />
              Add Student
            </button>
          }
        />
      ) : (
        <div className="card-surface overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3.5 text-left">Student</th>
                  <th className="px-4 py-3.5 text-left">Contact</th>
                  <th className="px-4 py-3.5 text-left">Room / Bed</th>
                  <th className="px-4 py-3.5 text-left">Monthly Fee</th>
                  <th className="px-4 py-3.5 text-left">Fee Status</th>
                  <th className="px-4 py-3.5 text-left">Account</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {paginated.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/warden/students/${s.id}`}
                        className="font-bold text-navy-900 hover:text-brand-600"
                      >
                        {s.fullName}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {s.registrationNumber} • {s.courseOrOccupation || 'Resident'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{s.mobile}</p>
                      <p>{s.email}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {s.roomNumber ? (
                        <span className="font-semibold text-navy-900">
                          Room {s.roomNumber}{' '}
                          <span className="text-slate-500 font-normal">({s.bedNumber})</span>
                        </span>
                      ) : (
                        <span className="text-amber-600 font-medium">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-navy-900">
                      {formatCurrency(s.monthlyFee)}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge value={studentPaymentStatusMap[s.id]} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge value={s.accountStatus} />
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/warden/students/${s.id}`}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                          title="View Profile"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEditModal(s)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-600"
                          title="Edit"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(s)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                          title={s.accountStatus === 'Active' ? 'Deactivate' : 'Activate'}
                        >
                          {s.accountStatus === 'Active' ? (
                            <UserX className="h-4 w-4" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(s)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={filteredStudents.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStudent ? `Edit ${editingStudent.fullName}` : 'Add New Student'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Full Name *</label>
              <input
                className="input-field"
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Registration No *</label>
              <input
                className="input-field"
                required
                value={form.registrationNumber}
                onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Email *</label>
              <input
                type="email"
                className="input-field"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Mobile Number *</label>
              <input
                className="input-field"
                required
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Gender</label>
              <select
                className="input-field"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-text">Course / Occupation</label>
              <input
                className="input-field"
                value={form.courseOrOccupation}
                onChange={(e) => setForm({ ...form, courseOrOccupation: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">College / Organization</label>
              <input
                className="input-field"
                value={form.institution}
                onChange={(e) => setForm({ ...form, institution: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Parent / Guardian Name</label>
              <input
                className="input-field"
                value={form.parentName}
                onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Parent Mobile</label>
              <input
                className="input-field"
                value={form.parentMobile}
                onChange={(e) => setForm({ ...form, parentMobile: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Emergency Contact</label>
              <input
                className="input-field"
                value={form.emergencyContact}
                onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="label-text">Joining Date</label>
              <input
                type="date"
                className="input-field"
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
              />
            </div>
            {!editingStudent && (
              <>
                <div>
                  <label className="label-text">Room (Optional)</label>
                  <select
                    className="input-field"
                    value={form.roomId}
                    onChange={(e) => {
                      const rm = rooms.find((r) => r.id === e.target.value);
                      setForm({
                        ...form,
                        roomId: e.target.value,
                        monthlyFee: rm ? rm.monthlyRent : form.monthlyFee,
                      });
                    }}
                  >
                    <option value="">Unassigned</option>
                    {rooms
                      .filter((r) => r.availableBeds > 0 && r.status !== 'Maintenance')
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          Room {r.roomNumber} ({r.availableBeds} free)
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="label-text">Bed Label</label>
                  <input
                    className="input-field"
                    placeholder="Bed A"
                    value={form.bedNumber}
                    onChange={(e) => setForm({ ...form, bedNumber: e.target.value })}
                  />
                </div>
              </>
            )}
            <div>
              <label className="label-text">Monthly Fee (₹)</label>
              <input
                type="number"
                className="input-field"
                value={form.monthlyFee}
                onChange={(e) => setForm({ ...form, monthlyFee: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setFormOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : editingStudent ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Student Record"
        message={`Remove ${confirmDelete?.fullName} from ${hostel?.name}? Their occupied bed (if any) will be freed.`}
        confirmLabel="Delete Student"
      />
    </div>
  );
}
