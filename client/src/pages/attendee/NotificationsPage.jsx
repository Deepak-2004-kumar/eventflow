import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import EmptyState from '../../components/ui/EmptyState';
import AnimatedPage from '../../components/ui/AnimatedPage';
import { formatRelativeTime } from '../../utils/format';

export default function NotificationsPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
  });

  const markRead = useMutation({
    mutationFn: (id) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllRead = useMutation({
    mutationFn: () => api.post('/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  return (
    <AnimatedPage className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">Notifications</h1>
          <p className="text-sm text-[#64748B]">
            Booking confirmations, event updates, and real-time account alerts.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => markAllRead.mutate()}
            className="btn-secondary text-xs"
          >
            <CheckCheck className="h-4 w-4 text-[#6366F1]" /> Mark all read ({unreadCount})
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="card h-48 animate-pulse bg-slate-100" />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All caught up"
          description="You have no notifications right now."
        />
      ) : (
        <div className="card divide-y divide-[#E2E8F0] overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`flex flex-wrap items-start justify-between gap-4 p-5 transition ${
                !n.is_read ? 'bg-indigo-50/40' : 'bg-white'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    !n.is_read ? 'bg-[#6366F1] text-white' : 'bg-slate-100 text-[#64748B]'
                  }`}
                >
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0F172A]">{n.title}</p>
                  <p className="mt-0.5 text-sm text-[#64748B]">{n.message}</p>
                  <p className="mt-1.5 text-xs text-slate-400">
                    {formatRelativeTime(n.created_at)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {n.link && (
                  <Link to={n.link} className="btn-secondary px-3 py-1.5 text-xs">
                    Open
                  </Link>
                )}
                {!n.is_read && (
                  <button
                    type="button"
                    onClick={() => markRead.mutate(n.id)}
                    className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-[#6366F1] hover:bg-indigo-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </AnimatedPage>
  );
}
