import { useState } from 'react';
import { Edit3, Megaphone, Paperclip, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import {
  createAnnouncement,
  deleteAnnouncement,
  updateAnnouncement,
} from '../../services/announcementService';
import { uploadHostelFile } from '../../services/storageService';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import {
  ANNOUNCEMENT_AUDIENCES,
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_PRIORITIES,
} from '../../utils/constants';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

const EMPTY_FORM = {
  title: '',
  message: '',
  category: ANNOUNCEMENT_CATEGORIES[0],
  priority: 'Normal',
  audienceType: 'All students',
  audienceTargets: [],
  expiryDate: '',
  attachmentUrl: '',
};

export function WardenAnnouncements() {
  const { user, hostel, isDemo } = useAuth();
  const { announcements, students, rooms } = useHostelData();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const floors = Array.from(new Set(rooms.map((r) => r.floor)));

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (ann) => {
    setEditing(ann);
    setForm({
      title: ann.title,
      message: ann.message,
      category: ann.category,
      priority: ann.priority,
      audienceType: ann.audienceType || 'All students',
      audienceTargets: ann.audienceTargets || [],
      expiryDate: ann.expiryDate || '',
      attachmentUrl: ann.attachmentUrl || '',
    });
    setModalOpen(true);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadHostelFile({ file, hostelId: hostel.id, folder: 'announcements', isDemo });
      setForm((f) => ({ ...f, attachmentUrl: url }));
      toast.success('Attachment attached.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const toggleTarget = (val) => {
    setForm((f) => {
      const set = new Set(f.audienceTargets);
      if (set.has(val)) set.delete(val);
      else set.add(val);
      return { ...f, audienceTargets: Array.from(set) };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await updateAnnouncement(editing.id, form, isDemo);
        toast.success('Announcement updated.');
      } else {
        await createAnnouncement(
          {
            ...form,
            hostelId: hostel.id,
            createdBy: user.name,
            published: true,
          },
          students,
          isDemo
        );
        toast.success('Announcement published & students notified.');
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    await deleteAnnouncement(confirmDelete.id, isDemo);
    toast.success('Announcement deleted.');
    setConfirmDelete(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Announcements</h1>
          <p className="text-sm text-slate-600">
            Broadcast hostel notices, food menus, fee reminders, and emergency alerts with audience targeting.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Announcement
        </button>
      </div>

      {announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements published"
          description="Publish your first notice so students see it immediately in their portal."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {announcements.map((a) => (
            <div key={a.id} className="card-surface p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge value={a.priority} />
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {a.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(a)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(a)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 text-base font-bold text-navy-900">{a.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 whitespace-pre-line">{a.message}</p>

                {a.attachmentUrl && (
                  <a
                    href={a.attachmentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:underline"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    View Attachment
                  </a>
                )}
              </div>

              <div className="border-t border-slate-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Audience: <strong className="text-slate-700">{a.audienceType}</strong>
                  {a.audienceTargets?.length > 0 && ` (${a.audienceTargets.join(', ')})`}
                </span>
                <span>
                  Read by <strong>{a.readBy?.length || 0}</strong> • {formatRelativeTime(a.createdAt)}
                  {a.expiryDate && ` • Expires ${formatDate(a.expiryDate)}`}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Announcement' : 'Publish New Announcement'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label-text">Title *</label>
            <input
              required
              className="input-field"
              placeholder="e.g., Sunday Dinner Special & Mess Timings"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-text">Category</label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {ANNOUNCEMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Priority</label>
              <select
                className="input-field"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                {ANNOUNCEMENT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Expiry Date</label>
              <input
                type="date"
                className="input-field"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label-text">Audience</label>
            <select
              className="input-field"
              value={form.audienceType}
              onChange={(e) => setForm({ ...form, audienceType: e.target.value, audienceTargets: [] })}
            >
              {ANNOUNCEMENT_AUDIENCES.map((aud) => (
                <option key={aud} value={aud}>{aud}</option>
              ))}
            </select>
          </div>

          {form.audienceType === 'Specific floors' && (
            <div className="flex flex-wrap gap-2">
              {floors.map((fl) => (
                <button
                  key={fl}
                  type="button"
                  onClick={() => toggleTarget(fl)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                    form.audienceTargets.includes(fl)
                      ? 'border-brand-600 bg-brand-50 text-brand-700'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  {fl}
                </button>
              ))}
            </div>
          )}

          {form.audienceType === 'Specific rooms' && (
            <div className="flex flex-wrap gap-2">
              {rooms.map((rm) => (
                <button
                  key={rm.id}
                  type="button"
                  onClick={() => toggleTarget(rm.roomNumber)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold border ${
                    form.audienceTargets.includes(rm.roomNumber)
                      ? 'border-brand-600 bg-brand-50 text-brand-700'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  Room {rm.roomNumber}
                </button>
              ))}
            </div>
          )}

          {form.audienceType === 'Selected students' && (
            <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 p-2 grid grid-cols-2 gap-1.5">
              {students.map((s) => (
                <label key={s.id} className="flex items-center gap-2 text-xs text-slate-700 p-1">
                  <input
                    type="checkbox"
                    checked={form.audienceTargets.includes(s.id)}
                    onChange={() => toggleTarget(s.id)}
                  />
                  {s.fullName}
                </label>
              ))}
            </div>
          )}

          <div>
            <label className="label-text">Message *</label>
            <textarea
              required
              rows={4}
              className="input-field"
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>

          <div>
            <label className="label-text">Attachment (Image or PDF)</label>
            <input type="file" accept="image/*,.pdf" onChange={handleFileChange} className="text-xs" />
            {uploading && <p className="text-xs text-brand-600 mt-1">Uploading...</p>}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving || uploading} className="btn-primary">
              {saving ? 'Publishing...' : editing ? 'Save Changes' : 'Publish Announcement'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={handleDelete}
        title="Delete Announcement"
        message={`Delete "${confirmDelete?.title}"? Students will no longer see this notice.`}
        confirmLabel="Delete"
      />
    </div>
  );
}
