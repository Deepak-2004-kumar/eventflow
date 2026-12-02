import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Briefcase, CheckCircle2 } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/ui/StatusBadge';

export default function BecomeOrganizerPage() {
  const { user } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [orgName, setOrgName] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');
  const [experience, setExperience] = useState('');

  const { data: appData, isLoading } = useQuery({
    queryKey: ['my-organizer-app'],
    queryFn: async () => (await api.get('/auth/organizer-application')).data.data.application,
  });

  const submitMutation = useMutation({
    mutationFn: (payload) => api.post('/auth/organizer-application', payload),
    onSuccess: (res) => {
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['my-organizer-app'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  if (user?.role === 'organizer' || user?.role === 'admin') {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
        <h1 className="mt-3 font-display text-2xl font-bold text-slate-900">
          You already have Organizer Access
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Head over to the Organizer Studio to create and manage events.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-950">Become an Event Organizer</h1>
        <p className="text-sm text-slate-500">
          Apply to unlock event creation, multi-tier ticketing, QR door check-in, and revenue analytics.
        </p>
      </div>

      {!isLoading && appData ? (
        <div className="card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">
              {appData.organization_name}
            </h2>
            <StatusBadge status={appData.status} />
          </div>
          <p className="text-sm text-slate-600">{appData.description}</p>
          {appData.review_notes && (
            <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
              <strong>Admin Note:</strong> {appData.review_notes}
            </p>
          )}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitMutation.mutate({
              organization_name: orgName,
              website: website || null,
              description,
              experience: experience || null,
            });
          }}
          className="card space-y-4 p-6"
        >
          <div className="flex items-center gap-2 text-indigo-600">
            <Briefcase className="h-5 w-5" />
            <h2 className="font-display text-lg font-bold text-slate-900">Organizer Application</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Organization / Brand Name</label>
            <input
              type="text"
              required
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder="e.g. Horizon Tech Meetups"
              className="input-field mt-1"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Website (Optional)</label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://yourcompany.com"
              className="input-field mt-1"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Describe the events you plan to host
            </label>
            <textarea
              required
              rows={3}
              minLength={20}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell us about your audience, format, and expected capacity..."
              className="input-field mt-1"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Prior Experience (Optional)</label>
            <input
              type="text"
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="e.g. Hosted 12 developer meetups in Austin"
              className="input-field mt-1"
            />
          </div>

          <button type="submit" disabled={submitMutation.isPending} className="btn-primary">
            {submitMutation.isPending ? 'Submitting...' : 'Submit Application'}
          </button>
        </form>
      )}
    </div>
  );
}
