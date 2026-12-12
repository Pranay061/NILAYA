import { useState } from 'react';
import { Copy, RefreshCw, RotateCcw, Save } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { regenerateInviteCode } from '../../services/authService';
import { DEFAULT_SLA_HOURS, DEFAULT_TIMEZONE } from '../../utils/constants';

export function WardenSettings() {
  const { hostel, saveHostel, setHostel, isDemo, resetDemo } = useAuth();

  const [form, setForm] = useState({
    name: hostel?.name || '',
    address: hostel?.address || '',
    contactPhone: hostel?.contactPhone || '',
    contactEmail: hostel?.contactEmail || '',
    defaultMonthlyFee: hostel?.defaultMonthlyFee || 7500,
    defaultDueDay: hostel?.defaultDueDay || 10,
    timezone: hostel?.timezone || DEFAULT_TIMEZONE,
    slaUrgent: hostel?.slaHours?.Urgent || DEFAULT_SLA_HOURS.Urgent,
    slaHigh: hostel?.slaHours?.High || DEFAULT_SLA_HOURS.High,
    slaMedium: hostel?.slaHours?.Medium || DEFAULT_SLA_HOURS.Medium,
    slaLow: hostel?.slaHours?.Low || DEFAULT_SLA_HOURS.Low,
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveHostel({
        name: form.name,
        address: form.address,
        contactPhone: form.contactPhone,
        contactEmail: form.contactEmail,
        defaultMonthlyFee: Number(form.defaultMonthlyFee),
        defaultDueDay: Number(form.defaultDueDay),
        timezone: form.timezone,
        slaHours: {
          Urgent: Number(form.slaUrgent),
          High: Number(form.slaHigh),
          Medium: Number(form.slaMedium),
          Low: Number(form.slaLow),
        },
      });
      toast.success('Hostel settings saved.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRegenCode = async () => {
    try {
      const code = await regenerateInviteCode(
        hostel.id,
        hostel.name,
        hostel.defaultMonthlyFee,
        isDemo
      );
      setHostel((prev) => ({ ...prev, inviteCode: code }));
      toast.success(`New invite code generated: ${code}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Hostel Settings</h1>
        <p className="text-sm text-slate-600">
          Configure hostel details, fee defaults, timezone, SLA resolution targets, and student invite codes.
        </p>
      </div>

      {/* Student Invite Code Card */}
      <div className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-brand-50/40 border-brand-200">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
            Student Registration Invite Code
          </p>
          <p className="mt-1 text-2xl font-extrabold tracking-widest text-navy-900">
            {hostel?.inviteCode}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Share this code with incoming students so they register directly under your hostel.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(hostel?.inviteCode || '');
              toast.success('Invite code copied.');
            }}
            className="btn-secondary text-xs"
          >
            <Copy className="h-4 w-4" />
            Copy
          </button>
          <button type="button" onClick={handleRegenCode} className="btn-primary text-xs">
            <RefreshCw className="h-4 w-4" />
            Regenerate
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="card-surface p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Hostel / PG Name</label>
            <input
              required
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Contact Phone</label>
            <input
              required
              className="input-field"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="label-text">Contact Email</label>
            <input
              type="email"
              className="input-field"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Address</label>
            <input
              className="input-field"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label-text">Default Monthly Fee (₹)</label>
            <input
              type="number"
              className="input-field"
              value={form.defaultMonthlyFee}
              onChange={(e) => setForm({ ...form, defaultMonthlyFee: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Default Due Day of Month</label>
            <input
              type="number"
              min={1}
              max={28}
              className="input-field"
              value={form.defaultDueDay}
              onChange={(e) => setForm({ ...form, defaultDueDay: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Hostel Timezone</label>
            <select
              className="input-field"
              value={form.timezone}
              onChange={(e) => setForm({ ...form, timezone: e.target.value })}
            >
              <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
              <option value="UTC">UTC</option>
              <option value="Asia/Dubai">Asia/Dubai (GST)</option>
              <option value="Asia/Singapore">Asia/Singapore (SGT)</option>
            </select>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <p className="label-text mb-3">Complaint SLA Resolution Targets (Hours)</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="text-xs text-slate-600">Urgent</label>
              <input
                type="number"
                className="input-field mt-1"
                value={form.slaUrgent}
                onChange={(e) => setForm({ ...form, slaUrgent: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">High</label>
              <input
                type="number"
                className="input-field mt-1"
                value={form.slaHigh}
                onChange={(e) => setForm({ ...form, slaHigh: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">Medium</label>
              <input
                type="number"
                className="input-field mt-1"
                value={form.slaMedium}
                onChange={(e) => setForm({ ...form, slaMedium: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs text-slate-600">Low</label>
              <input
                type="number"
                className="input-field mt-1"
                value={form.slaLow}
                onChange={(e) => setForm({ ...form, slaLow: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          {isDemo ? (
            <button
              type="button"
              onClick={() => {
                resetDemo();
                toast.success('Demo environment reset to initial sample records.');
              }}
              className="btn-secondary text-rose-600 border-rose-200 hover:bg-rose-50"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Demo Data
            </button>
          ) : (
            <span />
          )}

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
