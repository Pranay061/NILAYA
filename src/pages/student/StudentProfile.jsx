import { useEffect, useState } from 'react';
import { Lock, Save, UserCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import { updateOwnStudentProfile } from '../../services/studentService';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/formatters';

export function StudentProfile() {
  const { isDemo } = useAuth();
  const { myStudent } = useHostelData();

  const [form, setForm] = useState({
    mobile: '',
    courseOrOccupation: '',
    institution: '',
    parentName: '',
    parentMobile: '',
    emergencyContact: '',
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (myStudent) {
      setForm({
        mobile: myStudent.mobile || '',
        courseOrOccupation: myStudent.courseOrOccupation || '',
        institution: myStudent.institution || '',
        parentName: myStudent.parentName || '',
        parentMobile: myStudent.parentMobile || '',
        emergencyContact: myStudent.emergencyContact || '',
      });
    }
  }, [myStudent]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!myStudent) return;
    if (form.mobile.trim().length < 10) {
      toast.error('Please enter a valid 10-digit mobile number.');
      return;
    }
    setSaving(true);
    try {
      await updateOwnStudentProfile(myStudent.id, form, isDemo);
      toast.success('Profile contact details updated.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!myStudent) {
    return (
      <div className="card-surface p-8 text-center text-sm text-slate-500">
        Loading your resident profile...
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">My Profile</h1>
          <p className="text-sm text-slate-600">
            Update your personal & emergency contacts. Hostel allocation fields are warden-managed.
          </p>
        </div>
        <StatusBadge value={myStudent.accountStatus} />
      </div>

      {/* Warden-Managed Read-Only Summary */}
      <div className="card-surface p-5 bg-slate-50/80">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
          <Lock className="h-3.5 w-3.5" />
          Warden-Managed Details (Read Only)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-500">Full Name</p>
            <p className="font-bold text-navy-900">{myStudent.fullName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Registration No</p>
            <p className="font-bold text-navy-900">{myStudent.registrationNumber}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Room & Bed</p>
            <p className="font-bold text-navy-900">
              {myStudent.roomNumber ? `Rm ${myStudent.roomNumber} (${myStudent.bedNumber})` : 'Unassigned'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Monthly Fee / Joined</p>
            <p className="font-bold text-navy-900">
              {formatCurrency(myStudent.monthlyFee)} • {formatDate(myStudent.joiningDate)}
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="card-surface p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-navy-900 pb-2 border-b border-slate-100">
          <UserCircle className="h-4 w-4 text-brand-600" />
          Editable Personal & Guardian Information
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Email (Registered)</label>
            <input disabled className="input-field" value={myStudent.email} />
          </div>
          <div>
            <label className="label-text">Mobile Number *</label>
            <input
              required
              className="input-field"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
            />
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
            <label className="label-text">Emergency Contact *</label>
            <input
              required
              className="input-field"
              value={form.emergencyContact}
              onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
            />
          </div>
        </div>

        <div className="flex justify-end pt-3 border-t border-slate-100">
          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Update Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
