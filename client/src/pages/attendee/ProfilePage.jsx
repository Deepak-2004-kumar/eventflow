import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Save, User } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function ProfilePage() {
  const { user, updateUserState } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    city: user?.city || '',
    organization_name: user?.organization_name || '',
    bio: user?.bio || '',
  });

  const mutation = useMutation({
    mutationFn: (payload) => api.put('/auth/profile', payload),
    onSuccess: (res) => {
      updateUserState(res.data.data.user);
      toast.success('Profile updated!');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-950">Profile Settings</h1>
        <p className="text-sm text-slate-500">Manage your public profile and account contact info.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate(form);
        }}
        className="card space-y-4 p-6"
      >
        <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-xl font-bold text-white">
            {user?.full_name?.charAt(0)?.toUpperCase() || <User />}
          </div>
          <div>
            <p className="font-display text-lg font-bold text-slate-900">{user?.full_name}</p>
            <p className="text-xs text-slate-500">
              {user?.email} &bull; Role: <span className="font-semibold capitalize">{user?.role}</span>
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Full Name</label>
            <input
              type="text"
              required
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              className="input-field mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Phone</label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input-field mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">City</label>
            <input
              type="text"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="input-field mt-1"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Organization Name</label>
            <input
              type="text"
              value={form.organization_name}
              onChange={(e) => setForm({ ...form, organization_name: e.target.value })}
              className="input-field mt-1"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Bio</label>
          <textarea
            rows={3}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="input-field mt-1"
          />
        </div>

        <button type="submit" disabled={mutation.isPending} className="btn-primary">
          <Save className="h-4 w-4" />
          {mutation.isPending ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
