import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellRing, Check, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import {
  enableBrowserPushNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../../services/notificationService';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatRelativeTime } from '../../utils/formatters';

export function NotificationsPage() {
  const { user, isDemo } = useAuth();
  const { notifications, unreadNotificationsCount } = useHostelData();
  const [filter, setFilter] = useState('all');
  const navigate = useNavigate();

  const displayed = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const handleEnablePush = async () => {
    const res = await enableBrowserPushNotifications(user?.uid);
    if (res.supported) {
      toast.success('Browser push notifications enabled.');
    } else {
      toast.info(res.message);
    }
  };

  const handleOpen = async (n) => {
    if (!n.read) {
      await markNotificationRead(n.id, isDemo);
    }
    if (n.link) navigate(n.link);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Notification Center</h1>
          <p className="text-sm text-slate-600">
            Real-time alerts for fees, receipts, complaints, and announcements ({unreadNotificationsCount} unread).
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={handleEnablePush} className="btn-secondary text-xs">
            <BellRing className="h-4 w-4 text-brand-600" />
            Enable Browser Push
          </button>
          {unreadNotificationsCount > 0 && (
            <button
              type="button"
              onClick={() => markAllNotificationsRead(notifications, isDemo)}
              className="btn-primary text-xs"
            >
              <CheckCheck className="h-4 w-4" />
              Mark All Read
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            filter === 'all' ? 'bg-navy-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter('unread')}
          className={`rounded-xl px-4 py-2 text-xs font-bold ${
            filter === 'unread' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          Unread ({unreadNotificationsCount})
        </button>
      </div>

      {displayed.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description="Important updates about fees, complaints, and notices will appear here."
        />
      ) : (
        <div className="card-surface divide-y divide-slate-100 overflow-hidden">
          {displayed.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 p-4 sm:p-5 transition-colors ${
                !n.read ? 'bg-brand-50/40' : 'bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => handleOpen(n)}
                className="flex items-start gap-3 text-left flex-1 min-w-0"
              >
                <span
                  className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${
                    !n.read ? 'bg-brand-600' : 'bg-slate-300'
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-navy-900">{n.title}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{n.message}</p>
                  <p className="mt-1 text-xs text-slate-400">{formatRelativeTime(n.createdAt)}</p>
                </div>
              </button>

              {!n.read && (
                <button
                  type="button"
                  onClick={() => markNotificationRead(n.id, isDemo)}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <Check className="h-3.5 w-3.5 inline mr-1" />
                  Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
