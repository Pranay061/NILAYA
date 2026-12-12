import { useMemo, useState } from 'react';
import { Check, Megaphone, Paperclip } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import { isAnnouncementForStudent, markAnnouncementRead } from '../../services/announcementService';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ANNOUNCEMENT_CATEGORIES } from '../../utils/constants';
import { formatDate, formatRelativeTime } from '../../utils/formatters';

export function StudentAnnouncements() {
  const { user, isDemo } = useAuth();
  const { announcements, myStudent, rooms } = useHostelData();
  const [categoryFilter, setCategoryFilter] = useState('all');

  const visible = useMemo(() => {
    return announcements.filter((a) => {
      if (!isAnnouncementForStudent(a, myStudent, rooms)) return false;
      if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
      return true;
    });
  }, [announcements, myStudent, rooms, categoryFilter]);

  const handleMarkRead = async (annId) => {
    await markAnnouncementRead(annId, user?.uid, isDemo);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Hostel Announcements</h1>
          <p className="text-sm text-slate-600">
            Official notices, mess menu updates, and maintenance alerts from your warden.
          </p>
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="input-field w-full sm:w-64"
        >
          <option value="all">All Categories</option>
          {ANNOUNCEMENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements available"
          description="Published announcements for your hostel or room will appear here."
        />
      ) : (
        <div className="space-y-4">
          {visible.map((a) => {
            const isRead = a.readBy?.includes(user?.uid);
            return (
              <div
                key={a.id}
                className={`card-surface p-5 ${
                  !isRead ? 'border-l-4 border-l-brand-600' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge value={a.priority} />
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                      {a.category}
                    </span>
                    {!isRead && (
                      <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700">
                        NEW
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">{formatRelativeTime(a.createdAt)}</span>
                </div>

                <h3 className="mt-3 text-base font-bold text-navy-900">{a.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 whitespace-pre-line">{a.message}</p>

                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 text-slate-500">
                    <span>Posted by {a.createdBy}</span>
                    {a.expiryDate && <span>• Valid until {formatDate(a.expiryDate)}</span>}
                    {a.attachmentUrl && (
                      <a
                        href={a.attachmentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                        Attachment
                      </a>
                    )}
                  </div>

                  {!isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(a.id)}
                      className="btn-secondary py-1 px-2.5 text-xs"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Mark as Read
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
