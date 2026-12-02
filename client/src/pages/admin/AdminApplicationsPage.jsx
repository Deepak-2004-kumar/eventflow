import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle, Briefcase } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/ui/StatusBadge';
import EmptyState from '../../components/ui/EmptyState';

export default function AdminApplicationsPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: apps = [], isLoading } = useQuery({
    queryKey: ['admin-organizer-apps'],
    queryFn: async () => (await api.get('/admin/organizer-applications')).data.data.applications,
  });

  const reviewMutation = useMutation({
    mutationFn: ({ id, status, review_notes }) =>
      api.patch(`/admin/organizer-applications/${id}`, { status, review_notes }),
    onSuccess: (res) => {
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['admin-organizer-apps'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-950">Organizer Applications</h1>
        <p className="text-sm text-slate-500">Approve or decline attendee requests to host events.</p>
      </div>

      {isLoading ? (
        <div className="card h-48 animate-pulse bg-slate-100" />
      ) : apps.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No organizer applications"
          description="Incoming organizer requests will appear here."
        />
      ) : (
        <div className="space-y-4">
          {apps.map((app) => (
            <div key={app.id} className="card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {app.organization_name}
                  </h3>
                  <StatusBadge status={app.status} />
                </div>
                <p className="text-xs text-slate-500">
                  Applicant: {app.full_name} ({app.email})
                </p>
                <p className="mt-2 text-sm text-slate-600">{app.description}</p>
              </div>

              {app.status === 'pending' && (
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => reviewMutation.mutate({ id: app.id, status: 'approved' })}
                    className="btn-primary px-3.5 py-2 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      reviewMutation.mutate({
                        id: app.id,
                        status: 'rejected',
                        review_notes: 'Does not meet organizer criteria yet.',
                      })
                    }
                    className="btn-secondary px-3.5 py-2 text-xs text-rose-600"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
