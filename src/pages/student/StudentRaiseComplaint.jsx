import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import { createComplaint } from '../../services/complaintService';
import { uploadHostelFile } from '../../services/storageService';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES } from '../../utils/constants';

export function StudentRaiseComplaint() {
  const { user, hostel, isDemo } = useAuth();
  const { myStudent } = useHostelData();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    category: COMPLAINT_CATEGORIES[0],
    subject: '',
    description: '',
    roomNumber: '',
    priority: 'Medium',
    attachments: [],
  });
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (myStudent?.roomNumber) {
      setForm((f) => ({ ...f, roomNumber: f.roomNumber || myStudent.roomNumber }));
    }
  }, [myStudent]);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadHostelFile({ file, hostelId: hostel.id, folder: 'complaints', isDemo });
      setForm((f) => ({ ...f, attachments: [...f.attachments, url] }));
      toast.success('Photo attached.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) {
      toast.error('Please enter both subject and description.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createComplaint(
        {
          hostelId: hostel.id,
          studentId: myStudent?.id || user.studentId || '',
          userId: user.uid,
          studentName: myStudent?.fullName || user.name,
          roomNumber: form.roomNumber || myStudent?.roomNumber || 'N/A',
          category: form.category,
          subject: form.subject,
          description: form.description,
          reportingChannel: 'Student Portal',
          priority: form.priority,
          status: 'Submitted',
          attachments: form.attachments,
        },
        isDemo
      );
      toast.success(`Complaint ${created.ticketId} submitted! Your warden has been notified.`);
      navigate('/student/complaints');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Raise a Complaint</h1>
        <p className="text-sm text-slate-600">
          Report maintenance, food, Wi-Fi, water, electricity, or safety issues directly to your warden.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card-surface p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label-text">Category *</label>
            <select
              className="input-field"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {COMPLAINT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Room Number</label>
            <input
              className="input-field"
              placeholder="e.g., 101"
              value={form.roomNumber}
              onChange={(e) => setForm({ ...form, roomNumber: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Priority</label>
            <select
              className="input-field"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              {COMPLAINT_PRIORITIES.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label-text">Subject *</label>
          <input
            required
            className="input-field"
            placeholder="Brief title of the issue"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          />
        </div>

        <div>
          <label className="label-text">Detailed Description *</label>
          <textarea
            required
            rows={4}
            className="input-field"
            placeholder="Describe what happened, where, and since when..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div>
          <label className="label-text">Attach Photo (Optional)</label>
          <label className="flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600 cursor-pointer hover:bg-slate-100">
            <Upload className="h-4 w-4 text-brand-600" />
            <span>{uploading ? 'Uploading photo...' : 'Choose image to attach'}</span>
            <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
          </label>
          {form.attachments.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {form.attachments.map((url, idx) => (
                <img
                  key={idx}
                  src={url}
                  alt="Attachment"
                  className="h-16 w-16 rounded-lg object-cover border border-slate-200"
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => navigate('/student/complaints')}
            className="btn-secondary"
          >
            Cancel
          </button>
          <button type="submit" disabled={submitting || uploading} className="btn-primary">
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </div>
  );
}
