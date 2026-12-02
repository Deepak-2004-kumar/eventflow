import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function AdminCategoriesPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState('#6366f1');

  const { data: categories = [] } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => (await api.get('/admin/categories')).data.data.categories,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/admin/categories', payload),
    onSuccess: () => {
      toast.success('Category created');
      setName('');
      setDescription('');
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/admin/categories/${id}`),
    onSuccess: () => {
      toast.success('Category deleted');
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-950">Category Management</h1>
        <p className="text-sm text-slate-500">Organize platform discovery filters and event taxonomy.</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate({ name, description, color });
        }}
        className="card grid gap-3 p-5 sm:grid-cols-12"
      >
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category name (e.g. Sports & Esports)"
          className="input-field sm:col-span-4"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description"
          className="input-field sm:col-span-5"
        />
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          className="h-10 w-full cursor-pointer rounded-xl border border-slate-200 bg-white p-1 sm:col-span-1"
          title="Badge Color"
        />
        <button type="submit" disabled={createMutation.isPending} className="btn-primary sm:col-span-2">
          <Plus className="h-4 w-4" /> Add
        </button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((cat) => (
          <div key={cat.id} className="card flex items-start justify-between gap-3 p-5">
            <div className="flex items-start gap-3">
              <div
                className="mt-0.5 h-4 w-4 shrink-0 rounded-full"
                style={{ backgroundColor: cat.color || '#6366f1' }}
              />
              <div>
                <p className="font-display text-base font-bold text-slate-900">{cat.name}</p>
                <p className="mt-0.5 text-xs text-slate-500">{cat.description}</p>
                <p className="mt-2 text-xs font-semibold text-indigo-600">
                  {cat.event_count} events
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => deleteMutation.mutate(cat.id)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              title="Delete category"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
